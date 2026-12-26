const studies = {
  mining: 'Symbol shape and colour show the mineral, and symbol area shows the number of workers. Hollow symbols mark mines with no worker count, so missing data is not mistaken for a small workforce.',
  'kgatleng-map': 'Each pie sits on its settlement and grows with the number of applications. Subdivisions make up 82 of the 104, while Mochudi received the widest mix of application types.',
  towers: 'Each dot is one cell, not one tower, and its position is an estimate. The small maps separate the three networks, which overlap along the main roads. An empty area does not mean there is no coverage.',
  pipelines: 'Start with the widest lines, which carry gas and oil across the province, then look at the fine gathering lines around the gas fields in the south-east. The inset shows where the routes meet near Edmonton. For general reference only, not for locating pipelines on the ground.',
  temperatures: 'The chart compares each station with its usual average for the date: Calgary was 7.9 \u00b0C warmer, and Fort McMurray only 0.7 \u00b0C. Colours between stations are estimates and do not account for elevation.',
  notwane: 'The layout groups housing around local streets and keeps a continuous green edge. Follow the road network from the commercial plots to see how it connects the different residential densities.',
  applications: 'The district map groups applications by type. The three aerial views below it trace changes on the ground: compare the shape of the plots and the number of buildings along the same streets.',
  land: 'The study compares slope, drainage and potential hazards before allocating land uses. The maps on the right show how the site changes from an aerial photograph into a set of development constraints.',
  routes: 'A GPS track records positions over time. The route animation pairs a moving map with a video preview so viewers can follow the sequence of a journey rather than just its outline.',
  utilities: 'The drawing brings the plot boundary, buildings and utility observations onto one sheet. A service schedule separates the recorded pipe details from the linework, and inset maps locate the plot.',
  extension: 'The elevation shows the relationship between the existing roofline and the addition. The cutaway view shows how the proposed room connects to the rest of the house.'
};
const dialog = document.querySelector('dialog');
const detail = document.querySelector('#detail');
const originals = new Map();
function openStudy(card) {
  const title = document.createElement('h2');
  title.id = 'study-title';
  title.textContent = card.querySelector('h3').textContent;
  const reading = document.createElement('p');
  reading.textContent = studies[card.id];
  const image = card.querySelector('.project-image').cloneNode(true);
  image.className = '';
  const external = originals.get(card).cloneNode(true);
  detail.replaceChildren(card.querySelector('.project-meta').cloneNode(true), title,
    card.querySelector('p').cloneNode(true), image, reading, external);
  if (card.id === 'extension') {
    external.textContent = 'Existing frontage';
    const proposal = document.createElement('a');
    proposal.href = 'images/pilane-3d2_0000_Pilane-Extension-Projections.png';
    proposal.target = '_blank';
    proposal.rel = 'noopener';
    const drawing = new Image();
    drawing.alt = 'Proposed extension: elevations, plan and cutaway';
    drawing.src = proposal.href;
    proposal.append(drawing, 'Open proposed drawings');
    detail.append(proposal);
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}

document.querySelectorAll('.project').forEach(card => {
  const link = card.querySelector('.project-link');
  const button = document.createElement('button');
  button.className = 'project-link';
  button.textContent = 'View case study \u2197';
  button.setAttribute('aria-label', `View case study: ${card.querySelector('h3').textContent}`);
  button.onclick = () => openStudy(card);
  originals.set(card, link);
  link.replaceWith(button);
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const places = [
  { name: 'Notwane East', center: [-24.74, 25.94], cards: ['notwane'] },
  { name: 'Kgatleng', center: [-24.1, 26.3], cards: ['kgatleng-map', 'applications'] },
  { name: 'Pilane', center: [-24.45, 26.13], cards: ['utilities', 'extension'] }
];

function initMap() {
  const map = L.map('map', { scrollWheelZoom: false, maxZoom: 17 });
  const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  const imagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  });
  const overview = () => map.fitBounds(places.map(place => place.center), {
    padding: [45, 45], animate: !reduced.matches
  });
  overview();
  document.querySelector('#reset-map').onclick = overview;
  streets.addTo(map);
  L.control.layers({ Streets: streets, Satellite: imagery }, {}, { collapsed: false }).addTo(map);

  function select(place, move = true) {
    for (const item of places) {
      item.button.setAttribute('aria-pressed', String(item === place));
      item.marker.getElement().classList.toggle('active', item === place);
    }
    if (move) map.setView(place.center, place.name === 'Kgatleng' ? 9 : 12, { animate: !reduced.matches });
    const panel = document.querySelector('#studies');
    panel.replaceChildren();
    for (const id of place.cards) {
      const card = document.getElementById(id);
      const button = document.createElement('button');
      button.textContent = `${card.querySelector('h3').textContent} \u2197`;
      button.onclick = () => openStudy(card);
      panel.append(button);
    }
  }
  for (const place of places) {
    place.button = document.createElement('button');
    place.button.className = 'filter';
    place.button.textContent = place.name;
    place.button.onclick = () => select(place);
    document.querySelector('#place-buttons').append(place.button);
    place.marker = L.marker(place.center, {
      title: place.name, icon: L.divIcon({ className: 'pin', iconSize: [24, 24] })
    }).addTo(map).bindTooltip(place.name).on('click', () => select(place));
  }
  select(places[0], false);
  new ResizeObserver(() => map.invalidateSize()).observe(map.getContainer());
}

async function initGlobe() {
  // Natural Earth 1:110m country boundaries from world-atlas 2.0.2.
  const world = await (await fetch('atlas/world.json')).json();
  const land = topojson.feature(world, world.objects.land);
  const borders = topojson.mesh(world, world.objects.countries, (a, b) => a !== b);
  const botswana = topojson.feature(world, world.objects.countries).features.find(f => +f.id === 72);
  const canvas = document.querySelector('canvas');
  const locator = document.querySelector('#locator');
  const ctx = canvas.getContext('2d');
  const projection = d3.geoOrthographic().translate([550, 550]).scale(480);
  const path = d3.geoPath(projection, ctx);
  const grid = d3.geoGraticule10();
  const sphere = { type: 'Sphere' };
  const shade = ctx.createRadialGradient(370, 280, 50, 500, 470, 600);
  shade.addColorStop(0, '#ffffff12');
  shade.addColorStop(.65, '#061f1d10');
  shade.addColorStop(1, '#001c1ac0');
  let longitude = 18;
  function paint(shape, fill, stroke, width = 1) {
    ctx.beginPath();
    path(shape);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function draw() {
    ctx.clearRect(0, 0, 1100, 1100);
    projection.rotate([-longitude, 6]);
    ctx.strokeStyle = '#cee8be50';
    ctx.lineWidth = 1;
    for (let i = 0; i < 180; i++) {
      ctx.save();
      ctx.translate(550, 550);
      ctx.rotate(i * Math.PI / 90);
      ctx.beginPath();
      ctx.moveTo(0, 494);
      ctx.lineTo(0, i % 5 ? 502 : 518);
      ctx.stroke();
      ctx.restore();
    }
    paint(sphere, '#123e36');
    paint(land, '#a9c6a0', '#dceac9', 1.5);
    paint(borders, null, '#335b4e', 1.4);
    paint(grid, null, '#e0f3cd4a');
    paint(sphere, shade, '#e0f3cd99', 2);
    paint(botswana, '#ea8650', '#fff4cd', 2);
    locator.hidden = d3.geoDistance([longitude, -6], [24, -22]) >= 1.25;
    if (!locator.hidden) {
      const [x,y] = projection([24, -22]);
      locator.style.left = `${100 * x / canvas.width}%`;
      locator.style.top = `${100 * y / canvas.height}%`;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#fff7d9';
      ctx.fill();
      ctx.strokeStyle = '#143f34';
      ctx.stroke();
    }
  }
  draw();
  document.querySelector('#fallback').hidden = true;
  canvas.hidden = false;
  document.querySelector('.controls').hidden = false;
  const spin = document.querySelector('#spin');
  let timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    spin.textContent = 'Play';
  }
  spin.onclick = () => {
    if (timer) return stop();
    spin.textContent = 'Pause';
    timer = setInterval(() => { longitude += .25; draw(); }, 40);
  };
  locator.onfocus = stop;
  locator.onpointerenter = stop;
  document.querySelector('#home').onclick = () => { stop(); longitude = 18; draw(); };
  document.querySelectorAll('[data-step]').forEach(button => {
    button.onclick = () => { stop(); longitude += Number(button.dataset.step); draw(); };
  });
  let start;
  canvas.onpointerdown = event => {
    stop();
    canvas.setPointerCapture(event.pointerId);
    start = { x: event.clientX, longitude };
  };
  canvas.onpointermove = event => {
    if (!canvas.hasPointerCapture(event.pointerId)) return;
    longitude = start.longitude - (event.clientX - start.x) * 160 / canvas.clientWidth;
    draw();
  };
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(canvas);
}

initGlobe().catch(error => console.warn('Using the static plan instead of the globe.', error));
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  initMap();
}, { rootMargin: '400px' });
observer.observe(document.querySelector('#map'));
