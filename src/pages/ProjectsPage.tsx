import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring } from 'motion/react';
import type { PortfolioContent, ProjectItem } from '../types';
import { computeCardTilt } from '../utils/teardownParts';
import { useTeardown } from '../utils/teardownContext';
import { SolderItem, SolderSequence } from '../components/SolderSequence';

type ProjectsPageProps = {
  section: PortfolioContent['projectsSection'];
};

type MemoryModuleRowProps = {
  project: ProjectItem;
  index: number;
  section: PortfolioContent['projectsSection'];
  prefersReducedMotion: boolean;
  onHighlightChange: (idx: number | null) => void;
  onTapModule: () => void;
};

function MemoryModuleRow({
  project,
  index,
  section,
  prefersReducedMotion,
  onHighlightChange,
  onTapModule,
}: MemoryModuleRowProps) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24 });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const tilt = computeCardTilt(nx, ny, 4.5);
    rawX.set(tilt.rotateX);
    rawY.set(tilt.rotateY);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
    onHighlightChange(null);
  };

  return (
    <div style={{ perspective: '900px' }}>
      <motion.article
        onPointerEnter={() => onHighlightChange(index)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={() => onHighlightChange(index)}
        onBlur={() => onHighlightChange(null)}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.992 }}
        style={prefersReducedMotion ? undefined : { rotateX, rotateY }}
        className={`relative border bg-[#12161C] transition-colors ${
          project.featured
            ? 'border-[#2777FF]/80'
            : 'border-[#232A35] hover:border-[#C87A3E]'
        }`}
      >
        <div className="p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono-tech text-xs text-[#C87A3E]">
                  MODULE 0{index + 1}
                </span>
                <h2 className="font-display text-lg font-bold text-[#E8EDF5]">
                  <Link
                    to={`/projects/${project.id}`}
                    onClick={onTapModule}
                    className="hover:text-[#2777FF] hover:underline"
                  >
                    {project.title}
                  </Link>
                </h2>
                <span className="font-mono-tech text-xs text-[#9AA7B8] break-all">
                  {project.urlLabel}
                </span>
                {project.featured ? (
                  <span className="font-mono-tech text-xs font-medium text-[#2777FF]">
                    · {section.featuredLabel}
                  </span>
                ) : null}
              </div>

              <p className="max-w-3xl text-sm leading-relaxed text-[#E8EDF5]/90">
                {project.summary}
              </p>

              {(project.stack && project.stack.length > 0) || project.status ? (
                <div className="space-y-1 pt-1 text-xs text-[#9AA7B8]">
                  {project.stack && project.stack.length > 0 ? (
                    <p>
                      <span className="font-mono-tech text-[#C87A3E]">
                        {section.stackLabel}:
                      </span>{' '}
                      {project.stack.join(' · ')}
                    </p>
                  ) : null}
                  {project.status ? (
                    <p>
                      <span className="font-mono-tech text-[#2777FF]">
                        {section.statusLabel}:
                      </span>{' '}
                      {project.status}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to={`/projects/${project.id}`}
                onClick={onTapModule}
                className="inline-flex min-h-[44px] items-center bg-[#2777FF] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E63D9] transition-colors"
              >
                {section.inspectDetailsLabel}
              </Link>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onTapModule}
                className="inline-flex min-h-[44px] items-center border border-[#C87A3E]/60 bg-[#0B0D10] px-4 py-2 text-xs font-medium text-[#E8EDF5] hover:border-[#2777FF] transition-colors"
              >
                {section.openRepositoryLabel}
              </a>
            </div>
          </div>
        </div>

        {/* Hardware PCB gold/copper edge connector strip */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full border-t border-[#232A35] bg-[#0D2818]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, #C87A3E 0 10px, transparent 10px 16px)',
          }}
        />
      </motion.article>
    </div>
  );
}

export function ProjectsPage({ section }: ProjectsPageProps) {
  const {
    activeProjectIndex,
    setActiveProjectIndex,
    prefersReducedMotion,
    triggerTapReaction,
  } = useTeardown();

  const orderedProjects = [
    ...section.items.filter((project) => project.featured),
    ...section.items.filter((project) => !project.featured),
  ];

  useEffect(() => {
    setActiveProjectIndex(null);
    return () => setActiveProjectIndex(null);
  }, [setActiveProjectIndex]);

  return (
    <SolderSequence className="space-y-8">
      {/* Page Heading + Active Bus status */}
      <SolderItem index={0}>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#232A35] pb-4">
          <div>
            <p className="font-mono-tech text-xs text-[#C87A3E]">
              LAYER 05 · MEMORY MODULES ({orderedProjects.length} SLOTS)
            </p>
            <h1
              tabIndex={-1}
              className="font-display mt-1 text-2xl font-bold text-[#E8EDF5] focus:outline-none sm:text-3xl"
            >
              {section.title}
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-[#9AA7B8] sm:text-base">
              {section.subtitle}
            </p>
          </div>
          <span className="font-mono-tech text-xs text-[#9AA7B8]">
            {activeProjectIndex !== null && orderedProjects[activeProjectIndex]
              ? `Active Bus: ${orderedProjects[activeProjectIndex].title}`
              : 'Hover or focus a module below to eject its 3D slot'}
          </span>
        </div>
      </SolderItem>

      {/* Memory Module Rack */}
      <div className="space-y-4">
        {orderedProjects.map((project, idx) => (
          <SolderItem key={project.id} index={idx + 1}>
            <MemoryModuleRow
              project={project}
              index={idx}
              section={section}
              prefersReducedMotion={prefersReducedMotion}
              onHighlightChange={setActiveProjectIndex}
              onTapModule={() => triggerTapReaction('memory-modules')}
            />
          </SolderItem>
        ))}
      </div>
    </SolderSequence>
  );
}
