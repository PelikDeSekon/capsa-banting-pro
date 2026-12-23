import './styles.css';
import {
  Card,
  Combo,
  RANKS,
  SUITS,
  canBeat,
  createDeck,
  evaluateCombo,
  getLegalMoves,
  hasDragon,
  shuffle
} from './engine/cards';
import { AIPersona, chooseAIMove } from './engine/ai';
import { AudioFX } from './engine/audio';
import { PeerManager } from './net/multiplayer';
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

const DEFAULT_BOTS: Array<{ name: string; avatar: string; persona: AIPersona; label: string }> = [
  { name: 'Pak Budi', avatar: '👨🏽‍💼', persona: 'tactical', label: 'Taktis' },
  { name: 'Siti', avatar: '👩🏽', persona: 'aggressive', label: 'Agresif' },
  { name: 'Raka', avatar: '🕶️', persona: 'counter', label: 'Card Counter' }
];

const PERSONA_LABEL: Record<AIPersona, string> = {
  tactical: '🤖 Taktis',
  aggressive: '🤖 Agresif',
  counter: '🤖 Card Counter',
  human: '🟢 Online'
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const peerManager = new PeerManager();

// User profile persisted locally
const savedName = localStorage.getItem('cb_nickname') || 'Pemain';
const savedAvatar = localStorage.getItem('cb_avatar') || '😎';
let myProfile = { name: savedName, avatar: savedAvatar };

// Local UI state (used by both Host & Guest)
let currentSnapshot: StateSnapshot | null = null;
let selectedIds = new Set<number>();
let hintedIds = new Set<number>();
let sortMode: 'rank' | 'suit' = 'rank';
let pickerCursor = { pair: 0, trips: 0, five: 0 };
let lastFxSeq = 0;

// Authoritative Host state (only used when solo or host)
const hostState = {
  phase: 'lobby' as 'lobby' | 'playing' | 'round_end',
  isOnline: false,
  roomCode: null as string | null,
  round: 1,
  turn: 0,
  tablePlay: null as TablePlay | null,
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

  // Send tailored anti-cheat snapshot to every connected guest
  if (hostState.isOnline) {
    for (const p of hostState.players) {
      if (!p.isBot && p.peerId && p.connected) {
        const snap = buildSnapshotForSeat(p.seat, event);
        peerManager.sendToClient(p.peerId, { type: 'STATE', snapshot: snap });
      }
    }
  }

  // Apply Host's own snapshot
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
  hostState.passCount = 0;
  hostState.playedCardIds.clear();
  hostState.roundActive = true;
  hostState.roundResult = null;
  selectedIds.clear();
  hintedIds.clear();
  pickerCursor = { pair: 0, trips: 0, five: 0 };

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
  // Run AI if seat is a Bot OR a disconnected human (auto-pilot resilience!)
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

    if (move) {
      hostExecutePlay(hostState.turn, move);
    } else {
      hostExecutePass(hostState.turn);
    }
  }, delay);
}

function hostExecutePlay(seat: number, combo: Combo) {
  if (!hostState.roundActive || hostState.turn !== seat) return;
  const p = hostState.players[seat];
  const prevTable = hostState.tablePlay;

  // Validate cards actually belong to player
  const handMap = new Map(p.hand.map(c => [c.id, c]));
  if (!combo.cards.every(c => handMap.has(c.id))) return;
  if (hostState.mustInclude3D && !combo.cards.some(c => c.id === 0)) return;
  if (!canBeat(combo, prevTable ? prevTable.combo : null)) return;

  const isBomOnTwo = Boolean(prevTable && prevTable.combo.type === 'single' && prevTable.combo.isTwoSingle && combo.isBomb);

  const ids = new Set(combo.cards.map(c => c.id));
  p.hand = p.hand.filter(c => !ids.has(c.id));
  combo.cards.forEach(c => hostState.playedCardIds.add(c.id));

  hostState.mustInclude3D = false;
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

    // Check reconnect to disconnected human seat with matching name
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
      broadcastState({
        sound: 'emote',
        bubble: { seat: player.seat, text, cls: 'emote' }
      });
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
 * SNAPSHOT CONSUMER & UI RENDERING (Host & Guest Unified!)
 * ========================================================= */
function applySnapshot(snap: StateSnapshot) {
  currentSnapshot = snap;

  // Prune selectedIds that are no longer in myHand
  const myIds = new Set(snap.myHand.map(c => c.id));
  for (const id of Array.from(selectedIds)) {
    if (!myIds.has(id)) selectedIds.delete(id);
  }
  for (const id of Array.from(hintedIds)) {
    if (!myIds.has(id)) hintedIds.delete(id);
  }

  // Trigger transient FX once per seq
  if (snap.fx && snap.fx.seq > lastFxSeq) {
    lastFxSeq = snap.fx.seq;
    if (snap.fx.sound === 'play') AudioFX.playCard();
    else if (snap.fx.sound === 'pass') AudioFX.pass();
    else if (snap.fx.sound === 'slam') AudioFX.slam();
    else if (snap.fx.sound === 'emote') AudioFX.emote();
    else if (snap.fx.sound === 'join') AudioFX.join();
    else if (snap.fx.sound === 'win') {
      if (snap.roundResult && snap.roundResult.winnerSeat === snap.mySeat) AudioFX.win();
      else AudioFX.lose();
    }

    if (snap.fx.callout) {
      triggerDramatic(snap.fx.callout, Boolean(snap.fx.shake));
    }
    if (snap.fx.bubble) {
      const rel = (snap.fx.bubble.seat - snap.mySeat + 4) % 4;
      showBubbleRel(rel, snap.fx.bubble.text, snap.fx.bubble.cls);
    }
  }

  renderFromSnapshot(snap);
}

function showBubbleRel(relIdx: number, text: string, cls = '') {
  const el = $(`bubble-rel-${relIdx}`) as (HTMLElement & { _t?: number }) | null;
  if (!el) return;
  el.textContent = text;
  el.className = `speech-bubble show ${relIdx === 0 ? 'my-bubble ' : ''}${cls}`;
  if (el._t) clearTimeout(el._t);
  el._t = window.setTimeout(() => el.classList.remove('show'), 1900);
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

function createCardEl(card: Card, interactive: boolean, must3D: boolean): HTMLElement {
  const el = document.createElement('div');
  el.className = `card ${card.color} ${card.rank === 12 ? 'two-card' : ''}`;
  el.dataset.id = String(card.id);
  el.innerHTML = `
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
  if (interactive) {
    if (selectedIds.has(card.id)) el.classList.add('selected');
    if (hintedIds.has(card.id)) el.classList.add('hinted');
    if (must3D && card.id === 0) el.classList.add('must-3d');
    el.addEventListener('click', () => {
      if (!currentSnapshot || !currentSnapshot.roundActive) return;
      AudioFX.click();
      hintedIds.clear();
      if (selectedIds.has(card.id)) selectedIds.delete(card.id);
      else selectedIds.add(card.id);
      renderHandAndControls(currentSnapshot);
    });
  }
  return el;
}

function renderFromSnapshot(snap: StateSnapshot) {
  const me = snap.players[snap.mySeat];
  const isHost = snap.mySeat === 0;

  // Room badge
  const roomPill = $('roomPill');
  if (snap.isOnline && snap.roomCode) {
    roomPill.style.display = 'inline-flex';
    roomPill.textContent = `🔗 Room: ${snap.roomCode}`;
  } else {
    roomPill.style.display = 'none';
  }

  $('roundPill').textContent = `Ronde ${snap.round}`;
  const diffNames = { easy: 'Santai', normal: 'Standar', pro: 'Pro' };
  $('diffPill').textContent = `AI: ${diffNames[snap.settings.difficulty]}`;
  $('rankPill').textContent = `Gelar: ${getPlayerTitle(me.wins, me.chips)}`;

  // Lobby Modal visibility
  if (snap.phase === 'lobby' && snap.isOnline) {
    $('lobbyModal').classList.add('open');
    $('lobbyHomeView').style.display = 'none';
    $('lobbyRoomView').style.display = 'block';
    renderLobbyRoomView(snap);
  } else {
    $('lobbyModal').classList.remove('open');
  }

  // Relative Opponents (rel 1 = left, rel 2 = top, rel 3 = right)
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

  // Center banner
  if (!snap.roundActive) {
    $('turnText').textContent = snap.phase === 'lobby' ? 'Menunggu permainan dimulai...' : 'Ronde selesai';
  } else if (snap.turn === snap.mySeat) {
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

  // Center table cards
  const playedCardsEl = $('playedCards');
  const playedMetaEl = $('playedMeta');
  const emptyHintEl = $('emptyHint');
  playedCardsEl.innerHTML = '';

  if (snap.tablePlay) {
    emptyHintEl.style.display = 'none';
    snap.tablePlay.combo.cards.forEach(c => playedCardsEl.appendChild(createCardEl(c, false, false)));
    const ownerName = snap.players[snap.tablePlay.playerIdx].name;
    playedMetaEl.textContent = `${ownerName} • ${snap.tablePlay.combo.name}`;
  } else {
    emptyHintEl.style.display = 'block';
    playedMetaEl.textContent = '';
  }

  // My footer info
  $('myProfileLabel').innerHTML = `${me.avatar} <strong>${me.name}</strong>${me.isHost && snap.isOnline ? ' (Host)' : ''}`;
  $('chips-rel-0').textContent = `🪙 ${me.chips.toLocaleString('id-ID')}`;
  $('count-rel-0').textContent = String(snap.myHand.length);
  $('wins-rel-0').textContent = String(me.wins);

  renderHandAndControls(snap);
  renderTrackerAndLogs(snap);

  // Round Result Modal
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

function renderHandAndControls(snap: StateSnapshot) {
  const handEl = $('playerHand');
  handEl.innerHTML = '';

  const myHand = snap.myHand.slice();
  if (sortMode === 'suit') {
    myHand.sort((a, b) => a.suit - b.suit || a.rank - b.rank);
  } else {
    myHand.sort((a, b) => a.id - b.id);
  }

  myHand.forEach(c => handEl.appendChild(createCardEl(c, true, snap.mustInclude3D)));

  const selectedCards = myHand.filter(c => selectedIds.has(c.id));
  const combo = evaluateCombo(selectedCards);
  const tableCombo = snap.tablePlay ? snap.tablePlay.combo : null;
  const isMyTurn = snap.roundActive && snap.turn === snap.mySeat;

  let validPlay = false;
  let isBomTrigger = false;
  const readout = $('selectionReadout');
  readout.className = 'selection-readout';

  if (selectedCards.length === 0) {
    readout.textContent = isMyTurn
      ? (snap.mustInclude3D ? 'Pilih kombinasi yang mengandung 3♦' : 'Pilih kartu untuk dimainkan')
      : 'Menunggu giliran lawan...';
  } else if (!combo) {
    readout.classList.add('invalid');
    readout.textContent = `✗ ${selectedCards.length} kartu bukan kombinasi sah`;
  } else if (snap.mustInclude3D && !combo.cards.some(c => c.id === 0)) {
    readout.classList.add('invalid');
    readout.textContent = `✗ ${combo.name} — Wajib menyertakan 3♦!`;
  } else if (!canBeat(combo, tableCombo)) {
    readout.classList.add('invalid');
    readout.textContent = `✗ ${combo.name} tidak bisa mengalahkan meja`;
  } else {
    validPlay = true;
    isBomTrigger = Boolean(tableCombo && tableCombo.type === 'single' && tableCombo.isTwoSingle && combo.isBomb);
    readout.classList.add(isBomTrigger ? 'bom' : 'valid');
    readout.textContent = isBomTrigger
      ? `💥 BOM SIAP! ${combo.name} (+50 Chip)`
      : `✓ ${combo.name}`;
  }

  const btnPlay = $<HTMLButtonElement>('btnPlay');
  btnPlay.disabled = !(isMyTurn && validPlay);
  btnPlay.classList.toggle('bom-mode', isBomTrigger);
  btnPlay.textContent = isBomTrigger ? '💥 BOM!' : 'Banting!';

  $<HTMLButtonElement>('btnPass').disabled = !(isMyTurn && snap.tablePlay !== null);
  $<HTMLButtonElement>('btnHint').disabled = !isMyTurn;
  $<HTMLButtonElement>('btnClear').disabled = selectedCards.length === 0;

  const legal = isMyTurn ? getLegalMoves(snap.myHand, tableCombo, snap.mustInclude3D) : [];
  $<HTMLButtonElement>('btnPickPair').disabled = !legal.some(m => m.type === 'pair');
  $<HTMLButtonElement>('btnPickTrips').disabled = !legal.some(m => m.type === 'trips');
  $<HTMLButtonElement>('btnPickFive').disabled = !legal.some(m => m.type === 'five');
}

function renderTrackerAndLogs(snap: StateSnapshot) {
  const playedSet = new Set(snap.playedCardIds);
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
 * USER ACTIONS (Unified for Solo / Host / Guest)
 * ========================================================= */
function syncProfileFromInputs() {
  const input = $<HTMLInputElement>('inputNickname');
  myProfile.name = input.value.trim().slice(0, 16) || 'Pemain';
  localStorage.setItem('cb_nickname', myProfile.name);
  localStorage.setItem('cb_avatar', myProfile.avatar);
}

function setLobbyError(msg: string, isOk = false) {
  const el = $('lobbyErrorMsg');
  el.textContent = msg;
  el.className = `lobby-status-msg ${isOk ? 'ok' : ''}`;
}

function leaveToHomeMenu() {
  if (hostState.aiTimer) clearTimeout(hostState.aiTimer);
  peerManager.destroy();
  hostState.isOnline = false;
  hostState.roomCode = null;
  hostState.phase = 'lobby';
  hostState.roundActive = false;
  currentSnapshot = null;
  $('resultModal').classList.remove('open');
  $('lobbyModal').classList.add('open');
  $('lobbyHomeView').style.display = 'block';
  $('lobbyRoomView').style.display = 'none';
  setLobbyError('');
  // Clean ?room query param
  const url = new URL(window.location.href);
  if (url.searchParams.has('room')) {
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }
}

// Start Solo
$('btnStartSolo').addEventListener('click', () => {
  syncProfileFromInputs();
  peerManager.destroy();
  hostState.isOnline = false;
  hostState.roomCode = null;
  hostState.round = 1;
  hostState.lastWinner = null;
  hostState.logs = [];
  initHostPlayers();
  hostStartRound();
});

// Create Online Room
$('btnCreateRoom').addEventListener('click', () => {
  syncProfileFromInputs();
  setLobbyError('Membuka ruangan online...', true);
  hostState.isOnline = true;
  hostState.phase = 'lobby';
  hostState.round = 1;
  hostState.lastWinner = null;
  hostState.logs = [];
  initHostPlayers();

  peerManager.startHost({
    onReady: (code) => {
      hostState.roomCode = code;
      setLobbyError('');
      AudioFX.join();
      broadcastState();
    },
    onError: (msg) => {
      setLobbyError(msg);
    },
    onClientMessage: handleClientMessage,
    onClientDisconnect: handleClientDisconnect
  });
});

// Join Online Room
$('btnJoinRoom').addEventListener('click', () => {
  syncProfileFromInputs();
  const code = $<HTMLInputElement>('inputRoomCode').value.trim().toUpperCase();
  if (code.length < 4) {
    setLobbyError('Masukkan kode ruangan (5 huruf/angka).');
    return;
  }
  setLobbyError(`Menghubungkan ke ruangan ${code}...`, true);

  peerManager.joinRoom(code, myProfile.name, myProfile.avatar, {
    onConnected: () => {
      setLobbyError('Terhubung! Menunggu kursi dari Host...', true);
    },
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
    onDisconnect: (reason) => {
      leaveToHomeMenu();
      setLobbyError(reason);
    },
    onError: (err) => {
      setLobbyError(err);
    }
  });
});

// Lobby buttons
$('btnHostStartGame').addEventListener('click', () => {
  if (peerManager.role !== 'host') return;
  hostStartRound();
});

$('btnLeaveRoom').addEventListener('click', () => leaveToHomeMenu());

function copyInviteLink() {
  const code = currentSnapshot?.roomCode || hostState.roomCode;
  if (!code) return;
  const link = `${window.location.origin}${window.location.pathname}?room=${code}`;
  navigator.clipboard?.writeText(link).catch(() => {});
  triggerDramatic('🔗 LINK UNDANGAN DISALIN!', false);
}

$('btnCopyCode').addEventListener('click', () => {
  const code = currentSnapshot?.roomCode || hostState.roomCode;
  if (!code) return;
  navigator.clipboard?.writeText(code).catch(() => {});
  $('btnCopyCode').textContent = '✓ Tersalin!';
  setTimeout(() => ($('btnCopyCode').textContent = '📋 Salin Kode'), 1500);
});

$('btnCopyLink').addEventListener('click', () => {
  copyInviteLink();
  $('btnCopyLink').textContent = '✓ Link Tersalin!';
  setTimeout(() => ($('btnCopyLink').textContent = '🔗 Salin Link'), 1500);
});

$('roomPill').addEventListener('click', copyInviteLink);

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
  if (currentSnapshot) renderHandAndControls(currentSnapshot);
});

$('btnSort').addEventListener('click', () => {
  sortMode = sortMode === 'rank' ? 'suit' : 'rank';
  $('btnSort').textContent = sortMode === 'rank' ? '⇅ Urut: Nilai' : '⇅ Urut: Kembang';
  AudioFX.click();
  if (currentSnapshot) renderHandAndControls(currentSnapshot);
});

function pickQuickCombo(type: 'pair' | 'trips' | 'five') {
  if (!currentSnapshot || !currentSnapshot.roundActive || currentSnapshot.turn !== currentSnapshot.mySeat) return;
  const tableCombo = currentSnapshot.tablePlay ? currentSnapshot.tablePlay.combo : null;
  const legal = getLegalMoves(currentSnapshot.myHand, tableCombo, currentSnapshot.mustInclude3D).filter(m => m.type === type);
  if (legal.length === 0) return;
  const idx = pickerCursor[type] % legal.length;
  pickerCursor[type] = idx + 1;
  selectedIds = new Set(legal[idx].cards.map(c => c.id));
  hintedIds.clear();
  AudioFX.click();
  renderHandAndControls(currentSnapshot);
}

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
    renderHandAndControls(currentSnapshot);
    const readout = $('selectionReadout');
    readout.className = 'selection-readout';
    readout.textContent = '💡 Saran: Sebaiknya LEWAT untuk simpan kartu kuat.';
  } else {
    selectedIds = new Set(rec.cards.map(c => c.id));
    hintedIds = new Set(rec.cards.map(c => c.id));
    renderHandAndControls(currentSnapshot);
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

// Avatar picker
$('inputNickname').setAttribute('value', myProfile.name);
$<HTMLInputElement>('inputNickname').value = myProfile.name;
document.querySelectorAll<HTMLButtonElement>('.av-opt').forEach(btn => {
  btn.classList.toggle('active', btn.dataset.av === myProfile.avatar);
  btn.addEventListener('click', () => {
    document.querySelectorAll('.av-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    myProfile.avatar = btn.dataset.av || '😎';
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
  group.querySelectorAll<HTMLButtonElement>('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (peerManager.role === 'guest') return;
      group.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      hostState.settings[key] = btn.dataset.val as GameSettings[K];
      if (currentSnapshot) broadcastState();
    });
  });
}
bindSeg('segDiff', 'difficulty');
bindSeg('segSpeed', 'speed');
bindSeg('segStarter', 'starter');

$('btnRestartRound').addEventListener('click', () => {
  if (peerManager.role === 'guest') return;
  $('settingsModal').classList.remove('open');
  if (currentSnapshot) hostStartRound();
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

['rulesModal', 'settingsModal'].forEach(id => {
  $(id).addEventListener('click', e => {
    if (e.target === $(id)) $(id).classList.remove('open');
  });
});

window.addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if ($('lobbyModal').classList.contains('open')) return;
  if (e.key === 'Enter') $('btnPlay').click();
  else if (e.key.toLowerCase() === 'p') $('btnPass').click();
  else if (e.key.toLowerCase() === 'h') $('btnHint').click();
  else if (e.key.toLowerCase() === 'c') $('btnClear').click();
  else if (e.key.toLowerCase() === 's') $('btnSort').click();
});

// Check URL for ?room=CODE invite link
const params = new URLSearchParams(window.location.search);
const inviteRoom = params.get('room');
if (inviteRoom) {
  const clean = inviteRoom.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  $<HTMLInputElement>('inputRoomCode').value = clean;
  setLobbyError(`Undangan Ruangan "${clean}" terdeteksi! Masukkan nama lalu klik Gabung →`, true);
}
