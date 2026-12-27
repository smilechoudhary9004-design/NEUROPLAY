import { useEffect, useRef } from 'react';

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

const NODE_COLORS = [
  'rgba(155, 92, 246, 0.72)',
  'rgba(39, 230, 236, 0.65)',
  'rgba(90, 165, 205, 0.55)',
  'rgba(24, 163, 135, 0.55)',
  'rgba(111, 113, 161, 0.5)',
];

/**
 * Interactive subtle geometric particle & neural lattice backdrop for the Hero section.
 * Honors prefers-reduced-motion and cleans up listeners/RAF on unmount.
 */
export function NeuralCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let mouseX = 0.5;
    let mouseY = 0.4;
    let nodes: ParticleNode[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const nodeCount = Math.min(64, Math.max(26, Math.floor((width * height) / 22000)));
      nodes = Array.from({ length: nodeCount }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32,
        vy: (Math.random() - 0.5) * 0.32,
        radius: 1.2 + Math.random() * 1.6,
        color: NODE_COLORS[index % NODE_COLORS.length],
      }));
    };

    const drawStaticBackdrop = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle concentric futuristic geometric arcs anchored near center-right
      const centerX = width * (0.5 + (mouseX - 0.5) * 0.04);
      const centerY = height * (0.48 + (mouseY - 0.5) * 0.04);
      const baseRadius = Math.min(width, height) * 0.34;

      ctx.save();
      ctx.translate(centerX, centerY);
      [0.72, 1.0, 1.34].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.arc(0, 0, baseRadius * scale, 0, Math.PI * 2);
        ctx.strokeStyle =
          idx === 1
            ? 'rgba(39, 230, 236, 0.12)'
            : idx === 0
              ? 'rgba(155, 92, 246, 0.14)'
              : 'rgba(111, 113, 161, 0.08)';
        ctx.lineWidth = idx === 1 ? 1.1 : 0.85;
        ctx.stroke();
      });

      // Rotating crisp hexagon guide
      ctx.beginPath();
      const hexR = baseRadius * 0.86;
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(angle) * hexR;
        const py = Math.sin(angle) * hexR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(155, 92, 246, 0.11)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = () => {
      drawStaticBackdrop();
      const connectionDist = Math.min(165, Math.max(110, width * 0.12));

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!prefersReducedMotion) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < -10) a.x = width + 10;
          if (a.x > width + 10) a.x = -10;
          if (a.y < -10) a.y = height + 10;
          if (a.y > height + 10) a.y = -10;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < connectionDist) {
            const alpha = (1 - dist / connectionDist) * 0.22;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle =
              (i + j) % 3 === 0
                ? `rgba(39, 230, 236, ${alpha.toFixed(3)})`
                : `rgba(155, 92, 246, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        mouseX = (event.clientX - rect.left) / rect.width;
        mouseY = (event.clientY - rect.top) / rect.height;
      }
    };

    resize();
    drawFrame();

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
