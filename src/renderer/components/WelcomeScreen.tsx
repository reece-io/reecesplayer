import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { UserProfile } from '@shared/types';
import { AppLogo } from './AppLogo';
import { ProfileAvatar } from './ProfileAvatar';

interface WelcomeScreenProps {
  visible: boolean;
  profile: UserProfile | null;
  reduceMotion: boolean;
  onComplete: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  visible,
  profile,
  reduceMotion,
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    window.setTimeout(
      () => {
        onComplete();
      },
      reduceMotion ? 140 : 300
    );
  }, [onComplete, reduceMotion]);

  useEffect(() => {
    if (!visible) {
      doneRef.current = false;
      setExiting(false);
      return;
    }
    const timer = window.setTimeout(finish, reduceMotion ? 360 : 1120);
    return () => window.clearTimeout(timer);
  }, [finish, reduceMotion, visible]);

  // Instant skip on any key press or pointer tap
  useEffect(() => {
    if (!visible) return;
    const onKey = () => finish();
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [finish, visible]);

  if (!visible || !profile) return null;

  return (
    <motion.div
      role="status"
      aria-label={`Welcome back, ${profile.name}`}
      onPointerDown={finish}
      initial={{ opacity: 0 }}
      animate={
        exiting
          ? reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, transform: 'scale(1.03)' }
          : { opacity: 1, transform: 'scale(1)' }
      }
      transition={reduceMotion ? { duration: 0.14 } : { duration: 0.3, ease: EASE_OUT }}
      className="fixed inset-0 z-[115] flex flex-col items-center justify-center overflow-hidden bg-[#05070d] select-none cursor-pointer"
    >
      {/* Subtle Animated Light Bloom */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? { opacity: 0.35 } : { opacity: 0, transform: 'scale(0.84)' }}
        animate={
          reduceMotion
            ? { opacity: 0.35 }
            : { opacity: [0, 0.55, 0.36], transform: ['scale(0.84)', 'scale(1.12)', 'scale(1.02)'] }
        }
        transition={reduceMotion ? { duration: 0.2 } : { duration: 1.05, ease: EASE_OUT }}
        className="pointer-events-none absolute h-[480px] w-[480px] rounded-full blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(129,140,248,0.22) 48%, transparent 74%)',
        }}
      />

      <motion.div
        initial={
          reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(0.96)' }
        }
        animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
        transition={reduceMotion ? { duration: 0.16 } : { duration: 0.36, ease: EASE_OUT }}
        className="relative z-10 flex flex-col items-center gap-6 px-8 text-center"
      >
        <ProfileAvatar
          avatarId={profile.avatarId}
          name={profile.name}
          customAvatarPath={profile.customAvatarPath}
          size="xl"
        />

        <div className="space-y-2">
          <div className="text-xs lg:text-sm font-mono uppercase tracking-[0.26em] text-slate-400">
            Profile Loaded
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F8FAFC]">
            Welcome back, {profile.name}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 opacity-75 pt-2">
          <AppLogo size={24} />
          <span className="text-xs font-mono tracking-wider text-slate-300">
            Reece&apos;s Player
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
};
