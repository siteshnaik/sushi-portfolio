import { useEffect, useState } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';

export const signFont = (size: number) => `${size}px "RocknRoll One", sans-serif`;

/** Draws text to a texture once the sign font is ready, and again when the text changes. */
export function useTextTexture(
  text: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, text: string) => void,
) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const paint = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (cancelled || !ctx) return;
      draw(ctx, text);
      const next = new CanvasTexture(canvas);
      next.colorSpace = SRGBColorSpace;
      next.anisotropy = 4;
      setTexture(next);
    };
    // A blocked font still gets a sign, in the fallback face.
    document.fonts.load(signFont(100), text).then(paint, paint);
    return () => {
      cancelled = true;
    };
  }, [text, width, height, draw]);

  // Runs after the new texture has been swapped in.
  useEffect(() => () => texture?.dispose(), [texture]);

  return texture;
}