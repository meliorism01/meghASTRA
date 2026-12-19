import React, { useEffect, useRef, useState } from 'react';

export interface ConvergenceNodeItem {
  code: string;
  label: string;
  active?: boolean;
}

/**
 * Exact visual reconstruction of Screenshot 2 (`Many voices in, one note out` ->
 * MEGHASTRA Starfield Orbital Synthesis Graph):
 * - Deep cosmos radial gradient (`#0b2255 -> #071231 -> #050b1f`)
 * - 80 twinkling `#CFE8FF` starfield particles
 * - 5 circular source nodes on the left with glowing active cobalt ring
 * - Smooth bezier telemetry streams with traveling photon pulses converging into
 *   central orbital waveform hub, outputting to a translucent dark-glass intelligence card
 */
export function OrbitalConvergenceBanner({
  badgeLabel = 'Many signals in, one deterministic plan out',
  nodes,
  cardTitle,
  cardBullets,
  onCardClick,
}: {
  badgeLabel?: string;
  nodes: ConvergenceNodeItem[];
  cardTitle: string;
  cardBullets: string[];
  onCardClick?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(nodes.length - 1);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = Array.from({ length: 85 }, (_, idx) => {
      const sx = Math.sin(idx * 127.1) * 43758.5453;
      const sy = Math.sin(idx * 311.7) * 12543.123;
      return {
        x: sx - Math.floor(sx),
        y: sy - Math.floor(sy),
        r: 0.6 + ((idx * 7) % 10) / 10,
        ph: idx * 1.7,
        sp: 0.4 + ((idx * 13) % 10) / 10,
      };
    });

    let rafId = 0;
    let alive = true;
    let w = 1;
    let h = 1;
    let dpr = 1;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
    };

    const cubicPoint = (
      p0x: number,
      p0y: number,
      p1x: number,
      p1y: number,
      p2x: number,
      p2y: number,
      p3x: number,
      p3y: number,
      t: number
    ) => {
      const u = 1 - t;
      const b0 = u * u * u;
      const b1 = 3 * u * u * t;
      const b2 = 3 * u * t * t;
      const b3 = t * t * t;
      return [
        b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x,
        b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y,
      ];
    };

    const draw = (ts: number) => {
      const t = ts / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Twinkling starfield
      for (const st of stars) {
        const alpha = 0.14 + 0.42 * (0.5 + 0.5 * Math.sin(t * st.sp + st.ph));
        ctx.fillStyle = `rgba(207, 232, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const desktop = w >= 760;
      const coreX = desktop ? w * 0.44 : w * 0.5;
      const coreY = desktop ? h * 0.56 : h * 0.42;

      // 2. Central cobalt radial aura
      const aura = ctx.createRadialGradient(coreX, coreY, 0, coreX, coreY, 175);
      aura.addColorStop(0, 'rgba(56, 118, 246, 0.42)');
      aura.addColorStop(0.45, 'rgba(90, 209, 255, 0.12)');
      aura.addColorStop(1, 'rgba(90, 209, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(coreX, coreY, 175, 0, Math.PI * 2);
      ctx.fill();

      // 3. Orbital ellipses around core (matching Screenshot 2 atom/orbital rings)
      ctx.save();
      ctx.translate(coreX, coreY);
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3 + t * 0.1);
        ctx.strokeStyle = 'rgba(148, 198, 255, 0.30)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 64, 25, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 4. Bezier streams from left nodes -> core -> right card
      if (desktop) {
        const leftX = Math.max(88, w * 0.11);
        const topPad = 68;
        const botPad = h - 48;
        const count = nodes.length;

        nodes.forEach((_, idx) => {
          const ny =
            count === 1 ? h / 2 : topPad + ((botPad - topPad) * idx) / (count - 1);
          const startX = leftX + 24;
          const endX = coreX - 34;
          const endY = coreY + (idx - (count - 1) / 2) * 4;
          const cp1x = startX + (endX - startX) * 0.45;
          const cp1y = ny + Math.sin(t * 0.9 + idx) * 8;
          const cp2x = startX + (endX - startX) * 0.65;
          const cp2y = endY + Math.cos(t * 0.7 + idx) * 6;

          const isHighlighted = idx === activeIdx;

          const grad = ctx.createLinearGradient(startX, ny, endX, endY);
          grad.addColorStop(
            0,
            isHighlighted ? 'rgba(90, 209, 255, 0.85)' : 'rgba(125, 184, 255, 0.22)'
          );
          grad.addColorStop(
            1,
            isHighlighted ? 'rgba(125, 184, 255, 0.95)' : 'rgba(125, 184, 255, 0.42)'
          );

          ctx.strokeStyle = grad;
          ctx.lineWidth = isHighlighted ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(startX, ny);
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
          ctx.stroke();

          // Traveling photon pulse along bezier
          const prog = (t * 0.38 + idx * 0.19) % 1;
          const [px, py] = cubicPoint(
            startX,
            ny,
            cp1x,
            cp1y,
            cp2x,
            cp2y,
            endX,
            endY,
            prog
          );
          ctx.fillStyle = isHighlighted
            ? 'rgba(165, 232, 255, 0.95)'
            : 'rgba(207, 232, 255, 0.65)';
          ctx.beginPath();
          ctx.arc(px, py, isHighlighted ? 3 : 2, 0, Math.PI * 2);
          ctx.fill();
        });

        // Output wave from core -> right summary card
        const outStartX = coreX + 36;
        const outEndX = w * 0.61;
        ctx.strokeStyle = 'rgba(125, 184, 255, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(outStartX, coreY);
        for (let sx = outStartX; sx <= outEndX; sx += 4) {
          const u = (sx - outStartX) / Math.max(1, outEndX - outStartX);
          const wy = coreY + Math.sin(u * Math.PI * 3 - t * 3) * 4 * Math.sin(u * Math.PI);
          ctx.lineTo(sx, wy);
        }
        ctx.stroke();
      }

      if (alive) {
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    rafId = requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [nodes, activeIdx]);

  return (
    <div
      ref={wrapRef}
      className="relative overflow-hidden rounded-[24px] ut-dark-cosmos min-h-[370px] p-6 sm:p-8 flex flex-col justify-between"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      {/* Top Centered Pill Badge ("Many voices in, one note out" style) */}
      <div className="relative z-10 flex justify-center">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.07] border border-white/[0.14] text-xs font-medium text-white backdrop-blur-md">
          {badgeLabel}
        </span>
      </div>

      {/* Main Interactive 3-Part Layout */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 my-auto py-4">
        {/* Left Circular Source Nodes */}
        <div className="md:col-span-3 flex md:flex-col justify-center items-start md:pl-6 gap-3.5 flex-wrap">
          {nodes.map((node, idx) => {
            const isSel = idx === activeIdx;
            return (
              <button
                key={node.code}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                title={node.label}
                className={`w-11 h-11 rounded-full font-mono text-xs font-semibold transition-all flex items-center justify-center ${
                  isSel
                    ? 'bg-[#153885] text-white border-2 border-[#5AD1FF] shadow-[0_0_22px_rgba(90,209,255,0.55)] scale-105'
                    : 'bg-[#0B1739]/90 text-[#CFE8FF] border border-white/15 hover:border-[#7DB8FF]/60'
                }`}
              >
                {node.code}
              </button>
            );
          })}
        </div>

        {/* Center Orbital Waveform Core */}
        <div className="md:col-span-4 flex flex-col items-center justify-center">
          <div className="w-[68px] h-[68px] rounded-full bg-gradient-to-b from-[#17398A] to-[#091538] border border-[#96C7FF]/55 shadow-[0_0_38px_rgba(56,118,246,0.62)] flex items-center justify-center gap-1">
            {[8, 16, 22, 14, 9].map((h, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-white"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
          <span className="mt-7 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10.5px] font-mono text-[#9CC7FF]">
            {nodes[activeIdx]?.label}
          </span>
        </div>

        {/* Right Translucent Dark-Glass Synthesis Card */}
        <div className="md:col-span-5">
          <div
            onClick={onCardClick}
            className={`rounded-[20px] bg-[#0D162E]/85 backdrop-blur-md border border-white/[0.13] p-6 space-y-3.5 ${
              onCardClick ? 'cursor-pointer hover:border-[#7DB8FF]/40 transition-colors' : ''
            }`}
          >
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
              <span className="w-2 h-2 rounded-full bg-[#5AD1FF] shadow-[0_0_8px_#5AD1FF]" />
              {cardTitle}
            </div>
            <ul className="space-y-3 text-[12.5px] text-[#DCE8FA]">
              {cardBullets.map((line, i) => {
                const isLast = i === cardBullets.length - 1;
                return (
                  <li key={i} className="flex items-center gap-2.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isLast ? 'bg-white' : 'bg-[#8EB8F2]/80'
                      }`}
                    />
                    <span className="truncate">{line}</span>
                    {isLast && (
                      <span className="ml-auto hidden sm:inline-block h-1.5 w-16 rounded-full bg-white/[0.09] overflow-hidden shrink-0">
                        <span className="block h-full w-3/5 rounded-full bg-gradient-to-r from-[#2459C9] to-[#5AD1FF]" />
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
