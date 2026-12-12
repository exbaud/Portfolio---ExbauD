import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { useTeardown } from '../utils/teardownContext';

type SolderSequenceProps = {
  children: ReactNode;
  className?: string;
};

export function SolderSequence({ children, className = '' }: SolderSequenceProps) {
  return <div className={className}>{children}</div>;
}

type SolderItemProps = {
  index: number;
  children: ReactNode;
  className?: string;
};

export function SolderItem({ index, children, className = '' }: SolderItemProps) {
  const { contentReady, prefersReducedMotion } = useTeardown();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.15, y: 12, scale: 0.99 }}
      animate={
        contentReady
          ? { opacity: 1, y: 0, scale: 1 }
          : { opacity: 0.15, y: 12, scale: 0.99 }
      }
      transition={{
        duration: 0.28,
        delay: contentReady ? Math.min(index, 7) * 0.055 : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
