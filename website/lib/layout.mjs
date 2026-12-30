import { escapeHtml } from './markdown.mjs';
import { repository } from './repo.mjs';

const SECTIONS = [
  { id: 'docs', label: 'Docs', href: 'docs/index.html' },
  { id: 'gallery', label: 'Gallery', href: 'gallery/index.html' },
  { id: 'benchmarks', label: 'Benchmarks', href: 'benchmarks/index.html' },
];

// Applied to the pages that need no inline style of their own, which shows the charts working under it.
const STRICT = "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'";
const SITE_URL = 'https://gqsnt.github.io/axylo';

/**
 * The page every part of the site shares: head, header with the site's sections, content and footer.
 * `base` leads from the page to the site root. `strict` adds a Content Security Policy without `unsafe-inline`.
 */
export function layout({ title, description, body, base, section, scripts = [], styles = [], strict = false }) {
  const links = SECTIONS.map(s => `<a href="${base}${s.href}"${s.id === section ? ' aria-current="true"' : ''}>${s.label}</a>`).join('');
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${strict ? `<meta http-equiv="Content-Security-Policy" content="${STRICT}">\n` : ''}<meta name="description" content="${safeDescription}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Axylo">
<meta property="og:title" content="${safeTitle}">
<meta property="og:description" content="${safeDescription}">
<meta property="og:image" content="${SITE_URL}/assets/preview.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeTitle}">
<meta name="twitter:description" content="${safeDescription}">
<meta name="twitter:image" content="${SITE_URL}/assets/preview.png">
<title>${safeTitle}</title>
<link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml">
${['axylo.css', 'site.css', ...styles].map(file => `<link rel="stylesheet" href="${base}assets/${file}">`).join('\n')}
<script src="${base}assets/theme.js"></script>
${scripts.map(file => `<script type="module" src="${base}${file}"></script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
<a class="brand" href="${base}index.html"><img src="${base}assets/icon.svg" width="28" height="28" alt="">Axylo</a>
<nav aria-label="Site">${links}<a href="${repository}">GitHub</a></nav>
<button class="theme" id="theme" type="button" aria-pressed="false" aria-label="Dark theme"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 2a7 7 0 0 1 0 14z" fill="currentColor"/></svg></button>
</header>
${body}
<footer class="site-footer"><p>Axylo is open source under the <a href="${repository}/blob/main/LICENSE">MIT licence</a>.</p><p><a href="${base}docs/stability.html">Stability</a><a href="${base}docs/accessibility.html">Accessibility</a><a href="${repository}">Source</a></p></footer>
</body>
</html>
`;
}
