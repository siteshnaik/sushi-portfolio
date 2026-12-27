import { withName } from '@/shared/copy';
import { identity } from '@/shared/identity';
import { food, hoverOutline as marigold, outline as ink, theme } from '@/shared/palette';
import { type Art, type Frame, frames, pictureSize } from './frames';

type Ctx = CanvasRenderingContext2D;
/** Draws one picture. All numbers are cm on the wall, from the top left corner. */
type Painter = (c: Ctx, w: number, h: number, frame: Frame, name: string) => void;

const white = food.plate;
const mint = '#D7EFE4';
const celadon = theme.building[0];
const cobalt = food.plateRim;
const persimmon = theme.roof[0];

const titleFont = '"RocknRoll One", sans-serif';
const textFont = '"Zen Maru Gothic", sans-serif';

/** Closed shape with the shared ink line. */
function shape(c: Ctx, fill: string, draw: () => void, line = 0.9) {
  c.beginPath();
  draw();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = line;
  c.stroke();
}
const block = (c: Ctx, fill: string, x: number, y: number, w: number, h: number, r = 1.2) =>
  shape(c, fill, () => c.roundRect(x, y, w, h, r));
const dot = (c: Ctx, fill: string, x: number, y: number, r: number) =>
  shape(c, fill, () => c.arc(x, y, r, 0, Math.PI * 2));
const flat = (c: Ctx, fill: string, draw: () => void) => {
  c.beginPath();
  draw();
  c.fillStyle = fill;
  c.fill();
};
function path(c: Ctx, points: number[][]) {
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
function stroke(c: Ctx, color: string, width: number, draw: () => void) {
  c.beginPath();
  draw();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function wrap(c: Ctx, text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && c.measureText(longer).width <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Centred text, as large as fits in the given width and number of lines. `y` is the middle. */
function write(c: Ctx, text: string, x: number, y: number, width: number, size: number, maxLines = 1, color = ink, font = titleFont) {
  let lines: string[];
  do {
    c.font = `${font === textFont ? 700 : 400} ${size}px ${font}`;
    lines = wrap(c, text, width);
    size -= 0.2;
  } while (size > 2 && (lines.length > maxLines || lines.some((l) => c.measureText(l).width > width)));
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const step = (size + 0.2) * 1.18;
  lines.forEach((line, i) => c.fillText(line, x, y + (i - (lines.length - 1) / 2) * step));
}

function sampleTag(c: Ctx, x: number, y: number) {
  if (!identity.sample) return;
  c.save();
  c.translate(x, y);
  c.rotate(-0.07);
  block(c, white, -8.5, -2.6, 17, 5.2, 1);
  write(c, 'SAMPLE', 0, 0.2, 15, 3.8, 1, '#A33F12', textFont);
  c.restore();
}

function rays(c: Ctx, x: number, y: number, count: number, reach: number) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = a + Math.PI / count;
    flat(c, 'rgb(255 255 255 / 45%)', () =>
      path(c, [[x, y], [x + Math.cos(a) * reach, y + Math.sin(a) * reach], [x + Math.cos(b) * reach, y + Math.sin(b) * reach]]),
    );
  }
}

/** White caption strip along the bottom, shared by the four rectangular achievements. */
function caption(c: Ctx, w: number, h: number, title: string, height: number) {
  flat(c, white, () => c.rect(0, h - height, w, height));
  stroke(c, ink, 0.9, () => {
    c.moveTo(0, h - height);
    c.lineTo(w, h - height);
  });
  write(c, title, w / 2, h - height / 2 + 0.2, w - 5, 6.4, 2);
}

const painters: Record<Art, Painter> = {
  degree(c, w, h, frame, name) {
    flat(c, white, () => c.rect(0, 0, w, h));
    stroke(c, cobalt, 1.4, () => c.roundRect(4, 4, w - 8, h - 8, 3));
    stroke(c, marigold, 0.7, () => c.roundRect(6, 6, w - 12, h - 12, 2));
    // wave scallops in the corners, like the edge of a plate
    c.save();
    c.beginPath();
    c.roundRect(4, 4, w - 8, h - 8, 3);
    c.clip();
    for (const [x, y] of [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4]]) {
      for (const [r, color] of [[11, cobalt], [8.4, white], [6, celadon], [3, cobalt]] as const) {
        flat(c, color, () => c.arc(x, y, r, 0, Math.PI * 2));
      }
    }
    c.restore();
    // cap
    const x = w / 2;
    shape(c, cobalt, () => path(c, [[x - 6, 14.5], [x + 6, 14.5], [x + 6, 19.5], [x - 6, 19.5]]));
    shape(c, cobalt, () => path(c, [[x, 8], [x + 12, 13], [x, 18], [x - 12, 13]]));
    stroke(c, persimmon, 0.9, () => {
      c.moveTo(x, 13);
      c.lineTo(x + 9, 15);
      c.lineTo(x + 9, 20);
    });
    dot(c, marigold, x + 9, 20.6, 1.3);

    write(c, frame.title, x, 32.5, w - 20, 9, 2);
    write(c, withName(frame.lines[0], name), x, 48.5, w - 26, 6.6, 1, cobalt);
    write(c, frame.lines[1], x, 56.5, w - 56, 4.6, 1, ink, textFont);
    sampleTag(c, x, 65.5);
    // seal
    const sealX = w - 18;
    c.translate(0, 3);
    for (const s of [-1, 1]) {
      shape(c, persimmon, () => path(c, [[sealX + s, 58], [sealX + s * 6, 57], [sealX + s * 7.5, 68], [sealX + s * 4, 65.5], [sealX + s * 1.5, 68.5]]));
    }
    shape(c, marigold, () => {
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = i % 2 ? 6.6 : 8;
        c.lineTo(sealX + Math.cos(a) * r, 56 + Math.sin(a) * r);
      }
    });
    dot(c, white, sealX, 56, 4.4);
    // a maki roll as the crest
    flat(c, food.nori, () => c.arc(sealX, 56, 3.4, 0, Math.PI * 2));
    flat(c, food.rice, () => c.arc(sealX, 56, 2.5, 0, Math.PI * 2));
    flat(c, food.salmon, () => c.arc(sealX, 56, 1.2, 0, Math.PI * 2));
  },

  website(c, w, h, frame) {
    flat(c, celadon, () => c.rect(0, 0, w, h));
    rays(c, w / 2, 15, 9, 60);
    block(c, white, 11, 5, w - 22, 23, 2);
    shape(c, cobalt, () => c.roundRect(11, 5, w - 22, 5.4, [2, 2, 0, 0]));
    [marigold, persimmon, white].forEach((color, i) => flat(c, color, () => c.arc(14 + i * 2.8, 7.7, 0.95, 0, Math.PI * 2)));
    // the first page: a friendly nigiri
    block(c, food.rice, 20, 19, 13, 5.6, 2.6);
    shape(c, food.salmon, () => c.roundRect(18.6, 14.6, 15.8, 6, [3.6, 3.6, 2, 2]));
    for (const x of [23, 27, 31]) {
      stroke(c, food.salmonStripe, 1, () => {
        c.moveTo(x, 15.6);
        c.lineTo(x - 1.4, 19.4);
      });
    }
    sampleTag(c, w - 11, 27);
    caption(c, w, h, frame.title, 15);
  },

  hackathon(c, w, h, frame) {
    flat(c, '#FFD9C4', () => c.rect(0, 0, w, h));
    rays(c, w / 2, 17, 10, 60);
    const x = w / 2;
    for (const s of [-1, 1]) {
      stroke(c, ink, 3.4, () => c.arc(x + s * 8, 13, 4.2, 0, Math.PI * 2));
      stroke(c, marigold, 1.8, () => c.arc(x + s * 8, 13, 4.2, 0, Math.PI * 2));
    }
    shape(c, marigold, () => {
      c.moveTo(x - 9, 7);
      c.lineTo(x + 9, 7);
      c.bezierCurveTo(x + 9, 17, x + 5, 20, x + 1.8, 21);
      c.lineTo(x + 1.8, 26);
      c.lineTo(x - 1.8, 26);
      c.lineTo(x - 1.8, 21);
      c.bezierCurveTo(x - 5, 20, x - 9, 17, x - 9, 7);
    });
    block(c, cobalt, x - 7, 26, 14, 5, 1);
    write(c, '</>', x, 13.2, 12, 6);
    sampleTag(c, x + 10, 31.5);
    caption(c, w, h, frame.title, 16.5);
  },

  openSource(c, w, h, frame) {
    flat(c, '#FFE7A8', () => c.rect(0, 0, w, h));
    // a branch leaving the main line and coming back
    const line = (width: number, color: string) => {
      stroke(c, color, width, () => {
        c.moveTo(0, 23);
        c.lineTo(w, 23);
        c.moveTo(12, 23);
        c.bezierCurveTo(17, 23, 15, 10, 21, 10);
        c.lineTo(31, 10);
        c.bezierCurveTo(37, 10, 35, 23, 41, 23);
      });
    };
    line(4, ink);
    line(2.2, food.avocadoRim);
    // commits are maki rolls
    for (const [mx, my, filling] of [[11, 23, food.salmon], [26, 10, food.tuna], [26, 23, food.avocado], [42, 23, food.tamago]] as const) {
      dot(c, food.nori, mx, my, 5.4);
      flat(c, food.rice, () => c.arc(mx, my, 4, 0, Math.PI * 2));
      flat(c, filling, () => c.arc(mx, my, 2, 0, Math.PI * 2));
    }
    sampleTag(c, w - 10.5, 6);
    caption(c, w, h, frame.title, 15.5);
  },

  certificate(c, w, h, frame) {
    flat(c, food.avocado, () => c.rect(0, 0, w, h));
    rays(c, w / 2, 13, 9, 60);
    block(c, white, 11, 4, w - 22, 19, 1);
    write(c, '{ }', w / 2 - 6, 12.6, 14, 9.5, 1, cobalt);
    for (const [length, y] of [[11, 9], [8, 13]]) {
      stroke(c, celadon, 1.6, () => {
        c.moveTo(w / 2 + 3, y);
        c.lineTo(w / 2 + 3 + length, y);
      });
    }
    for (const s of [-1, 1]) {
      shape(c, persimmon, () => path(c, [[41 + s * 0.4, 19], [41 + s * 4, 18], [41 + s * 4.6, 25], [41 + s * 2.4, 23.4], [41 + s * 0.6, 25]]));
    }
    dot(c, marigold, 41, 17, 4.4);
    flat(c, white, () => c.arc(41, 17, 2.2, 0, Math.PI * 2));
    sampleTag(c, 11.5, 22.5);
    caption(c, w, h, frame.title, 14.5);
  },

  speaker(c, w, h, frame) {
    flat(c, mint, () => c.rect(0, 0, w, h));
    rays(c, w / 2, 14, 10, 60);
    const x = w / 2;
    // sound waves either side of the microphone
    for (const s of [-1, 1]) {
      for (const r of [9.5, 13.5]) {
        stroke(c, persimmon, 1.6, () => c.arc(x, 12.5, r, s < 0 ? Math.PI - 0.6 : -0.6, s < 0 ? Math.PI + 0.6 : 0.6));
      }
    }
    shape(c, cobalt, () => path(c, [[x - 2.4, 15], [x + 2.4, 15], [x + 1.5, 26], [x - 1.5, 26]]));
    dot(c, celadon, x, 11.5, 5.6);
    stroke(c, ink, 0.6, () => {
      for (const d of [-2.4, 0, 2.4]) {
        const half = Math.sqrt(5.4 ** 2 - d ** 2);
        c.moveTo(x + d, 11.5 - half);
        c.lineTo(x + d, 11.5 + half);
        c.moveTo(x - half, 11.5 + d);
        c.lineTo(x + half, 11.5 + d);
      }
    });
    block(c, marigold, x - 6, 16, 12, 2.6, 1);
    flat(c, white, () => c.rect(0, 25, w, h));
    stroke(c, ink, 0.9, () => {
      c.moveTo(0, 25);
      c.lineTo(w, 25);
    });
    write(c, frame.title, x, 32.4, 36, 6.4, 2);
    sampleTag(c, x, 43);
  },

  blueprint(c, w, h, frame) {
    flat(c, cobalt, () => c.rect(0, 0, w, h));
    stroke(c, 'rgb(255 255 255 / 16%)', 0.3, () => {
      for (let x = 3; x < w; x += 6) {
        c.moveTo(x, 0);
        c.lineTo(x, h);
      }
      for (let y = 1; y < h; y += 6) {
        c.moveTo(0, y);
        c.lineTo(w, y);
      }
    });
    stroke(c, white, 0.6, () => c.rect(3, 3, w - 6, h - 6));

    write(c, frame.title, w / 2, 12.5, w - 14, 6.8, 2, white);
    // front view of the shop
    c.lineJoin = 'round';
    const x = w / 2 - 6;
    stroke(c, white, 0.9, () => {
      c.moveTo(x - 25, 33);
      c.quadraticCurveTo(x - 19, 32, x - 15, 23);
      c.lineTo(x + 15, 23);
      c.quadraticCurveTo(x + 19, 32, x + 25, 33);
      c.closePath();
      c.rect(x - 19, 33, 38, 19);
      c.rect(x - 5.5, 37, 11, 15);
      c.rect(x - 15.5, 38, 7, 7);
      c.rect(x + 8.5, 38, 7, 7);
      for (const d of [-2.75, 0, 2.75]) {
        c.moveTo(x + d, 37);
        c.lineTo(x + d, 43);
      }
      c.moveTo(x - 5.5, 43);
      c.lineTo(x + 5.5, 43);
      c.moveTo(x - 24, 52);
      c.lineTo(x + 38, 52);
    });
    // measuring lines
    c.setLineDash([1.4, 1]);
    stroke(c, marigold, 0.7, () => {
      c.moveTo(x - 27, 23);
      c.lineTo(x - 27, 52);
      c.moveTo(x - 19, 55.5);
      c.lineTo(x + 19, 55.5);
    });
    c.setLineDash([]);
    write(c, 'made in code', x + 30, 43, 13, 4.6, 3, '#FFD583', textFont);
  },
};

/** Draws a picture into a w x h cm area at the current origin, `scale` pixels per cm. */
export function paintPicture(c: Ctx, frame: Frame, name: string, scale: number) {
  const [w, h] = pictureSize(frame);
  c.save();
  c.scale(scale, scale);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.lineJoin = 'round';
  painters[frame.id](c, w, h, frame, name);
  c.restore();
}

/** Resolves when the fonts for the pictures are ready. A blocked font falls back quietly. */
export const loadFonts = (name: string) => {
  const text = `${name}${frames.map((f) => f.title + f.lines.join('')).join('')}</>{}SAMPLE`;
  return Promise.allSettled([`20px ${titleFont}`, `700 20px ${textFont}`].map((font) => document.fonts.load(font, text)));
};
