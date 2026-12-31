import { escapeHtml } from './markdown.mjs';
import { repository, sourceUrl, version } from './repo.mjs';

const SECTIONS = [
  { id: 'docs', label: 'Docs', href: 'docs/index.html' },
  { id: 'gallery', label: 'Gallery', href: 'gallery/index.html' },
  { id: 'benchmarks', label: 'Benchmarks', href: 'benchmarks/index.html' },
];

// Applied to the pages that need no inline style of their own, which shows the charts working under it.
const STRICT = "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'";
export const SITE_URL = 'https://gqsnt.github.io/axylo';

/** The public address of a page of the site. */
export const addressOf = file => `${SITE_URL}/${file.replace(/(^|\/)index\.html$/, '$1')}`;

/**
 * The page every part of the site shares: head, header with the site's sections, content and footer.
 * `path` is the page's file in the site; a page without one has no public address. `base` leads from it to the site root. `strict` adds a Content Security Policy without `unsafe-inline`.
 */
export function layout({ title, description, body, base, path, section, scripts = [], styles = [], strict = false }) {
  const links = SECTIONS.map(s => `<a href="${base}${s.href}"${s.id === section ? ' aria-current="true"' : ''}>${s.label}</a>`).join('');
  const changelog = sourceUrl('CHANGELOG.md');
  const address = path && addressOf(path);
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${strict ? `<meta http-equiv="Content-Security-Policy" content="${STRICT}">\n` : ''}<meta name="description" content="${safeDescription}">
${address ? `<link rel="canonical" href="${address}">\n<meta property="og:url" content="${address}">` : '<meta name="robots" content="noindex">'}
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
<script type="module" src="${base}assets/site.js"></script>
${scripts.map(file => `<script type="module" src="${base}${file}"></script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
<a class="brand" href="${base}index.html"><img src="${base}assets/icon.svg" width="28" height="28" alt="">Axylo</a>
<a class="version" href="${changelog}" aria-label="v${version}, changelog">v${version}</a>
<nav aria-label="Site">${links}<a href="${repository}">GitHub</a></nav>
<button class="search-button" id="search" type="button" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.6 10.6 14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Search</span><kbd aria-hidden="true">Ctrl K</kbd></button>
<button class="theme" id="theme" type="button" aria-pressed="false" aria-label="Dark theme"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 2a7 7 0 0 1 0 14z" fill="currentColor"/></svg></button>
</header>
${body}
<footer class="site-footer"><p>Axylo ${version} is open source under the <a href="${repository}/blob/main/LICENSE">MIT licence</a>.</p><p><a href="${changelog}">Changelog</a><a href="${base}docs/stability.html">Stability</a><a href="${base}docs/accessibility.html">Accessibility</a><a href="${repository}">Source</a></p></footer>
</body>
</html>
`;
}
