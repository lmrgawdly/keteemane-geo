const studies = {
  paper: 'The study combines a literature review, observation, questionnaires and interviews. It looks at challenges young people face, including social exclusion, unemployment and substance abuse, and at the part public space can play. Full title: An Empirical Case Study on Public Spaces and Youth Health and Mental Well-being in Botswana Cities and Major Urban Villages. Vol. 9, No. 2, pages 79 to 108. DOI 10.32891/jps.v9i2.1802.',
  tswana: 'Read it left to right. The pencil sketch sets out the yard, the plan gives each part a place, and the 3D model shows how the low walls lead from the entrance to the verandah.',
  mabalane: 'Match the drawings to the photos: the columned porch on the front elevation is the same one under construction in the large photo.',
  village: 'Compare the two aerial views: the underused university plot becomes a park, and the old prison area gains a market and open-air theatre. The night views show the difference the proposed lighting makes.',
  orapa: 'Read the colours with the contour labels: red and brown mark the plain and the rim, green and yellow the pit floor. The profile on the left shows the same drop as a cross-section, with steps where the mining benches are.',
  population: 'Circle area shows population. Most people live in the hills and along the main roads in the east. In the west, villages are small and far apart along the Trans-Kalahari road. Figures count each village without its outlying localities.',
  mining: 'Symbol shape and colour show the mineral, and symbol area shows the number of workers. Hollow symbols mark mines with no worker count, so missing data is not mistaken for a small workforce.',
  'kgatleng-map': 'Each pie sits on its settlement and grows with the number of applications. Subdivisions make up 82 of the 104, while Mochudi received the widest mix of application types.',
  towers: 'Each dot is one cell, not one tower, and its position is an estimate. The small maps separate the three networks, which overlap along the main roads. An empty area does not mean there is no coverage.',
  pipelines: 'Start with the widest lines, which carry gas and oil across the province, then look at the fine gathering lines around the gas fields in the south-east. The inset shows where the routes meet near Edmonton. For general reference only, not for locating pipelines on the ground.',
  temperatures: 'The chart compares each station with its usual average for the date: Calgary was 7.9 \u00b0C warmer, and Fort McMurray only 0.7 \u00b0C. Colours between stations are estimates and do not account for elevation.',
  notwane: 'Start with the ring road, which ties two groups of neighbourhoods to the business district. The smaller maps separate roads and bus stops from walking routes, so each network can be followed on its own.',
  land: 'The study compares slope, drainage and potential hazards before allocating land uses. The maps on the right show how the site changes from an aerial photograph into a set of development constraints.',
  routes: 'A GPS track records positions over time. The route animation pairs a moving map with a video preview so viewers can follow the sequence of a journey rather than just its outline.',
  utilities: 'The drawing brings the plot boundary, buildings and utility observations onto one sheet. A service schedule separates the recorded pipe details from the linework, and inset maps locate the plot.',
  extension: 'Follow the numbers from the existing house to the finished one. Pink walls on the plan mark the new work, which added 29 square metres.'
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
  { name: 'Gaborone Village', center: [-24.664, 25.933], cards: ['village'] },
  { name: 'Kgatleng', center: [-24.1, 26.3], cards: ['kgatleng-map'] },
  { name: 'Pilane', center: [-24.45, 26.13], cards: ['utilities', 'extension'] },
  { name: 'Mabalane', center: [-24.628, 26.390], cards: ['mabalane'] }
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

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  initMap();
}, { rootMargin: '400px' });
observer.observe(document.querySelector('#map'));
