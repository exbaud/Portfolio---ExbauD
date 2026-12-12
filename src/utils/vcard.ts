import type { PortfolioIdentity } from '../types';

function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function generateVCard(identity: PortfolioIdentity): string {
  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN;CHARSET=UTF-8:${escapeVCardValue(identity.fullName)}`,
    `N;CHARSET=UTF-8:${escapeVCardValue('GBAGUIDI')};${escapeVCardValue('Exaucé')};;;`,
    `NICKNAME;CHARSET=UTF-8:${escapeVCardValue(identity.alias)}`,
    `TITLE;CHARSET=UTF-8:${escapeVCardValue(identity.positioning)}`,
    `EMAIL;TYPE=INTERNET:${escapeVCardValue(identity.email)}`,
    `URL;TYPE=Portfolio:${identity.portfolioUrl}`,
    `URL;TYPE=GitHub:${identity.githubUrl}`,
    `URL;TYPE=LinkedIn:${identity.linkedinUrl}`,
    'END:VCARD',
  ];

  return lines.join('\r\n');
}

export function downloadVCard(identity: PortfolioIdentity, filename = 'exbaud-contact.vcf'): void {
  const vcfContent = generateVCard(identity);
  const blob = new Blob([vcfContent], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
