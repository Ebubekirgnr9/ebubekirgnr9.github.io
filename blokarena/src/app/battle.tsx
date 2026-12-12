import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { art } from '../art';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Character, type CharAnim } from '../components/character/Character';
import { BlockGame, type BlockGameHandle, type MoveInfo } from '../components/game/BlockGame';
import { FloatingText, type FloatFx } from '../components/game/Effects';
import { Button3D } from '../components/ui/Button3D';
import { Icon, TrophyIcon, CoinIcon } from '../components/ui/Icon';
import { Avatar, Overlay, T, useToast } from '../components/ui/Primitives';
import { Screen } from '../components/ui/Screen';
import { Surface3D } from '../components/ui/Surface3D';
import { computeStats, getSkill, levelFromXp, skillCooldown, type SkillId } from '../data/catalog';
import {
  MAX_ROUNDS, ROUND_SECONDS, TIE_DAMAGE, computeDamage, opponentScoreAt, roundWinner, simulateOpponentRound,
  type OpponentTimeline,
} from '../game/battle';
import { canPlace, createEmptyBoard, createSession, playMove, previewClears, weightsForProgress, type Session } from '../game/engine';
import { getShape } from '../game/shapes';
import type { Board } from '../game/types';
import { BOARD_PAD, BoardView } from '../components/game/Board';
import { hashSeed, mulberry32 } from '../game/rng';
import { haptic } from '../hooks/haptics';
import { useCellSize } from '../hooks/useCellSize';
import { useInventory, useProfile } from '../hooks/useServices';
import { matchmaking, type MatchSettlement, type Opponent } from '../services';
import { BoxOpenOverlay } from '../features/arena/BoxOpen';
import { HpBar, Projectile, ShieldBubble, SkillButtonFace, StatusChip } from '../features/arena/BattleParts';
import { SkillDot } from '../features/arena/CharacterStage';
import { Chest } from '../features/arena/Chest';
import { getCurrentOpponent } from '../state/match';
import { useTheme } from '../theme/ThemeProvider';
import { mmss } from '../utils/format';

type Phase = 'intro' | 'playing' | 'attack' | 'result';
interface Banner { key: number; title: string; sub?: string; color: string }

const FALLBACK_OPP: Opponent = {
  id: 'bot_fallback', name: 'Kaan Usta', level: 6, trophies: 110,
  loadout: { equipped: { head: 'head_helmet', armor: 'armor_chain', weapon: 'weapon_steel', aura: null }, skills: ['shield', 'ice'], skillLevels: { shield: 2, ice: 2 } },
  maxHp: 100 + 22 + 28, attackMult: 1.12, scoreMult: 1, aiPower: 1,
};

export default function BattleScreen() {
  // Test yardımcısı: /battle?zayif=1 → çok zayıf rakip (zafer ekranını denemek için).
  const { zayif } = useLocalSearchParams<{ zayif?: string }>();
  const opp = useMemo(() => {
    const base = getCurrentOpponent() ?? FALLBACK_OPP;
    return zayif === '1' ? { ...base, name: 'Antrenman Botu', aiPower: 0.0005, maxHp: 30 } : base;
  }, [zayif]);
  const [match, setMatch] = useState(0);
  return <BattleInner key={match} opp={opp} onRematch={() => setMatch((m) => m + 1)} />;
}

function BattleInner({ opp, onRematch }: { opp: Opponent; onRematch: () => void }) {
  const p = useTheme();
  const inv = useInventory();
  const profile = useProfile();
  const { width: winW } = useWindowDimensions();
  const W = Math.min(winW, 1100);
  const cs = useCellSize(132, 520);
  const boardW = cs * 8 + BOARD_PAD * 2;
  const { toastNode, show } = useToast();
  const emptyBoard = useMemo(() => createEmptyBoard(), []);

  const myStats = useMemo(() => computeStats(inv.equipped, inv.skillLevels), []); // eslint-disable-line react-hooks/exhaustive-deps
  const mySkills = useMemo(() => inv.equippedSkills.slice(0, 3), []); // eslint-disable-line react-hooks/exhaustive-deps
  const myLevels = useRef(inv.skillLevels).current;
  const matchSeed = useRef((Date.now() & 0xffffff) + 7).current;
  const myMaxHp = myStats.maxHp;
  const oppMaxHp = opp.maxHp;

  const [phase, setPhaseState] = useState<Phase>('intro');
  const phaseRef = useRef<Phase>('intro');
  const setPhase = (ph: Phase) => { phaseRef.current = ph; setPhaseState(ph); };
  const [round, setRound] = useState(1);
  const roundRef = useRef(1);
  const [myHp, setMyHp] = useState(myMaxHp);
  const [oppHp, setOppHp] = useState(oppMaxHp);
  const hpRef = useRef({ me: myMaxHp, opp: oppMaxHp });
  const [myScore, setMyScore] = useState(0);
  const myScoreRef = useRef(0);
  const [secs, setSecs] = useState(0);
  const elapsedRef = useRef(0);
  const lastTs = useRef(0);
  const timeline = useRef<OpponentTimeline>(simulateOpponentRound(1, 1));
  const [oppScore, setOppScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [oppBoard, setOppBoard] = useState<Board>(() => createEmptyBoard());
  const oppSession = useRef<Session | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const bannerKey = useRef(0);

  // yetenek durumu
  const cdEnd = useRef<Partial<Record<SkillId, number>>>({});
  const [, setCdTick] = useState(0);
  const iceArmed = useRef(false);
  const shieldArmed = useRef(false);
  const doubleUntil = useRef(0);
  const [flags, setFlags] = useState({ ice: false, shield: false, doubleLeft: 0 });
  const oppFlags = useRef({ shield: false, ice: false });
  const [oppFlagView, setOppFlagView] = useState({ shield: false, ice: false });

  // animasyon durumları
  const [meAnim, setMeAnim] = useState<CharAnim>({ type: null, key: 0 });
  const [oppAnim, setOppAnim] = useState<CharAnim>({ type: null, key: 0 });
  const [floats, setFloats] = useState<FloatFx[]>([]);
  const floatId = useRef(1);
  const [proj, setProj] = useState({ key: 0, from: 'left' as 'left' | 'right', color: '#FF9A3D' });
  const [shieldFx, setShieldFx] = useState({ key: 0, side: 'left' as 'left' | 'right' });
  const [attackLabel, setAttackLabel] = useState<{ text: string; color: string; key: number } | null>(null);

  const [result, setResult] = useState<{ won: boolean; settlement: MatchSettlement | null } | null>(null);
  const [exitAsk, setExitAsk] = useState(false);
  const [openBox, setOpenBox] = useState<MatchSettlement['boxTier']>(null);
  const gameRef = useRef<BlockGameHandle>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const leftX = 12 + boardW / 2;
  const rightX = W - 12 - boardW / 2;
  const charY = 236;

  const pushFloat = useCallback((text: string, x: number, y: number, color: string, big = false) => {
    const id = floatId.current++;
    setFloats((f) => [...f, { kind: 'float', id, text, x, y, color, big }]);
    setTimeout(() => setFloats((f) => f.filter((q) => q.id !== id)), 1500);
  }, []);

  // ---- tur akışı
  const startRound = useCallback((n: number) => {
    roundRef.current = n;
    setRound(n);
    myScoreRef.current = 0;
    setMyScore(0);
    setCombo(0);
    oppSession.current = null;
    setOppBoard(createEmptyBoard());
    setOppScore(0);
    setSecs(0);
    elapsedRef.current = 0;
    cdEnd.current = {};
    iceArmed.current = false;
    shieldArmed.current = false;
    doubleUntil.current = 0;
    setFlags({ ice: false, shield: false, doubleLeft: 0 });
    const tl = simulateOpponentRound(opp.aiPower, hashSeed(matchSeed, n));
    timeline.current = { ...tl, scores: tl.scores.map((s) => Math.round(s * opp.scoreMult)), finalScore: Math.round(tl.finalScore * opp.scoreMult) };
    const r = mulberry32(hashSeed(matchSeed, n, 5));
    oppFlags.current = {
      shield: opp.loadout.skills.includes('shield') && r() < 0.55,
      ice: opp.loadout.skills.includes('ice') && r() < 0.55,
    };
    setOppFlagView({ ...oppFlags.current });
    gameRef.current?.reset(createEmptyBoard(), hashSeed(matchSeed, n, 9));
    setPhase('intro');
    bannerKey.current++;
    setBanner({ key: bannerKey.current, title: `TUR ${n}`, sub: 'Hazır ol!', color: '#F5B731' });
    later(() => {
      setBanner(null);
      lastTs.current = Date.now();
      setPhase('playing');
    }, 1100);
  }, [matchSeed, opp]);

  useEffect(() => {
    startRound(1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const finishMatch = useCallback(async (won: boolean, rounds: number) => {
    setPhase('result');
    haptic(won ? 'success' : 'error');
    setMeAnim({ type: won ? 'win' : 'lose', key: Date.now() });
    setOppAnim({ type: won ? 'lose' : 'win', key: Date.now() + 1 });
    const settlement = await matchmaking.reportResult({
      won,
      rounds,
      hpLeftPct: Math.max(0, won ? hpRef.current.me / myMaxHp : hpRef.current.opp / oppMaxHp),
    });
    later(() => setResult({ won, settlement }), 900);
  }, [myMaxHp, oppMaxHp]);

  const endRound = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    setPhase('attack');
    const n = roundRef.current;
    const pScore = myScoreRef.current;
    const oScore = timeline.current.finalScore;
    setSecs(ROUND_SECONDS);
    setOppScore(oScore);
    const win = roundWinner(pScore, oScore);
    haptic('medium');

    const iceBonus = (id: SkillId, lvl: number) => (id === 'ice' ? 6 + 3 * lvl : 0);
    let myDmg = 0; // bana gelen
    let oppDmg = 0; // rakibe gelen
    let crit = false;
    let shieldedDef = false;
    let label = '';
    if (win === 'player') {
      const r = computeDamage({
        winnerScore: pScore, loserScore: oScore, attackMultiplier: myStats.attackMult,
        bonusDamage: iceArmed.current ? iceBonus('ice', myLevels.ice ?? 1) : 0, shielded: oppFlags.current.shield,
      });
      oppDmg = r.damage; crit = r.critical; shieldedDef = oppFlags.current.shield;
      label = 'SEN KAZANDIN';
    } else if (win === 'opponent') {
      const r = computeDamage({
        winnerScore: oScore, loserScore: pScore, attackMultiplier: opp.attackMult,
        bonusDamage: oppFlags.current.ice ? iceBonus('ice', opp.loadout.skillLevels.ice ?? 1) : 0, shielded: shieldArmed.current,
      });
      myDmg = r.damage; crit = r.critical; shieldedDef = shieldArmed.current;
      label = `${opp.name.toUpperCase()} KAZANDI`;
    } else {
      myDmg = TIE_DAMAGE; oppDmg = TIE_DAMAGE; label = 'BERABERE';
    }

    bannerKey.current++;
    setBanner({
      key: bannerKey.current, title: 'TUR BİTTİ',
      sub: `${pScore} – ${oScore}  ·  ${label}`, color: win === 'player' ? '#16A36E' : win === 'opponent' ? '#E04636' : '#8795A8',
    });

    const newMe = Math.max(0, hpRef.current.me - myDmg);
    const newOpp = Math.max(0, hpRef.current.opp - oppDmg);

    const attackerLeft = win === 'player';
    const hitFlash = (side: 'left' | 'right', dmg: number, isCrit: boolean, shielded: boolean) => {
      const x = side === 'left' ? leftX : rightX;
      if (side === 'left') setMeAnim({ type: 'hit', key: Date.now() }); else setOppAnim({ type: 'hit', key: Date.now() + 1 });
      if (shielded) setShieldFx((s) => ({ key: s.key + 1, side }));
      pushFloat(isCrit ? `KRİTİK -${dmg} CAN!` : `-${dmg} CAN`, x, charY - 38, isCrit ? '#FFB02E' : '#FF6B5A', true);
      if (shielded) pushFloat('KALKAN -%35', x, charY + 6, '#9DD0FF');
      haptic(isCrit ? 'heavy' : 'medium');
    };

    if (win === 'tie') {
      later(() => { hitFlash('left', TIE_DAMAGE, false, false); hitFlash('right', TIE_DAMAGE, false, false); hpRef.current = { me: newMe, opp: newOpp }; setMyHp(newMe); setOppHp(newOpp); }, 900);
    } else {
      later(() => {
        setBanner(null);
        const icy = attackerLeft ? iceArmed.current : oppFlags.current.ice;
        if (attackerLeft) setMeAnim({ type: 'attack', key: Date.now() }); else setOppAnim({ type: 'attack', key: Date.now() + 1 });
        setProj((pr) => ({ key: pr.key + 1, from: attackerLeft ? 'left' : 'right', color: icy ? '#6FB1F0' : crit ? '#FFB02E' : '#FF7A3D' }));
        setAttackLabel({ text: crit ? 'KRİTİK DARBE!' : icy ? 'BUZ DARBESİ!' : 'SALDIRI!', color: crit ? '#FFB02E' : icy ? '#8CC2F2' : '#FF7A3D', key: Date.now() });
      }, 1000);
      later(() => {
        if (attackerLeft) hitFlash('right', oppDmg, crit, shieldedDef); else hitFlash('left', myDmg, crit, shieldedDef);
        hpRef.current = { me: newMe, opp: newOpp };
        setMyHp(newMe);
        setOppHp(newOpp);
        setAttackLabel(null);
      }, 1480);
    }

    later(() => {
      setBanner(null);
      if (newMe <= 0 || newOpp <= 0) void finishMatch(newOpp <= 0 && newMe > 0 ? true : newMe > 0, n);
      else if (n >= MAX_ROUNDS) void finishMatch(newMe >= newOpp, n);
      else startRound(n + 1);
    }, 3300);
  }, [finishMatch, leftX, myLevels.ice, myStats.attackMult, opp, pushFloat, rightX, startRound]);

  // ---- zamanlayıcı
  useEffect(() => {
    if (phase !== 'playing') return;
    lastTs.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      elapsedRef.current += (now - lastTs.current) / 1000;
      lastTs.current = now;
      const s = Math.floor(elapsedRef.current);
      setSecs((prev) => (prev !== s ? s : prev));
      setOppScore(opponentScoreAt(timeline.current, elapsedRef.current));
      setCdTick((t) => t + 1);
      const dl = Math.max(0, Math.ceil(doubleUntil.current - elapsedRef.current));
      setFlags((f) => (f.doubleLeft !== dl ? { ...f, doubleLeft: dl } : f));
      if (elapsedRef.current >= ROUND_SECONDS) endRound();
    }, 200);
    return () => clearInterval(id);
  }, [phase, endRound]);

  // ---- rakip tahtası (görsel simülasyon: açgözlü hamleler)
  useEffect(() => {
    if (phase !== 'playing') return;
    const w = weightsForProgress(0.3);
    const id = setInterval(() => {
      let sess = oppSession.current ?? createSession(createEmptyBoard(), hashSeed(matchSeed, roundRef.current, 77), w);
      let best: { i: number; r: number; c: number; score: number } | null = null;
      sess.hand.forEach((piece, i) => {
        if (!piece) return;
        const shape = getShape(piece.shapeId);
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (!canPlace(sess.board, shape, r, c)) continue;
            const ln = previewClears(sess.board, shape, piece.color, r, c);
            const sc = (ln.rows.length + ln.cols.length) * 10 + Math.random() * 3 - (r < 2 ? 1 : 0);
            if (!best || sc > best.score) best = { i, r, c, score: sc };
          }
        }
      });
      const pick = best as { i: number; r: number; c: number; score: number } | null;
      const out = pick ? playMove(sess, pick.i, pick.r, pick.c, w) : null;
      if (!out) sess = createSession(createEmptyBoard(), hashSeed(matchSeed, roundRef.current, Date.now() & 0xff), w);
      else sess = out.session;
      oppSession.current = sess;
      setOppBoard(sess.board);
    }, 1150);
    return () => clearInterval(id);
  }, [phase, matchSeed]);

  const fastForward = () => {
    if (phaseRef.current !== 'playing') return;
    haptic('medium');
    elapsedRef.current = ROUND_SECONDS;
    endRound();
  };

  // ---- oyun olayları
  const onMove = useCallback((m: MoveInfo) => {
    setCombo(m.combo);
    myScoreRef.current += m.gained;
    setMyScore(myScoreRef.current);
  }, []);
  const onBonus = useCallback((pts: number) => {
    myScoreRef.current += pts;
    setMyScore(myScoreRef.current);
  }, []);
  const getMult = useCallback(
    () => myStats.scoreMult * (elapsedRef.current < doubleUntil.current ? 2 : 1),
    [myStats.scoreMult],
  );
  const getWeights = useCallback(() => weightsForProgress(0.3), []);
  const onNoMoves = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    show('Tahta tıkandı — yenileniyor');
    gameRef.current?.reset(createEmptyBoard(), hashSeed(matchSeed, roundRef.current, Date.now() & 0xff));
  }, [matchSeed, show]);

  const useSkill = (id: SkillId) => {
    if (phaseRef.current !== 'playing') return;
    const now = elapsedRef.current;
    if ((cdEnd.current[id] ?? 0) > now) return;
    const lvl = myLevels[id] ?? 1;
    let used = true;
    if (id === 'ice') { iceArmed.current = true; setFlags((f) => ({ ...f, ice: true })); show(`Buz Darbesi hazır: tur sonu +${6 + 3 * lvl} hasar`); setMeAnim({ type: 'cast', key: Date.now() }); }
    else if (id === 'shield') { shieldArmed.current = true; setFlags((f) => ({ ...f, shield: true })); show('Kalkan aktif: gelen hasar %35 azalır'); setMeAnim({ type: 'cast', key: Date.now() }); }
    else if (id === 'double') { doubleUntil.current = now + 9 + lvl; show(`Çift Skor! ${9 + lvl} saniye 2× puan`); setMeAnim({ type: 'cast', key: Date.now() }); }
    else if (id === 'blast') { used = !!gameRef.current?.blastBestLine(); if (!used) show('Patlatılacak satır yok'); }
    else if (id === 'heal') {
      const heal = 8 + 4 * lvl;
      const nh = Math.min(myMaxHp, hpRef.current.me + heal);
      hpRef.current.me = nh;
      setMyHp(nh);
      pushFloat(`+${heal} CAN`, leftX, charY - 38, '#49D39B', true);
      setMeAnim({ type: 'cast', key: Date.now() });
    }
    if (used) {
      cdEnd.current[id] = now + skillCooldown(id, lvl);
      haptic('success');
      setCdTick((t) => t + 1);
    }
  };

  const forfeit = async () => {
    setExitAsk(false);
    timers.current.forEach(clearTimeout);
    await matchmaking.reportResult({ won: false, rounds: roundRef.current, hpLeftPct: 0 });
    router.back();
  };

  const remaining = ROUND_SECONDS - secs;
  const lead = myScore === oppScore ? 0 : myScore > oppScore ? 1 : -1;
  const danger = phase === 'playing' && remaining <= 10;

  const myPct = Math.max(0.08, Math.min(0.92, (myScore + 1) / (myScore + oppScore + 2)));
  const oppCombo = Math.max(1, Math.round(1 + (oppScore % 7) / 3));
  const barsH = 26;

  return (
    <Screen>
      {toastNode}
      {/* Arka plan: mavi | kırmızı */}
      {art('battle_bg') && <Image source={art('battle_bg')!} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', opacity: art('battle_bg') ? 0 : 1 }} pointerEvents="none">
        <LinearGradient colors={['#17407A', '#0A1F40']} style={{ flex: 1 }} />
        <LinearGradient colors={['#7A2A1B', '#3A120C']} style={{ flex: 1 }} />
        <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 3, marginLeft: -1.5, backgroundColor: '#FFE9A8', opacity: 0.75, boxShadow: '0 0 14px 4px rgba(255,200,120,0.7)' }} />
      </View>

      {/* Üst bar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 6, height: 44 }}>
        <Pressable onPress={() => setExitAsk(true)} testID="battle-exit" hitSlop={8} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#2F8CE8', borderBottomWidth: 3, borderColor: '#1B63BD', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
          <Icon name="close" size={18} color="#fff" />
        </Pressable>
        <PlayerChip name={profile.name} level={levelFromXp(profile.xp)} color={profile.avatarColor} side="left" />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, backgroundColor: 'rgba(8,16,32,0.7)', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 2, borderWidth: 1.5, borderColor: danger ? '#FF6B5A' : '#6FA8E8' }}>
            <Text style={{ color: '#9DB7D5', fontSize: 11, fontWeight: '900', letterSpacing: 1 }} testID="round-label">TUR {round} · SÜRE:</Text>
            <Text style={{ color: danger ? '#FF6B5A' : '#fff', fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] }} testID="timer">{mmss(remaining)}</Text>
          </View>
        </View>
        <PlayerChip name={`RAKİP: ${opp.name}`} level={opp.level} color="#3D8BD9" side="right" />
      </View>

      {/* Skor çubuğu + VS */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: barsH, paddingHorizontal: 12, marginTop: 2 }}>
        <View style={{ flex: 1, height: 22, borderRadius: 11, backgroundColor: 'rgba(8,16,32,0.55)', borderWidth: 1.5, borderColor: '#4FA8F0', overflow: 'hidden', justifyContent: 'center' }}>
          <LinearGradient colors={['#49D3F0', '#2F8CE8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${myPct * 100}%` }} />
          <Text style={{ color: lead === 1 ? '#FFE9A8' : '#fff', fontWeight: '900', fontSize: 13, marginLeft: 12 }} testID="score-me">{myScore.toLocaleString('tr-TR')}</Text>
        </View>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#142B47', borderWidth: 2.5, borderColor: '#F5B731', alignItems: 'center', justifyContent: 'center', marginHorizontal: -4, zIndex: 2 }}>
          <Text style={{ color: '#F5B731', fontWeight: '900', fontSize: 15 }}>VS</Text>
        </View>
        <View style={{ flex: 1, height: 22, borderRadius: 11, backgroundColor: 'rgba(8,16,32,0.55)', borderWidth: 1.5, borderColor: '#F08A5A', overflow: 'hidden', justifyContent: 'center', alignItems: 'flex-end' }}>
          <LinearGradient colors={['#F0A05A', '#E04636']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${(1 - myPct) * 100}%` }} />
          <Text style={{ color: lead === -1 ? '#FFE9A8' : '#fff', fontWeight: '900', fontSize: 13, marginRight: 12 }} testID="score-opp">{oppScore.toLocaleString('tr-TR')}</Text>
        </View>
      </View>

      {/* Ana alan */}
      <View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4, alignItems: 'flex-start' }}>
        {/* Sol: ben */}
        <View style={{ alignItems: 'flex-start' }}>
          <BoardPlate width={boardW} name="BEN" hp={myHp} max={myMaxHp} hpTestID="hp-me" combo={combo} side="left" color={profile.avatarColor}>
            {flags.shield && <StatusChip icon="shield" text="Kalkan" color="#16A36E" />}
            {flags.ice && <StatusChip icon="snow" text="Buz" color="#3D8BD9" />}
            {flags.doubleLeft > 0 && <StatusChip icon="x2" text={`${flags.doubleLeft}sn`} color="#C98A0A" />}
          </BoardPlate>
          <BlockGame
            ref={gameRef}
            initialBoard={emptyBoard}
            seed={hashSeed(matchSeed, 1, 9)}
            getWeights={getWeights}
            cs={cs}
            disabled={phase !== 'playing'}
            getScoreMultiplier={getMult}
            onMove={onMove}
            onBonusScore={onBonus}
            onNoMoves={onNoMoves}
          />
        </View>

        {/* Orta: yetenekler */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingTop: 30 }}>
          {mySkills.length === 0 && <T muted style={{ fontSize: 11, fontWeight: '700', textAlign: 'center', color: '#9DB7D5' }}>Yetenek kuşanmadın{'\n'}Arena › Yetenekler</T>}
          {mySkills.map((id) => {
            const def = getSkill(id);
            const lvl = myLevels[id] ?? 1;
            const left = Math.max(0, (cdEnd.current[id] ?? 0) - elapsedRef.current);
            const total = skillCooldown(id, lvl);
            const active = (id === 'ice' && flags.ice) || (id === 'shield' && flags.shield) || (id === 'double' && flags.doubleLeft > 0);
            return (
              <View key={id} style={{ alignItems: 'center', gap: 2 }}>
                <Surface3D
                  testID={`skill-btn-${id}`}
                  colors={[def.color, def.color]}
                  edge="rgba(0,0,0,0.45)"
                  radius={16}
                  depth={4}
                  disabled={phase !== 'playing'}
                  onPress={() => useSkill(id)}
                  faceStyle={{ borderWidth: active ? 3 : 0, borderColor: '#fff', borderRadius: 16 }}
                >
                  <SkillButtonFace cooldownPct={left > 0 ? left / total : 0}>
                    <Icon name={def.icon as never} size={24} color="#fff" />
                    {left > 0 && <Text style={{ position: 'absolute', color: '#fff', fontWeight: '900', fontSize: 16 }}>{Math.ceil(left)}</Text>}
                  </SkillButtonFace>
                </Surface3D>
                <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>{def.name} <Text style={{ color: '#9DB7D5', fontSize: 9.5 }}>sv.{lvl}</Text></Text>
              </View>
            );
          })}
          <Pressable onPress={fastForward} testID="fast-forward" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: 'rgba(245,183,49,0.2)', borderWidth: 1.5, borderColor: '#F5B731' }}>
            <Icon name="fast" size={13} color="#F5B731" />
            <Text style={{ color: '#F5B731', fontSize: 10.5, fontWeight: '900' }}>Turu Hızlandır</Text>
          </Pressable>
        </View>

        {/* Sağ: rakip */}
        <View style={{ alignItems: 'flex-end' }}>
          <BoardPlate width={boardW} name={opp.name} hp={oppHp} max={oppMaxHp} hpTestID="hp-opp" combo={phase === 'playing' ? oppCombo : 0} side="right" color="#3D8BD9">
            {oppFlagView.shield && <StatusChip icon="shield" text="Kalkan" color="#16A36E" />}
            {oppFlagView.ice && <StatusChip icon="snow" text="Buz" color="#3D8BD9" />}
          </BoardPlate>
          <BoardView board={oppBoard} cs={cs} />
        </View>
      </View>

      {/* efekt katmanı */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' }}>
        <Projectile fromX={proj.from === 'left' ? leftX + 40 : rightX - 40} toX={proj.from === 'left' ? rightX - 20 : leftX + 20} y={charY} color={proj.color} runKey={proj.key} />
        <ShieldBubble x={shieldFx.side === 'left' ? leftX : rightX} y={charY} runKey={shieldFx.key} />
        {floats.map((f) => <FloatingText key={f.id} fx={f} />)}
      </View>

      {/* Banner / saldırı yazısı */}
      {banner && (
        <Animated.View key={banner.key} entering={ZoomIn.duration(260)} exiting={FadeOut.duration(180)} style={{ position: 'absolute', top: 150, left: 0, width: W, alignItems: 'center', zIndex: 90, pointerEvents: 'none' }}>
          <View style={{ backgroundColor: banner.color, paddingHorizontal: 24, paddingVertical: 8, borderRadius: 20, borderBottomWidth: 5, borderColor: 'rgba(0,0,0,0.3)', alignItems: 'center', boxShadow: '0 12px 24px rgba(0,0,0,0.35)' }} testID="banner">
            <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: 1 }}>{banner.title}</Text>
            {!!banner.sub && <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '800' }}>{banner.sub}</Text>}
          </View>
        </Animated.View>
      )}
      {attackLabel && (
        <Animated.View key={attackLabel.key} entering={ZoomIn.duration(200)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', top: 120, left: 0, width: W, alignItems: 'center', zIndex: 90, pointerEvents: 'none' }}>
          <Text style={{ color: attackLabel.color, fontSize: 38, fontWeight: '900', letterSpacing: 1.5, textShadowColor: 'rgba(8,20,38,0.8)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 }} testID="attack-label">{attackLabel.text}</Text>
        </Animated.View>
      )}

      {/* Çıkış onayı */}
      <Overlay visible={exitAsk} onClose={() => setExitAsk(false)}>
        <View style={{ backgroundColor: p.card, borderRadius: 24, padding: 20, gap: 12, borderBottomWidth: 5, borderColor: p.cardEdge }}>
          <T style={{ fontSize: 20, fontWeight: '900' }}>Maçtan çıkılsın mı?</T>
          <T muted>Şimdi çıkarsan maçı kaybetmiş sayılırsın.</T>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
            <Button3D label="Devam Et" variant="emerald" onPress={() => setExitAsk(false)} />
            <Button3D label="Çık" variant="coral" onPress={() => void forfeit()} testID="forfeit" />
          </View>
        </View>
      </Overlay>

      {/* Maç sonu */}
      {result && (
        <Animated.View entering={FadeIn.duration(300)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 100, pointerEvents: 'box-none' }} testID="match-result">
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: result.won ? 'rgba(10,60,40,0.35)' : 'rgba(60,10,10,0.45)' }} pointerEvents="none" />
          <View style={{ alignItems: 'center', marginTop: 4 }} pointerEvents="none">
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 1.5 }}>SÜRE DOLDU / MAÇ BİTTİ</Text>
            <View style={{ marginTop: 4, paddingHorizontal: 40, paddingVertical: 6, borderRadius: 20, backgroundColor: 'rgba(40,36,44,0.92)', borderWidth: 3, borderColor: result.won ? '#F5B731' : '#8795A8', alignItems: 'center' }}>
              <Text style={{ color: result.won ? '#FFD25E' : '#FF8A4A', fontWeight: '900', fontSize: 30, letterSpacing: 1, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 3 }}>{result.won ? 'DÜELLO KAZANILDI' : 'DÜELLO KAYBEDİLDİ'}</Text>
              <Text style={{ color: result.won ? '#16E08C' : '#FF4A3A', fontWeight: '900', fontSize: 34, lineHeight: 36, letterSpacing: 1 }}>{result.won ? 'ZAFER!' : 'YENİLDİN!'}</Text>
            </View>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12, marginTop: 4 }}>{result.won ? `${opp.name} yenildi · ${round} tur` : `${opp.name} bu sefer önde · ${round} tur`}</Text>
          </View>
          {result.settlement?.boxTier && (
            <View style={{ position: 'absolute', left: W / 2 - 70, top: 150, width: 140, alignItems: 'center', gap: 2 }}>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>Ödül Kutusu Kazandın!</Text>
              <Chest tier={result.settlement.boxTier} size={84} />
              <Button3D label="Kutuyu Aç" variant="gold" size="sm" icon="star" onPress={() => setOpenBox(result.settlement!.boxTier)} testID="result-open-box" />
            </View>
          )}
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 8, alignItems: 'center' }}>
            <View style={{ backgroundColor: 'rgba(20,32,56,0.95)', borderRadius: 22, borderWidth: 2.5, borderColor: '#4A6A9A', paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center', gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 22, alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: (result.settlement?.trophiesDelta ?? 0) >= 0 ? '#16E08C' : '#FF6B5A', fontWeight: '900', fontSize: 20 }}>{(result.settlement?.trophiesDelta ?? 0) >= 0 ? '+' : ''}{result.settlement?.trophiesDelta ?? 0}</Text>
                  <TrophyIcon size={24} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: '#FFD25E', fontWeight: '900', fontSize: 20 }}>+{result.settlement?.gold ?? 0}</Text>
                  <CoinIcon size={24} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button3D label="Lobiye Dön" variant="sky" icon="home" onPress={() => router.back()} testID="to-lobby" />
                <Button3D label="Tekrar Oyna" variant="gold" icon="refresh" onPress={onRematch} testID="rematch" />
              </View>
            </View>
          </View>
        </Animated.View>
      )}
      {openBox && <BoxOpenOverlay tier={openBox} onClose={() => setOpenBox(null)} />}
    </Screen>
  );
}

function PlayerChip({ name, level, color, side }: { name: string; level: number; color: string; side: 'left' | 'right' }) {
  const left = side === 'left';
  return (
    <View style={{ flexDirection: left ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: left ? 'rgba(47,140,232,0.35)' : 'rgba(224,100,60,0.35)', borderRadius: 18, paddingVertical: 3, paddingHorizontal: 6, borderWidth: 1.5, borderColor: left ? '#4FA8F0' : '#F08A5A', maxWidth: 190 }}>
      <Avatar name={name.replace('RAKİP: ', '')} color={color} size={30} />
      <View style={{ alignItems: left ? 'flex-start' : 'flex-end', flexShrink: 1 }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }} numberOfLines={1}>{name}</Text>
        <Text style={{ color: '#CFE2F5', fontWeight: '700', fontSize: 10.5 }}>Lv. {level}</Text>
      </View>
    </View>
  );
}

function BoardPlate({
  width, name, hp, max, hpTestID, combo, side, color, children,
}: { width: number; name: string; hp: number; max: number; hpTestID: string; combo: number; side: 'left' | 'right'; color: string; children?: React.ReactNode }) {
  const left = side === 'left';
  const pct = Math.max(0, hp / max);
  const hpColor = pct > 0.5 ? '#2BBF86' : pct > 0.25 ? '#F5B731' : '#E04636';
  return (
    <View style={{ width, height: 34, marginBottom: 3, borderRadius: 14, flexDirection: left ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, paddingHorizontal: 6, backgroundColor: left ? 'rgba(30,90,170,0.7)' : 'rgba(170,70,40,0.7)', borderWidth: 2, borderColor: left ? '#4FA8F0' : '#F08A5A' }}>
      <Avatar name={name} color={color} size={24} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: left ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12.5 }} numberOfLines={1}>{name}</Text>
          <Text style={{ color: '#CFE2F5', fontWeight: '900', fontSize: 10.5 }} numberOfLines={1} testID={hpTestID}>{Math.max(0, Math.round(hp))}/{max} HP</Text>
        </View>
        <View style={{ height: 7, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.45)', overflow: 'hidden', alignItems: left ? 'flex-start' : 'flex-end' }}>
          <View style={{ width: `${pct * 100}%`, height: 7, borderRadius: 4, backgroundColor: hpColor }} />
        </View>
      </View>
      {combo > 1 && (
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: '#FFD25E', fontWeight: '900', fontSize: 16, lineHeight: 16 }}>{combo}x</Text>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 7.5 }}>COMBO!</Text>
        </View>
      )}
      <View style={{ position: 'absolute', top: 31, [left ? 'left' : 'right']: 8, flexDirection: 'row', gap: 3, zIndex: 5 }}>{children}</View>
    </View>
  );
}

function ScoreBox({ label, value, lead, align = 'left', testID }: { label: string; value: number; lead: boolean; align?: 'left' | 'right'; testID?: string }) {
  return (
    <View style={{ minWidth: 74, alignItems: align === 'left' ? 'flex-start' : 'flex-end' }}>
      <Text style={{ color: '#9DB7D5', fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>{label}</Text>
      <Text style={{ color: lead ? '#FFD25E' : '#fff', fontSize: 22, fontWeight: '900', lineHeight: 25 }} testID={testID}>{value.toLocaleString('tr-TR')}</Text>
    </View>
  );
}

function Reward({ icon, text, label }: { icon: React.ReactNode; text: string; label: string }) {
  const p = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: p.inputBg, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 }}>
      {icon}
      <View>
        <T style={{ fontSize: 18, fontWeight: '900', lineHeight: 20 }}>{text}</T>
        <T muted style={{ fontSize: 10.5, fontWeight: '800' }}>{label}</T>
      </View>
    </View>
  );
}

export { SkillDot };
