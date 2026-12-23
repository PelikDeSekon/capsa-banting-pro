import './styles.css';
import {
  Card,
  Combo,
  RANKS,
  SUITS,
  SUIT_COLORS,
  canBeat,
  createDeck,
  evaluateCombo,
  explainSelection,
  getLegalMoves,
  getPlayableCardIds,
  hasDragon,
  shuffle,
  sortHandByCombos
} from './engine/cards';
import { AIPersona, chooseAIMove } from './engine/ai';
import { AudioFX } from './engine/audio';
import { PeerManager } from './net/multiplayer';
import {
  CARD_DECKS,
  TABLE_THEMES,
  VISUAL_EFFECTS,
  accountManager,
  getLevelFromXp,
  getRankTitle
} from './services/account';
import { STORY_CHAPTERS, STORY_ZONES, StoryChapter } from './services/story';
import {
  ClientMessage,
  FXEvent,
  GameSettings,
  HostMessage,
  LogEntry,
  PublicPlayer,
  RoundResult,
  RoundResultRow,
  StateSnapshot,
  TablePlay
} from './net/types';
import type { DataConnection } from 'peerjs';

interface InternalPlayer {
  seat: number;
  name: string;
  avatar: string;
  isBot: boolean;
  persona: AIPersona;
  chips: number;
  wins: number;
  hand: Card[];
  passed: boolean;
  connected: boolean;
  isHost: boolean;
  peerId: string | null;
}

const DEFAULT_BOTS: Array<{ name: string; avatar: string; persona: AIPersona }> = [
  { name: 'Pak Budi', avatar: '👨🏽‍💼', persona: 'tactical' },
  { name: 'Siti', avatar: '👩🏽', persona: 'aggressive' },
  { name: 'Raka', avatar: '🕶️', persona: 'counter' }
];

const PERSONA_LABEL: Record<AIPersona, string> = {
  tactical: '🤖 Taktis',
  aggressive: '🤖 Agresif',
  counter: '🤖 Card Counter',
  human: '🟢 Online'
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const peerManager = new PeerManager();

// User profile backed by AccountManager
const initialUser = accountManager.getUser();
let myProfile = { name: initialUser.username, avatar: initialUser.avatar };

// Local UI state (used by both Host & Guest)
let currentSnapshot: StateSnapshot | null = null;
let selectedIds = new Set<number>();
let hintedIds = new Set<number>();
let sortMode: 'rank' | 'suit' | 'combo' = 'rank';
let pickerCursor = { single: 0, pair: 0, trips: 0, five: 0 };
let lastFxSeq = 0;
let lastRenderedRound = 0;
let lastRewardedRoundKey = '';
let wasMyTurn = false;
let tutStep = 1;
let authMode: 'login' | 'register' = 'login';
let authSelectedAvatar = initialUser.avatar || '😎';
let shopTab: 'tables' | 'decks' | 'effects' = 'tables';
let activeStoryChapter: StoryChapter | null = null;
let pendingDialogueChapter: StoryChapter | null = null;
let dialogueMode: 'intro' | 'win' | 'lose' = 'intro';
let lastNewlyUnlockedLevel: number | null = null;

// Authoritative Host state
const hostState = {
  phase: 'lobby' as 'lobby' | 'playing' | 'round_end',
  isOnline: false,
  roomCode: null as string | null,
  round: 1,
  turn: 0,
  tablePlay: null as TablePlay | null,
  prevTablePlay: null as TablePlay | null,
  passCount: 0,
  mustInclude3D: true,
  lastWinner: null as number | null,
  roundActive: false,
  playedCardIds: new Set<number>(),
  logs: [] as LogEntry[],
  roundResult: null as RoundResult | null,
  fxSeq: 0,
  aiTimer: null as number | null,
  settings: {
    difficulty: 'pro',
    speed: 'normal',
    starter: 'winner'
  } as GameSettings,
  players: [] as InternalPlayer[]
};

function showToast(msg: string) {
  const el = $('toastBanner') as HTMLElement & { _t?: number };
  el.textContent = msg;
  el.classList.add('show');
  if (el._t) clearTimeout(el._t);
  el._t = window.setTimeout(() => el.classList.remove('show'), 2200);
}

// 60fps ZERO-LAG Thick Canvas FX Engine (Layered Glow, Shockwaves, Lightning Bolts, Katana Slashes & Light Ambient Stream)
type ParticleMode = 'confetti' | 'fire' | 'gold' | 'lightning' | 'rainbow' | 'sakura' | 'ice' | 'galaxy' | 'katana' | 'diamond';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  size: number; color: string; rot: number; vrot: number;
  life: number; maxLife: number; shape: 'rect' | 'circle' | 'diamond' | 'petal';
  gravity: number; glow: boolean;
}
interface Shockwave {
  x: number; y: number; r: number; maxR: number; color: string; lineW: number; life: number; maxLife: number;
}
interface LightningBolt {
  points: Array<{ x: number; y: number }>; color: string; life: number; maxLife: number;
}

const fxParticles: Particle[] = [];
const fxWaves: Shockwave[] = [];
const fxBolts: LightningBolt[] = [];
let fxAnimId: number | null = null;
let fxCanvasW = 0;
let fxCanvasH = 0;

function syncFxCanvasSize() {
  const canvas = $<HTMLCanvasElement>('fxCanvas');
  if (!canvas) return;
  fxCanvasW = window.innerWidth;
  fxCanvasH = window.innerHeight;
  canvas.width = fxCanvasW;
  canvas.height = fxCanvasH;
}
window.addEventListener('resize', syncFxCanvasSize);
syncFxCanvasSize();

function triggerScreenFlash(rgbaColor: string) {
  const el = $('fxFlashOverlay') as (HTMLElement & { _t?: number }) | null;
  if (!el) return;
  el.style.background = `radial-gradient(ellipse 70% 65% at 50% 50%, transparent 36%, ${rgbaColor} 100%)`;
  el.classList.add('flash');
  if (el._t) clearTimeout(el._t);
  el._t = window.setTimeout(() => el.classList.remove('flash'), 100);
}

function ensureFxLoop() {
  if (fxAnimId !== null) return;
  const canvas = $<HTMLCanvasElement>('fxCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (fxCanvasW === 0) syncFxCanvasSize();

  const tick = () => {
    ctx.clearRect(0, 0, fxCanvasW, fxCanvasH);

    // 1. Shockwave rings (fast 2-pass layered glow, NO expensive shadowBlur!)
    for (let i = fxWaves.length - 1; i >= 0; i--) {
      const w = fxWaves[i];
      w.life++;
      const t = w.life / w.maxLife;
      w.r = w.maxR * (1 - Math.pow(1 - t, 3));
      const alpha = Math.max(0, 1 - t);
      const lw = Math.max(1.5, w.lineW * (1 - t * 0.78));

      ctx.strokeStyle = w.color;
      ctx.globalAlpha = alpha * 0.25;
      ctx.lineWidth = lw * 2.8;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.92;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();

      if (w.life >= w.maxLife) fxWaves.splice(i, 1);
    }

    // 2. Procedural Lightning Bolts (fast layered stroke, NO shadowBlur!)
    for (let i = fxBolts.length - 1; i >= 0; i--) {
      const b = fxBolts[i];
      b.life++;
      const alpha = Math.max(0, 1 - b.life / b.maxLife);

      ctx.beginPath();
      b.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));

      ctx.globalAlpha = alpha * 0.3;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.95;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      if (b.life >= b.maxLife) fxBolts.splice(i, 1);
    }

    // 3. Crisp Glowing Particles (fast layered halo instead of shadowBlur!)
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.rot += p.vrot;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);

      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        if (p.glow) {
          ctx.globalAlpha = alpha * 0.26;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.glow) {
          ctx.globalAlpha = alpha * 0.24;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.95, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = alpha;
        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.8);
          ctx.lineTo(p.size * 0.52, 0);
          ctx.lineTo(0, p.size * 0.8);
          ctx.lineTo(-p.size * 0.52, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.72, p.size * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size * 0.34, p.size, p.size * 0.68);
        }
        ctx.restore();
      }

      if (p.life >= p.maxLife) fxParticles.splice(i, 1);
    }

    ctx.globalAlpha = 1;
    if (fxParticles.length > 0 || fxWaves.length > 0 || fxBolts.length > 0) {
      fxAnimId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, fxCanvasW, fxCanvasH);
      fxAnimId = null;
    }
  };
  fxAnimId = requestAnimationFrame(tick);
}

function spawnParticles(mode: ParticleMode, customCount?: number, heavy = false) {
  if (fxCanvasW === 0) syncFxCanvasSize();
  const cx = fxCanvasW / 2;
  const cy = mode === 'confetti' ? fxCanvasH * 0.36 : fxCanvasH * 0.48;

  const palette: Record<ParticleMode, string[]> = {
    fire: ['#f97316', '#ef4444', '#fde047', '#fb923c', '#ffffff'],
    gold: ['#fde047', '#f5c857', '#eab308', '#fef08a', '#ffffff'],
    lightning: ['#22d3ee', '#38bdf8', '#e0f2fe', '#818cf8', '#ffffff'],
    sakura: ['#f9a8d4', '#f472b6', '#fbcfe8', '#fda4af', '#ffffff'],
    ice: ['#7dd3fc', '#bae6fd', '#38bdf8', '#e0f2fe', '#ffffff'],
    galaxy: ['#a78bfa', '#c084fc', '#22d3ee', '#f472b6', '#ffffff'],
    katana: ['#ef4444', '#fde047', '#fca5a5', '#ffffff', '#f97316'],
    diamond: ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8', '#c7d2fe'],
    rainbow: ['#f472b6', '#a78bfa', '#22d3ee', '#34d399', '#facc15', '#fb7185'],
    confetti: ['#f5c857', '#34d399', '#38bdf8', '#f43f5e', '#a78bfa', '#fef08a']
  };
  const flashColors: Record<ParticleMode, string> = {
    fire: 'rgba(249, 115, 22, 0.32)',
    gold: 'rgba(245, 200, 87, 0.28)',
    lightning: 'rgba(34, 211, 238, 0.34)',
    sakura: 'rgba(244, 114, 182, 0.26)',
    ice: 'rgba(125, 211, 252, 0.28)',
    galaxy: 'rgba(139, 92, 246, 0.34)',
    katana: 'rgba(220, 38, 38, 0.36)',
    diamond: 'rgba(186, 230, 253, 0.36)',
    rainbow: 'rgba(236, 72, 153, 0.28)',
    confetti: 'rgba(245, 200, 87, 0.24)'
  };

  const colors = palette[mode];
  const count = Math.min(customCount ?? (heavy ? 52 : 24), heavy ? 56 : 28);
  const shape: Particle['shape'] =
    mode === 'sakura' ? 'petal'
    : mode === 'ice' || mode === 'galaxy' || mode === 'diamond' ? 'diamond'
    : mode === 'confetti' || mode === 'rainbow' ? 'rect'
    : 'circle';

  // Cap shockwaves at 3
  if (fxWaves.length >= 3) fxWaves.shift();
  fxWaves.push({
    x: cx, y: cy, r: 16, maxR: heavy ? 340 : 210,
    color: colors[0], lineW: heavy ? 10 : 6, life: 0, maxLife: heavy ? 26 : 19
  });
  if (heavy && fxWaves.length < 3) {
    fxWaves.push({
      x: cx, y: cy, r: 6, maxR: 220,
      color: colors[2] || '#ffffff', lineW: 7, life: 0, maxLife: 20
    });
  }

  triggerScreenFlash(flashColors[mode]);

  // Procedural Lightning Bolts OR Diagonal Katana Slashes!
  if (mode === 'katana') {
    const slashCount = heavy ? 2 : 1;
    for (let s = 0; s < slashCount; s++) {
      if (fxBolts.length >= 3) fxBolts.shift();
      const dir = s % 2 === 0 ? 1 : -1;
      const spanX = heavy ? 260 : 185;
      const spanY = heavy ? 145 : 105;
      fxBolts.push({
        points: [
          { x: cx - spanX * dir, y: cy + spanY },
          { x: cx - spanX * 0.2 * dir, y: cy + spanY * 0.12 - 22 },
          { x: cx + spanX * 0.35 * dir, y: cy - spanY * 0.45 - 12 },
          { x: cx + spanX * dir, y: cy - spanY }
        ],
        color: s === 0 ? '#ef4444' : '#fde047',
        life: 0,
        maxLife: 15
      });
    }
  } else if (mode === 'lightning' || (mode === 'galaxy' && heavy)) {
    const boltCount = heavy ? 3 : 2;
    for (let b = 0; b < boltCount; b++) {
      if (fxBolts.length >= 3) fxBolts.shift();
      const pts: Array<{ x: number; y: number }> = [];
      const bx = cx + (Math.random() - 0.5) * 180;
      const targetX = cx + (Math.random() - 0.5) * 240;
      const targetY = cy + 60;
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const frac = s / steps;
        pts.push({
          x: bx + (targetX - bx) * frac + (s > 0 && s < steps ? (Math.random() - 0.5) * 70 : 0),
          y: targetY * frac
        });
      }
      fxBolts.push({ points: pts, color: mode === 'lightning' ? '#22d3ee' : '#c084fc', life: 0, maxLife: 13 });
    }
  }

  // Enforce strict max cap of 70 particles total
  const overflow = fxParticles.length + count - 70;
  if (overflow > 0) fxParticles.splice(0, overflow);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (heavy ? 5.5 : 4) + Math.random() * (heavy ? 12 : 8.5);
    fxParticles.push({
      x: cx + (Math.random() - 0.5) * 60,
      y: cy + (Math.random() - 0.5) * 35,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (mode === 'confetti' ? 4.5 : 2),
      size: (heavy ? 6.5 : 5.5) + Math.random() * (heavy ? 6.5 : 5),
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.26,
      life: 0,
      maxLife: (heavy ? 44 : 32) + Math.random() * 24,
      shape,
      gravity: mode === 'sakura' ? 0.08 : mode === 'galaxy' || mode === 'diamond' ? 0.05 : 0.22,
      glow: mode !== 'confetti'
    });
  }

  ensureFxLoop();
}

// Lightweight ambient particle stream (max 16 ambient particles, paused when modals open)
window.setInterval(() => {
  if (document.hidden) return;
  const fx = accountManager.getUser().progress.activeEffect || 'classic';
  if (fx === 'classic' || fxParticles.length >= 16) return;
  if ($('shopModal').classList.contains('open') || $('authModal').classList.contains('open')) return;

  const cfg: Record<string, { colors: string[]; shape: Particle['shape']; vy: number; fromBottom?: boolean }> = {
    'gold-aura': { colors: ['#fde047', '#f5c857'], shape: 'circle', vy: -0.9, fromBottom: true },
    'lightning': { colors: ['#22d3ee', '#38bdf8'], shape: 'diamond', vy: -1.0, fromBottom: true },
    'sakura-storm': { colors: ['#f9a8d4', '#f472b6'], shape: 'petal', vy: 1.25 },
    'dragon-fire': { colors: ['#f97316', '#ef4444', '#fde047'], shape: 'circle', vy: -1.5, fromBottom: true },
    'ice-blizzard': { colors: ['#bae6fd', '#7dd3fc'], shape: 'diamond', vy: 1.3 },
    'katana-slash': { colors: ['#ef4444', '#fde047'], shape: 'diamond', vy: -1.2, fromBottom: true },
    'rainbow-holo': { colors: ['#f472b6', '#a78bfa', '#22d3ee', '#facc15'], shape: 'diamond', vy: -0.8, fromBottom: true },
    'galaxy-nova': { colors: ['#c084fc', '#22d3ee', '#f472b6'], shape: 'diamond', vy: -0.6, fromBottom: true },
    'diamond-burst': { colors: ['#ffffff', '#bae6fd', '#38bdf8'], shape: 'diamond', vy: -0.75, fromBottom: true }
  };
  const c = cfg[fx];
  if (!c) return;

  fxParticles.push({
    x: Math.random() * fxCanvasW,
    y: c.fromBottom ? fxCanvasH + 10 : -10,
    vx: (Math.random() - 0.5) * 1.1,
    vy: c.vy * (0.75 + Math.random() * 0.5),
    size: 4.5 + Math.random() * 4,
    color: c.colors[Math.floor(Math.random() * c.colors.length)],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.06,
    life: 0,
    maxLife: 110 + Math.random() * 50,
    shape: c.shape,
    gravity: 0,
    glow: true
  });
  ensureFxLoop();
}, 600);

// Drag-sweep selection state for smooth multi-card picking
let sweepActive = false;
let sweepMode: 'select' | 'deselect' = 'select';
window.addEventListener('pointerup', () => { sweepActive = false; });

function makeBotForSeat(seat: number): InternalPlayer {
  const bot = DEFAULT_BOTS[(seat - 1 + 3) % 3];
  return {
    seat,
    name: bot.name,
    avatar: bot.avatar,
    isBot: true,
    persona: bot.persona,
    chips: 1000,
    wins: 0,
    hand: [],
    passed: false,
    connected: true,
    isHost: false,
    peerId: null
  };
}

function initHostPlayers() {
  hostState.players = [
    {
      seat: 0,
      name: myProfile.name,
      avatar: myProfile.avatar,
      isBot: false,
      persona: 'human',
      chips: 1000,
      wins: 0,
      hand: [],
      passed: false,
      connected: true,
      isHost: true,
      peerId: null
    },
    makeBotForSeat(1),
    makeBotForSeat(2),
    makeBotForSeat(3)
  ];
}

function pushHostLog(text: string, cls = '') {
  hostState.logs.unshift({ text, cls });
  if (hostState.logs.length > 60) hostState.logs.pop();
}

function buildSnapshotForSeat(seat: number, fx?: FXEvent): StateSnapshot {
  const publicPlayers: PublicPlayer[] = hostState.players.map(p => ({
    seat: p.seat,
    name: p.name,
    avatar: p.avatar,
    isBot: p.isBot,
    persona: p.persona,
    chips: p.chips,
    wins: p.wins,
    cardCount: p.hand.length,
    passed: p.passed,
    connected: p.connected,
    isHost: p.isHost
  }));

  return {
    phase: hostState.phase,
    roomCode: hostState.roomCode,
    isOnline: hostState.isOnline,
    mySeat: seat,
    myHand: hostState.players[seat]?.hand.slice() || [],
    players: publicPlayers,
    round: hostState.round,
    turn: hostState.turn,
    tablePlay: hostState.tablePlay,
    prevTablePlay: hostState.prevTablePlay,
    passCount: hostState.passCount,
    mustInclude3D: hostState.mustInclude3D,
    roundActive: hostState.roundActive,
    playedCardIds: Array.from(hostState.playedCardIds),
    settings: { ...hostState.settings },
    logs: hostState.logs.slice(0, 40),
    roundResult: hostState.roundResult,
    fx
  };
}

function broadcastState(fx?: Omit<FXEvent, 'seq'>) {
  let event: FXEvent | undefined;
  if (fx) {
    hostState.fxSeq++;
    event = { ...fx, seq: hostState.fxSeq };
  }

  if (hostState.isOnline) {
    for (const p of hostState.players) {
      if (!p.isBot && p.peerId && p.connected) {
        const snap = buildSnapshotForSeat(p.seat, event);
        peerManager.sendToClient(p.peerId, { type: 'STATE', snapshot: snap });
      }
    }
  }

  applySnapshot(buildSnapshotForSeat(0, event));
}

/* =========================================================
 * AUTHORITATIVE HOST GAME ENGINE
 * ========================================================= */
function hostStartRound() {
  if (hostState.aiTimer) {
    clearTimeout(hostState.aiTimer);
    hostState.aiTimer = null;
  }

  const deck = shuffle(createDeck());
  hostState.phase = 'playing';
  hostState.tablePlay = null;
  hostState.prevTablePlay = null;
  hostState.passCount = 0;
  hostState.playedCardIds.clear();
  hostState.roundActive = true;
  hostState.roundResult = null;
  selectedIds.clear();
  hintedIds.clear();
  pickerCursor = { single: 0, pair: 0, trips: 0, five: 0 };

  let holder3D = 0;
  for (let i = 0; i < 4; i++) {
    const hand = deck.slice(i * 13, (i + 1) * 13).sort((a, b) => a.id - b.id);
    hostState.players[i].hand = hand;
    hostState.players[i].passed = false;
    if (hand.some(c => c.id === 0)) holder3D = i;
  }

  if (hostState.round === 1 || hostState.settings.starter === '3d' || hostState.lastWinner === null) {
    hostState.turn = holder3D;
    hostState.mustInclude3D = true;
    pushHostLog(`--- Ronde ${hostState.round} dimulai! ${hostState.players[holder3D].name} pegang 3♦ dan jalan duluan. ---`, 'sys');
  } else {
    hostState.turn = hostState.lastWinner;
    hostState.mustInclude3D = false;
    pushHostLog(`--- Ronde ${hostState.round} dimulai! Pemenang (${hostState.players[hostState.turn].name}) bebas jalan duluan. ---`, 'sys');
  }

  // Check for DRAGON!
  for (let i = 0; i < 4; i++) {
    if (hasDragon(hostState.players[i].hand)) {
      pushHostLog(`🐉 ${hostState.players[i].name} mendapat DRAGON (3–2 lengkap)! Menang mutlak 3×!`, 'bom');
      broadcastState({
        sound: 'slam',
        callout: `🐉 DRAGON! ${hostState.players[i].name.toUpperCase()}!`,
        shake: true
      });
      hostState.aiTimer = window.setTimeout(() => hostFinishRound(i, true), 1500);
      return;
    }
  }

  broadcastState({ sound: 'play' });
  hostScheduleNextIfBot();
}

function hostScheduleNextIfBot() {
  if (!hostState.roundActive) return;
  const current = hostState.players[hostState.turn];
  if (!current.isBot && current.connected) return;

  const delayMap = { fast: 420, normal: 820, slow: 1250 };
  const delay = current.isBot ? delayMap[hostState.settings.speed] : 1100;

  if (hostState.aiTimer) clearTimeout(hostState.aiTimer);
  hostState.aiTimer = window.setTimeout(() => {
    if (!hostState.roundActive) return;
    const pl = hostState.players[hostState.turn];
    if (!pl.isBot && pl.connected) return;

    const nextIdx = (hostState.turn + 1) % 4;
    const move = chooseAIMove({
      hand: pl.hand,
      persona: pl.isBot ? pl.persona : 'tactical',
      difficulty: hostState.settings.difficulty,
      tableCombo: hostState.tablePlay ? hostState.tablePlay.combo : null,
      mustInclude3D: hostState.mustInclude3D,
      opponentCardCounts: hostState.players.filter((_, i) => i !== hostState.turn).map(x => x.hand.length),
      nextPlayerCardCount: hostState.players[nextIdx].hand.length
    });

    if (move) hostExecutePlay(hostState.turn, move);
    else hostExecutePass(hostState.turn);
  }, delay);
}

function hostExecutePlay(seat: number, combo: Combo) {
  if (!hostState.roundActive || hostState.turn !== seat) return;
  const p = hostState.players[seat];
  const prevTable = hostState.tablePlay;

  const handMap = new Map(p.hand.map(c => [c.id, c]));
  if (!combo.cards.every(c => handMap.has(c.id))) return;
  if (hostState.mustInclude3D && !combo.cards.some(c => c.id === 0)) return;
  if (!canBeat(combo, prevTable ? prevTable.combo : null)) return;

  const isBomOnTwo = Boolean(prevTable && prevTable.combo.type === 'single' && prevTable.combo.isTwoSingle && combo.isBomb);

  const ids = new Set(combo.cards.map(c => c.id));
  p.hand = p.hand.filter(c => !ids.has(c.id));
  combo.cards.forEach(c => hostState.playedCardIds.add(c.id));

  hostState.mustInclude3D = false;
  hostState.prevTablePlay = prevTable;
  hostState.tablePlay = { combo, playerIdx: seat };
  hostState.passCount = 0;
  hostState.players.forEach(pl => (pl.passed = false));

  let fx: Omit<FXEvent, 'seq'> = { sound: 'play' };

  if (isBomOnTwo && prevTable) {
    const victim = hostState.players[prevTable.playerIdx];
    victim.chips -= 50;
    p.chips += 50;
    pushHostLog(`💥 ${p.name} MENGEBOM ${prevTable.combo.name} milik ${victim.name} dengan ${combo.name}! (+50 chip)`, 'bom');
    fx = {
      sound: 'slam',
      callout: '💥 BOM KARTU 2! (+50 CHIP)',
      shake: true,
      bubble: { seat, text: '💥 BOM!!', cls: 'bom' }
    };
  } else if (combo.isBomb || (combo.type === 'single' && combo.cards[0].id === 51)) {
    pushHostLog(`${p.name} membanting ${combo.name} [${combo.cards.map(c => c.label).join(' ')}]`, seat === 0 ? 'me' : '');
    fx = {
      sound: 'slam',
      callout: combo.isBomb ? `🔥 ${combo.name}!` : '⚡ BANTING 2♠!',
      shake: true,
      bubble: { seat, text: 'BANTING!', cls: 'bom' }
    };
  } else {
    pushHostLog(`${p.name} main ${combo.name} [${combo.cards.map(c => c.label).join(' ')}]`, seat === 0 ? 'me' : '');
    if (p.hand.length === 1) {
      fx = { sound: 'play', bubble: { seat, text: '⚠️ SISA 1 KARTU!', cls: 'warn' } };
    } else if (combo.count === 5) {
      fx = { sound: 'play', bubble: { seat, text: combo.name.split(' ')[0] + '!', cls: '' } };
    }
  }

  if (p.hand.length === 0) {
    broadcastState(fx);
    hostState.aiTimer = window.setTimeout(() => hostFinishRound(seat, false), 650);
    return;
  }

  hostState.turn = (seat + 1) % 4;
  broadcastState(fx);
  hostScheduleNextIfBot();
}

function hostExecutePass(seat: number) {
  if (!hostState.roundActive || hostState.turn !== seat || !hostState.tablePlay) return;
  const p = hostState.players[seat];
  p.passed = true;
  hostState.passCount++;
  pushHostLog(`${p.name} lewat.`);

  let fx: Omit<FXEvent, 'seq'> = {
    sound: 'pass',
    bubble: { seat, text: 'Lewat', cls: 'pass' }
  };

  if (hostState.passCount >= 3 && hostState.tablePlay) {
    const owner = hostState.tablePlay.playerIdx;
    hostState.tablePlay = null;
    hostState.prevTablePlay = null;
    hostState.passCount = 0;
    hostState.players.forEach(pl => (pl.passed = false));
    hostState.turn = owner;
    pushHostLog(`✨ Semua lewat — ${hostState.players[owner].name} pegang kontrol meja (Bebas Jalan)!`, 'sys');
    fx = {
      sound: 'pass',
      callout: `✨ KONTROL: ${hostState.players[owner].name.toUpperCase()}`,
      shake: false,
      bubble: { seat, text: 'Lewat', cls: 'pass' }
    };
  } else {
    hostState.turn = (seat + 1) % 4;
  }

  broadcastState(fx);
  hostScheduleNextIfBot();
}

function hostFinishRound(winnerSeat: number, isDragon: boolean) {
  hostState.roundActive = false;
  hostState.phase = 'round_end';
  if (hostState.aiTimer) {
    clearTimeout(hostState.aiTimer);
    hostState.aiTimer = null;
  }
  hostState.lastWinner = winnerSeat;
  hostState.players[winnerSeat].wins++;

  const rows: RoundResultRow[] = [];
  let totalWon = 0;

  for (let i = 0; i < 4; i++) {
    const p = hostState.players[i];
    if (i === winnerSeat) {
      rows.push({
        seat: i,
        name: p.name,
        left: 0,
        multNote: isDragon ? '🐉 DRAGON 3×' : '🏆 Pemenang',
        delta: 0,
        chips: p.chips,
        isWin: true
      });
    } else {
      const left = p.hand.length;
      let mult = 1;
      let multLabel = '1× Normal';
      if (left >= 13) { mult = 4; multLabel = '4× Babak Belur!'; }
      else if (left >= 10) { mult = 3; multLabel = '3× Triple!'; }
      else if (left >= 8) { mult = 2; multLabel = '2× Double!'; }

      const twos = p.hand.filter(c => c.rank === 12).length;
      const basePen = left * 10 * mult * (isDragon ? 3 : 1);
      const twoPen = twos * 25;
      const totalPen = basePen + twoPen;

      p.chips -= totalPen;
      totalWon += totalPen;

      const note = twos > 0 ? `${multLabel} + ${twos} kartu 2 (-${twoPen})` : multLabel;
      rows.push({
        seat: i,
        name: p.name,
        left,
        multNote: note,
        delta: -totalPen,
        chips: p.chips,
        isWin: false
      });
    }
  }

  hostState.players[winnerSeat].chips += totalWon;
  rows[winnerSeat].delta = totalWon;
  rows[winnerSeat].chips = hostState.players[winnerSeat].chips;

  hostState.roundResult = {
    round: hostState.round,
    winnerSeat,
    winnerName: hostState.players[winnerSeat].name,
    isDragon,
    totalWon,
    rows
  };

  broadcastState({ sound: 'win' });
}

/* =========================================================
 * MULTIPLAYER HOST MESSAGE HANDLERS
 * ========================================================= */
function handleClientMessage(peerId: string, conn: DataConnection, msg: ClientMessage) {
  if (msg.type === 'HELLO') {
    const cleanName = (msg.name || 'Tamu').trim().slice(0, 16) || 'Tamu';
    const cleanAvatar = msg.avatar || '😎';

    const reconnectSeat = hostState.players.find(
      p => !p.isBot && !p.connected && p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (reconnectSeat) {
      reconnectSeat.connected = true;
      reconnectSeat.peerId = peerId;
      reconnectSeat.avatar = cleanAvatar;
      pushHostLog(`🔄 ${cleanName} tersambung kembali ke kursi ${reconnectSeat.seat + 1}.`, 'sys');
      conn.send({ type: 'WELCOME', seat: reconnectSeat.seat, snapshot: buildSnapshotForSeat(reconnectSeat.seat) } satisfies HostMessage);
      broadcastState({ sound: 'join' });
      return;
    }

    if (hostState.phase !== 'lobby') {
      conn.send({ type: 'REJECT', reason: 'Permainan sudah dimulai. Tunggu Host kembali ke Lobby.' } satisfies HostMessage);
      setTimeout(() => conn.close(), 150);
      return;
    }

    const openBotSeat = hostState.players.find(p => p.isBot);
    if (!openBotSeat) {
      conn.send({ type: 'REJECT', reason: 'Ruangan sudah penuh (maksimal 4 pemain).' } satisfies HostMessage);
      setTimeout(() => conn.close(), 150);
      return;
    }

    openBotSeat.isBot = false;
    openBotSeat.persona = 'human';
    openBotSeat.name = cleanName;
    openBotSeat.avatar = cleanAvatar;
    openBotSeat.connected = true;
    openBotSeat.peerId = peerId;

    pushHostLog(`👋 ${cleanName} bergabung ke ruangan (Kursi ${openBotSeat.seat + 1}).`, 'sys');
    conn.send({ type: 'WELCOME', seat: openBotSeat.seat, snapshot: buildSnapshotForSeat(openBotSeat.seat) } satisfies HostMessage);
    broadcastState({ sound: 'join' });
    return;
  }

  const player = hostState.players.find(p => p.peerId === peerId);
  if (!player) return;

  if (msg.type === 'PLAY') {
    const handMap = new Map(player.hand.map(c => [c.id, c]));
    const cards = msg.cardIds.map(id => handMap.get(id)).filter((c): c is Card => Boolean(c));
    const combo = evaluateCombo(cards);
    if (combo) hostExecutePlay(player.seat, combo);
  } else if (msg.type === 'PASS') {
    hostExecutePass(player.seat);
  } else if (msg.type === 'EMOTE') {
    const text = (msg.text || '').slice(0, 24);
    if (text) {
      broadcastState({ sound: 'emote', bubble: { seat: player.seat, text, cls: 'emote' } });
    }
  }
}

function handleClientDisconnect(peerId: string) {
  const player = hostState.players.find(p => p.peerId === peerId);
  if (!player) return;

  if (hostState.phase === 'lobby') {
    const leftName = player.name;
    hostState.players[player.seat] = makeBotForSeat(player.seat);
    pushHostLog(`👋 ${leftName} keluar dari ruangan.`, 'sys');
    broadcastState();
  } else {
    player.connected = false;
    player.peerId = null;
    pushHostLog(`⚠️ ${player.name} terputus — AI Bot mengambil alih sementara.`, 'sys');
    broadcastState();
    hostScheduleNextIfBot();
  }
}

/* =========================================================
 * SNAPSHOT CONSUMER & UI RENDERING
 * ========================================================= */
function applySnapshot(snap: StateSnapshot) {
  currentSnapshot = snap;

  const myIds = new Set(snap.myHand.map(c => c.id));
  for (const id of Array.from(selectedIds)) {
    if (!myIds.has(id)) selectedIds.delete(id);
  }
  for (const id of Array.from(hintedIds)) {
    if (!myIds.has(id)) hintedIds.delete(id);
  }

  // Gentle chime when turn newly arrives to you
  const isNowMyTurn = snap.roundActive && snap.turn === snap.mySeat;
  if (isNowMyTurn && !wasMyTurn) {
    AudioFX.yourTurn();
  }
  wasMyTurn = isNowMyTurn;

  if (snap.fx && snap.fx.seq > lastFxSeq) {
    lastFxSeq = snap.fx.seq;
    const activeFx = accountManager.getUser().progress.activeEffect || 'classic';
    const fxModeMap: Record<string, ParticleMode> = {
      'gold-aura': 'gold',
      'lightning': 'lightning',
      'sakura-storm': 'sakura',
      'dragon-fire': 'fire',
      'ice-blizzard': 'ice',
      'katana-slash': 'katana',
      'rainbow-holo': 'rainbow',
      'galaxy-nova': 'galaxy',
      'diamond-burst': 'diamond'
    };
    const mappedMode = fxModeMap[activeFx];

    if (snap.fx.sound === 'play') {
      const isFive = snap.tablePlay && snap.tablePlay.combo.count === 5;
      if (isFive) AudioFX.comboSlam(activeFx);
      else AudioFX.playCard(activeFx);
      if (mappedMode) spawnParticles(mappedMode, isFive ? 40 : 24, Boolean(isFive));
    } else if (snap.fx.sound === 'pass') AudioFX.pass();
    else if (snap.fx.sound === 'slam') {
      AudioFX.slam(activeFx);
      spawnParticles(mappedMode || 'fire', 54, true);
    } else if (snap.fx.sound === 'emote') AudioFX.emote();
    else if (snap.fx.sound === 'join') AudioFX.join();
    else if (snap.fx.sound === 'win') {
      if (snap.roundResult && snap.roundResult.winnerSeat === snap.mySeat) {
        AudioFX.win();
        spawnParticles(mappedMode || 'confetti', 135, true);
      } else {
        AudioFX.lose();
      }
    }

    if (snap.fx.callout) triggerDramatic(snap.fx.callout, Boolean(snap.fx.shake));
    if (snap.fx.bubble) {
      const rel = (snap.fx.bubble.seat - snap.mySeat + 4) % 4;
      showBubbleRel(rel, snap.fx.bubble.text, snap.fx.bubble.cls);
      // Award persistent BOM bonus coins if WE landed the BOM!
      if (snap.fx.bubble.cls === 'bom' && snap.fx.bubble.text.includes('BOM') && snap.fx.bubble.seat === snap.mySeat) {
        accountManager.recordBombBonus();
        syncAccountUI();
        showToast('💥 BOM Bonus: +75 🪙 Koin & +30 XP tersimpan!');
      }
    }
  }

  const isFreshRoundDeal = snap.phase === 'playing' && snap.round !== lastRenderedRound && snap.myHand.length === 13;
  if (isFreshRoundDeal) lastRenderedRound = snap.round;

  // Record persistent coin & XP reward once when round finishes
  if (snap.phase === 'round_end' && snap.roundResult) {
    const rKey = `${snap.round}-${snap.roundResult.winnerSeat}-${snap.roundResult.totalWon}-${snap.isOnline ? snap.roomCode : 'solo'}`;
    if (rKey !== lastRewardedRoundKey) {
      lastRewardedRoundKey = rKey;
      const myRow = snap.roundResult.rows.find(r => r.seat === snap.mySeat);
      const reward = accountManager.recordRoundResult({
        won: snap.roundResult.winnerSeat === snap.mySeat,
        isDragon: snap.roundResult.isDragon,
        chipDelta: myRow ? Math.max(0, myRow.delta) : 0
      });
      syncAccountUI();
      const rewardEl = $('resRewardStrip');
      rewardEl.style.display = 'block';
      if (activeStoryChapter) {
        const wonStory = snap.roundResult.winnerSeat === snap.mySeat;
        if (wonStory) {
          const oppRows = snap.roundResult.rows.filter(r => r.seat !== snap.mySeat);
          const avgLeft = oppRows.reduce((s, r) => s + r.left, 0) / Math.max(1, oppRows.length);
          const earnedStars = snap.roundResult.isDragon || avgLeft >= 7 ? 3 : avgLeft >= 4 ? 2 : 1;
          const stRes = accountManager.completeStoryChapter(
            activeStoryChapter.id,
            activeStoryChapter.rewardCoins,
            activeStoryChapter.rewardXp,
            earnedStars
          );
          if (stRes.firstClear) lastNewlyUnlockedLevel = Math.min(STORY_CHAPTERS.length, activeStoryChapter.id + 1);
          syncAccountUI();
          const starStr = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
          rewardEl.textContent = `🏆 LEVEL ${activeStoryChapter.id} TAKLUK (${starStr})! +${reward.coinReward + stRes.bonusCoins} 🪙 • +${reward.xpReward + stRes.bonusXp} XP`;
        } else {
          rewardEl.textContent = `🪙 +${reward.coinReward} Koin • ⭐ +${reward.xpReward} XP • Coba lagi kalahkan ${activeStoryChapter.bossName}!`;
        }
        // Show Boss post-match dialogue right over result
        const ch = activeStoryChapter;
        setTimeout(() => {
          $('resultModal').classList.remove('open');
          openDialogue(ch, wonStory ? 'win' : 'lose');
        }, 900);
      } else {
        rewardEl.textContent = `🪙 +${reward.coinReward} Koin • ⭐ +${reward.xpReward} XP • 💾 Progress Otomatis Tersimpan!`;
      }
    }
  }

  renderFromSnapshot(snap, isFreshRoundDeal);
}

function showBubbleRel(relIdx: number, text: string, cls = '') {
  const el = $(`bubble-rel-${relIdx}`) as (HTMLElement & { _t?: number }) | null;
  if (!el) return;
  el.textContent = text;
  el.className = `speech-bubble show ${relIdx === 0 ? 'my-bubble ' : ''}${cls}`;
  if (el._t) clearTimeout(el._t);
  el._t = window.setTimeout(() => el.classList.remove('show'), 2000);
}

function triggerDramatic(text: string, shake: boolean) {
  const el = $('dramaticCallout') as HTMLElement & { _t?: number };
  el.textContent = text;
  el.classList.add('show');
  if (shake) {
    const shell = $('appShell');
    shell.classList.remove('slam');
    void shell.offsetWidth;
    shell.classList.add('slam');
  }
  if (el._t) clearTimeout(el._t);
  el._t = window.setTimeout(() => el.classList.remove('show'), 1500);
}

function getPlayerTitle(wins: number, chips: number): string {
  if (wins >= 5 || chips >= 2200) return 'Dewa Capsa';
  if (wins >= 3 || chips >= 1600) return 'Master Meja';
  if (wins >= 1 || chips >= 1200) return 'Jagoan';
  return 'Pemula';
}

function createCardEl(
  card: Card,
  opts: {
    interactive?: boolean;
    must3D?: boolean;
    unplayable?: boolean;
    groupTag?: string;
    dealIndex?: number;
    fanRot?: number;
    fanY?: number;
  }
): HTMLElement {
  const el = document.createElement('div');
  const isCourt = card.rank >= 8;
  el.className = `card ${card.color} ${isCourt ? 'court-card' : ''} ${card.rank === 12 ? 'two-card' : ''}`;
  el.dataset.id = String(card.id);
  if (opts.fanRot !== undefined) el.style.setProperty('--fan-rot', `${opts.fanRot.toFixed(2)}deg`);
  if (opts.fanY !== undefined) el.style.setProperty('--fan-y', `${opts.fanY.toFixed(1)}px`);

  el.innerHTML = `
    ${opts.groupTag ? `<span class="card-group-tag">${opts.groupTag}</span>` : ''}
    <div class="card-corner">
      <span class="card-rank">${RANKS[card.rank]}</span>
      <span class="card-suit-sm">${SUITS[card.suit]}</span>
    </div>
    <div class="card-center-suit">${SUITS[card.suit]}</div>
    <div class="card-corner bottom">
      <span class="card-rank">${RANKS[card.rank]}</span>
      <span class="card-suit-sm">${SUITS[card.suit]}</span>
    </div>
  `;
  if (opts.dealIndex !== undefined) {
    el.classList.add('deal-anim');
    el.style.animationDelay = `${opts.dealIndex * 28}ms`;
  }
  if (opts.interactive) {
    if (opts.unplayable) el.classList.add('unplayable');
    if (selectedIds.has(card.id)) el.classList.add('selected');
    if (hintedIds.has(card.id)) el.classList.add('hinted');
    if (opts.must3D && card.id === 0) el.classList.add('must-3d');

    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !currentSnapshot || !currentSnapshot.roundActive) return;
      e.preventDefault();
      AudioFX.click();
      hintedIds.clear();
      sweepActive = true;
      if (selectedIds.has(card.id)) {
        sweepMode = 'deselect';
        selectedIds.delete(card.id);
      } else {
        sweepMode = 'select';
        selectedIds.add(card.id);
      }
      renderHandAndControls(currentSnapshot, false);
    });

    el.addEventListener('pointerenter', () => {
      if (!sweepActive || !currentSnapshot || !currentSnapshot.roundActive) return;
      const had = selectedIds.has(card.id);
      if (sweepMode === 'select' && !had) {
        selectedIds.add(card.id);
        AudioFX.click();
        renderHandAndControls(currentSnapshot, false);
      } else if (sweepMode === 'deselect' && had) {
        selectedIds.delete(card.id);
        AudioFX.click();
        renderHandAndControls(currentSnapshot, false);
      }
    });
  }
  return el;
}

function syncSegActive(groupId: string, val: string) {
  const group = $(groupId);
  if (!group) return;
  group.querySelectorAll<HTMLButtonElement>('.seg-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.val === val);
  });
}

function renderFromSnapshot(snap: StateSnapshot, dealAnim: boolean) {
  const me = snap.players[snap.mySeat];
  const isHost = snap.mySeat === 0;
  const isMyTurn = snap.roundActive && snap.turn === snap.mySeat;

  // Room badge & pills
  const roomPill = $('roomPill');
  if (snap.isOnline && snap.roomCode) {
    roomPill.style.display = 'inline-flex';
    roomPill.textContent = `🔗 Room: ${snap.roomCode}`;
  } else {
    roomPill.style.display = 'none';
  }

  $('roundPill').textContent = activeStoryChapter ? `📖 Bab ${activeStoryChapter.id}` : `Ronde ${snap.round}`;
  const diffNames = { easy: 'Santai', normal: 'Standar', pro: 'Pro' };
  $('diffPill').textContent = `AI: ${diffNames[snap.settings.difficulty]}`;

  // Sync settings pills
  syncSegActive('segDiff', snap.settings.difficulty);
  syncSegActive('segSpeed', snap.settings.speed);
  syncSegActive('segStarter', snap.settings.starter);
  syncSegActive('segDiffLobby', snap.settings.difficulty);
  syncSegActive('segSpeedLobby', snap.settings.speed);

  // Lobby Modal visibility
  if (snap.phase === 'lobby' && snap.isOnline) {
    $('lobbyModal').classList.add('open');
    $('lobbyHomeView').style.display = 'none';
    $('lobbyRoomView').style.display = 'block';
    renderLobbyRoomView(snap);
  } else {
    $('lobbyModal').classList.remove('open');
  }

  // Relative Opponents
  for (let rel = 1; rel <= 3; rel++) {
    const absSeat = (snap.mySeat + rel) % 4;
    const p = snap.players[absSeat];

    $(`avatar-rel-${rel}`).textContent = p.avatar;
    $(`name-rel-${rel}`).textContent = p.name;
    $(`style-rel-${rel}`).textContent = p.isBot
      ? PERSONA_LABEL[p.persona]
      : p.connected
        ? (p.isHost ? '👑 Host' : '🟢 Online')
        : '🔴 Putus (AI)';
    $(`chips-rel-${rel}`).textContent = `🪙 ${p.chips.toLocaleString('id-ID')}`;

    const cntEl = $(`count-rel-${rel}`);
    cntEl.textContent = String(p.cardCount);
    cntEl.classList.toggle('low', p.cardCount <= 2 && snap.roundActive);

    const badge = $(`badge-rel-${rel}`);
    badge.classList.toggle('active-turn', snap.roundActive && snap.turn === absSeat);
    badge.classList.toggle('passed', p.passed);
    badge.classList.toggle('danger', p.cardCount <= 2 && snap.roundActive);

    const fan = $(`fan-rel-${rel}`);
    fan.innerHTML = '';
    const showCount = Math.min(p.cardCount, 13);
    for (let k = 0; k < showCount; k++) {
      const mb = document.createElement('div');
      mb.className = 'mini-back';
      fan.appendChild(mb);
    }
  }

  // Turn banner & dock spotlight
  const banner = $('turnBanner');
  banner.classList.toggle('my-turn-banner', isMyTurn);
  $('playerDock').classList.toggle('my-turn', isMyTurn);

  if (!snap.roundActive) {
    $('turnText').textContent = snap.phase === 'lobby' ? 'Menunggu permainan dimulai...' : 'Ronde selesai';
  } else if (isMyTurn) {
    $('turnText').textContent = snap.mustInclude3D
      ? 'Giliran Anda! Wajib sertakan 3♦'
      : snap.tablePlay
        ? `Giliran Anda — Kalahkan ${snap.tablePlay.combo.name}`
        : 'Giliran Anda — Kontrol Meja (Bebas Jalan!)';
  } else {
    const activePl = snap.players[snap.turn];
    $('turnText').textContent = activePl.isBot
      ? `${activePl.name} (AI) sedang berpikir...`
      : `Menunggu giliran ${activePl.name}...`;
  }

  // Pass progress indicator (3 dots)
  const passEl = $('passProgress');
  if (snap.tablePlay && snap.roundActive) {
    passEl.style.display = 'inline-flex';
    passEl.innerHTML = `<span>Lewat:</span>` + [0, 1, 2].map(i => `<span class="pass-dot ${i < snap.passCount ? 'filled' : ''}"></span>`).join('');
  } else {
    passEl.style.display = 'none';
  }

  // Center table cards + faded previous play ghost
  const prevGhostEl = $('prevGhostCards');
  const playedCardsEl = $('playedCards');
  const playedMetaEl = $('playedMeta');
  const emptyHintEl = $('emptyHint');
  const typeBadge = $('tableTypeBadge');

  prevGhostEl.innerHTML = '';
  playedCardsEl.innerHTML = '';

  if (snap.prevTablePlay && snap.tablePlay) {
    snap.prevTablePlay.combo.cards.forEach(c => prevGhostEl.appendChild(createCardEl(c, {})));
  }

  if (snap.tablePlay) {
    emptyHintEl.style.display = 'none';
    typeBadge.style.display = 'block';
    const tName =
      snap.tablePlay.combo.type === 'single' ? (snap.tablePlay.combo.isTwoSingle ? 'SINGLE 2 (BISA DI-BOM!)' : 'SINGLE • 1 KARTU')
      : snap.tablePlay.combo.type === 'pair' ? 'PAIR • 2 KARTU'
      : snap.tablePlay.combo.type === 'trips' ? 'TRIS • 3 KARTU'
      : 'KOMBINASI 5 KARTU';
    typeBadge.textContent = tName;

    snap.tablePlay.combo.cards.forEach(c => playedCardsEl.appendChild(createCardEl(c, {})));
    const ownerName = snap.players[snap.tablePlay.playerIdx].name;
    playedMetaEl.textContent = `${ownerName} • ${snap.tablePlay.combo.name}`;
  } else {
    emptyHintEl.style.display = 'block';
    typeBadge.style.display = 'none';
    playedMetaEl.textContent = '';
  }

  // My footer info
  $('myProfileLabel').innerHTML = `${me.avatar} <strong>${me.name}</strong>${me.isHost && snap.isOnline ? ' (Host)' : ''}`;
  $('chips-rel-0').textContent = `🪙 ${me.chips.toLocaleString('id-ID')}`;
  $('count-rel-0').textContent = String(snap.myHand.length);
  $('wins-rel-0').textContent = String(me.wins);

  renderHandAndControls(snap, dealAnim);
  renderTrackerAndLogs(snap);

  if (snap.phase === 'round_end' && snap.roundResult) {
    renderResultModal(snap.roundResult, isHost, snap.mySeat);
    $('resultModal').classList.add('open');
  } else {
    $('resultModal').classList.remove('open');
  }
}

function renderLobbyRoomView(snap: StateSnapshot) {
  const isHost = snap.mySeat === 0;
  const humans = snap.players.filter(p => !p.isBot).length;
  $('lobbyHumanCount').textContent = `${humans} / 4 Pemain`;
  $('displayRoomCode').textContent = snap.roomCode || '-----';
  $('lobbyHostSettings').style.display = isHost ? 'flex' : 'none';

  const list = $('lobbySeatsList');
  list.innerHTML = '';
  snap.players.forEach(p => {
    const row = document.createElement('div');
    row.className = `lobby-seat-row ${p.isBot ? '' : 'human'}`;
    const tagCls = p.isHost ? 'host' : p.isBot ? '' : 'human';
    const tagTxt = p.isHost ? '👑 HOST' : p.isBot ? '🤖 AI BOT (Otomatis)' : '🟢 PEMAIN';

    row.innerHTML = `
      <div class="seat-left-info">
        <div class="avatar" style="width:32px;height:32px;font-size:16px">${p.avatar}</div>
        <div>
          <div style="font-size:13px;font-weight:800">${p.name} ${p.seat === snap.mySeat ? '(Anda)' : ''}</div>
          <div style="font-size:11px;color:var(--text-muted)">Kursi ${p.seat + 1} ${p.isBot ? '• ' + PERSONA_LABEL[p.persona].replace('🤖 ', '') : '• Siap bermain'}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <span class="seat-tag ${tagCls}">${tagTxt}</span>
      </div>
    `;

    if (isHost && !p.isBot && !p.isHost) {
      const kickBtn = document.createElement('button');
      kickBtn.className = 'icon-btn';
      kickBtn.style.height = '26px';
      kickBtn.style.fontSize = '11px';
      kickBtn.textContent = 'Keluarkan';
      kickBtn.addEventListener('click', () => {
        const target = hostState.players[p.seat];
        if (target.peerId) peerManager.disconnectClient(target.peerId, 'Dikeluarkan oleh Host.');
        hostState.players[p.seat] = makeBotForSeat(p.seat);
        broadcastState();
      });
      row.lastElementChild?.appendChild(kickBtn);
    }
    list.appendChild(row);
  });

  const startBtn = $<HTMLButtonElement>('btnHostStartGame');
  if (isHost) {
    startBtn.style.display = 'inline-flex';
    startBtn.textContent = `🚀 Mulai (${humans} Pemain + ${4 - humans} AI)`;
    $('lobbyRoomStatus').textContent = '';
  } else {
    startBtn.style.display = 'none';
    $('lobbyRoomStatus').className = 'lobby-status-msg ok';
    $('lobbyRoomStatus').textContent = '✓ Terhubung! Menunggu Host memulai permainan...';
  }
}

function renderHandAndControls(snap: StateSnapshot, dealAnim: boolean) {
  const handEl = $('playerHand');
  handEl.innerHTML = '';

  const tableCombo = snap.tablePlay ? snap.tablePlay.combo : null;
  const isMyTurn = snap.roundActive && snap.turn === snap.mySeat;
  const legal = isMyTurn ? getLegalMoves(snap.myHand, tableCombo, snap.mustInclude3D) : [];
  const playableIds = isMyTurn ? getPlayableCardIds(snap.myHand, tableCombo, snap.mustInclude3D) : new Set<number>();

  let displayCards: Array<{ card: Card; groupTag?: string }>;
  if (sortMode === 'combo') {
    displayCards = sortHandByCombos(snap.myHand);
  } else if (sortMode === 'suit') {
    displayCards = snap.myHand
      .slice()
      .sort((a, b) => a.suit - b.suit || a.rank - b.rank)
      .map(card => ({ card }));
  } else {
    displayCards = snap.myHand
      .slice()
      .sort((a, b) => a.id - b.id)
      .map(card => ({ card }));
  }

  const total = displayCards.length;
  const mid = (total - 1) / 2;
  displayCards.forEach((item, idx) => {
    const unplayable = isMyTurn && !playableIds.has(item.card.id);
    const norm = total > 1 ? (idx - mid) / Math.max(1, mid) : 0; // -1 .. +1
    const fanRot = norm * Math.min(6.5, total * 0.55);
    const fanY = norm * norm * Math.min(12, total * 0.9);
    handEl.appendChild(
      createCardEl(item.card, {
        interactive: true,
        must3D: snap.mustInclude3D,
        unplayable,
        groupTag: item.groupTag,
        dealIndex: dealAnim ? idx : undefined,
        fanRot,
        fanY
      })
    );
  });

  const selectedCards = snap.myHand.filter(c => selectedIds.has(c.id));
  const feedback = explainSelection(selectedCards, tableCombo, snap.mustInclude3D, isMyTurn, legal.length > 0);

  const readout = $('selectionReadout');
  readout.className = `selection-readout ${feedback.tone === 'neutral' ? '' : feedback.tone}`;
  readout.textContent = feedback.message;

  const btnPlay = $<HTMLButtonElement>('btnPlay');
  btnPlay.disabled = !(isMyTurn && feedback.valid);
  btnPlay.classList.toggle('bom-mode', feedback.isBom);
  btnPlay.textContent = feedback.isBom ? '💥 BOM!' : 'Banting!';

  const btnPass = $<HTMLButtonElement>('btnPass');
  const canPass = isMyTurn && snap.tablePlay !== null;
  btnPass.disabled = !canPass;
  btnPass.classList.toggle('must-pass', canPass && legal.length === 0);

  $<HTMLButtonElement>('btnHint').disabled = !isMyTurn;
  $<HTMLButtonElement>('btnClear').disabled = selectedCards.length === 0;

  // Quick Combo Pickers with live legal counts
  const singleCnt = legal.filter(m => m.type === 'single').length;
  const pairCnt = legal.filter(m => m.type === 'pair').length;
  const tripsCnt = legal.filter(m => m.type === 'trips').length;
  const fiveCnt = legal.filter(m => m.type === 'five').length;

  const updatePicker = (id: string, label: string, cnt: number) => {
    const b = $<HTMLButtonElement>(id);
    b.disabled = cnt === 0;
    b.classList.toggle('has-opt', cnt > 0);
    b.textContent = cnt > 0 ? `${label} (${cnt})` : label;
  };
  updatePicker('btnPickSingle', 'Single', singleCnt);
  updatePicker('btnPickPair', 'Pair', pairCnt);
  updatePicker('btnPickTrips', 'Tris', tripsCnt);
  updatePicker('btnPickFive', '5-Kartu', fiveCnt);
}

function renderTrackerAndLogs(snap: StateSnapshot) {
  const playedSet = new Set(snap.playedCardIds);

  // Visual suit status for 2s (rank 12) and Aces (rank 11)
  const renderKeyRow = (elId: string, rank: number) => {
    const row = $(elId);
    row.innerHTML = '';
    for (let s = 3; s >= 0; s--) {
      const id = rank * 4 + s;
      const isOut = playedSet.has(id);
      const chip = document.createElement('div');
      chip.className = `hc-chip ${SUIT_COLORS[s]} ${isOut ? 'out' : ''}`;
      chip.textContent = `${RANKS[rank]}${SUITS[s]}`;
      chip.title = isOut ? 'Sudah keluar ke meja' : 'Masih belum dimainkan';
      row.appendChild(chip);
    }
  };
  renderKeyRow('keyTwosRow', 12);
  renderKeyRow('keyAcesRow', 11);

  const grid = $('trackerGrid');
  grid.innerHTML = '';
  for (let r = 12; r >= 0; r--) {
    let remaining = 4;
    for (let s = 0; s < 4; s++) {
      if (playedSet.has(r * 4 + s)) remaining--;
    }
    const cell = document.createElement('div');
    cell.className = `tracker-cell ${remaining === 0 ? 'zero' : ''} ${r >= 11 && remaining > 0 ? 'hot' : ''}`;
    cell.innerHTML = `<span>${RANKS[r]}</span><span class="t-cnt">${remaining}</span>`;
    grid.appendChild(cell);
  }

  const logList = $('logList');
  logList.innerHTML = '';
  snap.logs.forEach(entry => {
    const div = document.createElement('div');
    div.className = `log-item ${entry.cls}`;
    div.textContent = entry.text;
    logList.appendChild(div);
  });
}

function renderResultModal(res: RoundResult, isHost: boolean, mySeat: number) {
  $('resTitle').textContent =
    res.winnerSeat === mySeat
      ? (res.isDragon ? '🐉 DRAGON! ANDA MENANG MUTLAK!' : `🏆 ANDA MENANG RONDE ${res.round}!`)
      : `🎯 ${res.winnerName} Memenangkan Ronde ${res.round}`;
  $('resSub').textContent = `Total chip yang dimenangkan: +${res.totalWon.toLocaleString('id-ID')} chip.`;

  const tbody = $('resBody');
  tbody.innerHTML = '';
  res.rows.forEach(r => {
    const tr = document.createElement('tr');
    if (r.isWin) tr.className = 'winner-row';
    tr.innerHTML = `
      <td><strong>${r.name}</strong>${r.seat === mySeat ? ' (Anda)' : ''}</td>
      <td>${r.left} kartu</td>
      <td>${r.multNote}</td>
      <td class="${r.delta >= 0 ? 'delta-pos' : 'delta-neg'}">${r.delta >= 0 ? '+' : ''}${r.delta.toLocaleString('id-ID')}</td>
      <td>🪙 ${r.chips.toLocaleString('id-ID')}</td>
    `;
    tbody.appendChild(tr);
  });

  const nextBtn = $<HTMLButtonElement>('btnNextRound');
  const backBtn = $<HTMLButtonElement>('btnBackToLobby');
  if (isHost) {
    nextBtn.style.display = 'inline-flex';
    backBtn.textContent = currentSnapshot?.isOnline ? 'Kembali ke Lobby' : 'Menu Utama';
  } else {
    nextBtn.style.display = 'none';
    backBtn.textContent = 'Keluar Ruangan';
    $('resSub').textContent += ' • Menunggu Host memulai ronde berikutnya...';
  }
}

/* =========================================================
 * USER ACTIONS & INTERACTIVE TUTORIAL
 * ========================================================= */
function renderTutorialStep() {
  $('tutStepBadge').textContent = `Langkah ${tutStep} / 3`;
  for (let i = 1; i <= 3; i++) {
    $(`tutSlide-${i}`).style.display = i === tutStep ? 'block' : 'none';
  }
  $<HTMLButtonElement>('btnTutPrev').disabled = tutStep === 1;
  $('btnTutNext').textContent = tutStep === 3 ? 'Mengerti, Mulai Main! ✓' : 'Lanjut →';
}

function openTutorial() {
  tutStep = 1;
  renderTutorialStep();
  $('tutorialModal').classList.add('open');
}

$('btnTutorial').addEventListener('click', openTutorial);
$('btnOpenTutFromHome').addEventListener('click', openTutorial);
$('btnTutPrev').addEventListener('click', () => {
  if (tutStep > 1) { tutStep--; renderTutorialStep(); }
});
$('btnTutNext').addEventListener('click', () => {
  if (tutStep < 3) { tutStep++; renderTutorialStep(); }
  else {
    localStorage.setItem('cb_tut_seen', '1');
    $('tutorialModal').classList.remove('open');
  }
});
$('btnTutSkip').addEventListener('click', () => {
  localStorage.setItem('cb_tut_seen', '1');
  $('tutorialModal').classList.remove('open');
});

// Floating Cheat Sheet
$('btnCheatSheet').addEventListener('click', () => {
  const open = $('cheatPopover').classList.toggle('open');
  $('btnCheatSheet').classList.toggle('active', open);
});
$('btnCloseCheat').addEventListener('click', () => {
  $('cheatPopover').classList.remove('open');
  $('btnCheatSheet').classList.remove('active');
});

function syncProfileFromInputs() {
  const user = accountManager.getUser();
  if (user.isGuest) {
    const input = $<HTMLInputElement>('inputNickname');
    myProfile.name = input.value.trim().slice(0, 16) || 'Tamu';
    accountManager.updateGuestIdentity(myProfile.name, myProfile.avatar);
  } else {
    myProfile.name = user.username;
    myProfile.avatar = user.avatar;
  }
  syncAccountUI();
}

function setLobbyError(msg: string, isOk = false) {
  const el = $('lobbyErrorMsg');
  el.textContent = msg;
  el.className = `lobby-status-msg ${isOk ? 'ok' : ''}`;
}

function leaveToHomeMenu() {
  if (hostState.aiTimer) clearTimeout(hostState.aiTimer);
  peerManager.destroy();
  activeStoryChapter = null;
  hostState.isOnline = false;
  hostState.roomCode = null;
  hostState.phase = 'lobby';
  hostState.roundActive = false;
  currentSnapshot = null;
  lastRenderedRound = 0;
  wasMyTurn = false;
  $('resultModal').classList.remove('open');
  $('dialogueModal').classList.remove('open');
  $('lobbyModal').classList.add('open');
  $('lobbyHomeView').style.display = 'flex';
  $('lobbyRoomView').style.display = 'none';
  setLobbyError('');
  syncAccountUI();
  const url = new URL(window.location.href);
  if (url.searchParams.has('room')) {
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }
}

$('btnStartSolo').addEventListener('click', () => {
  syncProfileFromInputs();
  peerManager.destroy();
  activeStoryChapter = null;
  hostState.isOnline = false;
  hostState.roomCode = null;
  hostState.round = 1;
  hostState.lastWinner = null;
  hostState.logs = [];
  lastRenderedRound = 0;
  applyActiveCosmetics();
  initHostPlayers();
  hostStartRound();
});

$('btnCreateRoom').addEventListener('click', () => {
  syncProfileFromInputs();
  activeStoryChapter = null;
  setLobbyError('Membuka ruangan online...', true);
  hostState.isOnline = true;
  hostState.phase = 'lobby';
  hostState.round = 1;
  hostState.lastWinner = null;
  hostState.logs = [];
  lastRenderedRound = 0;
  applyActiveCosmetics();
  initHostPlayers();

  peerManager.startHost({
    onReady: code => {
      hostState.roomCode = code;
      setLobbyError('');
      AudioFX.join();
      broadcastState();
    },
    onError: msg => setLobbyError(msg),
    onClientMessage: handleClientMessage,
    onClientDisconnect: handleClientDisconnect
  });
});

$('btnJoinRoom').addEventListener('click', () => {
  syncProfileFromInputs();
  const code = $<HTMLInputElement>('inputRoomCode').value.trim().toUpperCase();
  if (code.length < 4) {
    setLobbyError('Masukkan kode ruangan (5 huruf/angka).');
    return;
  }
  setLobbyError(`Menghubungkan ke ruangan ${code}...`, true);

  peerManager.joinRoom(code, myProfile.name, myProfile.avatar, {
    onConnected: () => setLobbyError('Terhubung! Menunggu kursi dari Host...', true),
    onMessage: (msg: HostMessage) => {
      if (msg.type === 'WELCOME') {
        setLobbyError('');
        AudioFX.join();
        applySnapshot(msg.snapshot);
      } else if (msg.type === 'STATE') {
        applySnapshot(msg.snapshot);
      } else if (msg.type === 'REJECT' || msg.type === 'KICKED') {
        peerManager.destroy();
        leaveToHomeMenu();
        setLobbyError(msg.reason);
      }
    },
    onDisconnect: reason => {
      leaveToHomeMenu();
      setLobbyError(reason);
    },
    onError: err => setLobbyError(err)
  });
});

$('btnHostStartGame').addEventListener('click', () => {
  if (peerManager.role !== 'host') return;
  hostStartRound();
});

$('btnLeaveRoom').addEventListener('click', () => leaveToHomeMenu());

function getInviteUrl(): string {
  const code = currentSnapshot?.roomCode || hostState.roomCode || '';
  return `${window.location.origin}${window.location.pathname}?room=${code}`;
}

$('btnCopyCode').addEventListener('click', () => {
  const code = currentSnapshot?.roomCode || hostState.roomCode;
  if (!code) return;
  navigator.clipboard?.writeText(code).catch(() => {});
  showToast(`📋 Kode ruangan "${code}" disalin!`);
});

$('btnCopyLink').addEventListener('click', () => {
  navigator.clipboard?.writeText(getInviteUrl()).catch(() => {});
  showToast('🔗 Link undangan berhasil disalin!');
});

$('btnCopyWA').addEventListener('click', () => {
  const code = currentSnapshot?.roomCode || hostState.roomCode || '';
  const text = `Yuk main Capsa Banting Pro bareng! ♠️🔥\nKode Ruangan: *${code}*\nLangsung gabung lewat link ini:\n${getInviteUrl()}`;
  navigator.clipboard?.writeText(text).catch(() => {});
  showToast('💬 Teks undangan siap ditempel ke WhatsApp/Chat!');
});

$('roomPill').addEventListener('click', () => {
  navigator.clipboard?.writeText(getInviteUrl()).catch(() => {});
  showToast('🔗 Link undangan disalin — bagikan ke teman!');
});

// Gameplay buttons
$('btnPlay').addEventListener('click', () => {
  if (!currentSnapshot || !currentSnapshot.roundActive || currentSnapshot.turn !== currentSnapshot.mySeat) return;
  const selected = currentSnapshot.myHand.filter(c => selectedIds.has(c.id));
  const combo = evaluateCombo(selected);
  const tableCombo = currentSnapshot.tablePlay ? currentSnapshot.tablePlay.combo : null;
  if (!combo) return;
  if (currentSnapshot.mustInclude3D && !combo.cards.some(c => c.id === 0)) return;
  if (!canBeat(combo, tableCombo)) return;

  selectedIds.clear();
  hintedIds.clear();

  if (peerManager.role === 'guest') {
    peerManager.sendToHost({ type: 'PLAY', cardIds: combo.cards.map(c => c.id) });
  } else {
    hostExecutePlay(0, combo);
  }
});

$('btnPass').addEventListener('click', () => {
  if (!currentSnapshot || !currentSnapshot.roundActive || currentSnapshot.turn !== currentSnapshot.mySeat || !currentSnapshot.tablePlay) return;
  selectedIds.clear();
  hintedIds.clear();
  if (peerManager.role === 'guest') {
    peerManager.sendToHost({ type: 'PASS' });
  } else {
    hostExecutePass(0);
  }
});

$('btnClear').addEventListener('click', () => {
  selectedIds.clear();
  hintedIds.clear();
  if (currentSnapshot) renderHandAndControls(currentSnapshot, false);
});

$('btnSort').addEventListener('click', () => {
  sortMode = sortMode === 'rank' ? 'suit' : sortMode === 'suit' ? 'combo' : 'rank';
  const labels = { rank: '⇅ Urut: Nilai', suit: '⇅ Urut: Kembang', combo: '⇅ Urut: Kombo' };
  $('btnSort').textContent = labels[sortMode];
  AudioFX.click();
  if (currentSnapshot) renderHandAndControls(currentSnapshot, false);
});

function pickQuickCombo(type: 'single' | 'pair' | 'trips' | 'five') {
  if (!currentSnapshot || !currentSnapshot.roundActive || currentSnapshot.turn !== currentSnapshot.mySeat) return;
  const tableCombo = currentSnapshot.tablePlay ? currentSnapshot.tablePlay.combo : null;
  const legal = getLegalMoves(currentSnapshot.myHand, tableCombo, currentSnapshot.mustInclude3D).filter(m => m.type === type);
  if (legal.length === 0) return;
  const idx = pickerCursor[type] % legal.length;
  pickerCursor[type] = idx + 1;
  selectedIds = new Set(legal[idx].cards.map(c => c.id));
  hintedIds.clear();
  AudioFX.click();
  renderHandAndControls(currentSnapshot, false);
}

$('btnPickSingle').addEventListener('click', () => pickQuickCombo('single'));
$('btnPickPair').addEventListener('click', () => pickQuickCombo('pair'));
$('btnPickTrips').addEventListener('click', () => pickQuickCombo('trips'));
$('btnPickFive').addEventListener('click', () => pickQuickCombo('five'));

$('btnHint').addEventListener('click', () => {
  if (!currentSnapshot || !currentSnapshot.roundActive || currentSnapshot.turn !== currentSnapshot.mySeat) return;
  const nextSeat = (currentSnapshot.mySeat + 1) % 4;
  const rec = chooseAIMove({
    hand: currentSnapshot.myHand,
    persona: 'counter',
    difficulty: 'pro',
    tableCombo: currentSnapshot.tablePlay ? currentSnapshot.tablePlay.combo : null,
    mustInclude3D: currentSnapshot.mustInclude3D,
    opponentCardCounts: currentSnapshot.players.filter(p => p.seat !== currentSnapshot!.mySeat).map(p => p.cardCount),
    nextPlayerCardCount: currentSnapshot.players[nextSeat].cardCount
  });

  AudioFX.click();
  if (!rec) {
    selectedIds.clear();
    hintedIds.clear();
    renderHandAndControls(currentSnapshot, false);
    const readout = $('selectionReadout');
    readout.className = 'selection-readout warn';
    readout.textContent = '💡 Saran Taktis: Sebaiknya LEWAT untuk simpan kartu kuat.';
  } else {
    selectedIds = new Set(rec.cards.map(c => c.id));
    hintedIds = new Set(rec.cards.map(c => c.id));
    renderHandAndControls(currentSnapshot, false);
  }
});

// Quick Emotes
document.querySelectorAll<HTMLButtonElement>('.emote-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const text = btn.dataset.emote || '';
    if (!text || !currentSnapshot) return;
    if (peerManager.role === 'guest') {
      peerManager.sendToHost({ type: 'EMOTE', text });
    } else {
      broadcastState({ sound: 'emote', bubble: { seat: 0, text, cls: 'emote' } });
    }
  });
});

// Lobby Avatar picker (scoped to #avatarPicker)
$<HTMLInputElement>('inputNickname').value = myProfile.name;
$('avatarPicker').querySelectorAll<HTMLButtonElement>('.av-opt').forEach(btn => {
  btn.classList.toggle('active', btn.dataset.av === myProfile.avatar);
  btn.addEventListener('click', () => {
    $('avatarPicker').querySelectorAll('.av-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    myProfile.avatar = btn.dataset.av || '😎';
    accountManager.updateGuestIdentity(myProfile.name, myProfile.avatar);
    syncAccountUI();
    AudioFX.click();
  });
});

// Top bar & Modals
$('btnOpenMenu').addEventListener('click', () => {
  if (currentSnapshot && currentSnapshot.isOnline && peerManager.role === 'host' && currentSnapshot.phase !== 'lobby') {
    if (!confirm('Kembali ke Lobby akan menghentikan ronde ini. Lanjutkan?')) return;
    if (hostState.aiTimer) clearTimeout(hostState.aiTimer);
    hostState.phase = 'lobby';
    hostState.roundActive = false;
    broadcastState();
    return;
  }
  leaveToHomeMenu();
});

$('btnTracker').addEventListener('click', () => {
  $('sideDrawer').classList.toggle('open');
  $('btnTracker').classList.toggle('active');
});
$('btnCloseDrawer').addEventListener('click', () => {
  $('sideDrawer').classList.remove('open');
  $('btnTracker').classList.remove('active');
});

$('btnRules').addEventListener('click', () => $('rulesModal').classList.add('open'));
$('btnCloseRules').addEventListener('click', () => $('rulesModal').classList.remove('open'));

$('btnSettings').addEventListener('click', () => {
  const isGuest = peerManager.role === 'guest';
  $('settingsSub').textContent = isGuest
    ? 'Hanya Host yang dapat mengubah pengaturan meja.'
    : 'Sesuaikan kecerdasan AI dan kecepatan permainan.';
  $<HTMLButtonElement>('btnRestartRound').style.display = isGuest ? 'none' : 'inline-flex';
  $('settingsModal').classList.add('open');
});
$('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.remove('open'));
$('btnSaveSettings').addEventListener('click', () => {
  $('settingsModal').classList.remove('open');
  if (peerManager.role !== 'guest' && currentSnapshot) broadcastState();
});

$('btnSound').addEventListener('click', () => {
  const next = !AudioFX.isEnabled();
  AudioFX.setEnabled(next);
  $('btnSound').textContent = next ? '🔊' : '🔇';
  $('btnSound').classList.toggle('active', next);
});

function bindSeg<K extends keyof GameSettings>(groupId: string, key: K) {
  const group = $(groupId);
  if (!group) return;
  group.querySelectorAll<HTMLButtonElement>('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (peerManager.role === 'guest') return;
      hostState.settings[key] = btn.dataset.val as GameSettings[K];
      syncSegActive(groupId, btn.dataset.val || '');
      if (currentSnapshot) broadcastState();
    });
  });
}
bindSeg('segDiff', 'difficulty');
bindSeg('segSpeed', 'speed');
bindSeg('segStarter', 'starter');
bindSeg('segDiffLobby', 'difficulty');
bindSeg('segSpeedLobby', 'speed');

$('btnRestartRound').addEventListener('click', () => {
  if (peerManager.role === 'guest') return;
  $('settingsModal').classList.remove('open');
  if (currentSnapshot) {
    lastRenderedRound = 0;
    hostStartRound();
  }
});

$('btnNextRound').addEventListener('click', () => {
  if (peerManager.role === 'guest') return;
  hostState.round++;
  hostStartRound();
});

$('btnBackToLobby').addEventListener('click', () => {
  if (peerManager.role === 'host' && hostState.isOnline) {
    hostState.phase = 'lobby';
    hostState.roundActive = false;
    broadcastState();
  } else {
    leaveToHomeMenu();
  }
});

['rulesModal', 'settingsModal', 'tutorialModal', 'authModal', 'shopModal'].forEach(id => {
  $(id).addEventListener('click', e => {
    if (e.target === $(id)) $(id).classList.remove('open');
  });
});

window.addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (
    $('lobbyModal').classList.contains('open') ||
    $('tutorialModal').classList.contains('open') ||
    $('authModal').classList.contains('open') ||
    $('shopModal').classList.contains('open')
  ) return;
  if (e.key === 'Enter') $('btnPlay').click();
  else if (e.key.toLowerCase() === 'p') $('btnPass').click();
  else if (e.key.toLowerCase() === 'h') $('btnHint').click();
  else if (e.key.toLowerCase() === 'c') $('btnClear').click();
  else if (e.key.toLowerCase() === 's') $('btnSort').click();
});

/* =========================================================
 * ACCOUNT, AUTH, SAVE PROGRESS & COSMETIC SHOP CONTROLLER
 * ========================================================= */
function applyActiveCosmetics() {
  const user = accountManager.getUser();
  const shell = $('appShell');
  const tableId = activeStoryChapter ? activeStoryChapter.tableTheme : (user.progress.activeTable || 'emerald');
  shell.setAttribute('data-table', tableId);
  shell.setAttribute('data-deck', user.progress.activeDeck || 'classic');
  shell.setAttribute('data-fx', user.progress.activeEffect || 'classic');
}

function updateHomeShowcaseAndStory() {
  const user = accountManager.getUser();
  const p = user.progress;
  const completed = p.storyCompletedChapters || [];
  const starsMap = p.storyStars || {};
  const totalStars = Object.values(starsMap).reduce((sum, s) => sum + s, 0);
  const nextChapter =
    STORY_CHAPTERS.find(c => !completed.includes(c.id)) || STORY_CHAPTERS[STORY_CHAPTERS.length - 1];

  $('homeStoryTitle').textContent = completed.length >= STORY_CHAPTERS.length
    ? '🏆 Saga Nusantara (Tamat!)'
    : 'Saga Peta VIP Nusantara';
  $('homeStorySub').textContent = completed.length >= STORY_CHAPTERS.length
    ? `Semua ${STORY_CHAPTERS.length} Level ditaklukkan (⭐ ${totalStars}/${STORY_CHAPTERS.length * 3})! Pilih level mana saja untuk duel ulang.`
    : `${nextChapter.title} • Hadiah +${nextChapter.rewardCoins} 🪙`;
  $('homeStoryFill').style.width = `${Math.round((completed.length / STORY_CHAPTERS.length) * 100)}%`;
  $('homeStoryPct').textContent = `${completed.length} / ${STORY_CHAPTERS.length} Level • ⭐ ${totalStars}`;
  $('homeStoryBoss').textContent = nextChapter.bossAvatar;

  const deck = CARD_DECKS.find(d => d.id === p.activeDeck) || CARD_DECKS[0];
  const table = TABLE_THEMES.find(t => t.id === p.activeTable) || TABLE_THEMES[0];
  const fx = VISUAL_EFFECTS.find(f => f.id === (p.activeEffect || 'classic')) || VISUAL_EFFECTS[0];
  $('showcaseDeckLabel').textContent = `Deck: ${deck.name}`;
  $('showcaseFxLabel').textContent = `Meja: ${table.name} • Efek: ${fx.name}`;
}

function syncAccountUI() {
  const user = accountManager.getUser();
  const p = user.progress;
  const lvl = getLevelFromXp(p.xp);
  const title = getRankTitle(p.wins, p.coins, user.isAdmin);
  const ownedEffects = p.ownedEffects || ['classic'];

  myProfile = { name: user.username, avatar: user.avatar };
  applyActiveCosmetics();
  updateHomeShowcaseAndStory();

  // Top bar wallet & account button
  $('walletCoins').textContent = user.isAdmin ? '∞ 999K' : p.coins.toLocaleString('id-ID');
  $('shopCoins').textContent = user.isAdmin ? '∞ VIP' : p.coins.toLocaleString('id-ID');

  const canDaily = accountManager.canClaimDailyBonus();
  $('btnDailyBonusTop').style.display = canDaily ? 'inline-flex' : 'none';

  const accBtn = $('btnOpenAccount');
  accBtn.classList.toggle('is-admin', user.isAdmin);
  if (user.isGuest) {
    accBtn.textContent = '👤 Masuk';
  } else if (user.isAdmin) {
    accBtn.textContent = '👑 ADMIN VIP';
  } else {
    accBtn.textContent = `${user.avatar} ${user.username} (Lv.${lvl.level})`;
  }

  // Lobby Account Strip
  $('lasAvatar').textContent = user.avatar;
  if (user.isGuest) {
    $('lasName').textContent = `Mode Tamu (${user.username})`;
    $('lasMeta').textContent = `🪙 ${p.coins.toLocaleString('id-ID')} Koin • Buat akun untuk +500 🪙 & simpan permanen!`;
    $('btnLobbyAuth').textContent = '👤 Login / Daftar';
    $('guestProfileBox').style.display = 'flex';
    $<HTMLInputElement>('inputNickname').value = user.username;
  } else if (user.isAdmin) {
    $('lasName').textContent = `👑 Admin VIP • Semua Tampilan & Efek Terbuka!`;
    $('lasMeta').textContent = `🪙 Unlimited • ${TABLE_THEMES.length} Meja + ${CARD_DECKS.length} Kartu + ${VISUAL_EFFECTS.length} Efek Visual`;
    $('btnLobbyAuth').textContent = '👑 Profil Admin';
    $('guestProfileBox').style.display = 'none';
  } else {
    $('lasName').textContent = `${user.username} • Lv.${lvl.level} (${title})`;
    $('lasMeta').textContent = `🪙 ${p.coins.toLocaleString('id-ID')} Koin • Menang ${p.wins}/${p.gamesPlayed} • 💾 Tersimpan`;
    $('btnLobbyAuth').textContent = '👤 Profil & Save';
    $('guestProfileBox').style.display = 'none';
  }

  // Profile modal stats
  $('profAvatar').textContent = user.avatar;
  $('profName').textContent = user.username;
  $('profLevel').textContent = user.isAdmin ? '👑 ADMIN' : `Lv. ${lvl.level}`;
  $('profRankTitle').textContent = `Gelar: ${title}`;
  $('profXpFill').style.width = user.isAdmin ? '100%' : `${Math.min(100, Math.round((lvl.currentXp / lvl.nextLevelXp) * 100))}%`;
  $('profXpLabel').textContent = user.isAdmin ? 'MAX LEVEL • VIP ALL-UNLOCKED' : `${lvl.currentXp} / ${lvl.nextLevelXp} XP menuju Lv. ${lvl.level + 1}`;
  $('profCoins').textContent = user.isAdmin ? '🪙 ∞ VIP' : `🪙 ${p.coins.toLocaleString('id-ID')}`;
  $('adminVipBanner').style.display = user.isAdmin ? 'flex' : 'none';

  $('stGames').textContent = String(p.gamesPlayed);
  $('stWins').textContent = String(p.wins);
  $('stRate').textContent = p.gamesPlayed > 0 ? `${Math.round((p.wins / p.gamesPlayed) * 100)}%` : '0%';
  $('stStreak').textContent = String(p.bestStreak);
  $('stBombs').textContent = String(p.bombsLanded);
  const totalItems = TABLE_THEMES.length + CARD_DECKS.length + VISUAL_EFFECTS.length;
  const ownedCount = p.ownedTables.length + p.ownedDecks.length + ownedEffects.length;
  $('stItems').textContent = `${ownedCount}/${totalItems}`;

  const dailyBtn = $<HTMLButtonElement>('btnClaimDailyProfile');
  if (canDaily) {
    dailyBtn.disabled = false;
    dailyBtn.textContent = 'Klaim +250 🪙';
    $('dailyBonusDesc').textContent = 'Bonus harian siap diklaim sekarang!';
  } else {
    dailyBtn.disabled = true;
    dailyBtn.textContent = '✓ Sudah Diklaim';
    $('dailyBonusDesc').textContent = 'Kembali lagi besok untuk +250 Koin gratis.';
  }
}

function setAuthTab(mode: 'login' | 'register') {
  authMode = mode;
  $('tabLogin').classList.toggle('active', mode === 'login');
  $('tabRegister').classList.toggle('active', mode === 'register');
  $('authAvatarGroup').style.display = mode === 'register' ? 'flex' : 'none';
  $('btnAuthSubmit').textContent = mode === 'login' ? '🔑 Masuk ke Akun' : '✨ Buat Akun (+500 🪙 Bonus)';
  $('authMsg').textContent = '';
}

function openAuthModal() {
  const user = accountManager.getUser();
  syncAccountUI();
  if (user.isGuest) {
    $('authGuestView').style.display = 'block';
    $('authProfileView').style.display = 'none';
    setAuthTab(authMode);
  } else {
    $('authGuestView').style.display = 'none';
    $('authProfileView').style.display = 'block';
    $('saveCodeMsg').textContent = '';
  }
  $('authModal').classList.add('open');
}

$('btnOpenAccount').addEventListener('click', openAuthModal);
$('btnLobbyAuth').addEventListener('click', openAuthModal);
$('btnCloseAuth').addEventListener('click', () => $('authModal').classList.remove('open'));
$('btnCloseProfile').addEventListener('click', () => $('authModal').classList.remove('open'));

$('tabLogin').addEventListener('click', () => setAuthTab('login'));
$('tabRegister').addEventListener('click', () => setAuthTab('register'));

$('authAvatarPicker').querySelectorAll<HTMLButtonElement>('.av-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    $('authAvatarPicker').querySelectorAll('.av-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    authSelectedAvatar = btn.dataset.av || '😎';
    AudioFX.click();
  });
});

$('authForm').addEventListener('submit', async e => {
  e.preventDefault();
  const username = $<HTMLInputElement>('authUsername').value;
  const password = $<HTMLInputElement>('authPassword').value;
  const msgEl = $('authMsg');

  const res =
    authMode === 'login'
      ? await accountManager.login(username, password)
      : await accountManager.register(username, password, authSelectedAvatar, true);

  if (!res.ok) {
    msgEl.className = 'lobby-status-msg';
    msgEl.textContent = res.error || 'Gagal memproses akun.';
    return;
  }

  $<HTMLInputElement>('authPassword').value = '';
  AudioFX.coin();
  syncAccountUI();
  openAuthModal(); // switches to Profile view
  showToast(authMode === 'register' ? '🎉 Akun berhasil dibuat! Bonus +500 🪙 diterima!' : `👋 Selamat datang kembali, ${accountManager.getUser().username}!`);
});

$('btnLogout').addEventListener('click', () => {
  accountManager.logoutToGuest();
  syncAccountUI();
  openAuthModal();
  showToast('Anda keluar ke Mode Tamu.');
});

function handleClaimDaily() {
  const res = accountManager.claimDailyBonus();
  if (res.ok) {
    AudioFX.coin();
    syncAccountUI();
    renderShop();
    showToast(`🎁 Bonus Harian +${res.amount} 🪙 Koin berhasil diklaim!`);
  }
}
$('btnDailyBonusTop').addEventListener('click', handleClaimDaily);
$('btnClaimDailyProfile').addEventListener('click', handleClaimDaily);

$('btnExportSave').addEventListener('click', () => {
  const code = accountManager.exportSaveCode();
  $<HTMLInputElement>('inputSaveCode').value = code;
  navigator.clipboard?.writeText(code).catch(() => {});
  $('saveCodeMsg').className = 'lobby-status-msg ok';
  $('saveCodeMsg').textContent = '✓ Kode Save disalin! Simpan untuk backup/pindah perangkat.';
});

$('btnImportSave').addEventListener('click', () => {
  const raw = $<HTMLInputElement>('inputSaveCode').value;
  const res = accountManager.importSaveCode(raw);
  if (!res.ok) {
    $('saveCodeMsg').className = 'lobby-status-msg';
    $('saveCodeMsg').textContent = res.error || 'Kode Save gagal dimuat.';
    return;
  }
  AudioFX.coin();
  syncAccountUI();
  renderShop();
  $('saveCodeMsg').className = 'lobby-status-msg ok';
  $('saveCodeMsg').textContent = '✓ Progress berhasil dipulihkan & disimpan!';
});

// Cosmetic Shop
function triggerFxPreview(effectId: string) {
  const map: Record<string, ParticleMode> = {
    'gold-aura': 'gold',
    'lightning': 'lightning',
    'sakura-storm': 'sakura',
    'dragon-fire': 'fire',
    'ice-blizzard': 'ice',
    'rainbow-holo': 'rainbow',
    'galaxy-nova': 'galaxy',
    'katana-slash': 'katana',
    'diamond-burst': 'diamond'
  };
  spawnParticles(map[effectId] || 'confetti', 110, true);
}

$('btnTestFx').addEventListener('click', () => {
  const fx = accountManager.getUser().progress.activeEffect || 'rainbow-holo';
  AudioFX.slam(fx);
  triggerFxPreview(fx);
  showToast('✨ Efek Visual & Suara Banting sedang diuji!');
});

function renderShop() {
  const user = accountManager.getUser();
  const p = user.progress;
  const ownedEffects = p.ownedEffects || ['classic'];
  $('shopCoins').textContent = user.isAdmin ? '∞ VIP' : p.coins.toLocaleString('id-ID');
  $('tabShopTables').classList.toggle('active', shopTab === 'tables');
  $('tabShopDecks').classList.toggle('active', shopTab === 'decks');
  $('tabShopEffects').classList.toggle('active', shopTab === 'effects');

  const grid = $('shopGrid');
  grid.innerHTML = '';

  if (shopTab === 'tables') {
    TABLE_THEMES.forEach(item => {
      const owned = user.isAdmin || p.ownedTables.includes(item.id);
      const equipped = p.activeTable === item.id;
      const canAfford = p.coins >= item.price;

      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview-table" style="background:${item.previewBg};border:2px solid ${item.previewBorder}"></div>
        <div class="shop-item-name">${item.name}</div>
        <div class="shop-item-desc">${item.desc}</div>
        <div class="shop-item-foot">
          <span class="shop-price">${user.isAdmin ? '👑 UNLOCKED' : item.price === 0 ? 'GRATIS' : `🪙 ${item.price.toLocaleString('id-ID')}`}</span>
          <button type="button" class="shop-action-btn ${equipped ? 'equipped' : owned ? 'equip' : 'buy'}" ${!owned && !canAfford ? 'disabled' : ''}>
            ${equipped ? '✓ Dipakai' : owned ? 'Pakai' : canAfford ? 'Beli & Pakai' : `Kurang ${(item.price - p.coins).toLocaleString('id-ID')}`}
          </button>
        </div>
      `;

      const btn = card.querySelector<HTMLButtonElement>('.shop-action-btn');
      btn?.addEventListener('click', () => {
        if (equipped) return;
        const res = accountManager.buyOrEquipTable(item.id);
        if (res.ok) {
          AudioFX.coin();
          if (res.action === 'bought') spawnParticles('confetti');
          syncAccountUI();
          renderShop();
          showToast(res.action === 'bought' ? `🎨 Tema "${item.name}" dibeli & dipakai!` : `🎨 Tema "${item.name}" aktif!`);
        }
      });
      grid.appendChild(card);
    });
  } else if (shopTab === 'decks') {
    CARD_DECKS.forEach(item => {
      const owned = user.isAdmin || p.ownedDecks.includes(item.id);
      const equipped = p.activeDeck === item.id;
      const canAfford = p.coins >= item.price;

      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview-deck">
          <div class="sp-front" style="background:${item.previewCardBg};color:${item.previewCardColor}">2♠</div>
          <div class="sp-back" style="background:${item.previewBackBg}"></div>
        </div>
        <div class="shop-item-name">${item.name}</div>
        <div class="shop-item-desc">${item.desc}</div>
        <div class="shop-item-foot">
          <span class="shop-price">${user.isAdmin ? '👑 UNLOCKED' : item.price === 0 ? 'GRATIS' : `🪙 ${item.price.toLocaleString('id-ID')}`}</span>
          <button type="button" class="shop-action-btn ${equipped ? 'equipped' : owned ? 'equip' : 'buy'}" ${!owned && !canAfford ? 'disabled' : ''}>
            ${equipped ? '✓ Dipakai' : owned ? 'Pakai' : canAfford ? 'Beli & Pakai' : `Kurang ${(item.price - p.coins).toLocaleString('id-ID')}`}
          </button>
        </div>
      `;

      const btn = card.querySelector<HTMLButtonElement>('.shop-action-btn');
      btn?.addEventListener('click', () => {
        if (equipped) return;
        const res = accountManager.buyOrEquipDeck(item.id);
        if (res.ok) {
          AudioFX.coin();
          if (res.action === 'bought') spawnParticles('confetti');
          syncAccountUI();
          renderShop();
          showToast(res.action === 'bought' ? `🃏 Deck "${item.name}" dibeli & dipakai!` : `🃏 Deck "${item.name}" aktif!`);
        }
      });
      grid.appendChild(card);
    });
  } else {
    VISUAL_EFFECTS.forEach(item => {
      const owned = user.isAdmin || ownedEffects.includes(item.id);
      const equipped = (p.activeEffect || 'classic') === item.id;
      const canAfford = p.coins >= item.price;

      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview-fx" style="background:${item.previewBg}">${item.previewIcon}</div>
        <div class="shop-item-name">${item.name}</div>
        <div class="shop-item-desc">${item.desc}</div>
        <div class="shop-item-foot">
          <span class="shop-price">${user.isAdmin ? '👑 UNLOCKED' : item.price === 0 ? 'GRATIS' : `🪙 ${item.price.toLocaleString('id-ID')}`}</span>
          <button type="button" class="shop-action-btn ${equipped ? 'equipped' : owned ? 'equip' : 'buy'}" ${!owned && !canAfford ? 'disabled' : ''}>
            ${equipped ? '✓ Dipakai' : owned ? 'Pakai' : canAfford ? 'Beli & Pakai' : `Kurang ${(item.price - p.coins).toLocaleString('id-ID')}`}
          </button>
        </div>
      `;

      const btn = card.querySelector<HTMLButtonElement>('.shop-action-btn');
      btn?.addEventListener('click', () => {
        if (equipped) return;
        const res = accountManager.buyOrEquipEffect(item.id);
        if (res.ok) {
          AudioFX.slam(item.id);
          triggerFxPreview(item.id);
          syncAccountUI();
          renderShop();
          showToast(res.action === 'bought' ? `✨ Efek "${item.name}" dibeli & aktif!` : `✨ Efek "${item.name}" aktif!`);
        }
      });
      grid.appendChild(card);
    });
  }
}

function openShopModal() {
  renderShop();
  $('shopModal').classList.add('open');
}

$('btnOpenShop').addEventListener('click', openShopModal);
$('btnLobbyShop').addEventListener('click', openShopModal);
$('btnShowcaseShop').addEventListener('click', e => {
  e.stopPropagation();
  openShopModal();
});
$('walletPill').addEventListener('click', openShopModal);
$('btnProfOpenShop').addEventListener('click', () => {
  $('authModal').classList.remove('open');
  openShopModal();
});
$('btnCloseShop').addEventListener('click', () => $('shopModal').classList.remove('open'));
$('tabShopTables').addEventListener('click', () => { shopTab = 'tables'; renderShop(); });
$('tabShopDecks').addEventListener('click', () => { shopTab = 'decks'; renderShop(); });
$('tabShopEffects').addEventListener('click', () => { shopTab = 'effects'; renderShop(); });

/* =========================================================
 * INTERACTIVE 3D HERO CARD STAGE & STORY MODE CONTROLLER
 * ========================================================= */
const heroStage = $('heroCardStage');
const heroFan = $('hero3dFan');

heroStage.addEventListener('pointermove', e => {
  const rect = heroStage.getBoundingClientRect();
  const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1 .. 1
  const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  heroFan.style.transform = `rotateY(${(nx * 14).toFixed(1)}deg) rotateX(${(-ny * 10).toFixed(1)}deg)`;
});
heroStage.addEventListener('pointerleave', () => {
  heroFan.style.transform = 'rotateY(0deg) rotateX(0deg)';
});
heroStage.addEventListener('click', e => {
  if ((e.target as HTMLElement).closest('button')) return;
  const fx = accountManager.getUser().progress.activeEffect || 'classic';
  AudioFX.slam(fx);
  heroFan.classList.remove('pop-burst');
  void heroFan.offsetWidth;
  heroFan.classList.add('pop-burst');
  triggerFxPreview(fx);
});

const PERSONA_LABELS: Record<AIPersona, string> = {
  tactical: '🧠 Taktis',
  aggressive: '🔥 Agresif',
  counter: '🃏 Card Counter',
  human: '👤 Pemain'
};

function buildSagaSvgPath(count: number): string {
  const startY = 1885;
  const endY = 115;
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0;
    const y = startY - t * (startY - endY);
    const x = 300 + Math.sin(t * Math.PI * 5.2 - 0.55) * 165;
    points.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const midY = Math.round(((p0.y + p1.y) / 2) * 10) / 10;
    d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function renderStoryMap(): HTMLElement | null {
  const user = accountManager.getUser();
  const completed = user.progress.storyCompletedChapters || [];
  const starsMap = user.progress.storyStars || {};
  const maxCompletedId = completed.length > 0 ? Math.max(...completed) : 0;
  const maxUnlocked = user.isAdmin
    ? STORY_CHAPTERS.length
    : Math.min(STORY_CHAPTERS.length, maxCompletedId + 1);
  const activeLevelId =
    STORY_CHAPTERS.find(c => !completed.includes(c.id))?.id ?? STORY_CHAPTERS[STORY_CHAPTERS.length - 1].id;

  const totalStars = Object.values(starsMap).reduce((sum, s) => sum + s, 0);
  $('sagaStarTotal').textContent = `⭐ ${totalStars} / ${STORY_CHAPTERS.length * 3}`;

  const lockedPath = document.getElementById('sagaPathLocked') as SVGPathElement | null;
  const unlockedPath = document.getElementById('sagaPathUnlocked') as SVGPathElement | null;
  const nodesLayer = $('sagaNodesLayer');
  nodesLayer.innerHTML = '';

  const svgD = buildSagaSvgPath(STORY_CHAPTERS.length);
  if (lockedPath) lockedPath.setAttribute('d', svgD);
  if (unlockedPath) unlockedPath.setAttribute('d', svgD);

  const totalLen = lockedPath ? lockedPath.getTotalLength() : 0;
  const denom = Math.max(1, STORY_CHAPTERS.length - 1);

  if (unlockedPath && totalLen > 0) {
    const targetProgress = (Math.max(1, maxUnlocked) - 1) / denom;
    const targetOffset = Math.max(0, totalLen * (1 - targetProgress));
    unlockedPath.style.strokeDasharray = `${totalLen}`;

    if (lastNewlyUnlockedLevel !== null && lastNewlyUnlockedLevel === maxUnlocked && maxUnlocked > 1) {
      const prevProgress = (maxUnlocked - 2) / denom;
      const prevOffset = Math.max(0, totalLen * (1 - prevProgress));
      unlockedPath.style.transition = 'none';
      unlockedPath.style.strokeDashoffset = `${prevOffset}`;
      unlockedPath.getBoundingClientRect();
      requestAnimationFrame(() => {
        unlockedPath.style.transition = '';
        unlockedPath.style.strokeDashoffset = `${targetOffset}`;
      });
      lastNewlyUnlockedLevel = null;
    } else {
      unlockedPath.style.transition = 'none';
      unlockedPath.style.strokeDashoffset = `${targetOffset}`;
      requestAnimationFrame(() => {
        unlockedPath.style.transition = '';
      });
    }
  }

  let activeNodeEl: HTMLElement | null = null;

  STORY_CHAPTERS.forEach((ch, idx) => {
    const isDone = completed.includes(ch.id);
    const isUnlocked = user.isAdmin || ch.id <= maxUnlocked || isDone;
    const isActive = ch.id === activeLevelId;
    const earnedStars = starsMap[ch.id] || (isDone ? 1 : 0);

    const dist = totalLen > 0 ? (idx / denom) * totalLen : 0;
    const pt = lockedPath && totalLen > 0
      ? lockedPath.getPointAtLength(dist)
      : { x: 300, y: 1885 - (idx / denom) * 1770 };

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = [
      'saga-node',
      ch.isBoss ? 'boss' : '',
      isDone ? 'completed' : '',
      isActive ? 'active' : '',
      !isUnlocked ? 'locked' : ''
    ].filter(Boolean).join(' ');

    btn.style.left = `${(pt.x / 600) * 100}%`;
    btn.style.top = `${(pt.y / 1980) * 100}%`;
    btn.setAttribute('aria-label', `${ch.title}${!isUnlocked ? ' (Terkunci)' : ''}`);

    const pinHtml = isActive
      ? `<div class="player-pin" title="Posisi Kamu">
           <div class="player-pin-av">${user.avatar}</div>
           <div class="player-pin-arrow"></div>
         </div>`
      : '';

    const discInner = ch.isBoss
      ? `<span class="boss-crown">👑</span>
         <span class="chip-boss-av">${isUnlocked ? ch.bossAvatar : '🔒'}</span>
         <span class="chip-boss-lvl">BOSS ${ch.id}</span>`
      : isUnlocked
        ? `<span class="chip-num">${ch.id}</span>`
        : `<span class="chip-num" style="font-size:17px">🔒</span>`;

    const starsHtml = isDone
      ? `<div class="node-stars">${[1, 2, 3].map(s => `<span class="star ${s <= earnedStars ? 'earned' : 'empty'}">★</span>`).join('')}</div>`
      : '';

    const labelText = ch.isBoss ? `👑 ${ch.bossName}` : `Lv.${ch.id} • ${ch.bossName}`;

    btn.innerHTML = `
      ${pinHtml}
      <div class="chip-disc">${discInner}</div>
      ${starsHtml}
      <span class="node-label">${labelText}</span>
    `;

    btn.addEventListener('click', () => {
      if (!isUnlocked) {
        AudioFX.pass();
        showToast(`🔒 Selesaikan Level ${ch.id - 1} dulu untuk membuka Level ${ch.id}!`);
        return;
      }
      AudioFX.click();
      $('storyModal').classList.remove('open');
      openDialogue(ch, 'intro');
    });

    nodesLayer.appendChild(btn);
    if (isActive) activeNodeEl = btn;
  });

  return activeNodeEl;
}

function openStoryModal() {
  $('storyModal').classList.add('open');
  const activeNodeEl = renderStoryMap();
  if (activeNodeEl) {
    requestAnimationFrame(() => {
      activeNodeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
}

function openDialogue(chapter: StoryChapter, mode: 'intro' | 'win' | 'lose') {
  pendingDialogueChapter = chapter;
  dialogueMode = mode;

  const zone = STORY_ZONES.find(z => z.id === chapter.zone);
  const zoneLabel = zone ? zone.name.replace(/^ZONA \d+ • /, '') : chapter.location.toUpperCase();

  $('dlgChapterTag').textContent =
    mode === 'intro'
      ? `${chapter.isBoss ? '👑 BOSS STAGE • ' : ''}LEVEL ${chapter.id} • ${zoneLabel}`
      : mode === 'win'
        ? `🏆 KEMENANGAN LEVEL ${chapter.id}!`
        : `💥 KALAH DI LEVEL ${chapter.id}`;
  $('dlgPortrait').textContent = chapter.bossAvatar;
  $('dlgBossName').textContent = chapter.bossName;
  $('dlgBossTitle').textContent = `${chapter.bossTitle} • ${chapter.difficultyLabel}`;
  $('dlgText').textContent =
    mode === 'intro' ? `"${chapter.introQuote}"`
    : mode === 'win' ? `"${chapter.winQuote}"`
    : `"${chapter.loseQuote}"`;

  const oppBlock = $('dlgOpponentsBlock');
  const starsBlock = $('dlgStarsBlock');
  const oppList = $('dlgOppList');
  const starList = $('dlgStarList');

  if (mode === 'intro') {
    oppBlock.style.display = 'block';
    starsBlock.style.display = 'block';
    oppList.innerHTML = chapter.opponents
      .map(
        opp => `
        <div class="dlg-opp-chip">
          <span class="doc-av">${opp.avatar}</span>
          <div>
            <div class="doc-n">${opp.name}</div>
            <div class="doc-s">${PERSONA_LABELS[opp.persona] || opp.persona}</div>
          </div>
        </div>`
      )
      .join('');
    starList.innerHTML = chapter.starRules.map(rule => `<li>${rule}</li>`).join('');
  } else {
    oppBlock.style.display = 'none';
    starsBlock.style.display = 'none';
  }

  const rewardPill = $('dlgRewardPill');
  const cancelBtn = $('btnDlgCancel');
  const actionBtn = $('btnDlgAction');

  if (mode === 'intro') {
    rewardPill.textContent = `Hadiah Kemenangan: 🪙 +${chapter.rewardCoins} Chip • ⭐ +${chapter.rewardXp} XP`;
    cancelBtn.textContent = '← Peta Saga';
    actionBtn.textContent = '⚔️ Tantang!';
  } else if (mode === 'win') {
    const nextCh = STORY_CHAPTERS.find(c => c.id === chapter.id + 1);
    rewardPill.textContent = nextCh
      ? `🎉 Level ${nextCh.id} (${nextCh.bossName}) kini terbuka di Peta Saga!`
      : '👑 SELAMAT! Kamu telah menamatkan seluruh 15 Level Saga VIP Nusantara!';
    cancelBtn.textContent = '🗺️ Peta Saga';
    actionBtn.textContent = nextCh ? `Lanjut Level ${nextCh.id} →` : '🏠 Kembali ke Home';
  } else {
    rewardPill.textContent = `Tips: Gunakan tombol 💡 Saran & Urut: Kombo untuk membalikkan keadaan!`;
    cancelBtn.textContent = '🗺️ Peta Saga';
    actionBtn.textContent = '🔄 Tantang Lagi!';
  }

  $('dialogueModal').classList.add('open');
}

function startStoryChapter(chapter: StoryChapter) {
  syncProfileFromInputs();
  peerManager.destroy();
  activeStoryChapter = chapter;
  hostState.isOnline = false;
  hostState.roomCode = null;
  hostState.round = 1;
  hostState.lastWinner = null;
  hostState.logs = [];
  hostState.settings.difficulty = chapter.difficulty;
  lastRenderedRound = 0;

  // Load Story Chapter Boss & Rivals into seats 1-3
  hostState.players = [
    {
      seat: 0,
      name: myProfile.name,
      avatar: myProfile.avatar,
      isBot: false,
      persona: 'human',
      chips: 1000,
      wins: 0,
      hand: [],
      passed: false,
      connected: true,
      isHost: true,
      peerId: null
    },
    ...chapter.opponents.map((opp, idx) => ({
      seat: idx + 1,
      name: opp.name,
      avatar: opp.avatar,
      isBot: true,
      persona: opp.persona,
      chips: 1000,
      wins: 0,
      hand: [],
      passed: false,
      connected: true,
      isHost: false,
      peerId: null
    }))
  ];

  applyActiveCosmetics();
  $('dialogueModal').classList.remove('open');
  $('storyModal').classList.remove('open');
  hostStartRound();
  showToast(`📖 ${chapter.title} dimulai! Kalahkan ${chapter.bossName}!`);
}

$('btnOpenStory').addEventListener('click', () => {
  AudioFX.click();
  openStoryModal();
});
$('btnCloseStory').addEventListener('click', () => $('storyModal').classList.remove('open'));
$('storyModal').addEventListener('click', e => {
  if (e.target === $('storyModal')) $('storyModal').classList.remove('open');
});

$('btnDlgCancel').addEventListener('click', () => {
  $('dialogueModal').classList.remove('open');
  if (dialogueMode !== 'intro') leaveToHomeMenu();
  openStoryModal();
});

$('btnDlgAction').addEventListener('click', () => {
  if (!pendingDialogueChapter) return;
  if (dialogueMode === 'intro' || dialogueMode === 'lose') {
    startStoryChapter(pendingDialogueChapter);
  } else {
    const nextCh = STORY_CHAPTERS.find(c => c.id === pendingDialogueChapter!.id + 1);
    $('dialogueModal').classList.remove('open');
    if (nextCh) {
      openDialogue(nextCh, 'intro');
    } else {
      leaveToHomeMenu();
    }
  }
});

// Boot account UI & cosmetics immediately
syncAccountUI();

// Check URL for ?room=CODE invite link
const params = new URLSearchParams(window.location.search);
const inviteRoom = params.get('room');
if (inviteRoom) {
  const clean = inviteRoom.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  $<HTMLInputElement>('inputRoomCode').value = clean;
  setLobbyError(`Undangan Ruangan "${clean}" terdeteksi! Masukkan nama lalu klik Gabung →`, true);
}


