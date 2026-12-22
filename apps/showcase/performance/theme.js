const root=document.documentElement;
const theme=document.getElementById('theme');
function setTheme(dark){root.dataset.theme=dark?'dark':'light';theme.setAttribute('aria-pressed',String(dark));theme.setAttribute('aria-label','Switch to '+(dark?'light':'dark')+' theme');}
setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches);
theme.addEventListener('click',()=>setTheme(root.dataset.theme!=='dark'));
