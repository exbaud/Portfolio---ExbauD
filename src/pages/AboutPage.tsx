import type { PortfolioContent } from '../types';
import { SolderItem, SolderSequence } from '../components/SolderSequence';
import { MotionButton } from '../components/MotionButton';
import { useTeardown } from '../utils/teardownContext';

type AboutPageProps = {
  data: PortfolioContent;
  avatarUrl?: string;
  badgeUrl?: string;
  onSaveVcf: () => void;
  onCopy: (value: string, label: string) => void;
  onOpenBadgeModal: () => void;
};

export function AboutPage({
  data,
  avatarUrl,
  badgeUrl,
  onSaveVcf,
  onCopy,
  onOpenBadgeModal,
}: AboutPageProps) {
  const { identity, about, developerCard, links } = data;
  const { triggerTapReaction } = useTeardown();

  return (
    <SolderSequence className="space-y-6 text-sm leading-relaxed text-[#E8EDF5]">
      <SolderItem index={0}>
        <div className="flex flex-wrap items-start gap-5 border border-[#232A35] bg-[#12161C] p-5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={developerCard.avatarAlt}
              className="block h-24 w-24 shrink-0 border border-[#C87A3E]/60 object-cover object-top"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center border border-[#232A35] font-display text-lg font-bold text-[#2777FF]">
              {identity.initials}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-mono-tech text-xs text-[#C87A3E]">
              LAYER 02 · FRONT CAMERA · {developerCard.title.toUpperCase()}
            </p>
            <h1
              tabIndex={-1}
              className="font-display text-2xl font-bold text-[#E8EDF5] focus:outline-none"
            >
              {identity.displayName}
            </h1>
            <p className="text-[#9AA7B8]">{identity.positioning}</p>
            <p>
              <span className="text-[#9AA7B8]">{developerCard.sloganHeading}:</span> &ldquo;{identity.slogan}&rdquo;
            </p>
            <div className="pt-1">
              <MotionButton
                onClick={onSaveVcf}
                className="inline-flex min-h-[44px] items-center bg-[#2777FF] px-4 text-sm font-medium text-white hover:bg-[#1E63D9] cursor-pointer"
              >
                {developerCard.saveContactLabel}
              </MotionButton>
            </div>
          </div>
        </div>
      </SolderItem>

      <SolderItem index={1}>
        <section aria-labelledby="about-bio-heading" className="space-y-2 border border-[#232A35] bg-[#12161C] p-5">
          <h2 id="about-bio-heading" className="font-display text-lg font-bold text-[#E8EDF5]">
            {about.title}
          </h2>
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-[#9AA7B8]">
              {paragraph}
            </p>
          ))}
        </section>
      </SolderItem>

      <SolderItem index={2}>
        <section aria-labelledby="about-expertise-heading" className="space-y-2 border border-[#232A35] bg-[#12161C] p-5">
          <h2 id="about-expertise-heading" className="font-display text-lg font-bold text-[#E8EDF5]">
            {developerCard.expertiseHeading}
          </h2>
          <ol className="space-y-1.5">
            {identity.expertise.map((item, idx) => (
              <li key={item} className="flex items-baseline gap-2.5">
                <span className="font-mono-tech shrink-0 text-xs text-[#C87A3E]">0{idx + 1}.</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </section>
      </SolderItem>

      {badgeUrl ? (
        <SolderItem index={3}>
          <section aria-labelledby="about-badge-heading" className="space-y-3 border border-[#232A35] bg-[#12161C] p-5">
            <h2 id="about-badge-heading" className="font-display text-lg font-bold text-[#E8EDF5]">
              {about.badgeTitle}
            </h2>
            <MotionButton
              onClick={() => {
                triggerTapReaction('front-camera');
                onOpenBadgeModal();
              }}
              ariaLabel={`${about.badgeTitle} — ${about.badgeCaption}`}
              className="inline-flex min-h-[44px] items-center gap-3 border border-[#232A35] bg-[#0B0D10] p-2.5 text-left text-[#2777FF] hover:border-[#2777FF] cursor-pointer"
            >
              <img
                src={badgeUrl}
                alt={about.badgeAlt}
                className="block h-16 w-auto shrink-0"
              />
              <span className="text-sm font-medium">{about.badgeCaption}</span>
            </MotionButton>
          </section>
        </SolderItem>
      ) : null}

      <SolderItem index={4}>
        <section aria-labelledby="about-links-heading" className="space-y-2 border border-[#232A35] bg-[#12161C] p-5">
          <h2 id="about-links-heading" className="font-display text-lg font-bold text-[#E8EDF5]">
            Links
          </h2>
          <ol className="space-y-1">
            {links.map((link, idx) => (
              <li key={link.id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono-tech shrink-0 text-xs text-[#C87A3E]">0{idx + 1}.</span>
                <span className="font-medium">{link.label}:</span>
                {link.actionType === 'email' && link.href && link.copyValue ? (
                  <>
                    <a
                      href={link.href}
                      className="inline-flex min-h-[44px] items-center text-[#2777FF] hover:underline break-all"
                    >
                      {link.displayValue}
                    </a>
                    <button
                      type="button"
                      onClick={() => onCopy(link.copyValue!, 'email')}
                      className="font-mono-tech inline-flex min-h-[44px] items-center text-xs text-[#9AA7B8] hover:text-[#E8EDF5] hover:underline cursor-pointer"
                    >
                      [Copy]
                    </button>
                  </>
                ) : link.actionType === 'copy' && link.copyValue ? (
                  <>
                    <span>{link.displayValue}</span>
                    <button
                      type="button"
                      onClick={() => onCopy(link.copyValue!, `${link.label} (${link.displayValue})`)}
                      className="font-mono-tech inline-flex min-h-[44px] items-center text-xs text-[#2777FF] hover:underline cursor-pointer"
                    >
                      [Copy Handle]
                    </button>
                  </>
                ) : link.href ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center text-[#2777FF] hover:underline break-all"
                  >
                    {link.displayValue}
                  </a>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      </SolderItem>
    </SolderSequence>
  );
}
