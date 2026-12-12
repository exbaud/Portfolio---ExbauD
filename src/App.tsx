import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { portfolioData } from './data/portfolio';
import type { CommandPaletteItem } from './types';
import { portfolioAssets } from './utils/assets';
import { buildCommandPaletteItems } from './utils/commandPalette';
import { TeardownProvider, useTeardown } from './utils/teardownContext';
import { downloadVCard } from './utils/vcard';
import { TopBar } from './components/TopBar';
import { TeardownStage } from './components/TeardownStage';
import { MotionButton } from './components/MotionButton';
import { Footer } from './components/Footer';
import { Modal } from './components/Modal';
import { CommandPalette } from './components/CommandPalette';
import { ToastRegion } from './components/ToastRegion';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { SkillsPage } from './pages/SkillsPage';
import { ServicesPage } from './pages/ServicesPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { HackathonsPage } from './pages/HackathonsPage';
import { ContactPage } from './pages/ContactPage';

function AppShell() {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isBadgeModalOpen, setIsBadgeModalOpen] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const isInitialMountRef = useRef(true);

  const location = useLocation();
  const navigate = useNavigate();
  const { prefersReducedMotion, triggerTapReaction } = useTeardown();

  const isHome = location.pathname === '/';
  const commandItems = useMemo(() => buildCommandPaletteItems(portfolioData), []);

  // Scroll to top and move focus to the page heading on route change
  useEffect(() => {
    window.scrollTo(0, 0);

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    const raf = window.requestAnimationFrame(() => {
      const heading = mainRef.current?.querySelector('h1');
      if (heading instanceof HTMLElement) {
        heading.focus({ preventScroll: true });
      } else {
        mainRef.current?.focus({ preventScroll: true });
      }
    });

    return () => window.cancelAnimationFrame(raf);
  }, [location.pathname]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(
    async (value: string, label: string) => {
      triggerTapReaction();
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = value;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        showToast(`Copied ${label}: ${value}`);
      } catch {
        showToast(`Unable to copy automatically. Value: ${value}`);
      }
    },
    [showToast, triggerTapReaction]
  );

  const handleSaveVcf = useCallback(() => {
    triggerTapReaction();
    downloadVCard(portfolioData.identity);
    showToast('Saved contact card (exbaud-contact.vcf).');
  }, [showToast, triggerTapReaction]);

  const handleExecuteCommand = useCallback(
    (item: CommandPaletteItem) => {
      setIsPaletteOpen(false);
      const { action } = item;

      switch (action.type) {
        case 'navigate': {
          triggerTapReaction();
          navigate(action.to);
          break;
        }
        case 'url': {
          const anchor = document.createElement('a');
          anchor.href = action.href;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.style.display = 'none';
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          break;
        }
        case 'copy': {
          void handleCopy(action.value, item.label.replace(/^Copy\s+/i, '').toLowerCase());
          break;
        }
        case 'downloadVcf': {
          handleSaveVcf();
          break;
        }
        case 'openLegal': {
          setIsLegalModalOpen(true);
          break;
        }
      }
    },
    [handleCopy, handleSaveVcf, navigate, triggerTapReaction]
  );

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#E8EDF5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#2777FF] focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        {portfolioData.ui.skipToContent}
      </a>

      <div className="flex min-h-screen flex-col">
        <TopBar
          brandName={portfolioData.identity.alias}
          links={portfolioData.navLinks}
          commandLabel={portfolioData.ui.commandPaletteButton}
          onOpenCommandPalette={() => setIsPaletteOpen(true)}
        />

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8"
        >
          {/* Fixed slot preserves exact index of persistent TeardownStage across all routes */}
          <div id="home-identity-slot">
            {isHome ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0.9, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mb-4 flex flex-col justify-between gap-4 border-b border-[#232A35] pb-4 lg:flex-row lg:items-end"
              >
                <div className="min-w-0 space-y-1.5">
                  <p className="font-mono-tech text-xs text-[#C87A3E]">
                    THE TEARDOWN · HARDWARE ARCHITECTURE PORTFOLIO
                  </p>
                  <h1
                    tabIndex={-1}
                    className="font-display text-2xl font-bold tracking-tight text-[#E8EDF5] focus:outline-none sm:text-4xl"
                  >
                    {portfolioData.identity.displayName}
                  </h1>
                  <p className="max-w-2xl text-sm text-[#9AA7B8] sm:text-base">
                    {portfolioData.identity.positioning}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Link
                    to="/projects"
                    onClick={() => triggerTapReaction('memory-modules')}
                    className="inline-flex min-h-[44px] items-center bg-[#2777FF] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E63D9] transition-colors"
                  >
                    {portfolioData.hero.primaryCta}
                  </Link>
                  <MotionButton
                    onClick={handleSaveVcf}
                    className="inline-flex min-h-[44px] items-center border border-[#C87A3E]/60 bg-[#12161C] px-4 py-2 text-sm font-medium text-[#E8EDF5] hover:border-[#2777FF] cursor-pointer"
                  >
                    {portfolioData.hero.secondaryCta}
                  </MotionButton>
                </div>
              </motion.div>
            ) : null}
          </div>

          <TeardownStage
            key="persistent-teardown-stage"
            data={portfolioData}
            bannerUrl={portfolioAssets.banner}
            avatarUrl={portfolioAssets.avatar}
          />

          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  data={portfolioData}
                  bannerUrl={portfolioAssets.banner}
                />
              }
            />
            <Route
              path="/about"
              element={
                <AboutPage
                  data={portfolioData}
                  avatarUrl={portfolioAssets.avatar}
                  badgeUrl={portfolioAssets.badge}
                  onSaveVcf={handleSaveVcf}
                  onCopy={(value, label) => {
                    void handleCopy(value, label);
                  }}
                  onOpenBadgeModal={() => setIsBadgeModalOpen(true)}
                />
              }
            />
            <Route
              path="/skills"
              element={<SkillsPage section={portfolioData.skillsSection} />}
            />
            <Route
              path="/services"
              element={<ServicesPage section={portfolioData.servicesSection} />}
            />
            <Route
              path="/projects"
              element={<ProjectsPage section={portfolioData.projectsSection} />}
            />
            <Route
              path="/projects/:projectId"
              element={<ProjectDetailPage section={portfolioData.projectsSection} />}
            />
            <Route
              path="/hackathons"
              element={<HackathonsPage section={portfolioData.hackathonsSection} />}
            />
            <Route
              path="/contact"
              element={
                <ContactPage
                  data={portfolioData}
                  onSaveVcf={handleSaveVcf}
                  onCopy={(value, label) => {
                    void handleCopy(value, label);
                  }}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer
          footer={portfolioData.footer}
          onOpenLegal={() => setIsLegalModalOpen(true)}
          onSaveVcf={handleSaveVcf}
        />
      </div>

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        items={commandItems}
        onExecute={handleExecuteCommand}
        title={portfolioData.ui.commandPaletteTitle}
        placeholder={portfolioData.ui.commandPalettePlaceholder}
        emptyText={portfolioData.ui.commandPaletteEmpty}
        closeLabel={portfolioData.ui.closeModalLabel}
      />

      {portfolioAssets.badge ? (
        <Modal
          isOpen={isBadgeModalOpen}
          onClose={() => setIsBadgeModalOpen(false)}
          titleId="badge-modal-title"
          title={portfolioData.about.badgeTitle}
          closeLabel={portfolioData.ui.closeModalLabel}
        >
          <div className="flex flex-col items-center gap-3">
            <img
              src={portfolioAssets.badge}
              alt={portfolioData.about.badgeAlt}
              className="max-h-[72vh] w-auto object-contain"
            />
          </div>
        </Modal>
      ) : null}

      <Modal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        titleId="legal-modal-title"
        title={portfolioData.footer.legalModalTitle}
        closeLabel={portfolioData.ui.closeModalLabel}
      >
        <div className="space-y-4">
          {portfolioData.footer.legalSections.map((section) => (
            <div key={section.id} className="border-b border-[#232A35] pb-3 last:border-b-0 last:pb-0">
              <h3 className="font-display text-sm font-bold text-[#E8EDF5]">{section.heading}</h3>
              <p className="mt-1 text-sm text-[#9AA7B8]">{section.body}</p>
            </div>
          ))}
        </div>
      </Modal>

      <ToastRegion message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}

export default function App() {
  return (
    <TeardownProvider>
      <AppShell />
    </TeardownProvider>
  );
}
