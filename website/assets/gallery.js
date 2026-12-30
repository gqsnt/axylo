// Draws each chart of the gallery when it comes near the viewport.
const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    import(`../gallery/js/${target.dataset.example}.js`);
  }
}, { rootMargin: '300px' });
for (const chart of document.querySelectorAll('[data-example]')) observer.observe(chart);
