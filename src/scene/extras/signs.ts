import { CanvasTexture, SRGBColorSpace } from 'three';
import { food, outline } from '@/shared/palette';

/** One canvas holds every sign: 2 columns, one cell per skill. */
export const CELL = { width: 512, height: 184 } as const;
export const COLUMNS = 2;

const font = (size: number) => `${size}px "RocknRoll One", sans-serif`;

/** The largest text that fits the sign, on one line or split at a space into two. */
function fit(ctx: CanvasRenderingContext2D, text: string) {
  ctx.font = font(100);
  const words = text.split(' ');
  const layouts = [[text]];
  for (let i = 1; i < words.length; i++) layouts.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
  return layouts
    .map((lines) => {
      const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
      return { lines, size: Math.min(((CELL.width - 44) / widest) * 100, lines.length === 1 ? 104 : 76) };
    })
    .reduce((best, next) => (next.size > best.size ? next : best));
}

export async function drawSigns(texts: string[]) {
  // A blocked font still gets signs, in the fallback face.
  await document.fonts.load(font(100), texts.join('')).catch(() => {});
  const canvas = document.createElement('canvas');
  canvas.width = CELL.width * COLUMNS;
  canvas.height = CELL.height * Math.ceil(texts.length / COLUMNS);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = food.plate;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = outline;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texts.forEach((text, i) => {
    const { lines, size } = fit(ctx, text);
    ctx.font = font(size);
    const x = ((i % COLUMNS) + 0.5) * CELL.width;
    const y = (Math.floor(i / COLUMNS) + 0.5) * CELL.height;
    lines.forEach((line, n) => ctx.fillText(line, x, y + (n - (lines.length - 1) / 2) * size * 1.08));
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
