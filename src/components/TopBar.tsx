import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import type { NavLinkItem } from '../types';
import { useTeardown } from '../utils/teardownContext';
import { getTeardownPartByRoute } from '../utils/teardownParts';

type TopBarProps = {
  brandName: string;
  links: readonly NavLinkItem[];
  commandLabel: string;
  onOpenCommandPalette: () => void;
};

export function TopBar({
  brandName,
  links,
  commandLabel,
  onOpenCommandPalette,
}: TopBarProps) {
  const location = useLocation();
  const { isTransitioning, skipTransition, triggerTapReaction } = useTeardown();

  const handleNavTap = (to: string) => {
    if (isTransitioning) {
      skipTransition();
    }
    triggerTapReaction(getTeardownPartByRoute(to).id);
  };

  return (
    <header className="border-b border-[#232A35] bg-[#0B0D10] text-[#E8EDF5]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
        <div className="flex w-full items-center justify-between sm:contents">
          <NavLink
            to="/"
            onClick={() => handleNavTap('/')}
            className="font-display inline-flex min-h-[44px] items-center text-[15px] font-bold tracking-tight text-[#E8EDF5] whitespace-nowrap shrink-0 hover:text-[#2777FF] transition-colors"
          >
            {brandName}
          </NavLink>

          <motion.button
            type="button"
            onClick={onOpenCommandPalette}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.12 }}
            aria-label={`${commandLabel} (Ctrl+K)`}
            className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#232A35] bg-[#12161C] px-3 text-[13px] text-[#E8EDF5] whitespace-nowrap shrink-0 cursor-pointer hover:border-[#2777FF] hover:text-[#2777FF] transition-colors sm:order-last"
          >
            {commandLabel} (Ctrl+K)
          </motion.button>
        </div>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-x-4 sm:gap-x-5"
        >
          {links.map((link) => {
            const isActive =
              link.to === '/'
                ? location.pathname === '/'
                : location.pathname === link.to || location.pathname.startsWith(`${link.to}/`);

            return (
              <NavLink
                key={link.id}
                to={link.to}
                onClick={() => handleNavTap(link.to)}
                className={`inline-flex min-h-[44px] items-center border-b-2 text-[14px] whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'border-[#2777FF] font-semibold text-[#E8EDF5]'
                    : 'border-transparent text-[#9AA7B8] hover:text-[#E8EDF5]'
                }`}
              >
                {link.label}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
