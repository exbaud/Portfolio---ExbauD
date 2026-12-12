import type { CommandPaletteItem, PortfolioContent } from '../types';

export function buildCommandPaletteItems(data: PortfolioContent): CommandPaletteItem[] {
  const items: CommandPaletteItem[] = [];

  const pageTargets: Array<{ id: string; to: string; label: string; subtitle: string; keywords: string[] }> = [
    { id: 'home', to: '/', label: 'Open Home', subtitle: 'Cover banner, overview & terminal', keywords: ['top', 'home', 'terminal', 'kali', 'banner'] },
    { id: 'about', to: '/about', label: 'Open About & Developer Card', subtitle: 'Biography, Developer Card & Builder Passport', keywords: ['bio', 'ifri', 'vibecoder', 'card', 'identity', 'politics'] },
    { id: 'skills', to: '/skills', label: 'Open Skills', subtitle: 'File-manager tree: Languages, AI, Cloud, Security & Mobile', keywords: ['stack', 'tools', 'python', 'bash', 'termux', 'thunar'] },
    { id: 'services', to: '/services', label: 'Open Services', subtitle: '10 technical services & Android/AI legal notice', keywords: ['consulting', 'android', 'music', 'audit', 'apt'] },
    { id: 'projects', to: '/projects', label: 'Open Projects', subtitle: 'AlgoStrict, Ultra-Agent V10.2, UltraChat & more', keywords: ['work', 'repos', 'code', 'git'] },
    { id: 'hackathons', to: '/hackathons', label: 'Open Hackathons', subtitle: 'United Hacks V8, Meta, Nebius', keywords: ['events', 'devpost', 'cerebral', 'log'] },
    { id: 'contact', to: '/contact', label: 'Open Contact', subtitle: 'Terminal session, email, social links & vCard', keywords: ['email', 'reach', 'social', 'zsh'] },
  ];

  for (const page of pageTargets) {
    items.push({
      id: `nav-${page.id}`,
      label: page.label,
      subtitle: page.subtitle,
      category: 'Pages',
      keywords: [page.id, ...page.keywords],
      action: { type: 'navigate', to: page.to },
    });
  }

  items.push(
    {
      id: 'action-save-vcf',
      label: data.contactSection.saveVcfLabel,
      subtitle: 'Download UTF-8 vCard 3.0 (.vcf)',
      category: 'Actions',
      keywords: ['vcard', 'vcf', 'download', 'contact', 'save'],
      action: { type: 'downloadVcf' },
    },
    {
      id: 'action-copy-email',
      label: 'Copy Email Address',
      subtitle: data.identity.email,
      category: 'Actions',
      keywords: ['email', 'mail', 'gmail', 'copy'],
      action: {
        type: 'copy',
        value: data.identity.email,
        toastMessage: `Copied email: ${data.identity.email}`,
      },
    },
    {
      id: 'action-copy-whatsapp',
      label: 'Copy WhatsApp Business Handle',
      subtitle: data.identity.whatsappHandle,
      category: 'Actions',
      keywords: ['whatsapp', 'handle', 'exbaud', 'copy'],
      action: {
        type: 'copy',
        value: data.identity.whatsappHandle,
        toastMessage: `Copied WhatsApp handle: ${data.identity.whatsappHandle}`,
      },
    },
    {
      id: 'action-legal',
      label: 'Open Legal & Privacy',
      subtitle: 'Publisher, GitHub Pages host logs & ethical framework',
      category: 'Actions',
      keywords: ['legal', 'privacy', 'cookies', 'kali'],
      action: { type: 'openLegal' },
    }
  );

  for (const link of data.links) {
    if (!link.href) continue;
    items.push({
      id: `link-${link.id}`,
      label: `Open ${link.label}`,
      subtitle: link.displayValue,
      category: 'Links',
      keywords: [link.label, link.displayValue, link.id],
      action: { type: 'url', href: link.href },
    });
  }

  for (const project of data.projectsSection.items) {
    items.push({
      id: `project-${project.id}`,
      label: `View ${project.title}`,
      subtitle: project.urlLabel,
      category: 'Projects',
      keywords: [project.title, project.urlLabel, ...(project.stack ?? [])],
      action: { type: 'navigate', to: `/projects/${project.id}` },
    });
  }

  return items;
}

export function filterCommands(
  commands: readonly CommandPaletteItem[],
  query: string
): CommandPaletteItem[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return [...commands];
  }

  const terms = trimmed.split(/\s+/);

  return commands.filter((item) => {
    const haystack = [
      item.label,
      item.subtitle,
      item.category,
      ...item.keywords,
    ]
      .join(' ')
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}
