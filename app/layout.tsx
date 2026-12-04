import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#f59e0b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'YardPass — Equipment Rental Return & Fuel Sign-Off',
  description:
    'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
  applicationName: 'YardPass',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'YardPass',
  },
  icons: {
    icon: [
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'YardPass — Equipment Rental Return & Fuel Sign-Off',
    description:
      'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YardPass — Equipment Rental Return & Fuel Sign-Off',
    description:
      'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
