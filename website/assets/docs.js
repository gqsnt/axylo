// Makes each example frame as tall as its content.
for (const frame of document.querySelectorAll('.example iframe')) {
  const fit = () => {
    const root = frame.contentDocument?.documentElement;
    if (!root) return;
    new frame.contentWindow.ResizeObserver(() => { frame.height = Math.ceil(root.getBoundingClientRect().height); }).observe(root);
  };
  frame.addEventListener('load', fit);
  if (frame.contentDocument?.readyState === 'complete' && frame.contentWindow.location.href !== 'about:blank') fit();
}
