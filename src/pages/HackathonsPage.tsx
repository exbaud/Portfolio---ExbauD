import type { PortfolioContent } from '../types';
import { SolderItem, SolderSequence } from '../components/SolderSequence';
import { useTeardown } from '../utils/teardownContext';

type HackathonsPageProps = {
  section: PortfolioContent['hackathonsSection'];
};

export function HackathonsPage({ section }: HackathonsPageProps) {
  const { activeHackathonIndex, setActiveHackathonIndex, triggerTapReaction } = useTeardown();

  return (
    <SolderSequence className="space-y-6 text-sm leading-relaxed text-[#E8EDF5]">
      <SolderItem index={0}>
        <div className="border-b border-[#232A35] pb-4">
          <p className="font-mono-tech text-xs text-[#C87A3E]">
            LAYER 06 · TROPHY STICKER (REAR COVER)
          </p>
          <h1
            tabIndex={-1}
            className="font-display mt-1 text-2xl font-bold text-[#E8EDF5] focus:outline-none sm:text-3xl"
          >
            {section.title}
          </h1>
          <p className="mt-1 text-[#9AA7B8]">
            {section.platformsLabel}: {section.platforms.join(', ')}
          </p>
        </div>
      </SolderItem>

      <SolderItem index={1}>
        <ol className="divide-y divide-[#232A35] border border-[#232A35] bg-[#12161C]">
          {section.items.map((hackathon, idx) => {
            const isActive = activeHackathonIndex === idx;
            return (
              <li key={hackathon.id}>
                <button
                  type="button"
                  onClick={() => {
                    triggerTapReaction('trophy-sticker');
                    setActiveHackathonIndex(idx);
                  }}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-3 p-4 text-left transition-colors cursor-pointer ${
                    isActive ? 'bg-[#0D2818]/45' : 'hover:bg-[#171C24]'
                  }`}
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono-tech shrink-0 text-xs text-[#C87A3E]">
                      0{idx + 1}.
                    </span>
                    <span className="font-display text-base font-medium text-[#E8EDF5]">
                      {hackathon.name}
                    </span>
                  </span>
                  <span className="font-mono-tech shrink-0 text-xs text-[#2777FF]">
                    {isActive ? 'Beacon Active' : 'Ping Beacon'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </SolderItem>
    </SolderSequence>
  );
}
