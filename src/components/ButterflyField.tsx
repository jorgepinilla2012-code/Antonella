import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { ButterflyColor } from '../types';
import { audioEngine } from '../lib/audioEngine';
import { ButterflySvg } from './ButterflySvg';

export interface BurstEvent {
  id: number;
  x: number;
  y: number;
  count: number;
}

interface BurstButterfly {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rotStart: number;
  rotMid: number;
  rotEnd: number;
  duration: number;
  size: number;
  color: ButterflyColor;
  flapSpeed: string;
}

interface SparkleParticle {
  id: string;
  x: number;
  y: number;
  sx: number;
  sy: number;
  size: number;
  color: string;
  duration: number;
}

interface AmbientButterflyConfig {
  id: string;
  top: string;
  left: string;
  size: number;
  color: ButterflyColor;
  pathClass: 'float-path-a' | 'float-path-b' | 'float-path-c';
  driftDuration: string;
  flapSpeed: string;
  opacity: number;
}

const AMBIENT_BUTTERFLIES: AmbientButterflyConfig[] = [
  { id: 'amb-1', top: '14%', left: '6%', size: 46, color: 'lilac', pathClass: 'float-path-a', driftDuration: '14s', flapSpeed: '1.2s', opacity: 0.78 },
  { id: 'amb-2', top: '22%', left: '88%', size: 42, color: 'champagne', pathClass: 'float-path-b', driftDuration: '17s', flapSpeed: '1.45s', opacity: 0.75 },
  { id: 'amb-3', top: '48%', left: '4%', size: 36, color: 'blush', pathClass: 'float-path-c', driftDuration: '15s', flapSpeed: '1.15s', opacity: 0.68 },
  { id: 'amb-4', top: '58%', left: '91%', size: 44, color: 'mauve', pathClass: 'float-path-a', driftDuration: '16s', flapSpeed: '1.35s', opacity: 0.7 },
  { id: 'amb-5', top: '79%', left: '8%', size: 38, color: 'champagne', pathClass: 'float-path-b', driftDuration: '18s', flapSpeed: '1.5s', opacity: 0.65 },
  { id: 'amb-6', top: '84%', left: '86%', size: 40, color: 'lilac', pathClass: 'float-path-c', driftDuration: '15.5s', flapSpeed: '1.25s', opacity: 0.72 },
];

const COLORS: ButterflyColor[] = ['lilac', 'blush', 'champagne', 'mauve'];
const SPARKLE_COLORS = ['#D9B878', '#E9C4D0', '#D0B4E4', '#FFFFFF'];

interface ButterflyFieldProps {
  burstEvent: BurstEvent | null;
  onButterflyTap?: () => void;
}

export function ButterflyField({ burstEvent, onButterflyTap }: ButterflyFieldProps) {
  const [bursts, setBursts] = useState<BurstButterfly[]>([]);
  const [sparkles, setSparkles] = useState<SparkleParticle[]>([]);
  const [tappedIds, setTappedIds] = useState<Record<string, number>>({});

  const spawnButterflies = useCallback((x: number, y: number, count: number) => {
    const now = Date.now();
    const newBursts: BurstButterfly[] = Array.from({ length: count }, (_, idx) => {
      const spreadX = (Math.random() - 0.5) * (count > 8 ? 520 : 280);
      const liftY = -140 - Math.random() * 280;
      return {
        id: `b-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        x,
        y,
        dx: spreadX,
        dy: liftY,
        rotStart: (Math.random() - 0.5) * 32,
        rotMid: (Math.random() - 0.5) * 28,
        rotEnd: (Math.random() - 0.5) * 44,
        duration: 2.2 + Math.random() * 1.4,
        size: 28 + Math.random() * 24,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        flapSpeed: `${(0.32 + Math.random() * 0.28).toFixed(2)}s`,
      };
    });

    const newSparkles: SparkleParticle[] = Array.from({ length: Math.min(18, count * 2) }, (_, idx) => ({
      id: `s-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      x,
      y,
      sx: (Math.random() - 0.5) * 140,
      sy: -20 - Math.random() * 100,
      size: 4 + Math.random() * 5,
      color: SPARKLE_COLORS[idx % SPARKLE_COLORS.length],
      duration: 0.75 + Math.random() * 0.5,
    }));

    setBursts((prev) => [...prev.slice(-26), ...newBursts]);
    setSparkles((prev) => [...prev.slice(-28), ...newSparkles]);

    window.setTimeout(() => {
      const burstIdSet = new Set(newBursts.map((item) => item.id));
      const sparkleIdSet = new Set(newSparkles.map((item) => item.id));
      setBursts((prev) => prev.filter((item) => !burstIdSet.has(item.id)));
      setSparkles((prev) => prev.filter((item) => !sparkleIdSet.has(item.id)));
    }, 3900);
  }, []);

  useEffect(() => {
    if (!burstEvent) return;
    spawnButterflies(burstEvent.x, burstEvent.y, burstEvent.count);
  }, [burstEvent, spawnButterflies]);

  const handleAmbientClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    amb: AmbientButterflyConfig,
    idx: number,
  ) => {
    e.stopPropagation();
    audioEngine.playButterflyChime(idx);
    spawnButterflies(e.clientX, e.clientY, 5);
    setTappedIds((prev) => ({ ...prev, [amb.id]: (prev[amb.id] ?? 0) + 1 }));
    onButterflyTap?.();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden={false}>
      {/* Interactive ambient butterflies positioned along the margins so they never obscure copy */}
      {AMBIENT_BUTTERFLIES.map((amb, idx) => {
        const tapCount = tappedIds[amb.id] ?? 0;
        const containerStyle = {
          top: amb.top,
          left: amb.left,
          '--drift-duration': amb.driftDuration,
          opacity: amb.opacity,
        } as CSSProperties;

        return (
          <div
            key={amb.id}
            style={containerStyle}
            className={`hidden sm:block absolute ${amb.pathClass}`}
          >
            <button
              type="button"
              onClick={(e) => handleAmbientClick(e, amb, idx)}
              aria-label="Tocar mariposa para escuchar sonido y soltar destellos"
              title="Toca la mariposa"
              className="pointer-events-auto cursor-pointer rounded-full p-2 transition-transform duration-200 hover:scale-125 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7E5B7C]"
              style={{
                transform: tapCount % 2 === 1 ? 'rotate(16deg) scale(1.06)' : undefined,
              }}
            >
              <ButterflySvg
                color={amb.color}
                size={amb.size}
                flapSpeed={amb.flapSpeed}
                idSuffix={amb.id}
              />
            </button>
          </div>
        );
      })}

      {/* Temporary burst butterflies */}
      {bursts.map((item) => {
        const style = {
          left: `${item.x}px`,
          top: `${item.y}px`,
          '--dx': `${item.dx}px`,
          '--dy': `${item.dy}px`,
          '--rot-start': `${item.rotStart}deg`,
          '--rot-mid': `${item.rotMid}deg`,
          '--rot-end': `${item.rotEnd}deg`,
          '--burst-duration': `${item.duration}s`,
        } as CSSProperties;

        return (
          <div
            key={item.id}
            style={style}
            className="burst-butterfly fixed -ml-6 -mt-6 will-change-transform"
            aria-hidden="true"
          >
            <ButterflySvg
              color={item.color}
              size={item.size}
              flapSpeed={item.flapSpeed}
              idSuffix={item.id}
            />
          </div>
        );
      })}

      {/* Gold & pastel sparkle dust */}
      {sparkles.map((sp) => {
        const style = {
          left: `${sp.x}px`,
          top: `${sp.y}px`,
          width: `${sp.size}px`,
          height: `${sp.size}px`,
          backgroundColor: sp.color,
          '--sx': `${sp.sx}px`,
          '--sy': `${sp.sy}px`,
          '--sparkle-duration': `${sp.duration}s`,
        } as CSSProperties;

        return (
          <span
            key={sp.id}
            style={style}
            className="sparkle-dot fixed rounded-full will-change-transform"
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}
