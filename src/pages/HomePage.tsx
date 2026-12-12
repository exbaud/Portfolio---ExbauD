import { Link } from 'react-router-dom';
import type { PortfolioContent } from '../types';
import { SolderItem, SolderSequence } from '../components/SolderSequence';
import { useTeardown } from '../utils/teardownContext';

type HomePageProps = {
  data: PortfolioContent;
  bannerUrl?: string;
};

export function HomePage({ data, bannerUrl }: HomePageProps) {
  const { triggerTapReaction } = useTeardown();
  const featuredProjects = data.projectsSection.items.filter((project) => project.featured);

  return (
    <SolderSequence className="space-y-10">
      {/* Screen Layer Content: Uncropped Kali Linux Cover Banner */}
      <SolderItem index={0}>
        <section id="home-screen-banner" aria-labelledby="screen-banner-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#232A35] pb-2">
            <h2 id="screen-banner-heading" className="font-display text-lg font-bold text-[#E8EDF5]">
              Display Layer — {data.developerCard.bannerAlt}
            </h2>
            <span className="font-mono-tech text-xs text-[#C87A3E]">
              LAYER 01 · FULL ASPECT RATIO
            </span>
          </div>

          {bannerUrl ? (
            <div className="border border-[#232A35] bg-[#0B0D10]">
              <img
                src={bannerUrl}
                alt={data.developerCard.bannerAlt}
                className="block h-auto w-full"
              />
            </div>
          ) : (
            <div className="border border-[#232A35] bg-[#12161C] p-8 text-center text-sm text-[#9AA7B8]">
              {data.identity.displayName}
            </div>
          )}
        </section>
      </SolderItem>

      {/* Featured Memory Modules Preview */}
      <SolderItem index={1}>
        <section aria-labelledby="home-featured-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#232A35] pb-2">
            <h2 id="home-featured-heading" className="font-display text-lg font-bold text-[#E8EDF5]">
              Featured Memory Modules ({featuredProjects.length})
            </h2>
            <Link
              to="/projects"
              onClick={() => triggerTapReaction('memory-modules')}
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#2777FF] hover:underline"
            >
              Open All Projects ({data.projectsSection.items.length}) &rarr;
            </Link>
          </div>

          <div className="divide-y divide-[#232A35] border border-[#232A35] bg-[#12161C]">
            {featuredProjects.map((project, idx) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-xs text-[#C87A3E]">
                      SLOT 0{idx + 1}
                    </span>
                    <Link
                      to={`/projects/${project.id}`}
                      onClick={() => triggerTapReaction('memory-modules')}
                      className="font-display text-base font-bold text-[#E8EDF5] hover:text-[#2777FF] hover:underline"
                    >
                      {project.title}
                    </Link>
                    <span className="font-mono-tech text-xs text-[#2777FF]">
                      {data.projectsSection.featuredLabel}
                    </span>
                  </div>
                  <p className="text-sm text-[#9AA7B8]">{project.summary}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Link
                    to={`/projects/${project.id}`}
                    onClick={() => triggerTapReaction('memory-modules')}
                    className="inline-flex min-h-[44px] items-center border border-[#2777FF] px-3 text-xs font-medium text-[#2777FF] hover:bg-[#2777FF] hover:text-white transition-colors"
                  >
                    Inspect Module
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </SolderItem>
    </SolderSequence>
  );
}
