import { BRAND_VALUE_LINE } from '@flinttrade/design-system/brand';
import type { Metadata } from 'next';
import { GeistMono, GeistSans } from 'geist/font';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';

import { SITE_ORIGIN } from '@/lib/site-origin';

import './globals.css';
import './presentation.css';

export const metadata: Metadata = {
  title: {
    default: 'FlintTrade',
    template: '%s | FlintTrade',
  },
  description: BRAND_VALUE_LINE,
  metadataBase: new URL(SITE_ORIGIN),
  icons: {
    icon: '/flinttrade/logo.svg',
  },
};

// The build writes search-index.json and the dialog searches it in the browser.
const search = { options: { type: 'static', api: '/search-index.json' } } as const;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      data-scroll-behavior="smooth"
      data-density="comfortable"
      suppressHydrationWarning
    >
      <body>
        <RootProvider search={search}>{children}</RootProvider>
      </body>
    </html>
  );
}
