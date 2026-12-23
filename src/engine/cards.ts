export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'] as const;
export const SUITS = ['♦', '♣', '♥', '♠'] as const; // Indonesian Capsa Banting: ♦ < ♣ < ♥ < ♠
export const SUIT_COLORS = ['red', 'black', 'red', 'black'] as const;

export interface Card {
  id: number; // 0 (3♦) .. 51 (2♠)
  rank: number; // 0..12
  suit: number; // 0..3
  label: string;
  color: 'red' | 'black';
}

export type ComboType = 'single' | 'pair' | 'trips' | 'five';

export interface Combo {
  type: ComboType;
  fiveCat?: 1 | 2 | 3 | 4 | 5;
  count: 1 | 2 | 3 | 5;
  cards: Card[];
  power: number[];
  name: string;
  isBomb: boolean;
  isTwoSingle?: boolean;
}

export function makeCard(rank: number, suit: number): Card {
  return {
    id: rank * 4 + suit,
    rank,
    suit,
    label: RANKS[rank] + SUITS[suit],
    color: SUIT_COLORS[suit]
  };
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (let r = 0; r < 13; r++) {
    for (let s = 0; s < 4; s++) {
      deck.push(makeCard(r, s));
    }
  }
  return deck;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function evaluateCombo(cards: Card[]): Combo | null {
  const n = cards.length;
  if (n !== 1 && n !== 2 && n !== 3 && n !== 5) return null;
  const sorted = cards.slice().sort((a, b) => a.id - b.id);

  if (n === 1) {
    return {
      type: 'single',
      count: 1,
      cards: sorted,
      power: [sorted[0].id],
      name: `Single ${sorted[0].label}`,
      isBomb: false,
      isTwoSingle: sorted[0].rank === 12
    };
  }

  if (n === 2) {
    if (sorted[0].rank !== sorted[1].rank) return null;
    return {
      type: 'pair',
      count: 2,
      cards: sorted,
      power: [sorted[0].rank, sorted[1].suit],
      name: `Pair ${RANKS[sorted[0].rank]}`,
      isBomb: false
    };
  }

  if (n === 3) {
    if (sorted[0].rank !== sorted[1].rank || sorted[1].rank !== sorted[2].rank) return null;
    return {
      type: 'trips',
      count: 3,
      cards: sorted,
      power: [sorted[0].rank],
      name: `Tris ${RANKS[sorted[0].rank]}`,
      isBomb: false
    };
  }

  // 5-card combinations
  const ranks = sorted.map(c => c.rank);
  const suits = sorted.map(c => c.suit);
  const isFlush = suits.every(s => s === suits[0]);

  let isStraight = false;
  let straightHigh = -1;
  let straightHighSuit = -1;
  const uniqueRanks = new Set(ranks);
  if (uniqueRanks.size === 5) {
    if (ranks[4] <= 11 && ranks[4] - ranks[0] === 4) {
      isStraight = true;
      straightHigh = ranks[4];
      straightHighSuit = sorted[4].suit;
    } else if (ranks[0] === 0 && ranks[1] === 1 && ranks[2] === 2 && ranks[3] === 11 && ranks[4] === 12) {
      // A-2-3-4-5 (lowest straight)
      isStraight = true;
      straightHigh = 3;
      straightHighSuit = sorted[2].suit;
    } else if (ranks[0] === 0 && ranks[1] === 1 && ranks[2] === 2 && ranks[3] === 3 && ranks[4] === 12) {
      // 2-3-4-5-6 (highest straight)
      isStraight = true;
      straightHigh = 12;
      straightHighSuit = sorted[4].suit;
    }
  }

  const freq = new Map<number, number>();
  for (const c of sorted) {
    freq.set(c.rank, (freq.get(c.rank) || 0) + 1);
  }
  const groups = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  if (isStraight && isFlush) {
    return {
      type: 'five',
      fiveCat: 5,
      count: 5,
      cards: sorted,
      power: [5, straightHigh, straightHighSuit],
      name: `Straight Flush ${SUITS[suits[0]]}`,
      isBomb: true
    };
  }

  if (groups[0][1] === 4) {
    const quadRank = groups[0][0];
    return {
      type: 'five',
      fiveCat: 4,
      count: 5,
      cards: sorted,
      power: [4, quadRank],
      name: `Four of a Kind ${RANKS[quadRank]}`,
      isBomb: true
    };
  }

  if (groups[0][1] === 3 && groups[1][1] === 2) {
    const tripRank = groups[0][0];
    const pairRank = groups[1][0];
    return {
      type: 'five',
      fiveCat: 3,
      count: 5,
      cards: sorted,
      power: [3, tripRank, pairRank],
      name: `Full House ${RANKS[tripRank]}`,
      isBomb: false
    };
  }

  if (isFlush) {
    return {
      type: 'five',
      fiveCat: 2,
      count: 5,
      cards: sorted,
      power: [2, ranks[4], ranks[3], ranks[2], ranks[1], ranks[0], suits[0]],
      name: `Flush ${SUITS[suits[0]]} (${RANKS[ranks[4]]})`,
      isBomb: false
    };
  }

  if (isStraight) {
    const label =
      straightHigh === 3
        ? 'A-2-3-4-5'
        : straightHigh === 12
          ? '2-3-4-5-6'
          : `${RANKS[ranks[0]]}-${RANKS[ranks[4]]}`;
    return {
      type: 'five',
      fiveCat: 1,
      count: 5,
      cards: sorted,
      power: [1, straightHigh, straightHighSuit],
      name: `Straight (${label})`,
      isBomb: false
    };
  }

  return null;
}

export function comparePower(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

export function canBeat(candidate: Combo | null, tableCombo: Combo | null): boolean {
  if (!candidate) return false;
  if (!tableCombo) return true;

  // BOM mechanic: Four of a Kind or Straight Flush can BOM any Single 2!
  if (tableCombo.type === 'single' && tableCombo.isTwoSingle && candidate.isBomb) {
    return true;
  }

  if (candidate.type !== tableCombo.type) return false;
  return comparePower(candidate.power, tableCombo.power) > 0;
}

export function hasDragon(hand: Card[]): boolean {
  if (hand.length !== 13) return false;
  return new Set(hand.map(c => c.rank)).size === 13;
}

export function generateAllCombos(hand: Card[]) {
  const sorted = hand.slice().sort((a, b) => a.id - b.id);
  const singles: Combo[] = [];
  const pairs: Combo[] = [];
  const trips: Combo[] = [];
  const fives: Combo[] = [];

  const byRank: Card[][] = Array.from({ length: 13 }, () => []);
  const bySuit: Card[][] = Array.from({ length: 4 }, () => []);

  for (const c of sorted) {
    const ev = evaluateCombo([c]);
    if (ev) singles.push(ev);
    byRank[c.rank].push(c);
    bySuit[c.suit].push(c);
  }

  for (let r = 0; r < 13; r++) {
    const g = byRank[r];
    if (g.length >= 2) {
      for (let i = 0; i < g.length; i++) {
        for (let j = i + 1; j < g.length; j++) {
          const ev = evaluateCombo([g[i], g[j]]);
          if (ev) pairs.push(ev);
        }
      }
    }
    if (g.length >= 3) {
      for (let i = 0; i < g.length; i++) {
        for (let j = i + 1; j < g.length; j++) {
          for (let k = j + 1; k < g.length; k++) {
            const ev = evaluateCombo([g[i], g[j], g[k]]);
            if (ev) trips.push(ev);
          }
        }
      }
    }
  }

  const fiveSeen = new Set<string>();
  const pushFive = (arr: Card[]) => {
    const key = arr.map(c => c.id).sort((a, b) => a - b).join(',');
    if (fiveSeen.has(key)) return;
    const ev = evaluateCombo(arr);
    if (ev) {
      fiveSeen.add(key);
      fives.push(ev);
    }
  };

  // Straights & Straight Flushes
  const straightRankSets: number[][] = [];
  for (let start = 0; start <= 7; start++) {
    straightRankSets.push([start, start + 1, start + 2, start + 3, start + 4]);
  }
  straightRankSets.push([0, 1, 2, 11, 12]);
  straightRankSets.push([0, 1, 2, 3, 12]);

  for (const rs of straightRankSets) {
    if (rs.every(r => byRank[r].length > 0)) {
      for (let s = 0; s < 4; s++) {
        const sf = rs.map(r => byRank[r].find(c => c.suit === s)).filter((c): c is Card => Boolean(c));
        if (sf.length === 5) pushFive(sf);
      }
      pushFive(rs.map(r => byRank[r][0]));
      pushFive(rs.map(r => byRank[r][byRank[r].length - 1]));
      if (rs.includes(0) && byRank[0][0].id === 0) {
        pushFive(rs.map(r => (r === 0 ? byRank[0][0] : byRank[r][byRank[r].length - 1])));
      }
    }
  }

  // Flushes
  for (let s = 0; s < 4; s++) {
    const g = bySuit[s];
    if (g.length >= 5) {
      pushFive(g.slice(0, 5));
      pushFive(g.slice(g.length - 5));
      if (g.length === 6) {
        for (let skip = 0; skip < 6; skip++) {
          pushFive(g.filter((_, idx) => idx !== skip));
        }
      } else if (g.length > 6) {
        pushFive([...g.slice(0, 4), g[g.length - 1]]);
      }
    }
  }

  // Full Houses
  for (let r = 0; r < 13; r++) {
    if (byRank[r].length >= 3) {
      const trip = byRank[r].slice(0, 3);
      for (let p = 0; p < 13; p++) {
        if (p !== r && byRank[p].length >= 2) {
          pushFive([...trip, byRank[p][0], byRank[p][1]]);
        }
      }
    }
  }

  // Four of a Kind + kicker
  for (let r = 0; r < 13; r++) {
    if (byRank[r].length === 4) {
      const kicker = sorted.find(c => c.rank !== r);
      if (kicker) pushFive([...byRank[r], kicker]);
      const c3d = sorted.find(c => c.id === 0 && c.rank !== r);
      if (c3d && c3d !== kicker) pushFive([...byRank[r], c3d]);
    }
  }

  fives.sort((a, b) => comparePower(a.power, b.power));
  pairs.sort((a, b) => comparePower(a.power, b.power));
  trips.sort((a, b) => comparePower(a.power, b.power));

  return { singles, pairs, trips, fives, all: [...singles, ...pairs, ...trips, ...fives] };
}

export function getLegalMoves(hand: Card[], tableCombo: Combo | null, mustInclude3D: boolean): Combo[] {
  const { all } = generateAllCombos(hand);
  return all.filter(c => {
    if (mustInclude3D && !c.cards.some(card => card.id === 0)) return false;
    return canBeat(c, tableCombo);
  });
}

export function getPlayableCardIds(hand: Card[], tableCombo: Combo | null, mustInclude3D: boolean): Set<number> {
  const legal = getLegalMoves(hand, tableCombo, mustInclude3D);
  const ids = new Set<number>();
  for (const m of legal) {
    for (const c of m.cards) ids.add(c.id);
  }
  return ids;
}

export interface SelectionFeedback {
  valid: boolean;
  isBom: boolean;
  tone: 'neutral' | 'valid' | 'invalid' | 'bom' | 'warn';
  message: string;
}

export function explainSelection(
  selectedCards: Card[],
  tableCombo: Combo | null,
  mustInclude3D: boolean,
  isMyTurn: boolean,
  hasAnyLegalMove: boolean
): SelectionFeedback {
  if (!isMyTurn) {
    return { valid: false, isBom: false, tone: 'neutral', message: 'Menunggu giliran lawan...' };
  }

  if (!hasAnyLegalMove) {
    return {
      valid: false,
      isBom: false,
      tone: 'warn',
      message: 'Tidak ada kartu yang bisa mengalahkan meja — Klik "Lewat" (P)'
    };
  }

  if (selectedCards.length === 0) {
    if (mustInclude3D) {
      return { valid: false, isBom: false, tone: 'neutral', message: 'Ronde 1: Pilih kombinasi yang menyertakan 3♦' };
    }
    if (!tableCombo) {
      return { valid: false, isBom: false, tone: 'neutral', message: 'Kontrol Meja! Bebas main Single, Pair, Tris, atau 5-Kartu' };
    }
    if (tableCombo.type === 'single' && tableCombo.isTwoSingle) {
      return {
        valid: false,
        isBom: false,
        tone: 'neutral',
        message: `Kalahkan ${tableCombo.name} dengan 2 lebih tinggi atau BOM (4-of-a-Kind / Straight Flush)!`
      };
    }
    const typeHint =
      tableCombo.type === 'single' ? '1 kartu lebih tinggi'
      : tableCombo.type === 'pair' ? '2 kartu kembar (Pair) lebih tinggi'
      : tableCombo.type === 'trips' ? '3 kartu kembar (Tris) lebih tinggi'
      : 'kombinasi 5 kartu lebih kuat';
    return { valid: false, isBom: false, tone: 'neutral', message: `Pilih ${typeHint} dari ${tableCombo.name}` };
  }

  const combo = evaluateCombo(selectedCards);
  if (!combo) {
    if (selectedCards.length === 2) {
      return { valid: false, isBom: false, tone: 'invalid', message: '✗ 2 kartu harus berangka sama (Pair)' };
    }
    if (selectedCards.length === 3) {
      return { valid: false, isBom: false, tone: 'invalid', message: '✗ 3 kartu harus berangka sama (Tris)' };
    }
    if (selectedCards.length === 4) {
      return { valid: false, isBom: false, tone: 'invalid', message: '✗ 4 kartu tidak sah — tambahkan 1 kartu lagi untuk Four of a Kind (5 kartu)!' };
    }
    if (selectedCards.length === 5) {
      return { valid: false, isBom: false, tone: 'invalid', message: '✗ 5 kartu harus Straight, Flush, Full House, 4-of-a-Kind, atau Straight Flush' };
    }
    return { valid: false, isBom: false, tone: 'invalid', message: `✗ Pilih 1, 2, 3, atau 5 kartu (saat ini ${selectedCards.length})` };
  }

  if (mustInclude3D && !combo.cards.some(c => c.id === 0)) {
    return { valid: false, isBom: false, tone: 'invalid', message: `✗ ${combo.name} — Pembukaan wajib menyertakan 3♦!` };
  }

  if (!canBeat(combo, tableCombo)) {
    if (tableCombo && combo.type !== tableCombo.type) {
      const need = tableCombo.count === 1 ? 'Single (1)' : tableCombo.count === 2 ? 'Pair (2)' : tableCombo.count === 3 ? 'Tris (3)' : '5-Kartu';
      return { valid: false, isBom: false, tone: 'invalid', message: `✗ Meja sedang ${need} — jumlah kartu harus cocok!` };
    }
    return { valid: false, isBom: false, tone: 'invalid', message: `✗ ${combo.name} masih lebih rendah dari ${tableCombo?.name}` };
  }

  const isBom = Boolean(tableCombo && tableCombo.type === 'single' && tableCombo.isTwoSingle && combo.isBomb);
  if (isBom) {
    return { valid: true, isBom: true, tone: 'bom', message: `💥 BOM SIAP! ${combo.name} (+50 Chip)` };
  }

  return { valid: true, isBom: false, tone: 'valid', message: `✓ Siap Banting: ${combo.name}` };
}

export interface GroupedCard {
  card: Card;
  groupTag?: string;
}

export function sortHandByCombos(hand: Card[]): GroupedCard[] {
  const remaining = new Map(hand.map(c => [c.id, c]));
  const result: GroupedCard[] = [];

  // Pull strongest non-overlapping 5-card combos first
  let safety = 0;
  while (remaining.size >= 5 && safety++ < 3) {
    const remList = Array.from(remaining.values());
    const { fives } = generateAllCombos(remList);
    if (fives.length === 0) break;
    const bestFive = fives[fives.length - 1];
    const shortTag = bestFive.fiveCat === 5 ? 'SF'
      : bestFive.fiveCat === 4 ? '4K'
      : bestFive.fiveCat === 3 ? 'FH'
      : bestFive.fiveCat === 2 ? 'FL' : 'ST';
    for (const c of bestFive.cards) {
      result.push({ card: c, groupTag: shortTag });
      remaining.delete(c.id);
    }
  }

  // Pull trips & pairs
  const byRank = new Map<number, Card[]>();
  for (const c of Array.from(remaining.values()).sort((a, b) => a.id - b.id)) {
    const arr = byRank.get(c.rank) || [];
    arr.push(c);
    byRank.set(c.rank, arr);
  }
  for (const [, cards] of byRank) {
    if (cards.length === 3) {
      cards.forEach(c => { result.push({ card: c, groupTag: 'TR' }); remaining.delete(c.id); });
    } else if (cards.length === 2) {
      cards.forEach(c => { result.push({ card: c, groupTag: 'PR' }); remaining.delete(c.id); });
    }
  }

  // Remaining singles
  Array.from(remaining.values())
    .sort((a, b) => a.id - b.id)
    .forEach(c => result.push({ card: c }));

  return result;
}

