"use client";

/**
 * Gera uma matriz SVG estilo QR Code determinística a partir do código único do bilhete.
 * Mantém os 3 marcadores de posição oficiais nos cantos + grade de dados consistente por bilhete.
 */
export function TicketQrSvg({ value, size = 104 }: { value: string; size?: number }) {
  const grid = 21;
  const cells: boolean[][] = Array.from({ length: grid }, () => Array(grid).fill(false));

  // Hash determinístico simples da string
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const nextBit = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) & 1) === 1;
  };

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[oy + y][ox + x] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(grid - 7, 0);
  drawFinder(0, grid - 7);

  const isReserved = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= grid - 8 && y < 8) || (x < 8 && y >= grid - 8);

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      if (!isReserved(x, y)) {
        cells[y][x] = nextBit();
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid + 2} ${grid + 2}`}
      role="img"
      aria-label={`QR Code ${value}`}
      className="rounded-lg bg-white p-1"
    >
      <rect width={grid + 2} height={grid + 2} fill="#ffffff" />
      {cells.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x + 1} y={y + 1} width={1} height={1} fill="#0B1B34" /> : null,
        ),
      )}
    </svg>
  );
}
