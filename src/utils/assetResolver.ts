import type { PortfolioAssets } from '../types';

const SUPPORTED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp']);

export function resolveAssetsFromGlob(modules: Record<string, string>): PortfolioAssets {
  const resolved: PortfolioAssets = {};

  const sortedPaths = Object.keys(modules).sort();
  for (const filePath of sortedPaths) {
    const fileName = filePath.split('/').pop();
    if (!fileName) continue;

    const lastDot = fileName.lastIndexOf('.');
    if (lastDot <= 0) continue;

    const baseName = fileName.slice(0, lastDot).toLowerCase();
    const ext = fileName.slice(lastDot + 1).toLowerCase();

    if (!SUPPORTED_EXTENSIONS.has(ext)) continue;

    const url = modules[filePath];
    if (!url) continue;

    if (baseName === 'banner' && !resolved.banner) {
      resolved.banner = url;
    } else if (baseName === 'avatar' && !resolved.avatar) {
      resolved.avatar = url;
    } else if (baseName === 'badge' && !resolved.badge) {
      resolved.badge = url;
    }
  }

  return resolved;
}
