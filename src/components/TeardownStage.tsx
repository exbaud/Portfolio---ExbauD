import { Suspense, lazy, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { PortfolioContent, TeardownPartSpec } from '../types';
import { TEARDOWN_PARTS, getTeardownPartById } from '../utils/teardownParts';
import { useDocumentVisible } from '../utils/useEnvironmentHooks';
import { useTeardown } from '../utils/teardownContext';
import { TeardownSchematic2D } from './TeardownSchematic2D';
import { MotionButton } from './MotionButton';

const PersistentTeardownCanvas = lazy(
  () => import('./three/PersistentTeardownCanvas')
);

type TeardownStageProps = {
  data: PortfolioContent;
  bannerUrl?: string;
  avatarUrl?: string;
};

export function TeardownStage({ data, bannerUrl, avatarUrl }: TeardownStageProps) {
  const navigate = useNavigate();
  const isDocVisible = useDocumentVisible();
  const {
    activePartId,
    fromPartId,
    transitionMode,
    isTransitioning,
    transitionNonce,
    skipNonce,
    completeTransition,
    skipTransition,
    exploded,
    setExploded,
    bootFinished,
    skipBootNonce,
    markBootFinished,
    skipBoot,
    resetViewNonce,
    triggerResetView,
    hoveredPartId,
    setHoveredPartId,
    setForce2D,
    show3D,
    canUse3D,
    isSoftwareGl,
    prefersReducedMotion,
    qualityTier,
    setQualityTier,
    activeSkillIndex,
    setActiveSkillIndex,
    activeServiceIndex,
    activeProjectIndex,
    setActiveProjectIndex,
    activeHackathonIndex,
    setActiveHackathonIndex,
    tapPulse,
    triggerTapReaction,
    tiltSupported,
    tiltEnabled,
    enableTiltParallax,
  } = useTeardown();

  const isHome = activePartId === 'screen';
  const activePart = getTeardownPartById(activePartId);
  const inspectedPart = hoveredPartId ? getTeardownPartById(hoveredPartId) : null;

  const orderedProjects = [
    ...data.projectsSection.items.filter((project) => project.featured),
    ...data.projectsSection.items.filter((project) => !project.featured),
  ];
  const featuredIndices = orderedProjects.reduce<number[]>((acc, item, index) => {
    if (item.featured) acc.push(index);
    return acc;
  }, []);

  const handleSelectPart = useCallback(
    (part: TeardownPartSpec) => {
      if (part.to === '/' && isHome) {
        const bannerEl = document.getElementById('home-screen-banner');
        bannerEl?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }
      navigate(part.to);
    },
    [isHome, navigate, prefersReducedMotion]
  );

  const handleSelectSkillFrom3D = useCallback(
    (idx: number) => {
      setActiveSkillIndex(activeSkillIndex === idx ? null : idx);
    },
    [activeSkillIndex, setActiveSkillIndex]
  );

  const handleSelectProjectFrom3D = useCallback(
    (idx: number) => {
      setActiveProjectIndex(idx);
      const target = orderedProjects[idx];
      if (target) {
        navigate(`/projects/${target.id}`);
      }
    },
    [navigate, orderedProjects, setActiveProjectIndex]
  );

  // Build contextual HUD readout for page-header mode
  let stageReadout = 'Drag to rotate · Tap a part to inspect & open';
  if (isTransitioning) {
    stageReadout =
      transitionMode === 'reassemble'
        ? 'Reassembling phone layers · Tap again to skip'
        : `Routing along copper trace -> ${activePart.partLabel} · Tap to skip`;
  } else if (inspectedPart) {
    stageReadout = `${inspectedPart.partLabel} -> ${inspectedPart.sectionLabel}`;
  } else if (!isHome) {
    if (activePartId === 'processor' && activeSkillIndex !== null) {
      const grp = data.skillsSection.groups[activeSkillIndex];
      stageReadout = grp ? `Chip 0${activeSkillIndex + 1} flipped: ${grp.category}` : activePart.summaryLine;
    } else if (activePartId === 'memory-modules' && activeProjectIndex !== null) {
      const proj = orderedProjects[activeProjectIndex];
      stageReadout = proj ? `Slot 0${activeProjectIndex + 1} ejected: ${proj.title}` : activePart.summaryLine;
    } else if (activePartId === 'toolbox-tray' && activeServiceIndex !== null) {
      const svc = data.servicesSection.items[activeServiceIndex];
      stageReadout = svc ? `Bit active: ${svc.title}` : activePart.summaryLine;
    } else if (activePartId === 'trophy-sticker' && activeHackathonIndex !== null) {
      const hack = data.hackathonsSection.items[activeHackathonIndex];
      stageReadout = hack ? `Beacon 0${activeHackathonIndex + 1}: ${hack.name}` : activePart.summaryLine;
    } else {
      stageReadout = `LAYER 0${activePart.layerOrder} · ${activePart.partLabel.toUpperCase()} (${activePart.sectionLabel})`;
    }
  }

  return (
    <section
      aria-label={isHome ? '3D Smartphone Teardown Stage' : `${activePart.partLabel} 3D Header`}
      className="mb-8 border border-[#232A35] bg-[#0B0D10]"
    >
      {show3D ? (
        <>
          <div
            onClick={() => {
              if (isTransitioning) {
                skipTransition();
              }
            }}
            className={`relative w-full overflow-hidden transition-[height] duration-700 ease-out ${
              isHome ? 'h-[420px] sm:h-[520px]' : 'h-[240px] sm:h-[300px]'
            }`}
          >
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#0B0D10] text-sm text-[#9AA7B8]">
                  Loading 3D teardown assembly...
                </div>
              }
            >
              <PersistentTeardownCanvas
                bannerUrl={bannerUrl}
                avatarUrl={avatarUrl}
                projectCount={orderedProjects.length}
                featuredProjectIndices={featuredIndices}
                skillGroupCount={data.skillsSection.groups.length}
                hackathonCount={data.hackathonsSection.items.length}
                activePartId={activePartId}
                fromPartId={fromPartId}
                transitionMode={transitionMode}
                transitionNonce={transitionNonce}
                skipNonce={skipNonce}
                isTransitioning={isTransitioning}
                onTransitionComplete={completeTransition}
                onSkipTransition={skipTransition}
                exploded={exploded}
                skipBootNonce={skipBootNonce}
                resetViewNonce={resetViewNonce}
                hoveredPartId={hoveredPartId}
                onHoverPart={setHoveredPartId}
                onSelectPart={handleSelectPart}
                onBootComplete={markBootFinished}
                activeSkillIndex={activeSkillIndex}
                onSelectSkillIndex={handleSelectSkillFrom3D}
                activeServiceIndex={activeServiceIndex}
                activeProjectIndex={activeProjectIndex}
                onSelectProjectIndex={handleSelectProjectFrom3D}
                activeHackathonIndex={activeHackathonIndex}
                onSelectHackathonIndex={setActiveHackathonIndex}
                tapPulse={tapPulse}
                onTriggerTap={triggerTapReaction}
                tiltEnabled={tiltEnabled}
                qualityTier={qualityTier}
                onQualityTierChange={setQualityTier}
                isSoftwareGl={isSoftwareGl}
                isPaused={!isDocVisible}
              />
            </Suspense>

            {/* Top-left crisp hardware telemetry / component readout */}
            <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-7.5rem)] border border-[#232A35] bg-[#0B0D10]/90 px-3 py-1.5">
              <p className="font-mono-tech truncate text-xs text-[#E8EDF5]">
                {stageReadout}
              </p>
            </div>

            {/* Top-right skippable boot or transition skip button */}
            {isTransitioning ? (
              <div className="absolute top-3 right-3 z-10">
                <MotionButton
                  onClick={skipTransition}
                  className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#2777FF] bg-[#0B0D10] px-3 text-xs font-medium text-[#2777FF] hover:bg-[#2777FF] hover:text-white cursor-pointer"
                >
                  Skip Transition
                </MotionButton>
              </div>
            ) : isHome && !bootFinished ? (
              <div className="absolute top-3 right-3 z-10">
                <MotionButton
                  onClick={skipBoot}
                  className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#2777FF] bg-[#0B0D10] px-3 text-xs font-medium text-[#2777FF] hover:bg-[#2777FF] hover:text-white cursor-pointer"
                >
                  {data.ui.skipSequenceLabel}
                </MotionButton>
              </div>
            ) : !isHome ? (
              <div className="absolute top-3 right-3 z-10">
                <Link
                  to="/"
                  onClick={() => triggerTapReaction('screen')}
                  className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#C87A3E]/70 bg-[#0B0D10] px-3 text-xs text-[#E8EDF5] hover:border-[#2777FF]"
                >
                  Reassemble
                </Link>
              </div>
            ) : null}
          </div>

          {/* Hardware stage control bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#232A35] bg-[#12161C] px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              {isHome ? (
                <MotionButton
                  onClick={() => {
                    skipBoot();
                    setExploded((prev) => !prev);
                    triggerTapReaction('screen');
                  }}
                  className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#C87A3E]/60 bg-[#0B0D10] px-3 text-xs text-[#E8EDF5] hover:border-[#2777FF] cursor-pointer"
                >
                  {exploded ? 'Assemble Phone' : 'Explode Layers'}
                </MotionButton>
              ) : (
                <Link
                  to="/"
                  className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#C87A3E]/60 bg-[#0B0D10] px-3 text-xs text-[#E8EDF5] hover:border-[#2777FF]"
                >
                  &larr; Full Teardown
                </Link>
              )}

              <MotionButton
                onClick={triggerResetView}
                className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#232A35] bg-[#0B0D10] px-3 text-xs text-[#9AA7B8] hover:border-[#2777FF] hover:text-[#E8EDF5] cursor-pointer"
              >
                Reset Camera
              </MotionButton>

              {tiltSupported ? (
                <MotionButton
                  onClick={() => {
                    void enableTiltParallax();
                  }}
                  className={`font-mono-tech inline-flex min-h-[44px] items-center border px-3 text-xs cursor-pointer ${
                    tiltEnabled
                      ? 'border-[#2777FF] bg-[#0B0D10] text-[#2777FF]'
                      : 'border-[#232A35] bg-[#0B0D10] text-[#9AA7B8] hover:border-[#2777FF]'
                  }`}
                >
                  {tiltEnabled ? 'Device Tilt: On' : 'Enable Tilt'}
                </MotionButton>
              ) : null}
            </div>

            <MotionButton
              onClick={() => setForce2D(true)}
              className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#232A35] bg-[#0B0D10] px-3 text-xs text-[#9AA7B8] hover:border-[#2777FF] hover:text-[#E8EDF5] cursor-pointer"
            >
              Switch to 2D Schematic
            </MotionButton>
          </div>
        </>
      ) : (
        <div>
          <TeardownSchematic2D
            activePartId={activePartId}
            reasonLabel={
              prefersReducedMotion
                ? '2D schematic mode active for reduced-motion preference.'
                : !canUse3D
                ? '2D schematic mode active (WebGL unavailable).'
                : '2D schematic mode selected.'
            }
            bannerUrl={bannerUrl}
            bannerAlt={data.developerCard.bannerAlt}
          />
          {canUse3D ? (
            <div className="border-t border-[#232A35] bg-[#12161C] px-4 py-2">
              <MotionButton
                onClick={() => setForce2D(false)}
                className="font-mono-tech inline-flex min-h-[44px] items-center border border-[#2777FF] bg-[#0B0D10] px-3 text-xs text-[#2777FF] hover:bg-[#2777FF] hover:text-white cursor-pointer"
              >
                Return to 3D Teardown
              </MotionButton>
            </div>
          ) : null}
        </div>
      )}

      {/* Always-available HTML Hardware Component Directory on Home */}
      {isHome && show3D ? (
        <div className="border-t border-[#232A35] bg-[#0D2818]/65 px-3 py-2.5 sm:px-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
            {TEARDOWN_PARTS.map((part) => (
              <Link
                key={part.id}
                to={part.to}
                onClick={() => triggerTapReaction(part.id)}
                onMouseEnter={() => setHoveredPartId(part.id)}
                onMouseLeave={() => setHoveredPartId(null)}
                onFocus={() => setHoveredPartId(part.id)}
                onBlur={() => setHoveredPartId(null)}
                className={`flex min-h-[44px] flex-col justify-center border px-2.5 py-1.5 text-xs transition-colors ${
                  part.id === activePartId || hoveredPartId === part.id
                    ? 'border-[#2777FF] bg-[#0B0D10] text-[#E8EDF5]'
                    : 'border-[#232A35] bg-[#12161C] text-[#9AA7B8] hover:border-[#C87A3E] hover:text-[#E8EDF5]'
                }`}
              >
                <span className="font-mono-tech text-[11px] text-[#C87A3E]">
                  0{part.layerOrder} · <span className="text-[#2777FF]">{part.sectionLabel}</span>
                </span>
                <span className="truncate font-medium">{part.partLabel}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
