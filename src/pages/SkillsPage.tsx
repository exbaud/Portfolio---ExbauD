import type { PortfolioContent } from '../types';
import { SolderItem, SolderSequence } from '../components/SolderSequence';
import { useTeardown } from '../utils/teardownContext';

type SkillsPageProps = {
  section: PortfolioContent['skillsSection'];
};

export function SkillsPage({ section }: SkillsPageProps) {
  const { activeSkillIndex, setActiveSkillIndex, triggerTapReaction } = useTeardown();

  const handleToggleChip = (idx: number) => {
    triggerTapReaction('processor');
    setActiveSkillIndex(activeSkillIndex === idx ? null : idx);
  };

  return (
    <SolderSequence className="space-y-6 text-sm leading-relaxed text-[#E8EDF5]">
      <SolderItem index={0}>
        <div className="border-b border-[#232A35] pb-4">
          <p className="font-mono-tech text-xs text-[#C87A3E]">
            LAYER 03 · PROCESSOR &amp; CIRCUIT BOARD · CLICK A CHIP IN 3D OR BELOW TO FLIP &amp; REVEAL
          </p>
          <h1
            tabIndex={-1}
            className="font-display mt-1 text-2xl font-bold text-[#E8EDF5] focus:outline-none sm:text-3xl"
          >
            {section.title}
          </h1>
          <p className="mt-1 text-[#9AA7B8]">{section.subtitle}</p>
        </div>
      </SolderItem>

      <ol className="space-y-3">
        {section.groups.map((group, idx) => {
          const isFlipped = activeSkillIndex === idx;
          return (
            <SolderItem key={group.id} index={idx + 1}>
              <li
                className={`border transition-colors ${
                  isFlipped
                    ? 'border-[#2777FF] bg-[#0D2818]/40'
                    : 'border-[#232A35] bg-[#12161C] hover:border-[#C87A3E]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isFlipped}
                  onClick={() => handleToggleChip(idx)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 p-4 text-left cursor-pointer"
                >
                  <span className="flex items-baseline gap-2.5">
                    <span className="font-mono-tech shrink-0 text-xs text-[#C87A3E]">
                      CHIP 0{idx + 1}
                    </span>
                    <span className="font-display text-base font-bold text-[#E8EDF5]">
                      {group.category}
                    </span>
                  </span>
                  <span className="font-mono-tech shrink-0 text-xs text-[#2777FF]">
                    {isFlipped ? 'Flipped (Pinout Exposed)' : 'Flip Chip'}
                  </span>
                </button>
                <div className="px-4 pb-4">
                  <p className="text-sm text-[#9AA7B8]">{group.items.join(' · ')}</p>
                </div>
              </li>
            </SolderItem>
          );
        })}
      </ol>
    </SolderSequence>
  );
}
