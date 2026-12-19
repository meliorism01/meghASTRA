import React, { useEffect, useRef } from 'react';

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Exact reconstruction of the Undertone Hero `Sound field` vertical rounded-bar matrix
 * from Screenshots 5 & 6 (`step = 15`, `clear = 0.62`, `color = rgb(127, 178, 255)`,
 * `highlight = rgb(255, 255, 255)`, `horizon = true`, `sidesFrom = 700`, `speed = 0.8`).
 */
export function SoundFieldCanvas({
  color = 'rgb(127, 178, 255)',
  highlight = 'rgb(255, 255, 255)',
  step = 14,
  speed = 0.8,
  clear = 0.56,
  sidesFrom = 560,
  horizon = true,
  className = 'absolute inset-0 w-full h-full',
}: {
  color?: string;
  highlight?: string;
  step?: number;
  speed?: number;
  clear?: number;
  sidesFrom?: number;
  horizon?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let alive = true;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
    };

    const draw = (ts: number) => {
      const t = reducedMotion ? 3.4 : (ts / 1000) * speed;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const colStep = Math.max(8, step);
      const rowStep = colStep * 1.55;
      const cols = Math.ceil(width / colStep);
      const rows = Math.ceil(height / rowStep);
      const barWidth = Math.max(1.5, colStep * 0.2);
      const narrow = width < sidesFrom;

      for (let r = 0; r < rows; r++) {
        const cy = r * rowStep + rowStep / 2;
        const ny = cy / height;
        const topFade = smoothstep(0.02, 0.2, ny);
        const horizonBand = horizon ? smoothstep(0.82, 0.97, ny) : 0;

        for (let c = 0; c < cols; c++) {
          const cx = c * colStep + colStep / 2;
          const gx = (cx / width - 0.5) / (narrow ? 0.5 : Math.max(0.1, clear * 0.52));
          const gy = (ny - 0.44) / (narrow ? 0.32 : 0.44);
          const sideMask = narrow
            ? (1 - smoothstep(0.12, 0.19, ny)) * 0.72
            : smoothstep(0.76, 1.32, Math.sqrt(gx * gx + gy * gy));

          const cluster = smoothstep(
            0.3,
            0.6,
            valueNoise(c * 0.085 + 3.1, r * 0.13 + 7.7) + sideMask * 0.2 - 0.04
          );
          const presence =
            Math.max(sideMask * (0.3 + 0.7 * cluster), horizonBand * (0.45 + 0.55 * cluster)) *
            topFade;

          if (presence < 0.03) continue;

          const wave =
            (0.3 + 0.7 * valueNoise(c * 0.16 - t * 0.35, r * 0.31 + t * 0.05)) *
            (0.5 + 0.5 * Math.sin(c * 0.42 - t * 1.7 + valueNoise(c * 0.21, r * 0.23) * 6.28));

          const barHeight = rowStep * (0.2 + 0.72 * wave);
          const alpha = Math.min(1, presence * (0.34 + 0.9 * wave));

          ctx.globalAlpha = alpha;
          ctx.fillStyle = wave > 0.62 && presence > 0.5 ? highlight : color;

          const x = cx - barWidth / 2;
          const y = cy - barHeight / 2;
          if (ctx.roundRect) {
            ctx.beginPath();
            ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
            ctx.fill();
          } else {
            ctx.fillRect(x, y, barWidth, barHeight);
          }
        }
      }

      ctx.globalAlpha = 1;
      if (alive && !reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    draw(2400);

    const ro = new ResizeObserver(() => {
      resize();
      draw(2400);
    });
    ro.observe(canvas);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [color, highlight, step, speed, clear, sidesFrom, horizon]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
