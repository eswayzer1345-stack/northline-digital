(() => {
  const { name, palette, logo } = globalThis.NORTHLINE;
  const path = logo.contours.map(poly => 'M' + poly.map(point => point.join(' ')).join('L') + 'Z').join('');
  const mark = (color = 'currentColor') => '<path d="' + path + '" fill="' + color + '"/>';
  const svg = (viewBox, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '">' + body + '</svg>';
  const assets = {
    original: svg(logo.viewBox, mark(palette.champagne)),
    mono: svg(logo.viewBox, mark(palette.ink)),
    lockup: svg('0 0 470 100', mark(palette.champagne) + '<text fill="' + palette.ink + '" x="114" y="63" font-family="Helvetica,Arial,sans-serif" font-weight="600" font-size="46" letter-spacing="-2.5">' + name + '</text>'),
    dots: svg(logo.viewBox,'<defs><pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.45" fill="' + palette.champagne + '"/></pattern></defs>' + mark('url(#dots)'))
  };
  globalThis.NorthlineIdentity = { path, mark, svg, assets };
  if (typeof document === 'undefined') return;
  for (const [key, color] of Object.entries(palette)) document.documentElement.style.setProperty('--' + key, color);

  document.querySelectorAll('[data-mark]').forEach(node => { node.innerHTML = svg(logo.viewBox, mark()); });
  document.querySelectorAll('[data-wordmark]').forEach(node => { node.textContent = name.split(' ')[0]; });
  document.querySelectorAll('[data-brand-name]').forEach(node => { node.textContent = name; });
  document.querySelectorAll('[data-contact]').forEach(node => { node.href = window.NORTHLINE.contact.url; });
  document.querySelectorAll('[data-email]').forEach(node => {
    node.href = 'mailto:' + window.NORTHLINE.contact.email;
    node.textContent = window.NORTHLINE.contact.email;
  });
  document.querySelectorAll('[data-telegram]').forEach(node => {
    const handle = window.NORTHLINE.contact.telegram;
    node.href = 'https://t.me/' + handle;
    node.textContent = 'Telegram · @' + handle;
  });
  const icon = document.createElement('link');
  icon.rel = 'icon'; icon.href = 'data:image/svg+xml,' + encodeURIComponent(assets.original);
  document.head.append(icon);
})();
