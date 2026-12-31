/**
 * The 404 page's board: a contribution grid whose filled cells spell 404, and
 * the Snake game that eats them. Pure state, so the server renders the first
 * frame with the same code the browser plays with.
 */

export type Point = readonly [x: number, y: number];

export interface Board {
  width: number;
  height: number;
  /** Contribution level, 0 to 2, by cell index. */
  food: Map<number, number>;
  snake: Point[];
  direction: Point;
  turns: Point[];
  eaten: number;
}

const DIGITS = {
  0: ["#####", "#...#", "#...#", "#...#", "#...#", "#...#", "#####"],
  4: ["#...#", "#...#", "#...#", "#####", "....#", "....#", "....#"],
} as const;

const GLYPH_WIDTH = 5;
const LEVELS = 3;
const MAX_QUEUED_TURNS = 2;

const SIZES = {
  wide: { width: 43, height: 17, scale: 2, digitHeight: 13, start: [6, 0], length: 4 },
  narrow: { width: 21, height: 19, scale: 1, digitHeight: 7, start: [5, 1], length: 3 },
} as const;

export type BoardSize = keyof typeof SIZES;

export function createBoard(size: BoardSize): Board {
  const { width, height, scale, digitHeight, start, length } = SIZES[size];
  const pitch = (GLYPH_WIDTH + 1) * scale;
  const left = Math.floor((width - (pitch * 3 - scale)) / 2);
  const top = Math.floor((height - digitHeight) / 2);
  const food = new Map<number, number>();

  ([4, 0, 4] as const).forEach((digit, position) => {
    for (let row = 0; row < digitHeight; row++) {
      for (let column = 0; column < GLYPH_WIDTH * scale; column++) {
        const line = DIGITS[digit][Math.round(row / scale)];
        if (line?.[Math.floor(column / scale)] !== "#") continue;
        const x = left + position * pitch + column;
        food.set((top + row) * width + x, (column * 7 + row * 5 + position * 3) % LEVELS);
      }
    }
  });

  return {
    width,
    height,
    food,
    snake: Array.from({ length }, (_, index): Point => [start[0] - index, start[1]]),
    direction: [1, 0],
    turns: [],
    eaten: 0,
  };
}

/** Queues a turn, so two quick presses between frames both count. */
export function turn(board: Board, [x, y]: Point): void {
  const [lastX, lastY] = board.turns.at(-1) ?? board.direction;
  const sameAxis = (x === 0) === (lastX === 0) && (y === 0) === (lastY === 0);
  if (sameAxis || board.turns.length >= MAX_QUEUED_TURNS) return;
  board.turns.push([x, y]);
}

/** Moves one cell. The edges wrap; only the snake itself ends the game. */
export function step(board: Board): "playing" | "over" | "clear" {
  const { width, height, food, snake } = board;
  board.direction = board.turns.shift() ?? board.direction;
  const [headX, headY] = snake[0]!;
  const x = (headX + board.direction[0] + width) % width;
  const y = (headY + board.direction[1] + height) % height;

  // Growing on every contribution would fill the board before it is clear.
  const ate = food.delete(y * width + x);
  if (ate) board.eaten++;
  if (!ate || board.eaten % 3 !== 0) snake.pop();

  if (snake.some(([cellX, cellY]) => cellX === x && cellY === y)) return "over";
  snake.unshift([x, y]);
  return food.size === 0 ? "clear" : "playing";
}

const cell = (x: number, y: number) => `M${x}.18 ${y}.18h.64v.64h-.64z`;

/** SVG path data: one path per contribution level, the body and the head. */
export function boardPaths({ width, food, snake }: Board) {
  const levels = Array.from({ length: LEVELS }, () => "");
  for (const [index, level] of food) {
    levels[level] += cell(index % width, Math.floor(index / width));
  }
  const [head, ...body] = snake;
  return {
    levels,
    body: body.map(([x, y]) => cell(x, y)).join(""),
    head: head ? cell(...head) : "",
  };
}
