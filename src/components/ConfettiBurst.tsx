import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

interface Particle {
  id: number;
  tx: number;
  ty: number;
  rot: number;
  color: string;
  size: number;
  shape: 'circle' | 'pill' | 'star';
}

const COLORS = ['#D65A8A', '#FFD166', '#8ECBF8', '#8ED9B8', '#C7A9F5', '#FFA8C8'];

export function ConfettiBurst() {
  const confettiNonce = useGameStore((s) => s.confettiNonce);
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (confettiNonce === 0) return;

    const batch: Particle[] = Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const distance = 70 + Math.random() * 145;
      const shapes: Particle['shape'][] = ['circle', 'pill', 'star'];
      return {
        id: confettiNonce * 100 + i,
        tx: Math.cos(angle) * distance,
        ty: Math.sin(angle) * distance - 55,
        rot: (Math.random() - 0.5) * 520,
        color: COLORS[i % COLORS.length],
        size: 7 + Math.round(Math.random() * 6),
        shape: shapes[i % shapes.length],
      };
    });

    setParticles(batch);
    const timer = window.setTimeout(() => setParticles([]), 980);
    return () => window.clearTimeout(timer);
  }, [confettiNonce]);

  if (particles.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative h-0 w-0 translate-y-6">
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-confetti absolute block"
            style={
              {
                width: p.shape === 'pill' ? p.size * 1.4 : p.size,
                height: p.shape === 'pill' ? p.size * 0.65 : p.size,
                backgroundColor: p.shape === 'star' ? 'transparent' : p.color,
                color: p.color,
                borderRadius: p.shape === 'circle' ? '9999px' : '4px',
                fontSize: p.shape === 'star' ? `${p.size + 6}px` : undefined,
                lineHeight: 1,
                '--tx': `${p.tx}px`,
                '--ty': `${p.ty}px`,
                '--rot': `${p.rot}deg`,
              } as React.CSSProperties
            }
          >
            {p.shape === 'star' ? '✦' : null}
          </span>
        ))}
      </div>
    </div>
  );
}
