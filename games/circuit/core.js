// Circuit Garden. Bits run clockwise from north.
export const N = 1, E = 2, S = 4, W = 8;
const directions = [
  [-1, 0, N, S], [0, 1, E, W], [1, 0, S, N], [0, -1, W, E]
];
export const levels = [
  { name: "First connection", size: 4, path: [[1,0],[1,1],[2,1],[2,2],[2,3]] },
  { name: "Around the bend", size: 5, path: [[2,0],[1,0],[1,1],[1,2],[2,2],[3,2],[3,3],[3,4]] },
  { name: "Garden circuit", size: 6, path: [[3,0],[3,1],[2,1],[1,1],[1,2],[2,2],[3,2],[4,2],[4,3],[4,4],[3,4],[2,4],[2,5]] }
];
export function turn(mask) {
  return ((mask << 1) & 15) | ((mask >> 3) & 1);
}
export function rotateTile(board, index) {
  if (!Number.isInteger(index) || index < 0 || index >= board.length) throw new RangeError("Invalid tile");
  return board.map((mask, i) => i === index ? turn(mask) : mask);
}
function directionBetween(a, b) {
  const direction = directions.find(([dr, dc]) => a[0] + dr === b[0] && a[1] + dc === b[1]);
  if (!direction) throw new Error("Path must use adjacent tiles");
  return direction[2];
}
export function solution(level) {
  const {size: n, path} = level;
  const filler = [N, N|E, N|S, E|S, N|W, E|W, S|W];
  const board = Array.from({length:n*n}, (_, i) => filler[(i*5+3) % filler.length]);
  path.forEach(([r,c], i) => {
    const incoming = i === 0 ? W : directionBetween(path[i], path[i-1]);
    const outgoing = i === path.length-1 ? E : directionBetween(path[i], path[i+1]);
    board[r*n+c] = incoming | outgoing;
  });
  return board;
}
export function createLevel(level) {
  const solved = solution(level);
  return solved.map((mask, i) => {
    // Scramble deterministically, so restarting presents the same puzzle.
    const turns = 1 + ((i * 7 + Math.floor(i / level.size) * 3) % 3);
    for (let t=0; t<turns; t++) mask=turn(mask);
    return mask;
  });
}
export function power(board, n, sourceRow, exitRow) {
  if (board.length !== n*n || sourceRow < 0 || sourceRow >= n || exitRow < 0 || exitRow >= n) {
    throw new RangeError("Invalid board");
  }
  const seen = new Set();
  const start = sourceRow*n;
  const queue = (board[start] & W) ? [start] : [];
  if (queue.length) seen.add(start);
  for (let head=0; head<queue.length; head++) {
    const i=queue[head], r=Math.floor(i/n), c=i%n;
    for (const [dr,dc,bit,opposite] of directions) {
      const nr=r+dr, nc=c+dc, j=nr*n+nc;
      if ((board[i]&bit) && nr>=0 && nr<n && nc>=0 && nc<n &&
          (board[j]&opposite) && !seen.has(j)) {
        seen.add(j); queue.push(j);
      }
    }
  }
  const end=exitRow*n+n-1;
  return {tiles:seen, won:seen.has(end) && Boolean(board[end]&E)};
}
