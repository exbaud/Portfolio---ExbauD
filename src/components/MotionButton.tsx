import { motion } from 'motion/react';
import type { ReactNode } from 'react';

type MotionButtonProps = {
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
  disabled?: boolean;
};

export function MotionButton({
  type = 'button',
  onClick,
  className = '',
  ariaLabel,
  children,
  disabled = false,
}: MotionButtonProps) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}
