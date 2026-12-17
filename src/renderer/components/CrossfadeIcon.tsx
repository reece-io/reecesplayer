import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface CrossfadeIconProps {
  iconKey: string | number | boolean;
  children: React.ReactNode;
  reduceMotion?: boolean;
  className?: string;
}

/**
 * Swaps UI icons with a smooth GPU-composited opacity + soft blur crossfade.
 * Drops blur/scale under reduceMotion to preserve clarity with zero positional movement.
 */
export const CrossfadeIcon: React.FC<CrossfadeIconProps> = ({
  iconKey,
  children,
  reduceMotion = false,
  className = 'inline-flex items-center justify-center shrink-0',
}) => {
  return (
    <span className={`relative ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={String(iconKey)}
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, filter: 'blur(4px)', transform: 'scale(0.86)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }
          }
          exit={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, filter: 'blur(4px)', transform: 'scale(0.86)' }
          }
          transition={
            reduceMotion
              ? { duration: 0.1, ease: 'easeOut' }
              : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }
          }
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};
