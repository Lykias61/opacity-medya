const viewer = document.querySelector('#viewer');
const media = document.querySelector('#media');
const projects = document.querySelector('#projects');

let currentWork;
let slide = 0;

function changeSlide(delta) {
  const images = currentWork.images;
  slide = (slide + delta + images.length) % images.length;
  const image = media.querySelector('img');
  image.src = images[slide];
  image.alt = currentWork.name + ' kampanya görseli ' + (slide + 1);
  media.querySelector('output').textContent = (slide + 1) + ' / ' + images.length;
}

function showWork(work, index = 0) {
  currentWork = work;
  slide = index;
  media.innerHTML = '<img class="viewer-img"><div class="caption"><strong></strong><button aria-label="Önceki görsel">←</button><output></output><button aria-label="Sonraki görsel">→</button></div>';
  media.querySelector('strong').textContent = work.name;
  media.querySelectorAll('.caption button').forEach((button, index) => {
    button.hidden = work.images.length < 2;
    button.onclick = () => changeSlide(index ? 1 : -1);
  });
  changeSlide(0);
  viewer.showModal();
}

(projects ? works.slice(0, Number(projects.dataset.limit) || works.length) : []).forEach(work => {
  const card = document.createElement('a');
  card.className = 'project';
  card.innerHTML = '<span class="frame"><img loading="lazy" alt=""></span><strong></strong><small></small>';
  card.querySelector('img').src = work.images[0];
  card.querySelector('strong').textContent = work.name;
  const arrow = document.createElement('span');
  arrow.textContent = '↗';
  card.querySelector('strong').append(arrow);
  card.querySelector('small').textContent = work.sector;
  card.href = 'marka.html?marka=' + work.slug;
  projects.append(card);
});
document.querySelectorAll('[data-film]').forEach(button => button.addEventListener('click', () => {
  currentWork = null;
  const player = document.createElement('video');
  player.controls = true;
  player.playsInline = true;
  player.src = button.dataset.film || 'videolar/tanitim-filmi.mp4';
  player.setAttribute('aria-label', button.dataset.filmTitle || 'Opacity Medya tanıtım filmi');
  media.replaceChildren(player);
  viewer.showModal();
  player.play().catch(() => {});
}));
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  media.querySelector('video')?.pause();
  media.replaceChildren();
  currentWork = null;
});
viewer.addEventListener('keydown', event => {
  if (currentWork && ['ArrowLeft','ArrowRight'].includes(event.key)) changeSlide(event.key === 'ArrowLeft' ? -1 : 1);
});

document.querySelectorAll('details').forEach(item => item.addEventListener('toggle', () => requestUpdate()));

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 801px) and (min-height: 590px)');
const opening = document.querySelector('.opening');
const reel = document.querySelector('.reel');
const track = document.querySelector('.reel-track');
const progressBar = document.querySelector('.read-progress');
const clamp = value => Math.max(0, Math.min(1, value));
let frame = 0;
let travel = 0;

function updatePosition() {
  frame = 0;
  updateScenes();
  const pageLength = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.transform = 'scaleX(' + clamp(scrollY / (pageLength || 1)) + ')';
  if (opening && wide.matches && !reduced.matches) {
    const progress = clamp(-opening.getBoundingClientRect().top / (opening.offsetHeight || 1));
    opening.style.setProperty('--drift', progress * 44 + 'px');
    opening.style.setProperty('--zoom', String(1 + progress * .08));
  }
  if (travel) {
    const pinTop = parseFloat(getComputedStyle(reel.firstElementChild).top);
    const distance = Math.min(travel, Math.max(0, pinTop - reel.getBoundingClientRect().top));
    track.style.transform = 'translateX(' + -distance + 'px)';
  }
}
function requestUpdate() {
  if (!frame) frame = requestAnimationFrame(updatePosition);
}
function measure() {
  if (opening && !wide.matches) {
    opening.style.removeProperty('--drift');
    opening.style.removeProperty('--zoom');
  }
  if (reel) {
    const pinned = wide.matches && !reduced.matches;
    reel.classList.toggle('pinned', pinned);
    travel = pinned ? Math.max(0, track.scrollWidth - reel.clientWidth) : 0;
    reel.style.setProperty('--travel', travel + 'px');
    if (!travel) track.style.transform = '';
  }
  requestUpdate();
}
track?.addEventListener('focusin', event => {
  if (!travel || !event.target.matches(':focus-visible')) return;
  const card = event.target.closest('.project');
  if (!card) return;
  const desired = Math.min(travel, card.offsetLeft - track.firstElementChild.offsetLeft);
  const top = scrollY + reel.getBoundingClientRect().top - parseFloat(getComputedStyle(reel.firstElementChild).top);
  scrollTo({top: top + desired, behavior:'instant'});
});
window.addEventListener('resize', measure);
window.addEventListener('scroll', requestUpdate, {passive:true});
reduced.addEventListener('change', measure);
document.fonts.ready.then(measure);
measure();
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('enter');
    observer.unobserve(entry.target);
  }
}, {threshold:.08});
document.querySelectorAll('.mast,.section-head,.offer-card,.client-wall article,.editorial-heading,.journal article,.chapters article,.copy,.collection .project,.contact form').forEach(el => observer.observe(el));

const directory = document.querySelector('#brand-index');
if (directory) {
  const bySuppliedLogo = [...works].sort((a,b) => Number(Boolean(b.logoPreview)) - Number(Boolean(a.logoPreview)));
  for (const work of bySuppliedLogo) {
    const link = document.createElement('a');
    link.href = 'marka.html?marka=' + work.slug;
    link.className = 'brand-tile';
    link.dataset.brand = work.slug;
    link.innerHTML = '<div class="mark-panel"></div><div class="brand-label"><strong></strong><span aria-hidden="true">↗</span></div>';
    const panel = link.querySelector('.mark-panel');
    panel.style.viewTransitionName = 'identity-' + work.slug;
    const label = link.querySelector('.brand-label strong');
    if (work.logo) {
      const logo = new Image();
      logo.className = 'brand-logo';
      logo.src = work.logo;
      if (work.logoPreview) logo.srcset = work.logoPreview;
      logo.alt = '';
      logo.loading = 'lazy';
      panel.append(logo);
      label.textContent = work.name;
      const sector = document.createElement('small');
      sector.textContent = work.sector;
      link.append(sector);
    } else {
      panel.classList.add('brand-type');
      panel.textContent = work.name;
      label.textContent = work.sector;
      label.className = 'sector-label';
    }
    directory.append(link);
  }
}
const gallery = document.querySelector('#brand-gallery');
if (gallery) {
  const slug = new URLSearchParams(location.search).get('marka');
  const work = works.find(item => item.slug === slug);
  gallery.innerHTML = '<a class="linebtn" href="portfolyo.html">← Portfolyo</a>';
  if (work) {
    document.title = work.name + ' — Opacity Medya';
    const heading = document.createElement('header');
    heading.className = 'brand-hero';
    heading.innerHTML = '<div><p class="eyebrow"><b></b>' + work.sector + '</p><h1>' + work.name + '</h1></div>';
    const display = document.createElement('div');
    display.className = 'brand-head-visual';
    const print = new Image();
    print.src = work.images[0] || work.logo;
    print.alt = work.name + (work.images.length ? ' portfolyo çalışması' : ' logosu');
    display.append(print);
    heading.append(display);
    display.style.viewTransitionName = 'identity-' + work.slug;
    gallery.append(heading);
    const profile = document.createElement('aside');
    profile.className = 'brand-profile';
    if (work.instagram) {
      const account = document.createElement('a');
      account.className = 'instagram-link';
      account.href = 'https://www.instagram.com/' + work.instagram + '/';
      account.target = '_blank';
      account.rel = 'noopener noreferrer';
      account.textContent = 'Instagram · @' + work.instagram + ' ↗';
      profile.append(account);
      if (work.profileImage) {
        const preview = document.createElement('img');
        preview.className = 'profile-preview';
        preview.src = work.profileImage;
        preview.alt = work.name + ' Instagram profilinin ekran görüntüsü';
        preview.loading = 'lazy';
        const enlarge = document.createElement('button');
        enlarge.className = 'profile-zoom';
        enlarge.setAttribute('aria-label', work.name + ' Instagram ekran görüntüsünü büyüt');
        enlarge.append(preview);
        enlarge.onclick = () => {
          const full = new Image();
          full.className = 'profile-full';
          full.src = work.profileImage;
          full.alt = preview.alt;
          media.replaceChildren(full);
          viewer.showModal();
        };
        profile.append(enlarge);
      }
    }
    const album = document.createElement('div');
    album.className = 'album';
    for (const [index,path] of work.images.entries()) {
      const button = document.createElement('button');
      const image = new Image();
      image.src = path;
      image.loading = 'lazy';
      image.alt = work.name + ' — ' + (index + 1) + '. görseli büyüt';
      button.append(image);
      button.onclick = () => showWork(work,index);
      album.append(button);
    }
    const spread = document.createElement('div');
    spread.className = 'gallery-spread';
    if (work.images.length) spread.append(album);
    if (work.instagram) spread.append(profile);
    gallery.append(spread);
    if (!work.images.length && !work.profileImage) gallery.insertAdjacentHTML('beforeend','<p class="empty-album">Marka fotoğrafları yakında burada.</p>');
  } else {
    gallery.insertAdjacentHTML('beforeend','<h1>Marka bulunamadı.</h1>');
  }
}
function openService() {
  const detail = document.getElementById(location.hash.slice(1));
  if (detail?.matches('.offer-card')) {
    detail.open = true;
    requestAnimationFrame(() => detail.scrollIntoView({block:'start'}));
  }
}
addEventListener('hashchange', openService);
openService();

const jump = document.querySelector('.to-top');
jump.onclick = () => {
  scrollTo({top:0,behavior:reduced.matches ? 'instant' : 'smooth'});
  document.querySelector('.nav a').focus({preventScroll:true});
};
const wall = document.querySelector('.motion-wall');
const filmTiles = [...document.querySelectorAll('.motion-tile video')];
const visibleFilms = new Set();
let manualPause = null;
function updateFilms() {
  const paused = manualPause ?? reduced.matches;
  const control = wall?.querySelector('.motion-switch');
  if (control) {
    control.textContent = paused ? 'Videoları oynat' : 'Videoları duraklat';
    control.setAttribute('aria-pressed',String(paused));
  }
  filmTiles.forEach(video => {
    if (paused || document.hidden || !visibleFilms.has(video)) {video.pause();return;}
    if (!video.src) video.src = video.dataset.src;
    video.play().catch(() => {});
  });
}
if (wall) {
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleFilms.add(entry.target);
      else visibleFilms.delete(entry.target);
    }
    updateFilms();
  });
  filmTiles.forEach(video => visibility.observe(video));
  wall.querySelector('.motion-switch').onclick = () => {
    manualPause = !(manualPause ?? reduced.matches);
    updateFilms();
  };
  reduced.addEventListener('change',updateFilms);
  document.addEventListener('visibilitychange',updateFilms);
  updateFilms();
}
// The large introductory panel docks into the production film's real grid cell.
const dockSlot = document.querySelector('.page-index .dock-slot');
const dockStage = dockSlot?.closest('.wall-stage');
const dockLine = dockSlot?.querySelector('.dock-script em');
function configureDock() {
  if (!dockSlot) return;
  wall.classList.toggle('film-dock', !reduced.matches);
  requestUpdate();
}
function positionDock(sectionTop) {
  const stage = dockStage.getBoundingClientRect();
  const slot = dockSlot.getBoundingClientRect();
  const header = document.querySelector('#top').offsetHeight;
  const travel = wall.offsetHeight - stage.height;
  const progress = clamp((header - sectionTop) / Math.max(1, travel));
  const ease = progress * progress * (3 - 2 * progress);
  const ratio = slot.width / slot.height;
  const startWidth = Math.min(stage.width * .83, (innerHeight - header) * .74 * ratio);
  const scale = 1 + (1 - ease) * (Math.max(startWidth / slot.width, 1) - 1);
  const startY = Math.max(18, (innerHeight - header - startWidth / ratio) * .48);
  const dx = ((stage.width - startWidth) / 2 - slot.left + stage.left) * (1 - ease);
  const dy = (startY - (slot.top - stage.top)) * (1 - ease);
  const titleBottom = wall.querySelector('h2').getBoundingClientRect().bottom;
  const titleClearance = slot.top + dy - titleBottom;
  const fan = 1 - clamp((progress - .48) / .52);
  wall.style.setProperty('--dock-x', dx + 'px');
  wall.style.setProperty('--dock-y', dy + 'px');
  wall.style.setProperty('--dock-scale', String(scale));
  wall.style.setProperty('--fan', String(fan));
  wall.style.setProperty('--after-dock', String(clamp((header - sectionTop - travel) / innerHeight)));
  wall.style.setProperty('--title-alpha', String(clamp(titleClearance / 18) * clamp((progress - .52) / .33)));
  wall.style.setProperty('--grid-alpha', String(clamp((progress - .55) / .38)));
  wall.style.setProperty('--caption-alpha', String(clamp((progress - .985) / .015)));
  wall.style.setProperty('--script-alpha', String(1 - clamp((progress - .83) / .17)));
  // The typography stays within the blank panel; it clears before the film is revealed.
  const phrase = progress < .32 ? 'Her şey bir fikirle başlar.' : progress < .60 ? 'Kadrajı kurarız.' : 'Fikirden yayına.';
  if (dockLine.textContent !== phrase) dockLine.textContent = phrase;
}
configureDock();
reduced.addEventListener('change', configureDock);
dockStage?.addEventListener('focusin', event => {
  if (reduced.matches || !event.target.matches(':focus-visible')) return;
  const top = scrollY + wall.getBoundingClientRect().top - document.querySelector('#top').offsetHeight;
  const end = top + wall.offsetHeight - dockStage.offsetHeight;
  if (scrollY < end) scrollTo({top:end,behavior:'instant'});
});
const movingSections = document.querySelectorAll('.motion-wall,.studio-feature,.page-iletisim .contact,.quote-layout,.brand-hero,.page-iletisim #sorular,.page-hakkimizda .agency,.model,.page-hizmetler .mast,.page-portfolyo .mast');
function updateScenes() {
  jump.hidden = scrollY < 230;
  if (reduced.matches) return;
  for (const section of movingSections) {
    const rect = section.getBoundingClientRect();
    if (rect.bottom < -40 || rect.top > innerHeight+40) continue;
    const phase = clamp((innerHeight - rect.top) / (innerHeight + rect.height));
    section.style.setProperty('--phase',String(phase));
    if (section === wall && dockSlot) positionDock(rect.top);
  }
}
updateScenes();
document.querySelectorAll('.brand-tile,.album button,.about-end').forEach(el => observer.observe(el));

const arrival = document.querySelector('.studio-loader');
let leaving = false;
if (document.documentElement.classList.contains('studio-arrival')) {
  const after = ms => new Promise(resolve => setTimeout(resolve, ms));
  const coverImage = document.querySelector('.cover-art img');
  const ready = Promise.allSettled([document.fonts.ready, coverImage?.decode(), after(260)]);
  Promise.race([ready,after(1300)]).then(() => {
    if (!leaving) arrival.classList.add('depart');
  });
  arrival.addEventListener('animationend', event => {
    if (event.target === arrival && !leaving) arrival.hidden = true;
  });
}

document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
      event.shiftKey || event.altKey || reduced.matches || link.hasAttribute('download') ||
      (link.target && link.target !== '_self')) return;
  const dest = new URL(link.href);
  if (!['file:', 'http:', 'https:'].includes(dest.protocol) || dest.origin !== location.origin ||
      !/\.html$/.test(dest.pathname) || (dest.pathname === location.pathname && dest.search === location.search)) return;
  event.preventDefault();
  if (leaving) return;
  leaving = true;
  arrival.hidden = false;
  document.documentElement.classList.add('studio-arrival');
  arrival.classList.remove('depart');
  arrival.classList.add('closing');
  setTimeout(() => location.assign(dest.href), 240);
});
addEventListener('pageshow', event => {
  if (!event.persisted) return;
  leaving = false;
  arrival.classList.remove('closing','depart');
  arrival.hidden = true;
});
