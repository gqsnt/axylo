/** Code blocks and tabs. assets/site.js makes the copy buttons and the tabs work; without it every block still reads. */
import { highlight } from './highlight.mjs';
import { escapeHtml, uniqueId } from './markdown.mjs';

const INSTALL = /^npm install( [\w@/.-]+)+$/;
const MANAGERS = [['npm', 'npm install'], ['bun', 'bun add'], ['pnpm', 'pnpm add'], ['yarn', 'yarn add']];

/** Scrollable, highlighted code with a button that copies it. */
export const block = (code, language = '') =>
  `<div class="code-block"><pre tabindex="0"><code${language ? ` class="language-${escapeHtml(language)}"` : ''}>${highlight(code, language)}</code></pre><button class="copy" type="button" aria-label="Copy code">Copy</button></div>`;

/**
 * Tabs named `label`, the first one open. Every set with the same `group` follows the reader's choice, on every page.
 * `items` are `{ label, html }`.
 */
export function tabs(items, { group, label, ids }) {
  const parts = items.map(item => ({ ...item, id: uniqueId(`${group}-${item.label.toLowerCase()}`, ids) }));
  return `<div class="tabs" data-tabs="${group}"><div class="tab-bar" role="tablist" aria-label="${escapeHtml(label)}">${parts.map((p, i) =>
    `<button role="tab" type="button" id="${p.id}" value="${escapeHtml(p.label)}" aria-controls="${p.id}-panel" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${escapeHtml(p.label)}</button>`).join('')}</div>
${parts.map((p, i) => `<div role="tabpanel" id="${p.id}-panel" aria-labelledby="${p.id}"${i ? ' hidden' : ''}>${p.html}</div>`).join('\n')}
</div>`;
}

/** `npm install …` for each package manager. */
export const installTabs = (packages, ids) =>
  tabs(MANAGERS.map(([label, command]) => ({ label, html: block(`${command} ${packages}`, 'sh') })), { group: 'install', label: 'Package manager', ids });

/** A fenced block of a page: an npm install command gets a tab per package manager. */
export const fence = ids => (code, language) => language === 'sh' && INSTALL.test(code) ? installTabs(code.replace(/^npm install /, ''), ids) : block(code, language);
