import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import {
  GestureDetector, useCompetingGestures, usePanGesture, useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import {
  applyBomb, applySingle, bestLineToBlast, blastLine, canPlace, createSession, isGameOver, playMove, previewClears,
  refreshHand as engineRefresh, type Session, type TierWeights,
} from '../../game/engine';
import { getShape } from '../../game/shapes';
import { BOARD_SIZE, type Board, type ClearedCell, type LineSet, type Piece } from '../../game/types';
import { haptic } from '../../hooks/haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { BOARD_PAD, BoardView, type Ghost } from './Board';
import { PieceView } from './Cells';
import { ClearFlash, FloatingText, type Fx } from './Effects';

export interface BlockGameHandle {
  reset(board: Board, seed: number): void;
  refreshHand(): void;
  /** En dolu satır/sütunu patlatır. Başarılıysa true. */
  blastBestLine(): boolean;
}

export interface MoveInfo {
  gained: number;
  lines: number;
  combo: number;
  cells: number;
}

export type TargetMode = 'none' | 'bomb' | 'single';

interface Props {
  ref?: React.Ref<BlockGameHandle>;
  initialBoard: Board;
  seed: number;
  getWeights: () => TierWeights;
  cs: number;
  targetMode?: TargetMode;
  disabled?: boolean;
  /** Skor çarpanı (item bonusu, Çift Skor yeteneği...). */
  getScoreMultiplier?: () => number;
  onMove?: (info: MoveInfo) => void;
  onBonusScore?: (points: number) => void;
  onTargetResult?: (mode: 'bomb' | 'single', ok: boolean) => void;
  onNoMoves?: () => void;
  onInvalid?: () => void;
  /** Parça tepsisi yüksekliği. */
  trayHeight?: number;
}

interface DragState {
  index: number;
  r: number;
  c: number;
  valid: boolean;
}

const LIFT = 1.35; // parmağın üstünde bırakılan boşluk (hücre cinsinden)

function BlockGameInner(props: Props) {
  const {
    ref, initialBoard, seed, getWeights, cs, targetMode = 'none', disabled, getScoreMultiplier,
    onMove, onBonusScore, onTargetResult, onNoMoves, onInvalid, trayHeight = 104,
  } = props;
  const p = useTheme();
  const { width: winW } = useWindowDimensions();

  const [session, setSession] = useState<Session>(() => createSession(initialBoard, seed, getWeights()));
  const sessionRef = useRef(session);
  const commit = useCallback((s: Session) => {
    sessionRef.current = s;
    setSession(s);
  }, []);

  const propsRef = useRef({ ...props, targetMode });
  propsRef.current = { ...props, targetMode };

  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(1);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [hoverTarget, setHoverTarget] = useState<Array<[number, number]> | null>(null);
  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selected;

  // ---- ölçüm
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const gridRef = useRef<React.ComponentRef<typeof View>>(null);
  const origin = useRef({ rx: 0, ry: 0, gx: 0, gy: 0 });
  const measure = useCallback(() => {
    rootRef.current?.measureInWindow((x, y) => {
      origin.current.rx = x;
      origin.current.ry = y;
    });
    gridRef.current?.measureInWindow((x, y) => {
      origin.current.gx = x;
      origin.current.gy = y;
    });
  }, []);

  // ---- sürükleme paylaşımlı değerleri (kök koordinatı)
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragScale = useSharedValue(0.6);
  const shake = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragX.value }, { translateY: dragY.value }, { scale: dragScale.value }],
  }));
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const doShake = useCallback(() => {
    shake.value = withSequence(
      withTiming(-7, { duration: 45 }), withTiming(7, { duration: 60 }), withTiming(-5, { duration: 55 }),
      withTiming(0, { duration: 50 }),
    );
    haptic('error');
    propsRef.current.onInvalid?.();
  }, [shake]);

  // ---- efektler
  const pushFx = useCallback((items: Fx[], ttl = 1400) => {
    setFx((cur) => [...cur, ...items]);
    const ids = new Set(items.map((i) => i.id));
    setTimeout(() => setFx((cur) => cur.filter((f) => !ids.has(f.id))), ttl);
  }, []);

  const spawnClearFx = useCallback((cleared: ClearedCell[]) => {
    const items: Fx[] = cleared.slice(0, 40).map((c) => ({
      kind: 'flash' as const, id: fxId.current++, x: c.c * cs, y: c.r * cs, size: cs,
      color: c.type === 'block' ? c.color : c.type === 'ice' ? 3 : 5,
    }));
    pushFx(items, 700);
  }, [cs, pushFx]);

  const spawnText = useCallback((text: string, x: number, y: number, color: string, big = false) => {
    pushFx([{ kind: 'float', id: fxId.current++, text, x, y, color, big }], big ? 1400 : 1000);
  }, [pushFx]);

  const checkOver = useCallback((s: Session) => {
    if (isGameOver(s)) setTimeout(() => propsRef.current.onNoMoves?.(), 520);
  }, []);

  // ---- hamle
  const doMove = useCallback((index: number, r: number, c: number): boolean => {
    const mult = getScoreMultiplier?.() ?? 1;
    const out = playMove(sessionRef.current, index, r, c, getWeights(), mult);
    if (!out) return false;
    commit(out.session);
    const { result, score } = out;
    const cx = (c + out.shape.w / 2) * cs;
    const cy = (r + out.shape.h / 2) * cs;
    if (result.lineCount > 0) {
      spawnClearFx(result.cleared);
      haptic(result.lineCount > 1 || score.combo > 1 ? 'success' : 'medium');
      spawnText(`+${score.gained}`, cx, cy, '#FFE08A');
      if (score.combo >= 2) spawnText(`KOMBO x${score.combo}!`, (BOARD_SIZE * cs) / 2, (BOARD_SIZE * cs) / 2 - 24, '#FF8A78', true);
      else if (result.lineCount >= 2) spawnText(`${result.lineCount} HAT!`, (BOARD_SIZE * cs) / 2, (BOARD_SIZE * cs) / 2 - 24, '#A5F0CF', true);
    } else {
      haptic('light');
      spawnText(`+${score.gained}`, cx, cy, '#FFFFFF');
    }
    propsRef.current.onMove?.({ gained: score.gained, lines: result.lineCount, combo: score.combo, cells: out.shape.cells.length });
    checkOver(out.session);
    return true;
  }, [commit, cs, checkOver, getScoreMultiplier, getWeights, spawnClearFx, spawnText]);

  // ---- dışarıdan komutlar
  useImperativeHandle(ref, () => ({
    reset(board, newSeed) {
      commit(createSession(board, newSeed, getWeights()));
      setSelected(null);
      setDrag(null);
      dragRef.current = null;
    },
    refreshHand() {
      commit(engineRefresh(sessionRef.current, getWeights()));
      haptic('medium');
      setSelected(null);
    },
    blastBestLine() {
      const best = bestLineToBlast(sessionRef.current.board);
      if (!best) return false;
      const out = blastLine(sessionRef.current.board, best.kind, best.index);
      const next = { ...sessionRef.current, board: out.board };
      commit(next);
      spawnClearFx(out.cleared);
      const pts = Math.round(out.cleared.length * 10 * (getScoreMultiplier?.() ?? 1));
      spawnText(`+${pts}`, (BOARD_SIZE * cs) / 2, (BOARD_SIZE * cs) / 2, '#FFE08A', true);
      onBonusScore?.(pts);
      haptic('heavy');
      checkOver(next);
      return true;
    },
  }), [checkOver, commit, cs, getScoreMultiplier, getWeights, onBonusScore, spawnClearFx, spawnText]);

  // ---- hedefleme (bomba / tek blok)
  const applyTarget = useCallback((r: number, c: number) => {
    const mode = propsRef.current.targetMode;
    if (mode !== 'bomb' && mode !== 'single') return;
    const s = sessionRef.current;
    const out = mode === 'bomb' ? applyBomb(s.board, r, c) : applySingle(s.board, r, c);
    if (!out || out.cleared.length === 0) {
      doShake();
      propsRef.current.onTargetResult?.(mode, false);
      return;
    }
    const next = { ...s, board: out.board };
    commit(next);
    spawnClearFx(out.cleared);
    const pts = out.cleared.length * 5;
    spawnText(`+${pts}`, c * cs + cs / 2, r * cs, '#FFE08A', true);
    onBonusScore?.(pts);
    haptic('heavy');
    propsRef.current.onTargetResult?.(mode, true);
    checkOver(next);
  }, [checkOver, commit, cs, doShake, onBonusScore, spawnClearFx, spawnText]);

  // ---- sürükle-bırak
  const cellFromWindow = useCallback((ax: number, ay: number, index: number) => {
    const piece = sessionRef.current.hand[index];
    if (!piece) return null;
    const shape = getShape(piece.shapeId);
    const tlx = ax - (shape.w * cs) / 2;
    const tly = ay - shape.h * cs - LIFT * cs;
    const c = Math.round((tlx - origin.current.gx) / cs);
    const r = Math.round((tly - origin.current.gy) / cs);
    return { r, c, tlx, tly, shape, piece };
  }, [cs]);

  const handleDragStart = useCallback((index: number, ax: number, ay: number) => {
    if (propsRef.current.disabled || propsRef.current.targetMode !== 'none') return;
    measure();
    const info = cellFromWindow(ax, ay, index);
    if (!info) return;
    dragX.value = info.tlx - origin.current.rx;
    dragY.value = info.tly - origin.current.ry;
    dragScale.value = withSpring(1, { damping: 14, stiffness: 260 });
    const d = { index, r: info.r, c: info.c, valid: canPlace(sessionRef.current.board, info.shape, info.r, info.c) };
    dragRef.current = d;
    setDrag(d);
    setSelected(null);
    haptic('select');
  }, [cellFromWindow, dragScale, dragX, dragY, measure]);

  const handleDragMove = useCallback((ax: number, ay: number) => {
    const cur = dragRef.current;
    if (!cur) return;
    const info = cellFromWindow(ax, ay, cur.index);
    if (!info) return;
    dragX.value = info.tlx - origin.current.rx;
    dragY.value = info.tly - origin.current.ry;
    const valid = canPlace(sessionRef.current.board, info.shape, info.r, info.c);
    if (info.r !== cur.r || info.c !== cur.c || valid !== cur.valid) {
      const d = { index: cur.index, r: info.r, c: info.c, valid };
      dragRef.current = d;
      setDrag(d);
      if (valid) haptic('select');
    }
  }, [cellFromWindow, dragX, dragY]);

  const handleDragEnd = useCallback((canceled: boolean) => {
    const cur = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    dragScale.value = 0.6;
    if (!cur || canceled) return;
    if (cur.valid) doMove(cur.index, cur.r, cur.c);
    else if (cur.r > -3 && cur.r < BOARD_SIZE + 1 && cur.c > -3 && cur.c < BOARD_SIZE + 1) doShake();
  }, [doMove, doShake, dragScale]);

  const handleSlotTap = useCallback((index: number) => {
    if (propsRef.current.disabled || propsRef.current.targetMode !== 'none') return;
    if (!sessionRef.current.hand[index]) return;
    haptic('select');
    setSelected((cur) => (cur === index ? null : index));
  }, []);

  const handlersRef = useRef({ handleDragStart, handleDragMove, handleDragEnd, handleSlotTap });
  handlersRef.current = { handleDragStart, handleDragMove, handleDragEnd, handleSlotTap };
  const stableHandlers = useMemo(() => ({
    start: (i: number, x: number, y: number) => handlersRef.current.handleDragStart(i, x, y),
    move: (x: number, y: number) => handlersRef.current.handleDragMove(x, y),
    end: (canceled: boolean) => handlersRef.current.handleDragEnd(canceled),
    tap: (i: number) => handlersRef.current.handleSlotTap(i),
  }), []);

  // ---- tahtaya dokunma (dokun-yerleştir ve hedefleme)
  const boardTap = useTapGesture({
    runOnJS: true,
    onActivate: (e) => {
      const c = Math.floor(e.x / cs);
      const r = Math.floor(e.y / cs);
      if (r < 0 || c < 0 || r >= BOARD_SIZE || c >= BOARD_SIZE) return;
      const pr = propsRef.current;
      if (pr.disabled) return;
      if (pr.targetMode !== 'none') {
        applyTarget(r, c);
        return;
      }
      const idx = selectedRef.current;
      if (idx === null) return;
      const piece = sessionRef.current.hand[idx];
      if (!piece) return;
      const shape = getShape(piece.shapeId);
      // Dokunulan hücre parçanın merkezi olsun; sığmazsa komşu konumları dene.
      const baseR = r - Math.floor((shape.h - 1) / 2);
      const baseC = c - Math.floor((shape.w - 1) / 2);
      const tries: Array<[number, number]> = [[baseR, baseC], [r, c], [r - shape.h + 1, c - shape.w + 1], [r, c - shape.w + 1], [r - shape.h + 1, c]];
      const hit = tries.find(([rr, cc]) => canPlace(sessionRef.current.board, shape, rr, cc));
      if (hit) {
        setSelected(null);
        setHoverTarget(null);
        doMove(idx, hit[0], hit[1]);
      } else doShake();
    },
  });
  // ---- ghost & hat önizleme
  const { ghost, lines } = useMemo((): { ghost: Ghost | null; lines: LineSet | null } => {
    if (!drag || !drag.valid) return { ghost: null, lines: null };
    const piece = session.hand[drag.index];
    if (!piece) return { ghost: null, lines: null };
    const shape = getShape(piece.shapeId);
    const ln = previewClears(session.board, shape, piece.color, drag.r, drag.c);
    return {
      ghost: { cells: shape.cells.map(([dr, dc]) => [drag.r + dr, drag.c + dc] as [number, number]), color: piece.color },
      lines: ln.rows.length + ln.cols.length > 0 ? ln : null,
    };
  }, [drag, session]);

  useEffect(() => {
    if (targetMode === 'none') setHoverTarget(null);
  }, [targetMode]);

  const traySlotW = Math.min(winW - 40, cs * BOARD_SIZE + BOARD_PAD * 2) / 3;
  const dragPiece: Piece | null = drag ? session.hand[drag.index] ?? null : null;

  return (
    <View ref={rootRef} onLayout={() => setTimeout(measure, 30)} style={{ alignItems: 'center' }} collapsable={false}>
      <Animated.View style={shakeStyle}>
        <GestureDetector gesture={boardTap}>
          <View collapsable={false}>
            <BoardView
              board={session.board}
              cs={cs}
              ghost={ghost}
              lines={lines}
              targetCells={hoverTarget}
              gridRef={gridRef}
              onGridLayout={() => setTimeout(measure, 30)}
            >
              {fx.map((f) =>
                f.kind === 'flash' ? <ClearFlash key={f.id} fx={f} /> : <FloatingText key={f.id} fx={f} />,
              )}
            </BoardView>
          </View>
        </GestureDetector>
      </Animated.View>

      {targetMode !== 'none' && (
        <View style={{ position: 'absolute', top: -2, alignSelf: 'center', backgroundColor: '#E04636', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, zIndex: 30 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
            {targetMode === 'bomb' ? '💣 Bombanın patlayacağı hücreye dokun' : 'Kırılacak hücreye dokun'}
          </Text>
        </View>
      )}

      {/* Parça tepsisi */}
      <View style={{ flexDirection: 'row', height: trayHeight, marginTop: 14, width: traySlotW * 3, opacity: targetMode !== 'none' ? 0.45 : 1 }}>
        {session.hand.map((piece, i) => (
          <TraySlot
            key={piece?.uid ?? `empty-${i}`}
            index={i}
            piece={piece}
            width={traySlotW}
            height={trayHeight}
            cs={cs}
            selected={selected === i}
            dragging={drag?.index === i}
            handlers={stableHandlers}
            accent={p.isDark ? '#27456A' : '#D3E6F7'}
          />
        ))}
      </View>

      {/* Sürüklenen parça katmanı */}
      {dragPiece && (
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, zIndex: 50, pointerEvents: 'none' }, dragStyle]}>
          <View style={{ boxShadow: `0 16px 22px rgba(8,20,38,0.35)`, borderRadius: 8 }}>
            <PieceView piece={dragPiece} size={cs} />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

interface SlotHandlers {
  start: (i: number, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  end: (canceled: boolean) => void;
  tap: (i: number) => void;
}

function TraySlot({
  index, piece, width, height, cs, selected, dragging, handlers, accent,
}: {
  index: number; piece: Piece | null; width: number; height: number; cs: number; selected: boolean; dragging: boolean;
  handlers: SlotHandlers; accent: string;
}) {
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 4,
    onActivate: (e) => handlers.start(index, e.absoluteX, e.absoluteY),
    onUpdate: (e) => handlers.move(e.absoluteX, e.absoluteY),
    onFinalize: (e) => handlers.end(e.canceled),
  });
  const tap = useTapGesture({ runOnJS: true, onActivate: () => handlers.tap(index) });
  const gesture = useCompetingGestures(pan, tap);

  const shape = piece ? getShape(piece.shapeId) : null;
  const ts = shape ? Math.min(cs * 0.64, (width - 26) / shape.w, (height - 26) / shape.h) : 0;
  const lift = useSharedValue(0);
  useEffect(() => {
    lift.value = withSpring(selected ? -6 : 0, { damping: 12 });
  }, [selected, lift]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));

  return (
    <GestureDetector gesture={gesture}>
      <View testID={`tray-${index}`} style={{ width, height, alignItems: 'center', justifyContent: 'center' }} collapsable={false}>
        {piece && shape && (
          <Animated.View
            style={[
              {
                padding: 8, borderRadius: 16, opacity: dragging ? 0.25 : 1,
                borderWidth: selected ? 2.5 : 0, borderColor: '#F5B731',
                backgroundColor: selected ? 'rgba(245,183,49,0.2)' : accent + '55',
              },
              a,
            ]}
          >
            <PieceView piece={piece} size={ts} />
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}

/** Props'u değişmedikçe yeniden çizilmez (zamanlayıcı tikleri tahtayı etkilemesin). */
export const BlockGame = React.memo(BlockGameInner);
