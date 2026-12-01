const hero = document.querySelector('.hero');
const bean = document.querySelector('.bean');
const movie = document.querySelector('video');
const spin = document.querySelector('#spin');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let turning = false;
let frame = 0;
let ready = false;
function progress() {
  const rect = hero.getBoundingClientRect();
  return Math.min(1, Math.max(0, (hero.offsetTop - rect.top) / rect.height));
}
function render(value) {
  const phase = reduced.matches ? 0 : value % 1;
  if (ready && !reduced.matches) {
    movie.hidden = false;
    const target = phase * movie.duration;
    if (Math.abs(movie.currentTime - target) > 0.012) movie.currentTime = target;
  } else {
    movie.hidden = true;
    bean.style.transform = 'perspective(1100px) rotateY(' + (phase * 360) + 'deg)';
  }
}
function sync() {
  if (!turning) render(progress());
}
addEventListener('scroll', sync, {passive:true});
addEventListener('resize', sync);
reduced.addEventListener('change', () => {
  cancelAnimationFrame(frame);
  turning = false;
  spin.disabled = reduced.matches;
  sync();
});
spin.disabled = reduced.matches;
spin.addEventListener('click', () => {
  if (turning || reduced.matches) return;
  turning = true;
  const start = performance.now();
  const from = progress();
  function tick(now) {
    const t = Math.min(1, (now - start) / 2200);
    render(from + t * t * (3 - 2*t));
    if (t < 1) frame = requestAnimationFrame(tick);
    else { turning = false; sync(); }
  }
  frame = requestAnimationFrame(tick);
});
movie.addEventListener('loadeddata', () => {
  ready = Number.isFinite(movie.duration) && movie.duration > 0;
  sync();
});
movie.addEventListener('error', () => { ready = false; sync(); });
sync();

const form = document.querySelector('form');
const statusText = document.querySelector('#status');
const submit = form.querySelector('button');
submit.disabled = false;
const today = new Date();
const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
form.elements.date.min = localDate.toISOString().slice(0, 10);
form.addEventListener('input', () => {
  statusText.textContent = '';
  form.elements.name.setCustomValidity('');
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.elements.name.value.trim()) {
    form.elements.name.setCustomValidity('Введите имя для примера.');
    form.reportValidity();
    return;
  }
  const visit = new Date(form.elements.date.value + 'T' + form.elements.time.value);
  if (visit <= new Date()) {
    statusText.textContent = 'Выберите будущее время визита.';
    return;
  }
  const day = visit.toLocaleDateString('ru-RU', {day:'numeric', month:'long'});
  statusText.textContent = 'Пример заявки на ' + day + ' в ' + form.elements.time.value
    + '. Гостей — ' + form.elements.guests.value + '. В демоверсии столик не бронируется.';
});

const filters = document.querySelector('.filters');
const categories = [...document.querySelectorAll('.collection')];
function showCategory(id) {
  for (const group of categories) group.hidden = group.id !== id;
  for (const button of filters.querySelectorAll('button'))
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-controls') === id));
}
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) showCategory(button.getAttribute('aria-controls'));
});
showCategory(categories[0].id);
filters.hidden = false;
for (const item of document.querySelectorAll('.dish')) {
  if (!window.menuPhotos.includes(item.dataset.image)) continue;
  const photo = new Image();
  photo.alt = item.querySelector('h4').textContent;
  photo.loading = 'lazy';
  photo.addEventListener('error', () => photo.remove(), {once:true});
  photo.src = 'assets/menu/' + item.dataset.image + '.jpg';
  item.prepend(photo);
}
