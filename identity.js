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

(() => {
  if (typeof document === 'undefined') return;
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  function glint(button,event){
    const rect=button.getBoundingClientRect();
    const x=event.detail===0&&event.type==='click'?0:event.clientX-rect.left;
    const y=event.detail===0&&event.type==='click'?rect.height/2:event.clientY-rect.top;
    const distances=[x,rect.width-x,y,rect.height-y];
    const side=distances.indexOf(Math.min(...distances));
    const clips=[['0 100% 0 0','0 0 0 100%'],['0 0 0 100%','0 100% 0 0'],['0 0 100% 0','100% 0 0 0'],['100% 0 0 0','0 0 100% 0']][side];
    button.querySelector('.edge-pass')?.remove();
    const edge=document.createElement('span');edge.className='edge-pass';
    edge.setAttribute('aria-hidden','true');button.append(edge);
    const timing={delay:80,duration:270,fill:'both'};
    edge.animate([{clipPath:'inset('+clips[0]+')'},{clipPath:'inset(0)',offset:.45},{clipPath:'inset('+clips[1]+')',opacity:0}],timing).finished.then(()=>edge.remove(),()=>edge.remove());
    const arrow=button.querySelector('.dot-icon');
    if(arrow){
      arrow.getAnimations().forEach(a=>a.cancel());
      arrow.animate([{translate:'0'},{translate:'4px 0',offset:.45},{translate:'0'}],{delay:80,duration:270});
    }
  }
  document.addEventListener('pointerdown',e=>{
    if(!motion.matches || e.button!==0)return;
    const control=e.target.closest('a[href],button:not(:disabled)');
    if(!control)return;
    if(control.matches('[data-contact]'))glint(control,e);
  },true);
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-contact]');
    if(button&&e.detail===0&&motion.matches)glint(button,e);
  },true);
})();
