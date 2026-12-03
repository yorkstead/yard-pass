import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'YardPass — Equipment Rental Return & Fuel Sign-Off',
  description: 'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
  openGraph: {
    title: 'YardPass — Equipment Rental Return & Fuel Sign-Off',
    description: 'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YardPass — Equipment Rental Return & Fuel Sign-Off',
    description: 'Fast mobile walkaround check-ins, automated fuel & hour delta calculations, and zero-login customer sign-offs for equipment rental yards.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
