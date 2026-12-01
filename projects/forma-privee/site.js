const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const nearbyReveals = new Set();

function updateReveal(element) {
  const box = element.getBoundingClientRect();
  const range = Math.min(innerHeight * .17, 150);
  const entering = (innerHeight - box.top) / range;
  const leaving = 1 + Math.min(0, box.top) / Math.max(1, Math.min(box.height, range));
  const progress = Math.max(0, Math.min(1, entering, leaving));
  element.style.setProperty('--reveal', progress.toFixed(4));
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) nearbyReveals.add(target);
      else nearbyReveals.delete(target);
      updateReveal(target);
    }
  }, {rootMargin:'15% 0px'});
  // Preserve the italic and line breaks in the original heading.
  for (const heading of document.querySelectorAll('main :is(h1,h2,h3)')) {
    heading.setAttribute('aria-label', heading.textContent.trim());
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let count = 0;
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const token of node.textContent.split(/(\s+)/)) {
        if (!token.trim()) {
          fragment.append(token);
          continue;
        }
        const mask = document.createElement('span');
        mask.className = 'mask';
        mask.setAttribute('aria-hidden', 'true');
        const word = document.createElement('span');
        word.className = 'word';
        word.style.setProperty('--word', count++);
        word.textContent = token;
        mask.append(word);
        fragment.append(mask);
      }
      node.replaceWith(fragment);
    }
    heading.style.setProperty('--last', count - 1);
    heading.classList.add('scrub');
    observer.observe(heading);
  }

  for (const element of document.querySelectorAll('.after-title, .pair')) {
    element.classList.add('scrub');
    observer.observe(element);
  }
}

for (const action of document.querySelectorAll('.action')) {
  action.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    const rect = action.getBoundingClientRect();
    action.style.setProperty('--x', (event.clientX - rect.left) + 'px');
    action.style.setProperty('--y', (event.clientY - rect.top) + 'px');
  });
}

// Both scenes follow the document's native vertical scroll position.
const book = document.querySelector('.lookbook');
const filmWindow = book.querySelector('.film-window');
const track = book.querySelector('.photo-track');
const frames = [...track.querySelectorAll('.frame')];
const controls = book.querySelector('.gallery-controls');
const [previous, next] = controls.querySelectorAll('button');
controls.hidden = false;
const scene = document.querySelector('.ideas-scene');
const stage = scene.querySelector('.montage');
const tiles = [...stage.querySelectorAll('.tile')];
const ideaLinks = [...document.querySelectorAll('#styling-notes .idea')];
const selection = stage.querySelector('.scene-selection');
const selectedLink = selection.querySelector('a');
const selectedAdvice = selection.querySelector('p');
let selectedIndex = -1;
const clampUnit = value => Math.max(0, Math.min(1, value));
let travel = 0;
let pinTop = 0;
let frame = 0;
let lastDepth = -1;
let lastDistance = -1;
let vectors = [];

function paintScenes() {
  frame = 0;
  if (reducedMotion.matches) return;
  nearbyReveals.forEach(updateReveal);
  const distance = Math.min(travel, Math.max(0, pinTop - book.getBoundingClientRect().top));
  const bounds = scene.getBoundingClientRect();
  const pin = Math.min(0, window.innerHeight - stage.offsetHeight);
  const depth = clampUnit((pin - bounds.top) / Math.max(1, bounds.height - stage.offsetHeight));
  if (distance !== lastDistance) {
    track.scrollLeft = distance;
    book.style.setProperty('--film-progress', travel ? distance / travel : 1);
    lastDistance = distance;
  }
  if (depth !== lastDepth) {
    const index = Math.min(ideaLinks.length - 1, Math.floor(depth * ideaLinks.length));
    if (selectedIndex !== index) {
      const idea = ideaLinks[index];
      selectedLink.textContent = idea.querySelector('h3').textContent;
      selectedLink.href = idea.getAttribute('href');
      selectedAdvice.textContent = idea.querySelector('p').textContent;
      selectedIndex = index;
    }
    const phase = depth * ideaLinks.length - index;
    const edge = Math.min(index === 0 ? 1 : phase, index === ideaLinks.length - 1 ? 1 : 1 - phase);
    selection.style.opacity = .65 + .35 * Math.min(1, edge * 8);
    tiles.forEach((tile, i) => {
      const later = tile.classList.contains('later');
      const crossfade = clampUnit((depth - .46) / .08);
      const visibility = later ? crossfade : 1 - crossfade;
      const progress = clampUnit((depth - (later ? .46 : 0)) / .54);
      const t = clampUnit((progress - (i % 4) * .045) / .86);
      const zoom = .63 + .6 * t;
      const sweep = later ? -1 : 1;
      const drift = Math.sin(t * Math.PI) * sweep * (i % 2 ? 1 : -1);
      tile.style.setProperty('--scale', zoom);
      tile.style.setProperty('--dx', vectors[i].x * (zoom - .97) + drift * stage.clientWidth * .067 + 'px');
      tile.style.setProperty('--dy', vectors[i].y * (zoom - .97) - drift * stage.clientHeight * .045 + 'px');
      tile.style.setProperty('--tilt', drift * 2.8 + 'deg');
      tile.style.setProperty('--alpha', visibility * (.4 + .6 * t));
    });
    lastDepth = depth;
  }
}

function schedulePaint() {
  if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(paintScenes);
}

function measureScenes() {
  document.documentElement.classList.toggle('scroll-scenes', !reducedMotion.matches);
  selection.hidden = reducedMotion.matches;
  travel = Math.max(0, track.scrollWidth - track.clientWidth);
  updateControls();
  if (reducedMotion.matches) return;
  pinTop = Math.min(0, window.innerHeight - filmWindow.offsetHeight);
  book.style.setProperty('--travel', travel + 'px');
  book.style.setProperty('--window-height', filmWindow.offsetHeight + 'px');
  book.style.setProperty('--pin-top', pinTop + 'px');
  vectors = tiles.map(tile => ({
    x: (tile.offsetLeft + tile.offsetWidth / 2 - stage.clientWidth / 2) * .65,
    y: (tile.offsetTop + tile.offsetHeight / 2 - stage.clientHeight / 2) * .65
  }));
  lastDistance = lastDepth = -1;
  paintScenes();
}

measureScenes();
window.addEventListener('scroll', schedulePaint, { passive: true });
window.addEventListener('resize', measureScenes);
window.addEventListener('pageshow', measureScenes);
reducedMotion.addEventListener('change', measureScenes);
if ('ResizeObserver' in window) {
  const sizeObserver = new ResizeObserver(measureScenes);
  sizeObserver.observe(filmWindow);
  sizeObserver.observe(stage);
}
function updateControls() {
  previous.disabled = track.scrollLeft < 1;
  next.disabled = track.scrollLeft >= travel - 1;
}

function sectionStart() {
  return book.getBoundingClientRect().top + scrollY - pinTop;
}

function moveGallery(left, behavior) {
  if (reducedMotion.matches) track.scrollTo({left, behavior:'instant'});
  else window.scrollTo({top:sectionStart() + left, behavior});
}

function stepGallery(direction) {
  const positions = frames.map(item => Math.min(travel, item.offsetLeft - frames[0].offsetLeft));
  const destination = direction > 0
    ? positions.find(left => left > track.scrollLeft + 2) ?? travel
    : positions.reverse().find(left => left < track.scrollLeft - 2) ?? 0;
  moveGallery(destination, 'smooth');
}

controls.addEventListener('click', event => {
  const button = event.target.closest('[data-step]');
  if (button) stepGallery(Number(button.dataset.step));
});
track.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  stepGallery(event.key === 'ArrowRight' ? 1 : -1);
});
track.addEventListener('scroll', () => {
  updateControls();
  // Native sideways gestures and browser focus scrolling share the same position.
  if (!reducedMotion.matches && Math.abs(track.scrollLeft - lastDistance) > 1) {
    moveGallery(track.scrollLeft, 'instant');
  }
}, {passive:true});

const stitchTemplate = document.querySelector('#stitch-template');
let activeStitch;

function restoreNeedle() {
  document.body.classList.remove('sewing-pointer');
  window.removeEventListener('pointermove', restoreNeedle);
}

function clearStitch() {
  activeStitch?.remove();
  activeStitch = null;
  restoreNeedle();
}

document.addEventListener('click', event => {
  const control = event.target.closest('a, button');
  if (reducedMotion.matches || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!control && (event.detail === 0 || event.pointerType === 'touch' ||
      event.target.closest('input, textarea, select, [contenteditable]') || !window.getSelection().isCollapsed)) return;

  clearStitch();
  const fromKeyboard = event.detail === 0;
  const rect = control?.getBoundingClientRect();
  const x = fromKeyboard ? rect.left + rect.width / 2 : event.clientX;
  const y = fromKeyboard ? rect.top + rect.height / 2 : event.clientY;
  const stitch = stitchTemplate.content.firstElementChild.cloneNode(true);
  if (!control) stitch.classList.add('single-prick');
  stitch.style.left = x + 'px';
  stitch.style.top = y + 'px';
  if (x + 78 > window.innerWidth) stitch.style.setProperty('--direction', -1);
  if (y + 36 > window.innerHeight) stitch.style.setProperty('--vertical', -1);

  activeStitch = stitch;
  stitch.addEventListener('animationend', e => {
    if (e.target === stitch && activeStitch === stitch) clearStitch();
  });
  document.body.append(stitch);
  if (!fromKeyboard && event.pointerType !== 'touch') {
    document.body.classList.add('sewing-pointer');
    window.addEventListener('pointermove', restoreNeedle, {once: true});
  }
}, {capture:true});

reducedMotion.addEventListener('change', clearStitch);
window.addEventListener('pagehide', clearStitch);
