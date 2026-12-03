import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Award, Crosshair, Flame, Gift, RotateCcw, Target, Trophy, Wind } from 'lucide-react';
import { AMMO_MAP, AMMO_UPGRADES } from '../data/souvenirs';
import { AmmoUpgradeId, FortSite, SkyTheme } from '../types/game';
import { sound } from '../utils/sound';

interface CannonShootingModalProps {
  fort: FortSite;
  currentPoints: number;
  fortBestScore: number;
  unlockedAmmo: AmmoUpgradeId[];
  equippedAmmo: AmmoUpgradeId;
  onUnlockAmmo: (ammoId: AmmoUpgradeId) => void;
  onEquipAmmo: (ammoId: AmmoUpgradeId) => void;
  onMatchComplete: (result: {
    fortId: string;
    pointsEarned: number;
    shotsFired: number;
    targetsHit: number;
    maxCombo: number;
  }) => void;
  onOpenSouvenirShop: () => void;
  onClose: () => void;
}

type TargetKind = 'barge' | 'frigate' | 'buoy' | 'patrol' | 'flagship';

interface SeaTarget {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  vx: number;
  depth: number; // 0 (horizon) to 1 (near shore)
  width: number;
  height: number;
  basePoints: number;
  bobPhase: number;
  label: string;
  alive: boolean;
}

interface Cannonball {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  duration: number;
  blastRadius: number;
  scoreMultiplier: number;
  isHeavy: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

const MATCH_DURATION_SEC = 60;

const SKY_PALETTES: Record<
  SkyTheme,
  { skyTop: string; skyMid: string; skyLow: string; seaTop: string; seaBot: string; sunColor: string }
> = {
  harbor_day: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyLow: '#e0f2fe',
    seaTop: '#0284c7',
    seaBot: '#0369a1',
    sunColor: '#fef08a',
  },
  sunset: {
    skyTop: '#0ea5e9',
    skyMid: '#7dd3fc',
    skyLow: '#fef3c7',
    seaTop: '#0284c7',
    seaBot: '#0c4a6e',
    sunColor: '#fde047',
  },
  dawn: {
    skyTop: '#2563eb',
    skyMid: '#60a5fa',
    skyLow: '#fef9c3',
    seaTop: '#0ea5e9',
    seaBot: '#0369a1',
    sunColor: '#fef3c7',
  },
  storm: {
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyLow: '#cbd5e1',
    seaTop: '#0284c7',
    seaBot: '#0c4a6e',
    sunColor: '#f8fafc',
  },
  dusk: {
    skyTop: '#0284c7',
    skyMid: '#60a5fa',
    skyLow: '#fde68a',
    seaTop: '#0369a1',
    seaBot: '#075985',
    sunColor: '#fef08a',
  },
};

export const CannonShootingModal: React.FC<CannonShootingModalProps> = ({
  fort,
  currentPoints,
  fortBestScore,
  unlockedAmmo,
  equippedAmmo,
  onUnlockAmmo,
  onEquipAmmo,
  onMatchComplete,
  onOpenSouvenirShop,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(MATCH_DURATION_SEC);
  const [matchScore, setMatchScore] = useState<number>(0);
  const [shotsFired, setShotsFired] = useState<number>(0);
  const [targetsHit, setTargetsHit] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [reloadProgress, setReloadProgress] = useState<number>(1);
  const [lastCallout, setLastCallout] = useState<string>('移動準星瞄準海上移動目標，點擊開砲！');

  const ammoDef = AMMO_MAP[equippedAmmo];

  // Mutable refs for 60fps canvas simulation
  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'finished',
    timeLeft: MATCH_DURATION_SEC,
    score: 0,
    shots: 0,
    hits: 0,
    combo: 0,
    maxCombo: 0,
    mouseX: 500,
    mouseY: 280,
    lastFireTime: 0,
    recoil: 0,
    muzzleFlash: 0,
    screenShake: 0,
    nextId: 1,
    spawnTimer: 0,
    wind: fort.windStrength,
    targets: [] as SeaTarget[],
    balls: [] as Cannonball[],
    particles: [] as Particle[],
    texts: [] as FloatingText[],
    ripples: [] as WaterRipple[],
    completedReported: false,
  });

  const ammoRef = useRef(ammoDef);
  ammoRef.current = ammoDef;

  const spawnTarget = (width: number, height: number, initialRandomX = false) => {
    const s = stateRef.current;
    const horizonY = height * 0.37;
    const shoreY = height * 0.77;
    const r = Math.random();

    let kind: TargetKind = 'barge';
    let depth = 0.25 + Math.random() * 0.68;
    let basePoints = 25;
    let speed = 55;
    let baseW = 72;
    let baseH = 30;
    let label = '木造靶船';

    if (r > 0.91) {
      kind = 'flagship';
      depth = 0.16 + Math.random() * 0.26;
      basePoints = 150;
      speed = 112;
      baseW = 92;
      baseH = 42;
      label = '👑 黃金旗艦';
    } else if (r > 0.74) {
      kind = 'patrol';
      depth = 0.35 + Math.random() * 0.5;
      basePoints = 80;
      speed = 135;
      baseW = 62;
      baseH = 22;
      label = '高速靶艇';
    } else if (r > 0.55) {
      kind = 'buoy';
      depth = 0.32 + Math.random() * 0.55;
      basePoints = 60;
      speed = 38;
      baseW = 36;
      baseH = 36;
      label = '標靶浮筒';
    } else if (r > 0.28) {
      kind = 'frigate';
      depth = 0.18 + Math.random() * 0.45;
      basePoints = 45;
      speed = 76;
      baseW = 84;
      baseH = 44;
      label = '雙桅靶艦';
    }

    const scale = 0.58 + depth * 0.62;
    const dir = Math.random() > 0.5 ? 1 : -1;
    const y = horizonY + depth * (shoreY - horizonY);
    const x = initialRandomX ? 80 + Math.random() * Math.max(200, width - 160) : dir === 1 ? -90 : width + 90;

    s.targets.push({
      id: s.nextId++,
      kind,
      x,
      y,
      vx: dir * speed * (0.85 + Math.random() * 0.35),
      depth,
      width: baseW * scale,
      height: baseH * scale,
      basePoints,
      bobPhase: Math.random() * Math.PI * 2,
      label,
      alive: true,
    });
  };

  const startMatch = () => {
    sound.playClick();
    const canvas = canvasRef.current;
    const w = canvas ? canvas.width : 960;
    const h = canvas ? canvas.height : 560;
    const s = stateRef.current;
    s.phase = 'playing';
    s.timeLeft = MATCH_DURATION_SEC;
    s.score = 0;
    s.shots = 0;
    s.hits = 0;
    s.combo = 0;
    s.maxCombo = 0;
    s.balls = [];
    s.particles = [];
    s.texts = [];
    s.ripples = [];
    s.targets = [];
    s.completedReported = false;
    s.lastFireTime = 0;
    for (let i = 0; i < 6; i++) {
      spawnTarget(w, h, true);
    }
    setPhase('playing');
    setTimeLeft(MATCH_DURATION_SEC);
    setMatchScore(0);
    setShotsFired(0);
    setTargetsHit(0);
    setCombo(0);
    setMaxCombo(0);
    setReloadProgress(1);
    setLastCallout(`🔥 ${fort.cannonName} 就位！預判船隻移動提前量開火！`);
  };

  const fireCannon = (clientX?: number, clientY?: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = stateRef.current;
    if (s.phase !== 'playing') return;

    const now = performance.now();
    const ammo = ammoRef.current;
    if (now - s.lastFireTime < ammo.reloadMs) return;

    const rect = canvas.getBoundingClientRect();
    let aimX = s.mouseX;
    let aimY = s.mouseY;
    if (clientX !== undefined && clientY !== undefined) {
      aimX = ((clientX - rect.left) / rect.width) * canvas.width;
      aimY = ((clientY - rect.top) / rect.height) * canvas.height;
      s.mouseX = aimX;
      s.mouseY = aimY;
    }

    const horizonY = canvas.height * 0.35;
    const maxWaterY = canvas.height * 0.80;
    const clampedY = Math.max(horizonY, Math.min(maxWaterY, aimY));

    s.lastFireTime = now;
    s.shots += 1;
    s.recoil = 1.0;
    s.muzzleFlash = 1.0;
    s.screenShake = ammo.id === 'armstrong_heavy' || ammo.id === 'he_shell' ? 9 : 5;
    setShotsFired(s.shots);

    sound.playCannonFire(ammo.id === 'armstrong_heavy' || ammo.id === 'he_shell');

    const cannonX = canvas.width * 0.5;
    const cannonY = canvas.height * 0.89;
    // Slightly affected by sea wind!
    const windOffset = s.wind * 11 * (1 - (clampedY - horizonY) / (maxWaterY - horizonY));
    const impactX = Math.max(24, Math.min(canvas.width - 24, aimX + windOffset));

    const distRatio = 1 - (clampedY - horizonY) / (maxWaterY - horizonY);
    const flightDuration = 0.42 + distRatio * 0.34; // realistic lead time!

    s.balls.push({
      id: s.nextId++,
      startX: cannonX,
      startY: cannonY - 34,
      targetX: impactX,
      targetY: clampedY,
      elapsed: 0,
      duration: flightDuration,
      blastRadius: ammo.blastRadius,
      scoreMultiplier: ammo.scoreMultiplier * fort.scoreBonusMultiplier,
      isHeavy: ammo.id === 'armstrong_heavy' || ammo.id === 'he_shell',
    });

    // Cannon muzzle smoke particles
    for (let i = 0; i < 16; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      const spd = 40 + Math.random() * 140;
      s.particles.push({
        x: cannonX + (aimX - cannonX) * 0.08,
        y: cannonY - 40,
        vx: Math.cos(ang) * spd + s.wind * 18,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        size: 6 + Math.random() * 14,
        color: i < 5 ? '#fde047' : 'rgba(226,232,240,0.7)',
        gravity: -25,
      });
    }
  };

  // Keyboard spacebar firing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && stateRef.current.phase === 'playing') {
        e.preventDefault();
        fireCannon();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main 60fps Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = SKY_PALETTES[fort.skyTheme] || SKY_PALETTES.harbor_day;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = Math.max(640, parent.clientWidth);
      canvas.height = Math.max(420, parent.clientHeight);
    };
    resize();
    window.addEventListener('resize', resize);

    // Seed decorative ships during ready screen
    if (stateRef.current.targets.length === 0) {
      for (let i = 0; i < 5; i++) {
        spawnTarget(canvas.width, canvas.height, true);
      }
    }

    let rafId = 0;
    let lastTs = performance.now();
    let uiTimerAcc = 0;

    const drawTarget = (t: SeaTarget, nowSec: number) => {
      const bob = Math.sin(nowSec * 3.2 + t.bobPhase) * 3.2;
      const cx = t.x;
      const cy = t.y + bob;
      const dir = t.vx >= 0 ? 1 : -1;

      ctx.save();
      ctx.translate(cx, cy);

      // Wake trail on water
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-dir * t.width * 0.45, t.height * 0.28);
      ctx.lineTo(-dir * (t.width * 0.95 + Math.sin(nowSec * 8) * 6), t.height * 0.34);
      ctx.stroke();

      ctx.scale(dir, 1);

      if (t.kind === 'buoy') {
        // Floating red/white striped bullseye buoy
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, t.width * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, t.width * 0.27, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, t.width * 0.13, 0, Math.PI * 2);
        ctx.fill();
        // Top flag
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -t.width * 0.42);
        ctx.lineTo(0, -t.width * 0.85);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(0, -t.width * 0.85);
        ctx.lineTo(14, -t.width * 0.72);
        ctx.lineTo(0, -t.width * 0.58);
        ctx.fill();
      } else if (t.kind === 'patrol') {
        // Sleek grey/teal fast naval target boat
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(-t.width * 0.5, 4);
        ctx.lineTo(t.width * 0.55, 2);
        ctx.lineTo(t.width * 0.38, t.height * 0.45);
        ctx.lineTo(-t.width * 0.45, t.height * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-t.width * 0.2, -t.height * 0.35, t.width * 0.34, t.height * 0.42);
        // Red target disc on deck
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(t.width * 0.22, -2, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (t.kind === 'flagship') {
        // Golden Flagship target!
        const grad = ctx.createLinearGradient(-t.width * 0.5, -t.height * 0.5, t.width * 0.5, t.height * 0.5);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.5, '#f59e0b');
        grad.addColorStop(1, '#b45309');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-t.width * 0.52, 0);
        ctx.lineTo(t.width * 0.54, -3);
        ctx.lineTo(t.width * 0.42, t.height * 0.45);
        ctx.lineTo(-t.width * 0.44, t.height * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Twin golden masts & crimson pennant
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-t.width * 0.22, -t.height * 0.62, 4, t.height * 0.65);
        ctx.fillRect(t.width * 0.14, -t.height * 0.72, 4, t.height * 0.75);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(t.width * 0.18, -t.height * 0.72);
        ctx.lineTo(t.width * 0.48, -t.height * 0.58);
        ctx.lineTo(t.width * 0.18, -t.height * 0.44);
        ctx.fill();
      } else if (t.kind === 'frigate') {
        // Historic Sino-French era wooden frigate target
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.moveTo(-t.width * 0.48, 2);
        ctx.lineTo(t.width * 0.5, 0);
        ctx.lineTo(t.width * 0.38, t.height * 0.44);
        ctx.lineTo(-t.width * 0.4, t.height * 0.44);
        ctx.closePath();
        ctx.fill();
        // Two white sails with bullseye mark
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-t.width * 0.26, -t.height * 0.58, t.width * 0.2, t.height * 0.52);
        ctx.fillRect(t.width * 0.06, -t.height * 0.66, t.width * 0.22, t.height * 0.58);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(t.width * 0.17, -t.height * 0.36, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Standard wooden target barge with huge red-white target board
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.moveTo(-t.width * 0.5, 4);
        ctx.lineTo(t.width * 0.5, 4);
        ctx.lineTo(t.width * 0.38, t.height * 0.48);
        ctx.lineTo(-t.width * 0.38, t.height * 0.48);
        ctx.closePath();
        ctx.fill();
        // Bullseye sign on barge
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -t.height * 0.28, t.height * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, -t.height * 0.28, t.height * 0.29, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -t.height * 0.28, t.height * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Tiny point badge above target
      ctx.save();
      ctx.font = 'bold 11px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = t.kind === 'flagship' ? '#fde047' : 'rgba(255,255,255,0.88)';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      ctx.fillText(`+${t.basePoints}`, cx, cy - t.height * 0.72 - 4);
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const nowSec = now / 1000;
      const s = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const horizonY = h * 0.35;

      // Update countdown & reload
      if (s.phase === 'playing') {
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        uiTimerAcc += dt;
        if (uiTimerAcc >= 0.1) {
          uiTimerAcc = 0;
          setTimeLeft(Math.ceil(s.timeLeft));
          const reloadRatio = Math.min(1, (now - s.lastFireTime) / ammoRef.current.reloadMs);
          setReloadProgress(reloadRatio);
        }
        if (s.timeLeft <= 0 && !s.completedReported) {
          s.phase = 'finished';
          s.completedReported = true;
          setPhase('finished');
          setTimeLeft(0);
          sound.playMissionComplete();
          onMatchComplete({
            fortId: fort.id,
            pointsEarned: s.score,
            shotsFired: s.shots,
            targetsHit: s.hits,
            maxCombo: s.maxCombo,
          });
        }
      }

      // Spawn targets continuously
      s.spawnTimer += dt;
      const maxTargets = s.phase === 'playing' ? 7 : 5;
      if (s.spawnTimer >= 1.15 && s.targets.length < maxTargets) {
        s.spawnTimer = 0;
        spawnTarget(w, h, false);
      }

      // Update targets
      s.targets.forEach((t) => {
        t.x += t.vx * dt;
      });
      s.targets = s.targets.filter((t) => t.alive && t.x > -150 && t.x < w + 150);

      // Update cannonballs
      const remainingBalls: Cannonball[] = [];
      for (const b of s.balls) {
        b.elapsed += dt;
        if (b.elapsed >= b.duration) {
          // Impact on ocean surface!
          let hitAny = false;
          let hitScoreSum = 0;
          let isBullseye = false;

          for (const t of s.targets) {
            if (!t.alive) continue;
            const dx = b.targetX - t.x;
            const dy = b.targetY - t.y;
            const dist = Math.hypot(dx, dy);
            const hitThreshold = b.blastRadius + Math.max(t.width, t.height) * 0.42;

            if (dist <= hitThreshold) {
              t.alive = false;
              hitAny = true;
              const crit = dist <= Math.max(16, t.width * 0.28);
              if (crit) isBullseye = true;
              s.combo += 1;
              if (s.combo > s.maxCombo) s.maxCombo = s.combo;
              const comboMult = Math.min(3.0, 1 + (s.combo - 1) * 0.25);
              const pts = Math.round(t.basePoints * b.scoreMultiplier * comboMult * (crit ? 1.3 : 1));
              hitScoreSum += pts;
              s.hits += 1;

              // Fiery explosion particles
              for (let i = 0; i < 24; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 45 + Math.random() * 170;
                s.particles.push({
                  x: t.x,
                  y: t.y,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd - 65,
                  life: 0,
                  maxLife: 0.55 + Math.random() * 0.45,
                  size: 4 + Math.random() * 9,
                  color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f97316' : '#ef4444',
                  gravity: 220,
                });
              }

              s.texts.push({
                x: t.x,
                y: t.y - 16,
                text: `+${pts} 分!`,
                subText: crit
                  ? `🎯 正中紅心${s.combo > 1 ? `・${s.combo} 連擊` : ''}`
                  : s.combo > 1
                  ? `🔥 ${s.combo} 連擊 (${comboMult.toFixed(2)}x)`
                  : t.label,
                color: t.kind === 'flagship' ? '#fde047' : crit ? '#fb923c' : '#4ade80',
                life: 0,
                maxLife: 1.25,
              });
            }
          }

          if (hitAny) {
            s.score += hitScoreSum;
            s.screenShake = Math.max(s.screenShake, isBullseye ? 11 : 7);
            sound.playTargetHit(isBullseye);
            setMatchScore(s.score);
            setTargetsHit(s.hits);
            setCombo(s.combo);
            setMaxCombo(s.maxCombo);
            setLastCallout(
              isBullseye
                ? `🎯 正中紅心！獲得 +${hitScoreSum} 積分（連擊 x${s.combo}）`
                : `💥 命中海上目標！獲得 +${hitScoreSum} 積分（連擊 x${s.combo}）`
            );
            s.ripples.push({
              x: b.targetX,
              y: b.targetY,
              radius: 10,
              maxRadius: b.blastRadius * 1.4,
              life: 0,
              maxLife: 0.65,
              color: '#fb923c',
            });
          } else {
            // Missed -> reset combo, water geyser splash!
            s.combo = 0;
            setCombo(0);
            sound.playWaterSplash();
            setLastCallout('💦 落海濺起水花！試著往目標行進方向多抓一點提前量！');
            s.ripples.push({
              x: b.targetX,
              y: b.targetY,
              radius: 6,
              maxRadius: b.blastRadius * 0.95,
              life: 0,
              maxLife: 0.75,
              color: '#e0f2fe',
            });
            for (let i = 0; i < 16; i++) {
              s.particles.push({
                x: b.targetX + (Math.random() - 0.5) * 16,
                y: b.targetY,
                vx: (Math.random() - 0.5) * 85,
                vy: -(80 + Math.random() * 140),
                life: 0,
                maxLife: 0.45 + Math.random() * 0.35,
                size: 3 + Math.random() * 6,
                color: i % 2 === 0 ? '#ffffff' : '#bae6fd',
                gravity: 340,
              });
            }
          }
        } else {
          remainingBalls.push(b);
        }
      }
      s.balls = remainingBalls;

      // Update particles, ripples, floating texts, recoil
      s.recoil = Math.max(0, s.recoil - dt * 3.8);
      s.muzzleFlash = Math.max(0, s.muzzleFlash - dt * 8.5);
      s.screenShake = Math.max(0, s.screenShake - dt * 28);

      s.particles = s.particles.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        return p.life < p.maxLife;
      });
      s.ripples = s.ripples.filter((r) => {
        r.life += dt;
        r.radius = r.maxRadius * (r.life / r.maxLife);
        return r.life < r.maxLife;
      });
      s.texts = s.texts.filter((ft) => {
        ft.life += dt;
        ft.y -= 32 * dt;
        return ft.life < ft.maxLife;
      });

      // ================= RENDER SCENE =================
      ctx.save();
      if (s.screenShake > 0.3) {
        ctx.translate((Math.random() - 0.5) * s.screenShake, (Math.random() - 0.5) * s.screenShake);
      }

      // 1. Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(0.65, palette.skyMid);
      skyGrad.addColorStop(1, palette.skyLow);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Sun glow
      ctx.fillStyle = palette.sunColor;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(w * 0.78, horizonY * 0.45, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(w * 0.78, horizonY * 0.45, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Iconic Keelung Islet (基隆嶼) silhouette on the horizon!
      ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.beginPath();
      ctx.moveTo(w * 0.43, horizonY);
      ctx.lineTo(w * 0.47, horizonY - 26);
      ctx.lineTo(w * 0.515, horizonY - 34);
      ctx.lineTo(w * 0.56, horizonY - 14);
      ctx.lineTo(w * 0.585, horizonY);
      ctx.closePath();
      ctx.fill();

      // Distant headland ridges left & right
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(0, horizonY - 34);
      ctx.lineTo(w * 0.14, horizonY - 18);
      ctx.lineTo(w * 0.26, horizonY);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w * 0.78, horizonY);
      ctx.lineTo(w * 0.90, horizonY - 22);
      ctx.lineTo(w, horizonY - 38);
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();

      // 2. Ocean Gradient + Animated Waves
      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      seaGrad.addColorStop(0, palette.seaTop);
      seaGrad.addColorStop(1, palette.seaBot);
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Shimmering ocean waves
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 10; row++) {
        const wy = horizonY + 12 + row * ((h * 0.48) / 10);
        const waveAmp = 2 + row * 0.35;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 28) {
          const offset = Math.sin(x * 0.02 + nowSec * (1.2 + row * 0.15) + row) * waveAmp;
          if (x === 0) ctx.moveTo(x, wy + offset);
          else ctx.lineTo(x, wy + offset);
        }
        ctx.stroke();
      }

      // 3. Water Ripples
      s.ripples.forEach((rp) => {
        const alpha = 1 - rp.life / rp.maxLife;
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.38, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // 4. Sea Targets (sorted far to near)
      [...s.targets].sort((a, b) => a.depth - b.depth).forEach((t) => drawTarget(t, nowSec));

      // 5. Flying Cannonballs (parabolic arc + shadow on sea)
      s.balls.forEach((b) => {
        const u = Math.min(1, b.elapsed / b.duration);
        const bx = b.startX + (b.targetX - b.startX) * u;
        const linearY = b.startY + (b.targetY - b.startY) * u;
        const arcHeight = Math.sin(u * Math.PI) * (135 + (1 - b.targetY / h) * 80);
        const by = linearY - arcHeight;
        const ballRadius = Math.max(4, (b.isHeavy ? 14 : 10) * (1 - u * 0.58));

        // Target splash indicator ring
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(b.targetX, b.targetY, 18 * (1 - u * 0.4), 7 * (1 - u * 0.4), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing shell
        ctx.fillStyle = b.isHeavy ? '#f97316' : '#1e293b';
        ctx.beginPath();
        ctx.arc(bx, by, ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.isHeavy ? '#fef08a' : '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // 6. Explosion & Splash Particles
      s.particles.forEach((p) => {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // 7. Fortress Stone Parapet Wall & Swiveling Coastal Cannon
      const wallTop = h * 0.82;
      const wallGrad = ctx.createLinearGradient(0, wallTop, 0, h);
      wallGrad.addColorStop(0, '#475569');
      wallGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, wallTop, w, h - wallTop);

      // Stone battlement blocks
      ctx.fillStyle = '#334155';
      const blockW = 92;
      for (let bx = 0; bx < w; bx += blockW) {
        if (Math.abs(bx + blockW / 2 - w / 2) > 95) {
          ctx.fillRect(bx + 6, wallTop - 18, blockW - 14, 22);
        }
      }
      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, wallTop);
      ctx.lineTo(w, wallTop);
      ctx.stroke();

      // Swiveling Heavy Coastal Cannon at center
      const cannonX = w * 0.5;
      const cannonY = h * 0.90;
      const angle = Math.atan2(s.mouseY - cannonY, s.mouseX - cannonX);
      const clampedAngle = Math.max(-Math.PI + 0.32, Math.min(-0.32, angle));

      ctx.save();
      ctx.translate(cannonX, cannonY);

      // Iron turntable ring
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(0, 8, 66, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Rotating barrel
      ctx.rotate(clampedAngle + Math.PI / 2);
      const recoilOffset = s.recoil * 18;
      const barrelGrad = ctx.createLinearGradient(-22, 0, 22, 0);
      barrelGrad.addColorStop(0, '#1f2937');
      barrelGrad.addColorStop(0.5, '#64748b');
      barrelGrad.addColorStop(1, '#111827');
      ctx.fillStyle = barrelGrad;
      ctx.beginPath();
      ctx.moveTo(-22, 16 + recoilOffset);
      ctx.lineTo(-14, -76 + recoilOffset);
      ctx.lineTo(14, -76 + recoilOffset);
      ctx.lineTo(22, 16 + recoilOffset);
      ctx.closePath();
      ctx.fill();

      // Brass reinforcing bands
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-16, -68 + recoilOffset, 32, 6);
      ctx.fillRect(-19, -24 + recoilOffset, 38, 7);

      // Muzzle flash
      if (s.muzzleFlash > 0.05) {
        ctx.fillStyle = `rgba(253, 224, 71, ${s.muzzleFlash})`;
        ctx.beginPath();
        ctx.arc(0, -86 + recoilOffset, 28 * s.muzzleFlash, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 8. Floating Score Callouts
      s.texts.forEach((ft) => {
        const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 6;
        ctx.font = '900 22px "Noto Sans TC", sans-serif';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        if (ft.subText) {
          ctx.font = '700 12px "Noto Sans TC", sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(ft.subText, ft.x, ft.y + 17);
        }
        ctx.restore();
      });

      // 9. Artillery Crosshair Reticle (when playing)
      if (s.phase === 'playing') {
        const rx = s.mouseX;
        const ry = Math.max(horizonY, Math.min(h * 0.80, s.mouseY));
        const ready = now - s.lastFireTime >= ammoRef.current.reloadMs;
        const ringColor = ready ? '#fde047' : '#94a3b8';

        ctx.save();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, 24, 0, Math.PI * 2);
        ctx.stroke();

        // Blast radius preview ring
        ctx.strokeStyle = ready ? 'rgba(251, 146, 60, 0.32)' : 'rgba(148,163,184,0.18)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(rx, ry, ammoRef.current.blastRadius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Crosshair ticks
        ctx.strokeStyle = ringColor;
        ctx.beginPath();
        ctx.moveTo(rx - 32, ry);
        ctx.lineTo(rx - 12, ry);
        ctx.moveTo(rx + 12, ry);
        ctx.lineTo(rx + 32, ry);
        ctx.moveTo(rx, ry - 32);
        ctx.lineTo(rx, ry - 12);
        ctx.moveTo(rx, ry + 12);
        ctx.lineTo(rx, ry + 32);
        ctx.stroke();

        ctx.fillStyle = ready ? '#ef4444' : '#cbd5e1';
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [fort]);

  const accuracy = shotsFired > 0 ? Math.round((targetsHit / shotsFired) * 100) : 0;
  const rankBadge =
    matchScore >= 900
      ? { grade: 'S', title: '基隆要塞神砲手', color: '#fde047' }
      : matchScore >= 550
      ? { grade: 'A', title: '海防王牌砲長', color: '#38bdf8' }
      : matchScore >= 280
      ? { grade: 'B', title: '精銳海岸砲手', color: '#4ade80' }
      : { grade: 'C', title: '要塞見習砲兵', color: '#cbd5e1' };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2300,
        background: '#050a14',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Top Competition HUD */}
      <div
        style={{
          padding: '10px 16px',
          background: 'rgba(9, 14, 24, 0.94)',
          borderBottom: '1px solid rgba(245, 158, 11, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '7px 12px',
              borderRadius: 999,
              background: 'rgba(148,163,184,0.16)',
              color: '#e2e8f0',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <ArrowLeft size={14} /> 返回地圖
          </button>
          <div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Target size={16} color="#f59e0b" />
              <span>{fort.name}・砲台射擊比賽</span>
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: 'rgba(245, 158, 11, 0.2)',
                  color: '#fde68a',
                }}
              >
                積分倍率 {fort.scoreBonusMultiplier}x
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>
              {fort.cannonName}｜{fort.seaViewLabel}
            </div>
          </div>
        </div>

        {/* Live Match Telemetry */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div
            style={{
              padding: '6px 12px',
              borderRadius: 12,
              background: timeLeft <= 10 && phase === 'playing' ? 'rgba(220, 38, 38, 0.35)' : 'rgba(30, 41, 59, 0.85)',
              border: `1.5px solid ${timeLeft <= 10 && phase === 'playing' ? '#ef4444' : 'rgba(148,163,184,0.3)'}`,
              fontFamily: 'var(--font-mono)',
              fontSize: 14,
              fontWeight: 900,
              color: timeLeft <= 10 && phase === 'playing' ? '#fca5a5' : '#fff',
            }}
          >
            ⏱️ {timeLeft}s
          </div>

          <div
            style={{
              padding: '6px 12px',
              borderRadius: 12,
              background: 'rgba(245, 158, 11, 0.18)',
              border: '1.5px solid #f59e0b',
              fontFamily: 'var(--font-mono)',
              fontSize: 14,
              fontWeight: 900,
              color: '#fde047',
            }}
          >
            🏆 本局 +{matchScore} 分
          </div>

          {combo > 1 && (
            <div
              style={{
                padding: '6px 11px',
                borderRadius: 999,
                background: 'linear-gradient(135deg, #ea580c, #dc2626)',
                fontSize: 12,
                fontWeight: 900,
                color: '#fff',
              }}
            >
              🔥 {combo} 連擊!
            </div>
          )}

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 11px',
              borderRadius: 12,
              background: 'rgba(14, 165, 233, 0.16)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              fontSize: 12,
              fontWeight: 700,
              color: '#bae6fd',
            }}
          >
            <Wind size={14} />
            <span>
              海風：{fort.windStrength > 0 ? `向東 → ${Math.abs(fort.windStrength).toFixed(1)}` : `← 向西 ${Math.abs(fort.windStrength).toFixed(1)}`}
            </span>
          </div>

          <button
            onClick={() => {
              sound.playClick();
              onOpenSouvenirShop();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 13px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #ec4899, #f97316)',
              color: '#fff',
              fontSize: 12,
              fontWeight: 900,
              boxShadow: '0 4px 14px rgba(236, 72, 153, 0.35)',
            }}
          >
            <Gift size={14} />
            <span>可用積分：{currentPoints}（換伴手禮券）</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Ocean Canvas */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', cursor: phase === 'playing' ? 'none' : 'default' }}>
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            stateRef.current.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
            stateRef.current.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
          }}
          onMouseDown={(e) => {
            if (e.button === 0) fireCannon(e.clientX, e.clientY);
          }}
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (touch) fireCannon(touch.clientX, touch.clientY);
          }}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />

        {/* Bottom Live Callout + Reload Bar during Play */}
        {phase === 'playing' && (
          <div
            style={{
              position: 'absolute',
              bottom: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              pointerEvents: 'none',
              width: 'min(540px, 92vw)',
            }}
          >
            <div
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                color: '#fef3c7',
                fontSize: 12,
                fontWeight: 800,
                textAlign: 'center',
              }}
            >
              {lastCallout}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '5px 14px',
                borderRadius: 999,
                background: 'rgba(9, 14, 24, 0.88)',
                border: '1px solid rgba(148,163,184,0.28)',
                fontSize: 11,
                fontWeight: 800,
                color: '#cbd5e1',
              }}
            >
              <span>
                砲彈：{ammoDef.icon} {ammoDef.name}
              </span>
              <div style={{ width: 96, height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.round(reloadProgress * 100)}%`,
                    height: '100%',
                    background: reloadProgress >= 1 ? '#4ade80' : '#f59e0b',
                    transition: 'width 0.08s linear',
                  }}
                />
              </div>
              <span style={{ color: reloadProgress >= 1 ? '#4ade80' : '#fbbf24' }}>
                {reloadProgress >= 1 ? '已裝填・點擊開砲' : '裝填中...'}
              </span>
            </div>
          </div>
        )}

        {/* READY OVERLAY */}
        {phase === 'ready' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.36)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              overflowY: 'auto',
            }}
          >
            <div
              className="panel-card"
              style={{
                width: 'min(740px, 100%)',
                padding: 24,
                border: '2px solid rgba(245, 158, 11, 0.55)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#fbbf24', fontSize: 12, fontWeight: 900 }}>
                  <Crosshair size={15} /> {fort.heritageStatus}・海防實彈射擊競賽
                </div>
                {fortBestScore > 0 && (
                  <span style={{ fontSize: 12, color: '#86efac', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                    本砲台最高紀錄：{fortBestScore} 分
                  </span>
                )}
              </div>

              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 25, fontWeight: 900, marginBottom: 6 }}>
                {fort.name} — {fort.cannonName}
              </h2>
              <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, marginBottom: 14 }}>
                {fort.cannonEraDesc} 限時 <strong>60 秒</strong>，滑鼠移動瞄準海上移動目標，<strong>左鍵點擊或空白鍵開砲</strong>！砲彈飛行需半秒左右，請預判船隻速度抓準提前量，連續命中可觸發最高 <strong>3.0x 連擊加分</strong>，所獲積分可直接兌換<strong>基隆十大伴手禮實體門市折扣券</strong>！
              </p>

              {/* Target Point Guide */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                {[
                  { icon: '🎯', name: '木造靶船', pts: '+25 分', desc: '慢速穩健' },
                  { icon: '⛵', name: '雙桅靶艦', pts: '+45 分', desc: '中速航行' },
                  { icon: '🔴', name: '標靶浮筒', pts: '+60 分', desc: '小巧考驗準度' },
                  { icon: '🛥️', name: '高速靶艇', pts: '+80 分', desc: '需大提前量' },
                  { icon: '👑', name: '黃金旗艦', pts: '+150 分', desc: '稀有特獎！' },
                ].map((item) => (
                  <div
                    key={item.name}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(30, 41, 59, 0.78)',
                      border: '1px solid rgba(148,163,184,0.2)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 18 }}>{item.icon}</div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#fff' }}>{item.name}</div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#fde047', fontFamily: 'var(--font-mono)' }}>{item.pts}</div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>{item.desc}</div>
                  </div>
                ))}
              </div>

              {/* Ammo Upgrade Selector */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#93c5fd', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Flame size={14} color="#f97316" /> 選擇或升級海防砲彈（目前持有積分：{currentPoints} 分）
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                  {AMMO_UPGRADES.map((ammo) => {
                    const owned = unlockedAmmo.includes(ammo.id);
                    const active = equippedAmmo === ammo.id;
                    const canBuy = !owned && currentPoints >= ammo.costPoints;
                    return (
                      <button
                        key={ammo.id}
                        onClick={() => {
                          if (owned) {
                            sound.playClick();
                            onEquipAmmo(ammo.id);
                          } else if (canBuy) {
                            sound.playCraftSuccess();
                            onUnlockAmmo(ammo.id);
                          }
                        }}
                        style={{
                          padding: '10px',
                          borderRadius: 12,
                          textAlign: 'left',
                          background: active ? 'rgba(245, 158, 11, 0.22)' : 'rgba(15, 23, 42, 0.85)',
                          border: active
                            ? `2px solid ${ammo.color}`
                            : owned
                            ? '1px solid rgba(148,163,184,0.35)'
                            : canBuy
                            ? '1.5px dashed #4ade80'
                            : '1px solid rgba(148,163,184,0.16)',
                          opacity: owned || canBuy ? 1 : 0.62,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                          <span style={{ fontSize: 13, fontWeight: 900, color: '#fff' }}>
                            {ammo.icon} {ammo.name}
                          </span>
                        </div>
                        <div style={{ fontSize: 10, color: '#cbd5e1', lineHeight: 1.4, marginBottom: 6 }}>
                          倍率 {ammo.scoreMultiplier}x｜裝填 {(ammo.reloadMs / 1000).toFixed(2)}s
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 900, color: active ? '#fde047' : owned ? '#93c5fd' : canBuy ? '#4ade80' : '#94a3b8' }}>
                          {active ? '✓ 使用中' : owned ? '點擊裝備' : canBuy ? `🔓 ${ammo.costPoints} 積分解鎖` : `需 ${ammo.costPoints} 積分`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={startMatch}
                style={{
                  width: '100%',
                  padding: '14px 20px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg, #f59e0b, #dc2626)',
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: 900,
                  boxShadow: '0 8px 26px rgba(220, 38, 38, 0.45)',
                }}
              >
                🔥 開始 60 秒砲台射擊比賽！
              </button>
            </div>
          </div>
        )}

        {/* FINISHED RESULT OVERLAY */}
        {phase === 'finished' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(6, 11, 20, 0.78)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              className="panel-card"
              style={{
                width: 'min(540px, 100%)',
                padding: 26,
                textAlign: 'center',
                border: `2px solid ${rankBadge.color}`,
              }}
            >
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: '50%',
                  margin: '0 auto 12px',
                  background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 38,
                  fontWeight: 900,
                  color: '#fff',
                  boxShadow: '0 0 32px rgba(245, 158, 11, 0.55)',
                }}
              >
                {rankBadge.grade}
              </div>

              <div style={{ fontSize: 12, fontWeight: 900, color: rankBadge.color, marginBottom: 4 }}>
                <Trophy size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {rankBadge.title}
              </div>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, fontWeight: 900, marginBottom: 14 }}>
                {fort.shortName}・射擊比賽結算
              </h2>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                <div style={{ padding: 12, borderRadius: 12, background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.45)' }}>
                  <div style={{ fontSize: 11, color: '#fde68a' }}>本局獲得積分</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#fde047', fontFamily: 'var(--font-mono)' }}>
                    +{matchScore}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'rgba(30, 41, 59, 0.8)' }}>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>命中 / 命中率</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#fff', fontFamily: 'var(--font-mono)' }}>
                    {targetsHit} ({accuracy}%)
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'rgba(30, 41, 59, 0.8)' }}>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>最高連擊</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#fb923c', fontFamily: 'var(--font-mono)' }}>
                    {maxCombo} 連擊
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: 'rgba(22, 163, 74, 0.16)',
                  border: '1px solid #4ade80',
                  color: '#bbf7d0',
                  fontSize: 13,
                  fontWeight: 800,
                  marginBottom: 18,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Award size={16} color="#4ade80" />
                <span>目前總可用積分：{currentPoints} 分（滿 100 分即可換伴手禮折扣券！）</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <button
                  onClick={() => {
                    sound.playClick();
                    onOpenSouvenirShop();
                  }}
                  style={{
                    width: '100%',
                    padding: '13px 18px',
                    borderRadius: 999,
                    background: 'linear-gradient(135deg, #ec4899, #f97316)',
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 6px 20px rgba(236, 72, 153, 0.42)',
                  }}
                >
                  <Gift size={17} /> 立即用積分兌換基隆十大伴手禮折扣券！
                </button>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={startMatch}
                    style={{
                      flex: 1,
                      padding: '11px 14px',
                      borderRadius: 999,
                      background: '#1d4ed8',
                      color: '#fff',
                      fontSize: 13,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <RotateCcw size={14} /> 再打一場刷積分
                  </button>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onClose();
                    }}
                    style={{
                      flex: 1,
                      padding: '11px 14px',
                      borderRadius: 999,
                      background: 'rgba(148,163,184,0.18)',
                      color: '#e2e8f0',
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    返回基隆軍事地圖
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
