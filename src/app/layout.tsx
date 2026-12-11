import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { getPublicBranding } from '@/config/branding';
import {
  loadCustomerThemeFromEnv,
  renderCustomerThemeCss,
  themeInitScript,
} from '@/theme';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  weight: ['400', '600', '700'],
  subsets: ['latin'],
});

const branding = getPublicBranding();

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F6F0' },
    { media: '(prefers-color-scheme: dark)', color: '#11161D' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: `${branding.appName} — Equipment Rental Return & Fuel Sign-Off`,
  description:
    'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
  applicationName: branding.appName,
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: branding.appName,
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
    title: `${branding.appName} — Equipment Rental Return & Fuel Sign-Off`,
    description:
      'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${branding.appName} — Equipment Rental Return & Fuel Sign-Off`,
    description:
      'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const customerTheme = loadCustomerThemeFromEnv({
    ...process.env,
    NEXT_PUBLIC_APP_NAME: branding.appName,
    NEXT_PUBLIC_CLIENT_NAME: branding.clientName,
    NEXT_PUBLIC_TRADE_TYPE: branding.tradeType,
  });
  const customCss = renderCustomerThemeCss(customerTheme);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {customCss ? (
          <style
            id="yorkstead-customer-theme"
            dangerouslySetInnerHTML={{ __html: customCss }}
          />
        ) : null}
      </head>
      <body className="bg-background text-foreground antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
