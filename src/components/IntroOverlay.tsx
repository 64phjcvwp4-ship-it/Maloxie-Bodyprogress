import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppButton } from './ui/app-button';
import { extractTransparentLogoPng } from './ui/maloxie-logo';
import MetallicPaint from './ui/metallic-paint';

interface IntroOverlayProps {
  isOpen: boolean;
  reducedEffects?: boolean;
  onComplete: () => void;
}

const BRAND_LETTERS = ['M', 'A', 'L', 'O', 'X', 'I', 'E'];

interface ShardSpec {
  id: number;
  width: number;
  height: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  rotate: number;
  color: string;
  delay: number;
}

export const IntroOverlay: React.FC<IntroOverlayProps> = ({
  isOpen,
  reducedEffects = false,
  onComplete,
}) => {
  const { t } = useLanguage();
  const [phase, setPhase] = useState<'reveal' | 'scatter' | 'exit'>('reveal');
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  useEffect(() => {
    return extractTransparentLogoPng(
      '/assets/aistudio/IMG_4277_e1118095.jpeg',
      (dataUrl) => setLogoSrc(dataUrl),
      () => setLogoSrc('/assets/aistudio/IMG_4277_e1118095.jpeg')
    );
  }, []);

  const shards = useMemo<ShardSpec[]>(() => {
    const palette = [
      'rgba(56, 189, 248, 0.35)',
      'rgba(129, 140, 248, 0.35)',
      'rgba(96, 165, 250, 0.32)',
      'rgba(186, 230, 253, 0.30)',
      'rgba(30, 58, 138, 0.48)',
    ];
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (i / 18) * Math.PI * 2 + (i % 2 === 0 ? 0.15 : -0.12);
      const radius = 340 + (i % 4) * 140;
      return {
        id: i,
        width: 48 + (i % 5) * 28,
        height: 10 + (i % 3) * 6,
        startX: ((i % 3) - 1) * 18,
        startY: -70 + (i - 9) * 11,
        endX: Math.cos(angle) * radius,
        endY: Math.sin(angle) * (radius * 0.72),
        rotate: ((i % 2 === 0 ? 1 : -1) * (35 + i * 19)) % 180,
        color: palette[i % palette.length],
        delay: (i % 5) * 0.03,
      };
    });
  }, []);

  const letterVectors = useMemo(
    () =>
      BRAND_LETTERS.map((_, idx) => {
        const spread = idx - 3;
        return {
          x: spread * 145 + (idx % 2 === 0 ? -35 : 35),
          y: (idx % 2 === 0 ? -1 : 1) * (160 + Math.abs(spread) * 45),
          rotate: spread * 24,
        };
      }),
    []
  );

  useEffect(() => {
    if (!isOpen) return;
    setPhase('reveal');

    const prefersReduced =
      reducedEffects ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      const quickTimer = setTimeout(() => onComplete(), reducedEffects ? 150 : 900);
      return () => clearTimeout(quickTimer);
    }

    const scatterTimer = setTimeout(() => {
      setPhase('scatter');
    }, 2350);

    const exitTimer = setTimeout(() => {
      setPhase('exit');
    }, 3450);

    const doneTimer = setTimeout(() => {
      onComplete();
    }, 4050);

    return () => {
      clearTimeout(scatterTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [isOpen, onComplete]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="maloxie-intro-overlay"
          initial={{ opacity: 1 }}
          animate={{ opacity: phase === 'exit' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden select-none"
        >
          {/* Subtle midnight backdrop veil keeping the Liquid Metal background alive behind */}
          <div className="absolute inset-0 bg-[#040a1a]/45 backdrop-blur-[2px] pointer-events-none" />

          {/* Center Stage: Metallic Paint Logo + Brand */}
          <div className="relative z-10 flex flex-col items-center justify-center px-6">
            {/* Metallic Paint Logo (skipped in reduced-effects mode) */}
            {!reducedEffects && (
              <motion.div
                initial={{ opacity: 0, scale: 0.88, y: 12 }}
                animate={
                  phase === 'reveal'
                    ? { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
                    : { opacity: 0, scale: 1.38, y: -24, filter: 'blur(10px)' }
                }
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="w-64 h-64 sm:w-80 sm:h-80 relative"
                aria-label="Maloxie Metallic Paint Logo"
              >
                <MetallicPaint
                  imageSrc={logoSrc ?? undefined}
                  color="#93c5fd"
                  backgroundColor="transparent"
                  density={2.4}
                  softness={0.12}
                  dispersion={0.32}
                  distortion={0.08}
                  edgeBend={0.62}
                  angle={70}
                  speed={1.05}
                  scale={0.78}
                  mouseTilt={0.55}
                  intro={true}
                  paused={reducedEffects}
                  className="w-full h-full"
                />
              </motion.div>
            )}

            {/* Brand Wordmark that scatters letter-by-letter */}
            <div className="mt-2 flex items-center justify-center gap-1.5 sm:gap-2.5">
              {BRAND_LETTERS.map((letter, idx) => (
                <motion.span
                  key={idx}
                  initial={{ opacity: 0, y: 18, scale: 0.9 }}
                  animate={
                    phase === 'reveal'
                      ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
                      : {
                          opacity: 0,
                          x: letterVectors[idx].x,
                          y: letterVectors[idx].y,
                          rotate: letterVectors[idx].rotate,
                          scale: 1.45,
                        }
                  }
                  transition={{
                    duration: phase === 'reveal' ? 0.55 : 0.95,
                    delay: phase === 'reveal' ? 0.35 + idx * 0.05 : idx * 0.025,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="font-display font-bold text-4xl sm:text-5xl tracking-wider text-white drop-shadow-[0_4px_24px_rgba(56,189,248,0.45)]"
                >
                  {letter}
                </motion.span>
              ))}
            </div>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={
                phase === 'reveal'
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 26, scale: 0.92 }
              }
              transition={{ duration: 0.5, delay: phase === 'reveal' ? 0.75 : 0 }}
              className="mt-2 text-xs sm:text-sm tracking-[0.26em] uppercase text-sky-200/80 font-medium"
            >
              {t.studioTagline}
            </motion.p>
          </div>

          {/* Scattering Glass Slab Shards across the screen */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            {shards.map((shard) => (
              <motion.div
                key={shard.id}
                initial={{
                  opacity: 0,
                  x: shard.startX,
                  y: shard.startY,
                  rotate: 0,
                  scale: 0.5,
                }}
                animate={
                  phase === 'reveal'
                    ? {
                        opacity: 0,
                        x: shard.startX,
                        y: shard.startY,
                        rotate: 0,
                        scale: 0.6,
                      }
                    : {
                        opacity: [0, 0.95, 0],
                        x: shard.endX,
                        y: shard.endY,
                        rotate: shard.rotate,
                        scale: [0.7, 1.15, 0.85],
                      }
                }
                transition={{
                  duration: 1.15,
                  delay: shard.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  width: shard.width,
                  height: shard.height,
                  background: shard.color,
                }}
                className="absolute rounded-full backdrop-blur-md border border-sky-200/40 shadow-[0_0_24px_rgba(56,189,248,0.35)]"
              />
            ))}
          </div>

          {/* Skip Intro Button */}
          <AppButton
            variant="secondary"
            size="sm"
            onClick={onComplete}
            className="!fixed bottom-6 right-6 z-20"
          >
            {t.skipIntro}
          </AppButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
