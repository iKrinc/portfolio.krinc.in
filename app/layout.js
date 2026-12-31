import { Anek_Tamil, Mona_Sans } from 'next/font/google';
import { site } from '@/lib/site';
import './globals.css';

const mona = Mona_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-mona', display: 'swap' });
const tamil = Anek_Tamil({ subsets: ['tamil'], variable: '--font-tamil', display: 'swap', preload: false });

export const metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  authors: [{ name: 'Srinivas Krishna S K', url: site.url }],
  alternates: { canonical: '/' },
  openGraph: { title: site.title, description: site.description, url: site.url, siteName: 'Krinc', locale: 'en_IN', type: 'website' },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
};

export const viewport = { themeColor: '#1D6149' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${mona.variable} ${tamil.variable}`}>
      <body>{children}</body>
    </html>
  );
}
