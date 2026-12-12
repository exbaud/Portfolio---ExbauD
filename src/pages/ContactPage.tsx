import type { PortfolioContent } from '../types';
import { SolderItem, SolderSequence } from '../components/SolderSequence';
import { MotionButton } from '../components/MotionButton';
import { useTeardown } from '../utils/teardownContext';

type ContactPageProps = {
  data: PortfolioContent;
  onSaveVcf: () => void;
  onCopy: (value: string, label: string) => void;
};

export function ContactPage({ data, onSaveVcf, onCopy }: ContactPageProps) {
  const { contactSection, links } = data;
  const { triggerTapReaction } = useTeardown();

  return (
    <SolderSequence className="space-y-6 text-sm leading-relaxed text-[#E8EDF5]">
      <SolderItem index={0}>
        <div className="border-b border-[#232A35] pb-4">
          <p className="font-mono-tech text-xs text-[#C87A3E]">
            LAYER 07 · COPPER ANTENNA
          </p>
          <h1
            tabIndex={-1}
            className="font-display mt-1 text-2xl font-bold text-[#E8EDF5] focus:outline-none sm:text-3xl"
          >
            {contactSection.title}
          </h1>
          <p className="mt-1 text-[#9AA7B8]">{contactSection.subtitle}</p>
        </div>
      </SolderItem>

      <SolderItem index={1}>
        <ol className="divide-y divide-[#232A35] border border-[#232A35] bg-[#12161C]">
          {links.map((link, idx) => (
            <li key={link.id} className="flex flex-wrap items-baseline gap-x-2.5 px-4 py-1.5">
              <span className="font-mono-tech shrink-0 text-xs text-[#C87A3E]">
                0{idx + 1}.
              </span>
              <span className="font-medium text-[#E8EDF5]">{link.label}:</span>
              {link.actionType === 'email' && link.href && link.copyValue ? (
                <>
                  <a
                    href={link.href}
                    onClick={() => triggerTapReaction('antenna')}
                    className="inline-flex min-h-[44px] items-center text-[#2777FF] hover:underline break-all"
                  >
                    {link.displayValue}
                  </a>
                  <button
                    type="button"
                    onClick={() => onCopy(link.copyValue!, 'email')}
                    className="font-mono-tech inline-flex min-h-[44px] items-center text-xs text-[#9AA7B8] hover:text-[#E8EDF5] hover:underline cursor-pointer"
                  >
                    [{contactSection.copyEmailLabel}]
                  </button>
                </>
              ) : link.actionType === 'copy' && link.copyValue ? (
                <>
                  <span className="text-[#9AA7B8]">{link.displayValue}</span>
                  <button
                    type="button"
                    onClick={() => onCopy(link.copyValue!, `${link.label} (${link.displayValue})`)}
                    className="font-mono-tech inline-flex min-h-[44px] items-center text-xs text-[#2777FF] hover:underline cursor-pointer"
                  >
                    [{contactSection.copyHandleLabel}]
                  </button>
                </>
              ) : link.href ? (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerTapReaction('antenna')}
                  className="inline-flex min-h-[44px] items-center text-[#2777FF] hover:underline break-all"
                >
                  {link.displayValue}
                </a>
              ) : null}
            </li>
          ))}
        </ol>
      </SolderItem>

      <SolderItem index={2}>
        <div>
          <MotionButton
            onClick={onSaveVcf}
            className="inline-flex min-h-[44px] items-center bg-[#2777FF] px-4 text-sm font-medium text-white hover:bg-[#1E63D9] cursor-pointer"
          >
            {contactSection.saveVcfLabel}
          </MotionButton>
        </div>
      </SolderItem>
    </SolderSequence>
  );
}
