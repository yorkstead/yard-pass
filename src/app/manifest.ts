import type { MetadataRoute } from 'next';
import { getPublicBranding } from '@/config/branding';

export default function manifest(): MetadataRoute.Manifest {
  const branding = getPublicBranding();
  return {
    id: '/',
    name: `${branding.appName} — Equipment Rental Return & Fuel Sign-Off`,
    short_name: branding.appName,
    description:
      'Equipment rental return condition walkaround, fuel calculation, and instant zero-login driver sign-off.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F7F6F0',
    theme_color: '#F7F6F0',
    categories: ['business', 'productivity', 'utilities'],
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
