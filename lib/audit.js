// A shorter version of Crawlix's issue detector, run on the live document.
export function auditDocument(doc) {
  const meta = (q) => doc.querySelector(q)?.getAttribute('content')?.trim() ?? '';
  const title = doc.title.trim();
  const description = meta('meta[name="description"]');
  // Copies made by the paper-cutting effect are hidden from readers, so skip them.
  const real = (q) => [...doc.querySelectorAll(q)].filter((el) => !el.closest('[aria-hidden="true"]'));
  const headings = real('h1,h2,h3,h4,h5,h6').map((h) => Number(h.tagName[1]));
  const h1s = headings.filter((n) => n === 1).length;
  const skipped = headings.some((n, i) => i > 0 && n - headings[i - 1] > 1);
  const images = real('img');
  const noAlt = images.filter((i) => !i.hasAttribute('alt')).length;
  const linkList = real('a[href]');
  const vague = linkList.filter((a) => /^(click here|here|read more|more|link)$/i.test(a.textContent.trim())).length;
  const schemas = [...doc.querySelectorAll('script[type="application/ld+json"]')];
  const schemaOk = schemas.length > 0 && schemas.every((s) => { try { JSON.parse(s.textContent); return true; } catch { return false; } });

  // [passed, cost when it fails, text]. Costs match Crawlix: critical 15, warning 5, recommendation 2.
  const checks = [
    [title.length >= 30 && title.length <= 60, title ? 5 : 15, `Title is ${title.length} characters`],
    [description.length >= 120 && description.length <= 160, description.length < 120 ? 5 : 2, `Description is ${description.length} characters`],
    [h1s === 1, 15, `${h1s} main heading${h1s === 1 ? '' : 's'}`],
    [!skipped, 5, skipped ? 'Heading levels skip a step' : `${headings.length} headings, in order`],
    [noAlt === 0, 5, images.length ? `${noAlt} of ${images.length} images lack alt text` : 'No images without alt text'],
    [vague === 0, 2, `${linkList.length} links, ${vague} with vague text`],
    [!!doc.querySelector('link[rel="canonical"]') && !!doc.documentElement.lang, 2, 'Canonical address and language set'],
    [!!meta('meta[property="og:image"]') && !!meta('meta[property="og:title"]'), 2, 'Preview card for shared links'],
    [schemaOk, 2, 'Structured data for search engines'],
  ].map(([passed, cost, text]) => ({ passed, cost, text }));
  const score = checks.reduce((n, c) => n - (c.passed ? 0 : c.cost), 100);
  return { score, checks };
}
