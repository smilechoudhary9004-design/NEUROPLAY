import { useEffect, useRef } from 'react';
import { useTheme } from '@/src/components/ThemeContext';

interface NeuralBrainCanvasProps {
  /** Controls overall detail & ring size */
  variant?: 'hero' | 'loader' | 'mini';
  /** 0 (dark inactive) to 1 (fully illuminated), or undefined to auto-ramp smoothly */
  activation?: number;
  /** Optional CSS className for wrapper sizing */
  className?: string;
  /** Extra pointer parallax tilt for the hero welcome screen */
  interactive?: boolean;
  /** Accent tint override for game-specific loaders */
  accentHex?: string;
}

interface BrainNode {
  x: number;
  y: number;
  z: number;
  hemi: -1 | 1 | 0; // left, right, stem/cerebellum
  size: number;
  phase: number;
  threshold: number; // activation threshold 0..1
}

interface BrainEdge {
  a: number;
  b: number;
  cross: boolean; // corpus callosum cross-hemisphere link
  threshold: number;
}

interface Pulse {
  edgeIdx: number;
  t: number;
  speed: number;
  forward: boolean;
  cyan: boolean;
}

interface AmbientParticle {
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
  size: number;
  cyan: boolean;
}

function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates an anatomically inspired dual-hemisphere 3D brain point cloud
 * with cortical gyri ridges, temporal lobes, cerebellum, and brainstem.
 */
function buildBrainGeometry(nodeCount: number) {
  const rand = createSeededRandom(20261227);
  const nodes: BrainNode[] = [];

  const cortexCount = Math.floor(nodeCount * 0.82);
  const hemiEach = Math.floor(cortexCount / 2);

  for (let h = 0; h < 2; h++) {
    const hemi: -1 | 1 = h === 0 ? -1 : 1;
    for (let i = 0; i < hemiEach; i++) {
      // Fibonacci sphere distribution mapped into realistic brain lobes
      const u = (i + 0.5) / hemiEach;
      const phi = Math.acos(1 - 2 * u);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i + h * 1.1;

      let sx = Math.sin(phi) * Math.cos(theta);
      let sy = Math.cos(phi);
      let sz = Math.sin(phi) * Math.sin(theta);

      // Push inner medial wall flatter so the longitudinal fissure is unmistakable
      if (sx * hemi < 0) {
        sx *= 0.22;
      }

      // Elongate front-to-back (Z), sculpt dome height (Y), separate hemispheres (X)
      let x = sx * 0.56 + hemi * 0.34;
      let y = sy * 0.66;
      let z = sz * 0.98;

      // Slight frontal taper and temporal bulge
      if (z > 0.15) {
        x *= 0.9 + 0.08 * (1 - z);
        y *= 0.94;
      }
      if (y < -0.1 && z > -0.35 && z < 0.45) {
        x += hemi * 0.12;
        y -= 0.06;
      }
      // Subtle occipital undercut where cerebellum sits
      if (z < -0.35 && y < -0.15) {
        y += 0.24;
      }

      // Organic cortical folding ripples (gyri / sulci)
      const fold =
        1 +
        0.065 * Math.sin(z * 11 + y * 5.2 + h * 0.7) +
        0.045 * Math.cos(x * 13 - z * 7.4) +
        (rand() - 0.5) * 0.03;

      x *= fold;
      y *= fold;
      z *= fold;

      nodes.push({
        x,
        y: y + 0.06,
        z,
        hemi,
        size: 1.7 + rand() * 1.9,
        phase: rand() * Math.PI * 2,
        threshold: Math.min(0.95, Math.max(0.05, (y + 0.8) * 0.55 + rand() * 0.25)),
      });
    }
  }

  // Cerebellum cluster (lower rear)
  const cerebellumCount = Math.floor(nodeCount * 0.12);
  for (let i = 0; i < cerebellumCount; i++) {
    const a = rand() * Math.PI * 2;
    const p = Math.acos(2 * rand() - 1);
    const r = 0.26 + rand() * 0.08;
    const x = Math.sin(p) * Math.cos(a) * 1.35 * r;
    const y = Math.cos(p) * 0.75 * r - 0.47;
    const z = Math.sin(p) * Math.sin(a) * 0.85 * r - 0.56;
    nodes.push({
      x,
      y,
      z,
      hemi: 0,
      size: 1.4 + rand() * 1.2,
      phase: rand() * Math.PI * 2,
      threshold: 0.15 + rand() * 0.5,
    });
  }

  // Subtle brainstem nodes descending downward
  const stemCount = Math.max(4, nodeCount - nodes.length);
  for (let i = 0; i < stemCount; i++) {
    const t = i / Math.max(1, stemCount - 1);
    const angle = rand() * Math.PI * 2;
    const rad = 0.07 + (1 - t) * 0.06;
    nodes.push({
      x: Math.cos(angle) * rad,
      y: -0.35 - t * 0.48,
      z: -0.28 - t * 0.14 + Math.sin(angle) * rad * 0.8,
      hemi: 0,
      size: 1.5 + rand() * 1.0,
      phase: rand() * Math.PI * 2,
      threshold: 0.02 + t * 0.25,
    });
  }

  // Build nearby neural pathway edges + corpus callosum bridge links
  const edges: BrainEdge[] = [];
  const maxDist = 0.44;
  for (let i = 0; i < nodes.length; i++) {
    const ni = nodes[i];
    let links = 0;
    for (let j = i + 1; j < nodes.length; j++) {
      if (links >= 4) break;
      const nj = nodes[j];
      const dx = ni.x - nj.x;
      const dy = ni.y - nj.y;
      const dz = ni.z - nj.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const isCross = ni.hemi !== 0 && nj.hemi !== 0 && ni.hemi !== nj.hemi;
      if (dist < (isCross ? 0.34 : maxDist)) {
        edges.push({
          a: i,
          b: j,
          cross: isCross,
          threshold: (ni.threshold + nj.threshold) * 0.5,
        });
        links += 1;
      }
    }
  }

  const pulses: Pulse[] = [];
  const pulseCount = Math.min(48, Math.max(14, Math.floor(edges.length * 0.14)));
  for (let i = 0; i < pulseCount; i++) {
    pulses.push({
      edgeIdx: Math.floor(rand() * edges.length),
      t: rand(),
      speed: 0.28 + rand() * 0.42,
      forward: rand() > 0.5,
      cyan: rand() > 0.45,
    });
  }

  const particles: AmbientParticle[] = [];
  const pCount = nodeCount > 130 ? 34 : 18;
  for (let i = 0; i < pCount; i++) {
    particles.push({
      angle: rand() * Math.PI * 2,
      radius: 1.15 + rand() * 0.65,
      yOffset: (rand() - 0.5) * 1.4,
      speed: (0.12 + rand() * 0.22) * (rand() > 0.5 ? 1 : -1),
      size: 1.0 + rand() * 1.9,
      cyan: rand() > 0.5,
    });
  }

  return { nodes, edges, pulses, particles };
}

export function NeuralBrainCanvas({
  variant = 'hero',
  activation,
  className = '',
  interactive = false,
  accentHex,
}: NeuralBrainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const activationRef = useRef<number | undefined>(activation);
  const { resolvedTheme } = useTheme();
  const themeRef = useRef(resolvedTheme);

  activationRef.current = activation;
  themeRef.current = resolvedTheme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 640;
    const nodeCount =
      variant === 'hero'
        ? isMobile
          ? 128
          : 192
        : variant === 'loader'
          ? 116
          : 72;

    const geometry = buildBrainGeometry(nodeCount);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let startTime = performance.now();
    let autoAct = 0.08;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(120, rect.width);
      height = Math.max(120, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.targetX = nx * 0.35;
      pointerRef.current.targetY = ny * 0.22;
    };

    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const isLight = themeRef.current === 'light';

      // Smooth gradual activation power-up when no explicit activation prop is supplied
      if (typeof activationRef.current === 'number') {
        autoAct += (Math.min(1, Math.max(0, activationRef.current)) - autoAct) * 0.1;
      } else {
        const target = Math.min(1, 0.12 + elapsed * 0.42);
        autoAct += (target - autoAct) * 0.08;
      }

      const act = reducedMotion ? Math.max(0.78, autoAct) : autoAct;
      const primaryRgb = isLight ? '109, 40, 217' : '155, 92, 246'; // violet
      const cyanRgb = accentHex ? '39, 230, 236' : isLight ? '8, 145, 178' : '39, 230, 236';
      const customAccent = accentHex || (isLight ? '#0891B2' : '#27E6EC');

      // Smooth pointer parallax easing
      pointerRef.current.x += (pointerRef.current.targetX - pointerRef.current.x) * 0.06;
      pointerRef.current.y += (pointerRef.current.targetY - pointerRef.current.y) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 + (reducedMotion ? 0 : Math.sin(elapsed * 1.15) * (variant === 'hero' ? 7 : 3));
      const baseScale = Math.min(width, height) * (variant === 'hero' ? 0.34 : variant === 'loader' ? 0.33 : 0.38);

      // 1. Atmospheric glow halo + metallic-glass brain aura
      const auraGrad = ctx.createRadialGradient(cx, cy, baseScale * 0.08, cx, cy, baseScale * 1.55);
      auraGrad.addColorStop(0, `rgba(${primaryRgb}, ${(0.24 + act * 0.24) * (isLight ? 0.65 : 1)})`);
      auraGrad.addColorStop(0.45, `rgba(${cyanRgb}, ${(0.08 + act * 0.14) * (isLight ? 0.55 : 1)})`);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseScale * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // 2. Holographic circular energy & scanning rings
      if (variant !== 'mini') {
        const ring1R = baseScale * 1.24;
        const ring2R = baseScale * 1.42;

        ctx.save();
        ctx.translate(cx, cy);

        // Outer dashed scanning ring
        ctx.save();
        ctx.rotate(reducedMotion ? 0 : elapsed * 0.18);
        ctx.strokeStyle = `rgba(${cyanRgb}, ${0.18 + act * 0.24})`;
        ctx.lineWidth = variant === 'hero' ? 1.2 : 1;
        ctx.setLineDash([8, 12, 2, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, ring2R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner energy ring with glowing arc segments
        ctx.save();
        ctx.rotate(reducedMotion ? 0 : -elapsed * 0.26);
        ctx.strokeStyle = `rgba(${primaryRgb}, ${0.18 + act * 0.26})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, ring1R, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${cyanRgb}, ${0.42 + act * 0.45})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, ring1R, 0.2, 1.35);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, ring1R, Math.PI + 0.4, Math.PI + 1.55);
        ctx.stroke();
        ctx.restore();

        // Expanding breathing energy wave
        if (!reducedMotion) {
          const waveT = (elapsed * 0.42) % 1;
          const waveR = baseScale * (0.9 + waveT * 0.72);
          ctx.strokeStyle = `rgba(${cyanRgb}, ${(1 - waveT) * 0.22 * act})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, waveR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. 3D Rotation matrix
      const rotY = (reducedMotion ? 0.52 : elapsed * 0.36) + pointerRef.current.x;
      const rotX = -0.14 + (reducedMotion ? 0 : Math.sin(elapsed * 0.45) * 0.06) + pointerRef.current.y;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected: Array<{ sx: number; sy: number; z: number; scale: number; lit: number }> = new Array(
        geometry.nodes.length
      );

      for (let i = 0; i < geometry.nodes.length; i++) {
        const n = geometry.nodes[i];
        const rx = n.x * cosY - n.z * sinY;
        const rz1 = n.x * sinY + n.z * cosY;
        const ry = n.y * cosX - rz1 * sinX;
        const rz = n.y * sinX + rz1 * cosX;

        const fov = 3.2;
        const pScale = fov / (fov + rz + 1.1);
        const litBase = act >= n.threshold ? 1 : Math.max(0.08, act / n.threshold);
        const breathe = reducedMotion ? 0.92 : 0.78 + 0.22 * Math.sin(elapsed * 2.4 + n.phase);
        projected[i] = {
          sx: cx + rx * baseScale * pScale,
          sy: cy - ry * baseScale * pScale,
          z: rz,
          scale: pScale,
          lit: Math.min(1, litBase * breathe),
        };
      }

      // 4. Translucent dark metallic-glass brain core silhouette
      const coreGrad = ctx.createRadialGradient(
        cx - baseScale * 0.16,
        cy - baseScale * 0.18,
        baseScale * 0.06,
        cx,
        cy,
        baseScale * 0.92
      );
      if (isLight) {
        coreGrad.addColorStop(0, `rgba(255, 255, 255, 0.72)`);
        coreGrad.addColorStop(0.55, `rgba(109, 40, 217, ${0.14 + act * 0.1})`);
        coreGrad.addColorStop(1, `rgba(8, 145, 178, 0.02)`);
      } else {
        coreGrad.addColorStop(0, `rgba(28, 16, 52, 0.74)`);
        coreGrad.addColorStop(0.55, `rgba(12, 8, 24, 0.56)`);
        coreGrad.addColorStop(1, 'rgba(6, 4, 12, 0)');
      }
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, baseScale * 0.86, baseScale * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // 5. Neural pathways (depth-attenuated)
      ctx.lineCap = 'round';
      for (let i = 0; i < geometry.edges.length; i++) {
        const e = geometry.edges[i];
        const a = projected[e.a];
        const b = projected[e.b];
        const avgZ = (a.z + b.z) * 0.5;
        const depthAlpha = Math.max(0.14, Math.min(0.95, 1 - (avgZ + 1.0) / 2.2));
        const activeAlpha = act >= e.threshold ? 1 : 0.22;
        const alpha = depthAlpha * activeAlpha * (e.cross ? 0.55 : isLight ? 0.34 : 0.38) * (0.35 + act * 0.65);

        ctx.strokeStyle = e.cross
          ? `rgba(${cyanRgb}, ${alpha})`
          : `rgba(${primaryRgb}, ${alpha})`;
        ctx.lineWidth = (e.cross ? 1.3 : 0.95) * ((a.scale + b.scale) * 0.5);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // 6. Electrical pulse packets travelling continuously along pathways
      if (!reducedMotion && act > 0.14) {
        for (let i = 0; i < geometry.pulses.length; i++) {
          const p = geometry.pulses[i];
          p.t += p.speed * 0.016;
          if (p.t >= 1) {
            p.t = 0;
            p.edgeIdx = (p.edgeIdx + 17) % geometry.edges.length;
          }
          const e = geometry.edges[p.edgeIdx];
          if (act < e.threshold * 0.7) continue;
          const a = projected[e.a];
          const b = projected[e.b];
          const u = p.forward ? p.t : 1 - p.t;
          const px = a.sx + (b.sx - a.sx) * u;
          const py = a.sy + (b.sy - a.sy) * u;
          const glowR = (variant === 'hero' ? 4.8 : 3.4) * ((a.scale + b.scale) * 0.5);

          const pg = ctx.createRadialGradient(px, py, 0, px, py, glowR * 1.9);
          pg.addColorStop(0, p.cyan ? `rgba(255,255,255,${0.9 * act})` : `rgba(240,224,255,${0.85 * act})`);
          pg.addColorStop(0.35, p.cyan ? `rgba(${cyanRgb},${0.85 * act})` : `rgba(${primaryRgb},${0.85 * act})`);
          pg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, glowR * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Depth-sorted glowing neural nodes
      const order = geometry.nodes.map((_, i) => i).sort((ia, ib) => projected[ib].z - projected[ia].z);
      for (const idx of order) {
        const node = geometry.nodes[idx];
        const pt = projected[idx];
        const depthFade = Math.max(0.28, Math.min(1, 1 - (pt.z + 1.0) / 2.4));
        const isCyan = idx % 3 === 0 || node.hemi === 0;
        const r = node.size * pt.scale * (variant === 'hero' ? 1.15 : 0.92);

        const glowAlpha = depthFade * pt.lit * (0.25 + act * 0.75);
        if (glowAlpha > 0.25 && variant !== 'mini') {
          ctx.fillStyle = isCyan
            ? `rgba(${cyanRgb}, ${glowAlpha * 0.28})`
            : `rgba(${primaryRgb}, ${glowAlpha * 0.26})`;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, r * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = isCyan
          ? isLight
            ? `rgba(${cyanRgb}, ${glowAlpha * 0.95})`
            : customAccent
          : `rgba(${primaryRgb}, ${Math.min(1, glowAlpha * 1.05)})`;
        ctx.globalAlpha = isCyan && !isLight ? Math.min(1, glowAlpha) : 1;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 8. Ambient orbital floating particles
      if (variant !== 'mini' && !reducedMotion) {
        for (const part of geometry.particles) {
          const ang = part.angle + elapsed * part.speed;
          const px = cx + Math.cos(ang) * baseScale * part.radius;
          const py = cy + part.yOffset * baseScale * 0.75 + Math.sin(ang * 2) * 10;
          const alpha = (0.2 + 0.35 * act) * (0.5 + 0.5 * Math.sin(elapsed * 2 + part.angle));
          ctx.fillStyle = part.cyan
            ? `rgba(${cyanRgb}, ${alpha})`
            : `rgba(${primaryRgb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, part.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
      }
    };
  }, [variant, interactive, accentHex]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
