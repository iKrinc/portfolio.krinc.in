import { Anek_Tamil, Tektur } from 'next/font/google';
import { site } from '@/lib/site';
import './globals.css';

const sign = Tektur({ subsets: ['latin'], variable: '--font-sign', display: 'swap' });
const text = Anek_Tamil({ subsets: ['latin', 'tamil'], variable: '--font-text', display: 'swap' });

export const metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  authors: [{ name: 'Srinivas Krishna S K', url: site.url }],
  alternates: { canonical: '/' },
  openGraph: { title: site.title, description: site.description, url: site.url, siteName: 'Krinc', locale: 'en_IN', type: 'website' },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
};

export const viewport = { themeColor: '#06343c', viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-view="none" className={`${sign.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        {/* Hides the text page while the game loads. Without JavaScript the text page simply stays. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.dataset.view='wait'" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
