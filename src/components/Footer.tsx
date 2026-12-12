import { motion } from 'motion/react';
import type { PortfolioContent } from '../types';

type FooterProps = {
  footer: PortfolioContent['footer'];
  onOpenLegal: () => void;
  onSaveVcf: () => void;
};

export function Footer({ footer, onOpenLegal, onSaveVcf }: FooterProps) {
  return (
    <footer className="border-t border-[#C87A3E]/35 bg-[#0B0D10] px-4 py-6 text-sm text-[#9AA7B8]">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 sm:flex-row">
        <p className="text-center text-[#E8EDF5] sm:text-left">{footer.copyright}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-4">
          <motion.button
            type="button"
            onClick={onOpenLegal}
            whileTap={{ scale: 0.97 }}
            className="inline-flex min-h-[44px] items-center px-1 text-[#2777FF] hover:underline cursor-pointer"
          >
            {footer.legalButtonLabel}
          </motion.button>
          <span aria-hidden="true" className="text-[#2A3342]">
            |
          </span>
          <motion.button
            type="button"
            onClick={onSaveVcf}
            whileTap={{ scale: 0.97 }}
            className="inline-flex min-h-[44px] items-center px-1 text-[#2777FF] hover:underline cursor-pointer"
          >
            Save Contact (.vcf)
          </motion.button>
        </div>
      </div>
    </footer>
  );
}
