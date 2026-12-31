// What every page shares: copy buttons, tabs that remember a choice, the documentation menu and the search.
const root = new URL('../', import.meta.url);
const store = (area, key, value) => {
  try { return value === undefined ? area().getItem(key) : area().setItem(key, value); } catch { return null; /* Storage is blocked. */ }
};
const local = () => localStorage;
const session = () => sessionStorage;
const element = (tag, attributes = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
};

// ---------- copy ----------

const status = element('p', { class: 'visually-hidden', role: 'status' });
document.body.append(status);
document.addEventListener('click', async event => {
  const button = event.target.closest?.('button.copy');
  if (!button) return;
  const done = await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent).then(() => true, () => false);
  button.textContent = done ? 'Copied' : 'Failed';
  status.textContent = done ? 'Copied to the clipboard' : 'The browser did not allow copying';
  setTimeout(() => { button.textContent = 'Copy'; status.textContent = ''; }, 1500);
});

// ---------- tabs ----------

const tabsOf = set => [...set.querySelectorAll(':scope > [role=tablist] > [role=tab]')];
function select(set, value) {
  if (!tabsOf(set).some(tab => tab.value === value)) return;
  for (const tab of tabsOf(set)) {
    const on = tab.value === value;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
  }
}
/** Chooses `value` in every set of the group, and keeps the set the reader is using where it is on the screen. */
function choose(set, value) {
  const before = set.getBoundingClientRect().top;
  for (const other of document.querySelectorAll(`[data-tabs="${set.dataset.tabs}"]`)) select(other, value);
  scrollBy({ top: set.getBoundingClientRect().top - before, behavior: 'instant' });
  store(local, `axylo-tab-${set.dataset.tabs}`, value);
}
for (const set of document.querySelectorAll('[data-tabs]')) {
  const saved = store(local, `axylo-tab-${set.dataset.tabs}`);
  if (saved) select(set, saved);
  const list = set.querySelector('[role=tablist]');
  list.addEventListener('click', event => { const tab = event.target.closest('[role=tab]'); if (tab) choose(set, tab.value); });
  list.addEventListener('keydown', event => {
    const all = tabsOf(set);
    const at = all.indexOf(document.activeElement);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: all.length - 1 }[event.key];
    if (at < 0 || next === undefined) return;
    event.preventDefault();
    const tab = all[(next + all.length) % all.length];
    choose(set, tab.value);
    tab.focus();
  });
}
// A tab changed the height of the page above the section an address names.
if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();

// ---------- the documentation menu ----------

const side = document.querySelector('.nav-side');
if (side) {
  const closed = new Set(JSON.parse(store(session, 'axylo-nav-closed') ?? '[]'));
  for (const group of side.querySelectorAll('details')) {
    const name = group.querySelector('summary').textContent;
    if (closed.has(name) && !group.querySelector('[aria-current]')) group.open = false;
    group.addEventListener('toggle', () => {
      if (group.open) closed.delete(name); else closed.add(name);
      store(session, 'axylo-nav-closed', JSON.stringify([...closed]));
    });
  }
  side.scrollTop = Number(store(session, 'axylo-nav-scroll') ?? 0);
  const current = side.querySelector('[aria-current]');
  if (current) {
    const box = side.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    if (link.top < box.top + 40 || link.bottom > box.bottom - 40) side.scrollTop += link.top - box.top - box.height / 2;
  }
  addEventListener('pagehide', () => store(session, 'axylo-nav-scroll', String(side.scrollTop)));
}

// ---------- search ----------

const opener = document.getElementById('search');
const mac = /Mac|iPhone|iPad/.test(navigator.platform);
opener.querySelector('kbd').textContent = mac ? '⌘K' : 'Ctrl K';

let dialog;
let input;
let list;
let empty;
let index;
let results = [];
let active = 0;

/** How well an entry answers `words`, or 0. Names count more than text, and the start of a name most. */
function score([kind, title, , context, text], words) {
  const name = title.toLowerCase();
  const rest = `${context} ${text}`.toLowerCase();
  let total = 0;
  for (const word of words) {
    const at = name.indexOf(word);
    if (name === word) total += 100;
    else if (at === 0) total += 60;
    else if (at > 0) total += /[\s.(]/.test(name[at - 1]) ? 45 : 25;
    else if (rest.includes(word)) total += 8;
    else return 0;
  }
  return total + { Chart: 12, Page: 10, Code: 6, Section: 4, Function: 4, Option: 0 }[kind];
}

function show(at) {
  active = at;
  [...list.children].forEach((item, i) => item.setAttribute('aria-selected', String(i === at)));
  if (list.children[at]) {
    input.setAttribute('aria-activedescendant', list.children[at].id);
    list.children[at].scrollIntoView({ block: 'nearest' });
  } else input.removeAttribute('aria-activedescendant');
}

function search() {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!index) results = [];
  else if (!words.length) results = index.filter(entry => entry[0] === 'Page').slice(0, 8);
  else results = index.map(entry => [score(entry, words), entry]).filter(([points]) => points > 0).sort((a, b) => b[0] - a[0]).slice(0, 30).map(([, entry]) => entry);
  list.replaceChildren(...results.map(([kind, title, , context, text], i) => element('li', { role: 'option', id: `search-${i}`, 'aria-selected': 'false' },
    element('span', { class: 'search-kind' }, kind),
    element('span', { class: 'search-text' }, element('strong', {}, title), element('span', {}, [context, text].filter(Boolean).join(' · '))))));
  empty.hidden = !index || results.length > 0;
  input.setAttribute('aria-expanded', String(results.length > 0));
  show(0);
}

function go(at, event) {
  if (!results[at]) return;
  const target = new URL(results[at][2], root);
  if (event.ctrlKey || event.metaKey) { open(target); return; }
  dialog.close();
  location.assign(target);
}

function build() {
  input = element('input', { type: 'text', role: 'combobox', 'aria-label': 'Search the documentation', 'aria-controls': 'search-results', 'aria-expanded': 'false', 'aria-autocomplete': 'list', placeholder: 'Charts, options, codes…', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go' });
  list = element('ul', { role: 'listbox', id: 'search-results', 'aria-label': 'Results' });
  empty = element('p', { class: 'search-empty', role: 'status', hidden: '' }, 'Nothing found.');
  const close = element('button', { type: 'button' }, 'Close');
  dialog = element('dialog', { class: 'search', 'aria-label': 'Search' }, element('div', { class: 'search-head' }, input, close), list, empty,
    element('p', { class: 'search-help' }, element('span', {}, element('kbd', {}, '↑'), ' ', element('kbd', {}, '↓'), ' to choose'), element('span', {}, element('kbd', {}, '↵'), ' to open'), element('span', {}, element('kbd', {}, 'Esc'), ' to close')));
  document.body.append(dialog);
  close.addEventListener('click', () => dialog.close());
  input.addEventListener('input', search);
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) show((active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      go(active, event);
    }
  });
  list.addEventListener('click', event => go([...list.children].indexOf(event.target.closest('li')), event));
  list.addEventListener('pointermove', event => {
    const at = [...list.children].indexOf(event.target.closest('li'));
    if (at >= 0 && at !== active) show(at);
  });
  // A click on the backdrop lands on the dialog itself.
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}

async function openSearch() {
  if (!dialog) build();
  if (dialog.open) return;
  dialog.showModal();
  input.select();
  search();
  if (index) return;
  try {
    index = await (await fetch(new URL('search-index.json', root))).json();
    search();
  } catch {
    empty.textContent = 'The search index could not be loaded.';
    empty.hidden = false;
  }
}

opener.addEventListener('click', openSearch);
document.addEventListener('keydown', event => {
  const typing = event.target.closest?.('input, textarea, select, [contenteditable]');
  const shortcut = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
  if (!shortcut && !(event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey)) return;
  event.preventDefault();
  openSearch();
});
