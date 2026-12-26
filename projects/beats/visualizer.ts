const BARS = 16;
const INK = '#17323a';

/** Stacks of tamago that rise with the sound. Without `levels` they stand still. */
export function draw(canvas: HTMLCanvasElement, levels?: Uint8Array) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const scale = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
  if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, width, height);

  const slot = width / BARS;
  const floor = height - 8;
  g.lineWidth = 2;
  g.strokeStyle = INK;
  for (let i = 0; i < BARS; i++) {
    // low bins get one each, high bins are skipped faster, where most of the music is
    const level = levels ? levels[Math.floor(1 + i + i * i * 0.35)] / 255 : 0;
    const rest = levels ? 0.3 : 0.42 + 0.16 * Math.sin(i * 1.3);
    const tall = 8 + (floor - 14) * Math.max(rest, level ** 1.6);
    const x = i * slot + 2;
    const w = slot - 4;
    g.fillStyle = '#ffd04a';
    g.beginPath();
    g.roundRect(x, floor - tall, w, tall, Math.min(6, w / 3));
    g.fill();
    g.stroke();
    g.fillStyle = '#d98e2b';
    for (let y = floor - 10; y > floor - tall + 6; y -= 10) g.fillRect(x + 3, y, w - 6, 2);
    g.fillStyle = '#1f4238';
    g.fillRect(x + w * 0.34, floor - tall, w * 0.32, tall);
  }
  g.fillStyle = '#7a4a35';
  g.fillRect(0, floor, width, 5);
  g.strokeRect(1, floor, width - 2, 6);
}
