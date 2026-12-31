import { Baloo_Thambi_2, Coiny } from 'next/font/google';
import { site } from '@/lib/site';
import './globals.css';

const toy = Coiny({ weight: '400', subsets: ['latin', 'tamil'], variable: '--font-toy', display: 'swap' });
const round = Baloo_Thambi_2({ subsets: ['latin', 'tamil'], variable: '--font-round', display: 'swap' });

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
    <html lang="en" data-view="none" className={`${toy.variable} ${round.variable}`} suppressHydrationWarning>
      <head>
        {/* Hides the text page while the game loads. Without JavaScript the text page simply stays. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.dataset.view='wait'" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
