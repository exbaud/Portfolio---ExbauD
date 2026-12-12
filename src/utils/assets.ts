import type { PortfolioAssets } from '../types';
import { resolveAssetsFromGlob } from './assetResolver';

const assetModules = import.meta.glob<string>(
  '../assets/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  { eager: true, import: 'default' }
);

export const portfolioAssets: PortfolioAssets = resolveAssetsFromGlob(assetModules);
