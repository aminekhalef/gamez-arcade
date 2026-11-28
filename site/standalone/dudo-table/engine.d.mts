export type Bid = { face: number; quantity: number };
export type Game = {
  round: number;
  turn: number;
  opener?: number;
  palifico: boolean;
  bid: (Bid & { player: number }) | null;
  result: { actual: number; challenger: number; loser: number } | null;
  winner?: number;
  players: Array<{ id: number; name: string; count: number; playedPalifico: boolean; roll: number[] }>;
};
export function startGame(random?: () => number): Game;
export function diceInPlay(game: Game): number;
export function legalBids(game: Game): Bid[];
export function placeBid(game: Game, face: number, quantity: number): Game;
export function challenge(game: Game): Game;
export function finishRound(game: Game): Game;
export function chooseCpuMove(options: {
  roll: number[]; total: number; palifico: boolean; bid: Bid | null; options: Bid[]; seat: number; pressure?: number;
}): ({ type: 'bid' } & Bid) | { type: 'dudo' };
