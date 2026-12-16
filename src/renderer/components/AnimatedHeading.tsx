import React from 'react';
import { motion } from 'framer-motion';

export type AnimatedHeadingSize = 'hero' | 'app' | 'section';

interface AnimatedHeadingProps {
  title: string;
  eyebrow?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  size?: AnimatedHeadingSize;
  motionKey?: string;
  reduceMotion?: boolean;
  className?: string;
  titleClassName?: string;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const TITLE_SIZE_CLASSES: Record<AnimatedHeadingSize, string> = {
  hero: 'text-4xl lg:text-5xl xl:text-[3.5rem] font-extrabold tracking-tight text-[#F4F7FB] leading-[1.04]',
  app: 'text-3xl lg:text-4xl font-extrabold tracking-tight text-[#F4F7FB] leading-[1.08]',
  section: 'text-xl lg:text-2xl font-bold tracking-tight text-[#F4F7FB] leading-[1.16]',
};

const SUBTITLE_SIZE_CLASSES: Record<AnimatedHeadingSize, string> = {
  hero: 'text-base lg:text-lg text-slate-300/92 leading-relaxed',
  app: 'text-sm lg:text-base text-slate-400 leading-snug',
  section: 'text-sm text-slate-400 font-mono',
};

export const AnimatedHeading: React.FC<AnimatedHeadingProps> = ({
  title,
  eyebrow,
  subtitle,
  icon,
  as = 'h2',
  size = 'section',
  motionKey,
  reduceMotion = false,
  className = '',
  titleClassName = '',
}) => {
  const HeadingTag = as;
  const keyValue = motionKey ?? title;

  if (reduceMotion) {
    return (
      <div className={`min-w-0 flex-1 ${className}`}>
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <HeadingTag className={`${TITLE_SIZE_CLASSES[size]} flex items-center gap-3 min-w-0 ${titleClassName}`}>
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="break-words">{title}</span>
        </HeadingTag>
        {subtitle && (
          <div className={`${SUBTITLE_SIZE_CLASSES[size]} mt-1 whitespace-normal break-words`}>
            {subtitle}
          </div>
        )}
      </div>
    );
  }

  return (
    <div key={keyValue} className={`min-w-0 flex-1 ${className}`}>
      {eyebrow && (
        <motion.div
          initial={{ opacity: 0, transform: 'translate3d(0, 6px, 0)' }}
          animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
          transition={{ duration: 0.17, ease: EASE_OUT }}
          className="mb-1.5"
        >
          {eyebrow}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, transform: 'translate3d(0, 10px, 0) scale(0.985)' }}
        animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
        transition={{ duration: 0.21, delay: eyebrow ? 0.035 : 0, ease: EASE_OUT }}
      >
        <HeadingTag className={`${TITLE_SIZE_CLASSES[size]} flex items-center gap-3 min-w-0 ${titleClassName}`}>
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="break-words">{title}</span>
        </HeadingTag>
      </motion.div>

      {subtitle && (
        <motion.div
          initial={{ opacity: 0, transform: 'translate3d(0, 6px, 0)' }}
          animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
          transition={{ duration: 0.19, delay: eyebrow ? 0.07 : 0.04, ease: EASE_OUT }}
          className={`${SUBTITLE_SIZE_CLASSES[size]} mt-1 whitespace-normal break-words`}
        >
          {subtitle}
        </motion.div>
      )}
    </div>
  );
};
