import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { PortfolioContent } from '../types';
import { useTeardown } from '../utils/teardownContext';
import { SolderItem, SolderSequence } from '../components/SolderSequence';

type ProjectDetailPageProps = {
  section: PortfolioContent['projectsSection'];
};

export function ProjectDetailPage({ section }: ProjectDetailPageProps) {
  const { projectId } = useParams<{ projectId: string }>();
  const { setActiveProjectIndex, triggerTapReaction } = useTeardown();

  const orderedProjects = [
    ...section.items.filter((project) => project.featured),
    ...section.items.filter((project) => !project.featured),
  ];

  const activeIndex = orderedProjects.findIndex((item) => item.id === projectId);
  const project = activeIndex >= 0 ? orderedProjects[activeIndex] : undefined;

  useEffect(() => {
    setActiveProjectIndex(activeIndex >= 0 ? activeIndex : null);
    return () => setActiveProjectIndex(null);
  }, [activeIndex, setActiveProjectIndex]);

  if (!project) {
    return (
      <div className="space-y-4 border border-[#232A35] bg-[#12161C] p-6">
        <h1
          tabIndex={-1}
          className="font-display text-2xl font-bold text-[#E8EDF5] focus:outline-none"
        >
          Project not found
        </h1>
        <p className="text-sm text-[#9AA7B8]">The requested memory module entry does not exist.</p>
        <Link
          to="/projects"
          className="inline-flex min-h-[44px] items-center border border-[#2777FF] px-4 text-sm text-[#2777FF] hover:bg-[#2777FF] hover:text-white"
        >
          &larr; {section.backToProjectsLabel}
        </Link>
      </div>
    );
  }

  return (
    <SolderSequence className="space-y-6">
      <SolderItem index={0}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/projects"
            onClick={() => triggerTapReaction('memory-modules')}
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#2777FF] hover:underline"
          >
            &larr; {section.backToProjectsLabel}
          </Link>
          <span className="font-mono-tech text-xs text-[#C87A3E]">
            MODULE 0{activeIndex + 1} EJECTED · {project.title}
          </span>
        </div>
      </SolderItem>

      <SolderItem index={1}>
        <div className="border border-[#232A35] bg-[#12161C]">
          <div className="border-b border-[#232A35] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono-tech text-xs text-[#C87A3E]">
                  MODULE 0{activeIndex + 1}
                </span>
                <h1
                  tabIndex={-1}
                  className="font-display text-2xl font-bold text-[#E8EDF5] focus:outline-none sm:text-3xl"
                >
                  {project.title}
                </h1>
              </div>
              {project.featured ? (
                <span className="font-mono-tech text-xs font-medium text-[#2777FF]">
                  {section.featuredLabel}
                </span>
              ) : null}
            </div>
            <p className="font-mono-tech mt-1 text-xs text-[#9AA7B8] break-all">
              {project.urlLabel}
            </p>
          </div>

          <div className="divide-y divide-[#232A35] p-5">
            <div className="pb-4">
              <h2 className="font-mono-tech text-xs text-[#C87A3E]">SUMMARY</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E8EDF5] sm:text-base">
                {project.summary}
              </p>
            </div>

            {project.stack && project.stack.length > 0 ? (
              <div className="py-4">
                <h2 className="font-mono-tech text-xs text-[#C87A3E]">
                  {section.stackLabel.toUpperCase()}
                </h2>
                <p className="mt-1.5 text-sm text-[#E8EDF5]">{project.stack.join(' · ')}</p>
              </div>
            ) : null}

            {project.status ? (
              <div className="py-4">
                <h2 className="font-mono-tech text-xs text-[#2777FF]">
                  {section.statusLabel.toUpperCase()}
                </h2>
                <p className="mt-1.5 text-sm text-[#E8EDF5]">{project.status}</p>
              </div>
            ) : null}

            <div className="pt-4">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerTapReaction('memory-modules')}
                className="inline-flex min-h-[44px] items-center bg-[#2777FF] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E63D9] transition-colors"
              >
                {section.openRepositoryLabel} ({project.urlLabel})
              </a>
            </div>
          </div>
        </div>
      </SolderItem>
    </SolderSequence>
  );
}
