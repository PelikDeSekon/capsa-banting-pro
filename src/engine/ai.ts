import { Card, Combo, generateAllCombos, getLegalMoves } from './cards';

export type AIPersona = 'tactical' | 'aggressive' | 'counter' | 'human';
export type Difficulty = 'easy' | 'normal' | 'pro';

export interface AIDecisionInput {
  hand: Card[];
  persona: AIPersona;
  difficulty: Difficulty;
  tableCombo: Combo | null;
  mustInclude3D: boolean;
  opponentCardCounts: number[]; // other 3 players
  nextPlayerCardCount: number;
}

export function chooseAIMove(input: AIDecisionInput): Combo | null {
  const { hand, persona, difficulty, tableCombo, mustInclude3D, opponentCardCounts, nextPlayerCardCount } = input;
  const legal = getLegalMoves(hand, tableCombo, mustInclude3D);

  if (legal.length === 0) return null;

  // Immediate winning play
  const winningMove = legal.find(m => m.count === hand.length);
  if (winningMove) return winningMove;

  if (difficulty === 'easy') {
    if (tableCombo && Math.random() < 0.22 && hand.length > 4) return null;
    return legal[0];
  }

  const minOppCards = Math.min(...opponentCardCounts);
  const nextIsDanger = nextPlayerCardCount <= 2;
  const anyDanger = minOppCards <= 2;

  const combos = generateAllCombos(hand);
  const protectedIds = new Set<number>();
  for (const f of combos.fives) {
    if ((f.fiveCat ?? 0) >= 3 || (persona !== 'aggressive' && (f.fiveCat ?? 0) >= 1)) {
      f.cards.forEach(c => protectedIds.add(c.id));
    }
  }

  // Free Lead
  if (!tableCombo) {
    const fives = legal.filter(m => m.type === 'five' && !m.isBomb);
    if (fives.length > 0 && (persona === 'aggressive' || hand.length >= 7 || mustInclude3D)) {
      return fives[0];
    }

    if (nextIsDanger) {
      const multi = legal.filter(m => m.count >= 2 && !m.isBomb);
      if (multi.length > 0) return multi[0];
      const singles = legal.filter(m => m.type === 'single');
      return singles[singles.length - 1];
    }

    const trips = legal.filter(m => m.type === 'trips' && m.cards[0].rank < 11);
    if (trips.length > 0) return trips[0];

    const pairs = legal.filter(m => m.type === 'pair' && m.cards[0].rank < 10);
    if (pairs.length > 0 && (persona === 'aggressive' || Math.random() < 0.65)) {
      return pairs[0];
    }

    const singles = legal.filter(m => m.type === 'single');
    const unprot = singles.filter(s => !protectedIds.has(s.cards[0].id));
    return unprot.length > 0 ? unprot[0] : singles[0];
  }

  // Responding to table play: check BOM on Single 2
  const bombs = legal.filter(m => m.isBomb);
  if (tableCombo.type === 'single' && tableCombo.isTwoSingle && bombs.length > 0) {
    if (difficulty === 'pro' || anyDanger || Math.random() < 0.75) {
      return bombs[0];
    }
  }

  let bestMove: Combo | null = null;
  let bestScore = -Infinity;

  for (const m of legal) {
    let score = 100;
    const maxCard = m.cards[m.cards.length - 1];

    score -= maxCard.rank * 4.5;

    const usesTwo = m.cards.some(c => c.rank === 12);
    if (usesTwo && hand.length > 6 && !anyDanger) {
      score -= persona === 'tactical' ? 42 : 24;
    }

    if (m.count < 5) {
      const broken = m.cards.filter(c => protectedIds.has(c.id)).length;
      score -= broken * 18;
    }

    if (m.isBomb && !(tableCombo.type === 'single' && tableCombo.isTwoSingle) && hand.length > 6) {
      score -= 45;
    }

    if (anyDanger && m.type === 'single') {
      score += maxCard.rank * 7.5;
    }

    if (persona === 'counter' && difficulty === 'pro' && maxCard.rank === 12 && hand.length <= 5) {
      score += 28;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  const passThreshold = persona === 'tactical' ? 36 : persona === 'counter' ? 28 : 18;
  if (!anyDanger && hand.length > 5 && bestScore < passThreshold) {
    return null;
  }

  return bestMove;
}
