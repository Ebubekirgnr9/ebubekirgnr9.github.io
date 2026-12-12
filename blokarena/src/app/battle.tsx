import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Character, type CharAnim } from '../components/character/Character';
import { BlockGame, type BlockGameHandle, type MoveInfo } from '../components/game/BlockGame';
import { FloatingText, type FloatFx } from '../components/game/Effects';
import { Button3D } from '../components/ui/Button3D';
import { Icon, TrophyIcon, CoinIcon } from '../components/ui/Icon';
import { Overlay, T, useToast } from '../components/ui/Primitives';
import { Screen } from '../components/ui/Screen';
import { Surface3D } from '../components/ui/Surface3D';
import { computeStats, getSkill, skillCooldown, type SkillId } from '../data/catalog';
import {
  MAX_ROUNDS, ROUND_SECONDS, TIE_DAMAGE, computeDamage, opponentScoreAt, roundWinner, simulateOpponentRound,
  type OpponentTimeline,
} from '../game/battle';
import { createEmptyBoard, weightsForProgress } from '../game/engine';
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
  const sceneW = 340;
  const cs = useCellSize(16, sceneW + 150);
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

  const leftX = sceneW * 0.23;
  const rightX = sceneW * 0.77;
  const charY = 166;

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

  const fastForward = () => {
    if (phaseRef.current !== 'playing') return;
    haptic('medium');
    elapsedRef.current = ROUND_SECONDS;
    endRound();
  };

  // ---- oyun olayları
  const onMove = useCallback((m: MoveInfo) => {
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

  return (
    <Screen>
      {toastNode}
      <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: sceneW, justifyContent: 'center' }}>
      {/* SAVAŞ SAHNESİ */}
      <View style={{ borderRadius: 26, overflow: 'hidden', borderBottomWidth: 6, borderColor: '#07111F', boxShadow: '0 10px 20px rgba(8,20,38,0.3)' }}>
        <LinearGradient colors={['#2F5384', '#142B47']} style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable onPress={() => setExitAsk(true)} testID="battle-exit" hitSlop={10} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="back" size={18} color="#fff" />
            </Pressable>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#9DB7D5', fontSize: 11, fontWeight: '900', letterSpacing: 1.4 }} testID="round-label">TUR {round}</Text>
              <Text style={{ color: danger ? '#FF6B5A' : '#fff', fontSize: 30, fontWeight: '900', lineHeight: 34, fontVariant: ['tabular-nums'] }} testID="timer">{mmss(remaining)}</Text>
            </View>
            <Pressable onPress={fastForward} testID="fast-forward" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 34, borderRadius: 17, backgroundColor: 'rgba(245,183,49,0.2)', borderWidth: 1.5, borderColor: '#F5B731' }}>
              <Icon name="fast" size={14} color="#F5B731" />
              <Text style={{ color: '#F5B731', fontSize: 11.5, fontWeight: '900' }}>Turu Hızlandır</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', gap: 14, marginTop: 6 }}>
            <HpBar name={profile.name} hp={myHp} max={myMaxHp} align="left" testID="hp-me">
              {flags.shield && <StatusChip icon="shield" text="Kalkan" color="#16A36E" />}
              {flags.ice && <StatusChip icon="snow" text="Buz" color="#3D8BD9" />}
              {flags.doubleLeft > 0 && <StatusChip icon="x2" text={`${flags.doubleLeft}sn`} color="#C98A0A" />}
            </HpBar>
            <HpBar name={opp.name} hp={oppHp} max={oppMaxHp} align="right" testID="hp-opp">
              {oppFlagView.shield && <StatusChip icon="shield" text="Kalkan" color="#16A36E" />}
              {oppFlagView.ice && <StatusChip icon="snow" text="Buz" color="#3D8BD9" />}
            </HpBar>
          </View>

          {/* karakterler */}
          <View style={{ height: 104, marginTop: 2 }}>
            <View style={{ position: 'absolute', left: leftX - 39 - 14, bottom: 0 }}>
              <Character equipped={inv.equipped} tint={profile.avatarColor} size={104} anim={meAnim} lungeDistance={sceneW * 0.34} />
            </View>
            <View style={{ position: 'absolute', left: rightX - 39 - 14, bottom: 0 }}>
              <Character equipped={opp.loadout.equipped} tint="#3D8BD9" size={104} flip anim={oppAnim} lungeDistance={sceneW * 0.34} />
            </View>
            <View style={{ position: 'absolute', left: 0, right: 0, top: 18, alignItems: 'center' }}>
              <View style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 2 }}>
                <Text style={{ color: '#F5B731', fontWeight: '900', fontSize: 15 }}>VS</Text>
              </View>
            </View>
          </View>

          {/* tur skoru */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
            <ScoreBox label="SEN" value={myScore} lead={lead === 1} testID="score-me" />
            <View style={{ flex: 1.2, height: 8, borderRadius: 4, backgroundColor: '#E04636', overflow: 'hidden', flexDirection: 'row' }}>
              <View style={{ flex: Math.max(1, myScore), backgroundColor: '#16A36E' }} />
              <View style={{ flex: Math.max(1, oppScore), backgroundColor: '#E04636' }} />
            </View>
            <ScoreBox label="RAKİP" value={oppScore} lead={lead === -1} align="right" testID="score-opp" />
          </View>

          {/* efekt katmanı */}
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' }}>
            <Projectile fromX={proj.from === 'left' ? leftX + 20 : rightX - 20} toX={proj.from === 'left' ? rightX - 10 : leftX + 10} y={charY} color={proj.color} runKey={proj.key} />
            <ShieldBubble x={shieldFx.side === 'left' ? leftX : rightX} y={charY} runKey={shieldFx.key} />
            {floats.map((f) => <FloatingText key={f.id} fx={f} />)}
          </View>
        </LinearGradient>
      </View>

      {/* YETENEK BUTONLARI */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 8, paddingHorizontal: 6 }}>
        {mySkills.length === 0 && <T muted style={{ fontSize: 12, fontWeight: '700' }}>Yetenek kuşanmadın — Arena › Yetenekler</T>}
        {mySkills.map((id) => {
          const def = getSkill(id);
          const lvl = myLevels[id] ?? 1;
          const left = Math.max(0, (cdEnd.current[id] ?? 0) - elapsedRef.current);
          const total = skillCooldown(id, lvl);
          const active = (id === 'ice' && flags.ice) || (id === 'shield' && flags.shield) || (id === 'double' && flags.doubleLeft > 0);
          return (
            <View key={id} style={{ alignItems: 'center', gap: 3 }}>
              <Surface3D
                testID={`skill-btn-${id}`}
                colors={[def.color, def.color]}
                edge="rgba(0,0,0,0.45)"
                radius={18}
                depth={5}
                disabled={phase !== 'playing'}
                onPress={() => useSkill(id)}
                faceStyle={{ borderWidth: active ? 3 : 0, borderColor: '#fff', borderRadius: 18 }}
              >
                <SkillButtonFace cooldownPct={left > 0 ? left / total : 0}>
                  <Icon name={def.icon as never} size={28} color="#fff" />
                  {left > 0 && <Text style={{ position: 'absolute', color: '#fff', fontWeight: '900', fontSize: 17 }}>{Math.ceil(left)}</Text>}
                </SkillButtonFace>
              </Surface3D>
              <T style={{ fontSize: 11, fontWeight: '800' }}>{def.name} <T muted style={{ fontSize: 10 }}>sv.{lvl}</T></T>
            </View>
          );
        })}
      </View>

      </View>
      {/* TAHTA */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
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

      </View>

      {/* Banner / saldırı yazısı */}
      {banner && (
        <Animated.View key={banner.key} entering={ZoomIn.duration(260)} exiting={FadeOut.duration(180)} style={{ position: 'absolute', top: 110, left: 0, width: sceneW, alignItems: 'center', zIndex: 90, pointerEvents: 'none' }}>
          <View style={{ backgroundColor: banner.color, paddingHorizontal: 22, paddingVertical: 8, borderRadius: 20, borderBottomWidth: 5, borderColor: 'rgba(0,0,0,0.3)', alignItems: 'center', boxShadow: '0 12px 24px rgba(0,0,0,0.35)' }} testID="banner">
            <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: 1 }}>{banner.title}</Text>
            {!!banner.sub && <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '800' }}>{banner.sub}</Text>}
          </View>
        </Animated.View>
      )}
      {attackLabel && (
        <Animated.View key={attackLabel.key} entering={ZoomIn.duration(200)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', top: 100, left: 0, width: sceneW, alignItems: 'center', zIndex: 90, pointerEvents: 'none' }}>
          <Text style={{ color: attackLabel.color, fontSize: 36, fontWeight: '900', letterSpacing: 1.5, textShadowColor: 'rgba(8,20,38,0.8)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 }} testID="attack-label">{attackLabel.text}</Text>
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

      {/* Zafer / Yenilgi */}
      <Overlay visible={!!result} dismissable={false}>
        {result && (
          <Animated.View entering={FadeIn.duration(300)} style={{ backgroundColor: p.card, borderRadius: 30, padding: 22, gap: 10, alignItems: 'center', borderBottomWidth: 7, borderColor: result.won ? '#16A36E' : '#E04636' }} testID="match-result">
            <Text style={{ fontSize: 40, fontWeight: '900', color: result.won ? '#16A36E' : '#E04636', letterSpacing: 1 }}>{result.won ? 'ZAFER!' : 'YENİLGİ'}</Text>
            <T muted style={{ fontWeight: '700' }}>{result.won ? `${opp.name} yenildi · ${round} tur` : `${opp.name} bu sefer önde · ${round} tur`}</T>
            <View style={{ flexDirection: 'row', gap: 10, marginVertical: 4 }}>
              <Reward icon={<TrophyIcon size={26} />} text={`${(result.settlement?.trophiesDelta ?? 0) >= 0 ? '+' : ''}${result.settlement?.trophiesDelta ?? 0}`} label="Kupa" />
              <Reward icon={<CoinIcon size={26} />} text={`+${result.settlement?.gold ?? 0}`} label="Altın" />
            </View>
            {result.settlement?.boxTier && (
              <View style={{ alignItems: 'center', gap: 4 }}>
                <T style={{ fontWeight: '900' }}>Ödül Kutusu Kazandın!</T>
                <Chest tier={result.settlement.boxTier} size={96} />
                <Button3D label="Kutuyu Aç" variant="gold" size="sm" icon="star" onPress={() => setOpenBox(result.settlement!.boxTier)} testID="result-open-box" />
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 4 }}>
              <Button3D label="Tekrar Oyna" variant="coral" style={{ flex: 1 }} onPress={onRematch} testID="rematch" />
              <Button3D label="Lobiye Dön" variant="sky" style={{ flex: 1 }} onPress={() => router.back()} testID="to-lobby" />
            </View>
          </Animated.View>
        )}
      </Overlay>
      {openBox && <BoxOpenOverlay tier={openBox} onClose={() => setOpenBox(null)} />}
    </Screen>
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
