/** Gap between cards when a column is first filled or a card goes to an end. */
export const POSITION_STEP = 1024;

/** Card ids per stage id, in display order. */
export type Board = Record<string, string[]>;

/**
 * A position that sorts between two neighbours. Fractional positions let a
 * move update one row instead of renumbering the column.
 */
export function positionBetween(before: number | null, after: number | null): number {
  if (before === null && after === null) return POSITION_STEP;
  if (before === null) return (after as number) - POSITION_STEP;
  if (after === null) return before + POSITION_STEP;
  return (before + after) / 2;
}

/** Where to find a card: its stage and index. Null when it is not on the board. */
export function locate(board: Board, cardId: string): { stageId: string; index: number } | null {
  for (const [stageId, ids] of Object.entries(board)) {
    const index = ids.indexOf(cardId);
    if (index !== -1) return { stageId, index };
  }
  return null;
}

/**
 * Moves a card to `toIndex` in `toStageId` and returns a new board. The
 * index is clamped to the column, counted without the moving card.
 */
export function moveCard(board: Board, cardId: string, toStageId: string, toIndex: number): Board {
  const from = locate(board, cardId);
  if (!from || !(toStageId in board)) return board;

  const next: Board = { ...board, [from.stageId]: board[from.stageId].filter((id) => id !== cardId) };
  const target = [...next[toStageId]];
  const index = Math.max(0, Math.min(toIndex, target.length));
  target.splice(index, 0, cardId);
  next[toStageId] = target;
  return next;
}

/**
 * The position a card should get after a move, from its new neighbours'
 * positions. `positions` maps card id to its current position.
 */
export function positionAfterMove(board: Board, cardId: string, positions: Record<string, number>): number {
  const at = locate(board, cardId);
  if (!at) return POSITION_STEP;
  const column = board[at.stageId];
  const before = at.index > 0 ? positions[column[at.index - 1]] : undefined;
  const after = at.index < column.length - 1 ? positions[column[at.index + 1]] : undefined;
  return positionBetween(before ?? null, after ?? null);
}
