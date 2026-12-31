// Draws each chart of the gallery when it comes near the viewport.
const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    import(`../gallery/js/${target.dataset.example}.js`);
  }
}, { rootMargin: '300px' });
for (const chart of document.querySelectorAll('[data-example]')) observer.observe(chart);

// The filters show the charts of one kind. The address keeps the choice, as in gallery/#hierarchy.
const filters = document.getElementById('filters');
function filter(kind) {
  for (const button of filters.children) button.setAttribute('aria-pressed', String(button.value === kind));
  for (const card of document.querySelectorAll('.card')) card.hidden = kind !== '' && !card.dataset.kinds.split(' ').includes(kind);
  for (const section of document.querySelectorAll('.gallery')) section.hidden = !section.querySelector('.card:not([hidden])');
}
const fromAddress = () => {
  const kind = location.hash.slice(1);
  filter([...filters.children].some(button => button.value === kind) ? kind : '');
};
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  history.replaceState(null, '', button.value ? `#${button.value}` : location.pathname);
  filter(button.value);
});
addEventListener('hashchange', fromAddress);
fromAddress();
