// Runs before the first paint: applies the reader's theme, or the system's when they have not chosen one.
(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const stored = () => { try { return localStorage.getItem('axylo-theme'); } catch { return null; } };
  const dark = () => (stored() ?? (system.matches ? 'dark' : 'light')) === 'dark';
  const apply = () => {
    root.style.colorScheme = dark() ? 'dark' : 'light';
    document.getElementById('theme')?.setAttribute('aria-pressed', String(dark()));
  };
  apply();
  system.addEventListener('change', apply);
  // Another page, or the page around this example, changed the theme.
  addEventListener('storage', apply);
  addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('theme')?.addEventListener('click', () => {
      try { localStorage.setItem('axylo-theme', dark() ? 'light' : 'dark'); } catch { /* Storage is blocked: keep the system's theme. */ }
      apply();
    });
  });
})();
