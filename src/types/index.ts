export type NavLinkItem = {
  id: string;
  label: string;
  to: string;
  windowTitle: string;
};

export type SocialLinkId =
  | 'email'
  | 'github'
  | 'linkedin'
  | 'reddit'
  | 'luma'
  | 'facebook'
  | 'whatsapp';

export type SocialLinkItem = {
  id: SocialLinkId;
  label: string;
  displayValue: string;
  href?: string;
  copyValue?: string;
  actionType: 'link' | 'copy' | 'email';
};

export type TerminalCommandEntry = {
  command: string;
  label: string;
  output: readonly string[];
};

export type SkillGroup = {
  id: string;
  folderName: string;
  category: string;
  items: readonly string[];
};

export type ServiceItem = {
  id: string;
  index: string;
  packageName: string;
  title: string;
  description: string;
};

export type ProjectItem = {
  id: string;
  title: string;
  featured: boolean;
  url: string;
  urlLabel: string;
  summary: string;
  stack?: readonly string[];
  status?: string;
};

export type HackathonItem = {
  id: string;
  name: string;
};

export type LegalSection = {
  id: string;
  heading: string;
  body: string;
};

export type PortfolioAssets = {
  banner?: string;
  avatar?: string;
  badge?: string;
};

export type CommandCategory = 'Pages' | 'Actions' | 'Links' | 'Projects';

export type CommandPaletteItem = {
  id: string;
  label: string;
  subtitle: string;
  category: CommandCategory;
  keywords: readonly string[];
  action:
    | { type: 'navigate'; to: string }
    | { type: 'url'; href: string }
    | { type: 'copy'; value: string; toastMessage: string }
    | { type: 'downloadVcf' }
    | { type: 'openLegal' };
};

export type PortfolioIdentity = {
  fullName: string;
  alias: string;
  displayName: string;
  initials: string;
  positioning: string;
  location: string;
  institution: string;
  slogan: string;
  email: string;
  portfolioUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  whatsappHandle: string;
  expertise: readonly string[];
};

export type PortfolioContent = {
  identity: PortfolioIdentity;
  navLinks: readonly NavLinkItem[];
  hero: {
    kicker: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    terminalPrompt: string;
    terminalTitle: string;
    bootLines: readonly string[];
    terminalEntries: readonly TerminalCommandEntry[];
  };
  about: {
    title: string;
    paragraphs: readonly string[];
    badgeTitle: string;
    badgeAlt: string;
    badgeCaption: string;
  };
  developerCard: {
    title: string;
    subtitle: string;
    cardHeaderLabel: string;
    expertiseHeading: string;
    sloganHeading: string;
    saveContactLabel: string;
    avatarAlt: string;
    bannerAlt: string;
  };
  skillsSection: {
    title: string;
    subtitle: string;
    windowTitle: string;
    rootPath: string;
    groups: readonly SkillGroup[];
  };
  servicesSection: {
    title: string;
    subtitle: string;
    windowTitle: string;
    items: readonly ServiceItem[];
    legalNoticeHeading: string;
    legalNoticeText: string;
  };
  projectsSection: {
    title: string;
    subtitle: string;
    windowTitle: string;
    featuredLabel: string;
    openRepositoryLabel: string;
    inspectDetailsLabel: string;
    backToProjectsLabel: string;
    stackLabel: string;
    statusLabel: string;
    items: readonly ProjectItem[];
  };
  hackathonsSection: {
    title: string;
    subtitle: string;
    windowTitle: string;
    platformsLabel: string;
    platforms: readonly string[];
    items: readonly HackathonItem[];
  };
  contactSection: {
    title: string;
    subtitle: string;
    windowTitle: string;
    saveVcfLabel: string;
    copyEmailLabel: string;
    sendEmailLabel: string;
    copyHandleLabel: string;
    openLinkLabel: string;
  };
  links: readonly SocialLinkItem[];
  footer: {
    copyright: string;
    legalButtonLabel: string;
    legalModalTitle: string;
    legalSections: readonly LegalSection[];
  };
  ui: {
    skipToContent: string;
    commandPaletteButton: string;
    commandPaletteShortcut: string;
    commandPalettePlaceholder: string;
    commandPaletteEmpty: string;
    commandPaletteTitle: string;
    closeModalLabel: string;
    menuOpenLabel: string;
    menuCloseLabel: string;
    skipSequenceLabel: string;
    replaySequenceLabel: string;
  };
};

export type TeardownPartId =
  | 'screen'
  | 'front-camera'
  | 'processor'
  | 'toolbox-tray'
  | 'memory-modules'
  | 'trophy-sticker'
  | 'antenna';

export type Vec3Tuple = readonly [number, number, number];

export type QualityTier = 'high' | 'balanced' | 'lite';

export type TransitionMode = 'idle' | 'dive' | 'trace' | 'reassemble';

export type TeardownPartSpec = {
  id: TeardownPartId;
  layerOrder: number;
  partLabel: string;
  sectionLabel: string;
  to: string;
  assembledZ: number;
  explodedZ: number;
  explodedOffset: Vec3Tuple;
  cameraOffset: Vec3Tuple;
  inspectTargetOffset: Vec3Tuple;
  summaryLine: string;
};


