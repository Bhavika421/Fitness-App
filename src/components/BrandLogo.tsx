import React from 'react';
import { motion } from 'motion/react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const DrWeightLossLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Dr.WeightLoss Logo"
    >
      <rect width="64" height="64" rx="16" fill="#065F46" />
      {/* Outer health progress track */}
      <circle cx="32" cy="32" r="22" stroke="#10B981" strokeOpacity="0.28" strokeWidth="3.2" />
      {/* Active health progress arc */}
      <path
        d="M32 10 A22 22 0 1 1 14 44.5"
        stroke="#10B981"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Soft Orange progress indicator point */}
      <circle cx="14" cy="44.5" r="2.6" fill="#F59E0B" />
      {/* Minimalist Heart */}
      <path
        d="M32 45 C32 45 19.5 37.2 19.5 27.6 C19.5 23 23.1 19.8 27 19.8 C29.5 19.8 31.1 21.1 32 22.6 C32.9 21.1 34.5 19.8 37 19.8 C40.9 19.8 44.5 23 44.5 27.6 C44.5 37.2 32 45 32 45 Z"
        fill="#F8FAFC"
      />
      {/* Integrated Leaf inside Heart */}
      <path
        d="M32 40.5 C32 34.2 35.5 28.6 40.2 25.8 C37.2 26.1 33.2 28.6 32 33.4 C31 30.1 28.5 27.6 25.8 27.1 C29 29.6 31.2 34.4 32 40.5 Z"
        fill="#10B981"
      />
    </svg>
  );
};

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  React.useEffect(() => {
    const timer = window.setTimeout(onComplete, 850);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onComplete}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F8FAFC] px-6 text-center dark:bg-[#0B1215]"
      role="status"
      aria-label="Loading Dr.WeightLoss"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center"
      >
        <DrWeightLossLogo size={72} />
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Dr.WeightLoss
        </h1>
        <p className="mt-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
          Eat Smarter. Live Healthier.
        </p>
        <div className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full bg-[#10B981]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
};
