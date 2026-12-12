import { AnimatePresence, motion } from 'motion/react';

type ToastRegionProps = {
  message: string | null;
  onDismiss: () => void;
};

export function ToastRegion({ message, onDismiss }: ToastRegionProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex justify-end sm:left-auto"
    >
      <AnimatePresence>
        {message ? (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            role="status"
            className="pointer-events-auto flex items-center gap-3 border border-[#2777FF] bg-[#12161C] px-3.5 py-1.5 text-sm text-[#E8EDF5] sm:max-w-sm"
          >
            <span className="flex-1 break-words">{message}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="font-mono-tech inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-xs text-[#2777FF] hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
