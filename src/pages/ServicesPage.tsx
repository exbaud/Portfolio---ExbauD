import { useState } from 'react';
import type { PortfolioContent } from '../types';
import { SolderItem, SolderSequence } from '../components/SolderSequence';
import { useTeardown } from '../utils/teardownContext';

type ServicesPageProps = {
  section: PortfolioContent['servicesSection'];
};

export function ServicesPage({ section }: ServicesPageProps) {
  const [openId, setOpenId] = useState<string | null>(section.items[0]?.id ?? null);
  const { setActiveServiceIndex, triggerTapReaction } = useTeardown();

  return (
    <SolderSequence className="space-y-6 text-sm leading-relaxed text-[#E8EDF5]">
      <SolderItem index={0}>
        <div className="border-b border-[#232A35] pb-4">
          <p className="font-mono-tech text-xs text-[#C87A3E]">
            LAYER 04 · TOOLBOX TRAY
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

      <SolderItem index={1}>
        <ol className="divide-y divide-[#232A35] border border-[#232A35] bg-[#12161C]">
          {section.items.map((service, idx) => {
            const isOpen = openId === service.id;
            return (
              <li key={service.id} className="px-4 py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    triggerTapReaction('toolbox-tray');
                    setActiveServiceIndex(idx);
                    setOpenId(isOpen ? null : service.id);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="flex items-baseline gap-2.5">
                    <span className="font-mono-tech text-xs text-[#C87A3E]">
                      {service.index}.
                    </span>
                    <span className="font-display text-base font-semibold text-[#E8EDF5]">
                      {service.title}
                    </span>
                  </span>
                  <span className="font-mono-tech shrink-0 text-xs text-[#2777FF]">
                    {isOpen ? 'Hide' : 'Details'}
                  </span>
                </button>
                {isOpen ? (
                  <p className="pb-3 pl-7 text-sm text-[#9AA7B8]">{service.description}</p>
                ) : null}
              </li>
            );
          })}
        </ol>
      </SolderItem>

      <SolderItem index={2}>
        <aside
          aria-labelledby="android-ai-legal-notice-heading"
          className="border border-[#C87A3E]/40 bg-[#12161C] p-4 text-sm text-[#9AA7B8]"
        >
          <h2
            id="android-ai-legal-notice-heading"
            className="font-display font-bold text-[#E8EDF5]"
          >
            {section.legalNoticeHeading}
          </h2>
          <p className="mt-1">{section.legalNoticeText}</p>
        </aside>
      </SolderItem>
    </SolderSequence>
  );
}
