import { site } from '@/lib/site';

export default function sitemap() {
  return [{ url: site.url, lastModified: '2026-12-31' }];
}
