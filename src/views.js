// Server-rendered HTML. The admin itself is a React app (web/) built by Vite into
// public/app; these pages only load it, or show errors and public pages with the
// same stylesheet when React isn't involved.
export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = escape;
const head = (title, extra = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${h(title)}</title><link rel="stylesheet" href="/assets/app/app.css">${extra}</head>`;
const brand = '<span class="brand">little chat<span class="brand-dot" aria-hidden="true"></span></span>';

export function adminShell(csrf) {
  return `${head('Little Chat', `<meta name="csrf-token" content="${h(csrf)}"><script type="module" src="/assets/app/app.js"></script>`)}<body><div id="root"><noscript><main class="static-page">${brand}<h1>Turn on JavaScript</h1><p>The Little Chat admin needs JavaScript to run.</p></main></noscript></div></body></html>`;
}
export function errorPage(message) {
  return `${head('Unable to continue · Little Chat')}<body><main class="static-page">${brand}<h1>Unable to continue</h1><p>${h(message)}</p><p><a href="/admin">Return to admin</a></p></main></body></html>`;
}
