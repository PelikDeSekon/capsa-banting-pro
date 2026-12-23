import { AIPersona, Difficulty } from '../engine/ai';
import { Card, Combo } from '../engine/cards';

export type GameSpeed = 'fast' | 'normal' | 'slow';
export type StarterRule = 'winner' | '3d';

export interface GameSettings {
  difficulty: Difficulty;
  speed: GameSpeed;
  starter: StarterRule;
}

export interface PublicPlayer {
  seat: number;
  name: string;
  avatar: string;
  isBot: boolean;
  persona: AIPersona;
  chips: number;
  wins: number;
  cardCount: number;
  passed: boolean;
  connected: boolean;
  isHost: boolean;
}

export interface TablePlay {
  combo: Combo;
  playerIdx: number;
}

export interface RoundResultRow {
  seat: number;
  name: string;
  left: number;
  multNote: string;
  delta: number;
  chips: number;
  isWin: boolean;
}

export interface RoundResult {
  round: number;
  winnerSeat: number;
  winnerName: string;
  isDragon: boolean;
  totalWon: number;
  rows: RoundResultRow[];
}

export interface FXEvent {
  seq: number;
  sound?: 'play' | 'pass' | 'slam' | 'win' | 'lose' | 'emote' | 'join';
  callout?: string;
  shake?: boolean;
  bubble?: { seat: number; text: string; cls: string };
}

export interface LogEntry {
  text: string;
  cls: string;
}

export interface StateSnapshot {
  phase: 'lobby' | 'playing' | 'round_end';
  roomCode: string | null;
  isOnline: boolean;
  mySeat: number;
  myHand: Card[];
  players: PublicPlayer[];
  round: number;
  turn: number;
  tablePlay: TablePlay | null;
  prevTablePlay: TablePlay | null;
  passCount: number;
  mustInclude3D: boolean;
  roundActive: boolean;
  playedCardIds: number[];
  settings: GameSettings;
  logs: LogEntry[];
  roundResult: RoundResult | null;
  fx?: FXEvent;
}

// Messages sent Guest -> Host
export type ClientMessage =
  | { type: 'HELLO'; name: string; avatar: string }
  | { type: 'PLAY'; cardIds: number[] }
  | { type: 'PASS' }
  | { type: 'EMOTE'; text: string };

// Messages sent Host -> Guest
export type HostMessage =
  | { type: 'WELCOME'; seat: number; snapshot: StateSnapshot }
  | { type: 'REJECT'; reason: string }
  | { type: 'KICKED'; reason: string }
  | { type: 'STATE'; snapshot: StateSnapshot };
