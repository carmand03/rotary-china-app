// ============================================================
// app.js — Application logic for Rotary in China 1919–1952
// ============================================================

// ── Utilities ────────────────────────────────────────────────
function $(sel, ctx = document) { return ctx.querySelector(sel); }
function $$(sel, ctx = document) { return [...ctx.querySelectorAll(sel)]; }
function svg(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

// ── Stat counter animation ───────────────────────────────────
function animateCounters() {
  $$('[data-target]').forEach(el => {
    const target = +el.dataset.target;
    let current = 0;
    const step = Math.ceil(target / 40);
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = current;
      if (current >= target) clearInterval(timer);
    }, 30);
  });
}

// ── Timeline ─────────────────────────────────────────────────
function buildTimeline() {
  const container = $('#timelineContainer');
  ERAS.forEach((era, i) => {
    const item = document.createElement('div');
    item.className = 'tl-item';
    item.innerHTML = `
      <div class="tl-marker" style="background:${era.color}"></div>
      <div class="tl-body">
        <div class="tl-header" data-idx="${i}">
          <div class="tl-meta">
            <span class="tl-years" style="color:${era.color}">${era.years}</span>
            <span class="tl-context">${era.context}</span>
          </div>
          <h3 class="tl-title">${era.label}</h3>
          <span class="tl-toggle">+</span>
        </div>
        <div class="tl-summary">${era.summary}</div>
        <div class="tl-events" style="display:none">
          <ul class="tl-event-list">
            ${era.events.map(e => `<li><span class="ev-year" style="color:${era.color}">${e.year}</span> ${e.text}</li>`).join('')}
          </ul>
        </div>
      </div>`;
    container.appendChild(item);

    item.querySelector('.tl-header').addEventListener('click', function () {
      const events = item.querySelector('.tl-events');
      const toggle = item.querySelector('.tl-toggle');
      const open = events.style.display !== 'none';
      events.style.display = open ? 'none' : 'block';
      toggle.textContent = open ? '+' : '−';
      item.classList.toggle('open', !open);
    });
  });
}

// ── Map ───────────────────────────────────────────────────────
const mapSVG = $('#chinaMap');
let mapEra = 0;

// Simplified schematic outline of China (rough polygon)
const CHINA_OUTLINE = '200,42 260,30 310,34 342,26 382,34 422,28 462,38 484,50 512,60 534,80 524,102 542,112 562,122 572,142 562,152 582,170 604,192 612,220 600,242 578,252 558,262 550,282 540,292 520,302 510,312 500,322 490,332 476,342 458,352 442,360 420,366 400,360 378,368 358,364 338,358 318,348 298,354 278,358 258,350 238,340 218,330 200,310 185,290 175,268 170,248 164,228 158,208 154,188 158,168 163,148 170,128 178,108 190,88 196,66';

function buildMap() {
  mapSVG.innerHTML = '';

  // Defs / arrow marker
  const defs = svg('defs');
  defs.innerHTML = `<marker id="marr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>`;
  mapSVG.appendChild(defs);

  // Background fill zones (only in era 0 and 1)
  if (mapEra < 2) {
    const zones = [
      { y: 280, h: 120, color: DIST_COLORS['96/57'], label: mapEra === 0 ? 'District 96' : 'District 57', ly: 296 },
      { y: 165, h: 118, color: DIST_COLORS['97/58'], label: mapEra === 0 ? 'District 97' : 'District 58', ly: 226 },
      { y:  42, h: 125, color: DIST_COLORS['98/59'], label: mapEra === 0 ? 'District 98' : 'District 59', ly:  62 },
    ];
    zones.forEach(z => {
      const r = svg('rect', { x: 152, y: z.y, width: 440, height: z.h, fill: z.color, 'fill-opacity': '0.06', rx: 4 });
      mapSVG.appendChild(r);
      // Dividing lines
    });
    [{ y: 280 }, { y: 165 }].forEach(l => {
      const line = svg('line', { x1: 155, y1: l.y, x2: 595, y2: l.y, stroke: '#aaa', 'stroke-width': '0.5', 'stroke-dasharray': '6 4', opacity: '0.5' });
      mapSVG.appendChild(line);
    });
    // District labels
    zones.forEach(z => {
      const t = svg('text');
      t.setAttribute('x', 165); t.setAttribute('y', z.ly);
      t.setAttribute('font-size', '11'); t.setAttribute('fill', z.color);
      t.setAttribute('font-family', "'Source Sans 3', sans-serif");
      t.setAttribute('opacity', '0.8');
      t.textContent = z.label;
      mapSVG.appendChild(t);
    });
  }

  // China outline
  const outline = svg('polygon', { points: CHINA_OUTLINE, fill: 'none', stroke: 'var(--border)', 'stroke-width': '1', opacity: '0.3' });
  mapSVG.appendChild(outline);

  // City dots
  const tooltip = $('#mapTooltip');
  CLUBS.forEach(club => {
    const show = [club.e0, club.e1, club.e2][mapEra];
    if (!show) return;
    const col = DIST_COLORS[club.dist] || '#888';
    const g = svg('g');
    g.style.cursor = 'pointer';

    const r = club.survived && mapEra === 2 ? 7 : 5;
    const c = svg('circle', {
      cx: club.cx, cy: club.cy, r,
      fill: col,
      stroke: club.survived ? '#fff' : col,
      'stroke-width': club.survived ? '2' : '0.5',
      'fill-opacity': '0.85',
    });

    const lbl = svg('text');
    lbl.setAttribute('x', club.cx + 9);
    lbl.setAttribute('y', club.cy + 4);
    lbl.setAttribute('font-size', '9.5');
    lbl.setAttribute('fill', col);
    lbl.setAttribute('font-family', "'Source Sans 3', sans-serif");
    lbl.textContent = club.city;

    g.appendChild(c);
    g.appendChild(lbl);

    g.addEventListener('mousemove', e => {
      const rect = mapSVG.getBoundingClientRect();
      tooltip.style.display = 'block';
      tooltip.innerHTML = `<strong>${club.city}</strong>${club.zh ? ` <span class="tip-zh">${club.zh}</span>` : ''}<br>District: ${club.dist}<br>Founded: ${club.founded}${club.note ? '<br><em>' + club.note + '</em>' : ''}`;
      tooltip.style.left = (e.clientX - rect.left + 14) + 'px';
      tooltip.style.top = (e.clientY - rect.top - 10) + 'px';
    });
    g.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });

    mapSVG.appendChild(g);
  });

  buildMapLegend();
}

function buildMapLegend() {
  const leg = $('#mapLegend');
  leg.innerHTML = '';
  const entries = mapEra < 2
    ? [
        { color: DIST_COLORS['96/57'], label: mapEra === 0 ? 'District 96 — South' : 'District 57 — South' },
        { color: DIST_COLORS['97/58'], label: mapEra === 0 ? 'District 97 — Central' : 'District 58 — Central' },
        { color: DIST_COLORS['98/59'], label: mapEra === 0 ? 'District 98 — North' : 'District 59 — North' },
        { color: DIST_COLORS['HK'],    label: 'Hong Kong' },
        { color: DIST_COLORS['Macau'], label: 'Macau' },
      ]
    : [
        { color: DIST_COLORS['HK'],    label: 'Hong Kong (2 clubs) — survived' },
        { color: DIST_COLORS['Macau'], label: 'Macau — survived' },
        { color: DIST_COLORS['Taiwan'],label: 'Taipei, Taiwan — survived' },
      ];
  entries.forEach(e => {
    const span = document.createElement('span');
    span.className = 'leg-item';
    span.innerHTML = `<span class="leg-dot" style="background:${e.color}"></span>${e.label}`;
    leg.appendChild(span);
  });
}

$$('.era-btn').forEach(btn => {
  btn.addEventListener('click', function () {
    $$('.era-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    mapEra = +this.dataset.era;
    buildMap();
  });
});

// ── Clubs grid ────────────────────────────────────────────────
let clubFilter = 'all';

function buildClubs() {
  // Filters
  const filtersEl = $('#clubsFilters');
  const filterOptions = [
    { val: 'all', label: 'All clubs' },
    { val: 'survived', label: 'Survived to 1952' },
    { val: 'pre1937', label: 'Founded before 1937' },
    { val: '96/57', label: 'District 96/57' },
    { val: '97/58', label: 'District 97/58' },
    { val: '98/59', label: 'District 98/59' },
  ];
  filterOptions.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn' + (opt.val === 'all' ? ' active' : '');
    btn.textContent = opt.label;
    btn.dataset.filter = opt.val;
    btn.addEventListener('click', function () {
      $$('.filter-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      clubFilter = this.dataset.filter;
      renderClubs();
    });
    filtersEl.appendChild(btn);
  });
  renderClubs();
}

function renderClubs() {
  const grid = $('#clubsGrid');
  grid.innerHTML = '';
  const filtered = CLUBS.filter(c => {
    if (clubFilter === 'all') return true;
    if (clubFilter === 'survived') return c.survived;
    if (clubFilter === 'pre1937') return c.founded < 1937;
    return c.dist === clubFilter;
  });
  filtered.forEach(club => {
    const col = DIST_COLORS[club.dist] || '#888';
    const card = document.createElement('div');
    card.className = 'club-card' + (club.survived ? ' survived' : '');
    card.innerHTML = `
      <div class="club-dot" style="background:${col}"></div>
      <div class="club-info">
        <div class="club-name">${club.city}${club.zh ? ` <span class="club-zh">${club.zh}</span>` : ''}</div>
        <div class="club-meta">
          <span class="club-dist" style="color:${col}">D${club.dist}</span>
          <span class="club-year">est. ${club.founded}</span>
        </div>
        ${club.note ? `<div class="club-note">${club.note}</div>` : ''}
        ${club.survived ? '<div class="club-badge">Survived</div>' : ''}
      </div>`;
    grid.appendChild(card);
  });
}

// ── Governors grid ────────────────────────────────────────────
function buildGovernors() {
  const grid = $('#governorsGrid');
  GOVERNORS.forEach(gov => {
    const card = document.createElement('div');
    card.className = 'gov-card';
    const initials = gov.name.replace(/[^A-Z]/g, '').slice(0, 2) || gov.name.slice(0, 2).toUpperCase();
    card.innerHTML = `
      <div class="gov-avatar">${initials}</div>
      <div class="gov-body">
        <div class="gov-name">${gov.name}${gov.zh ? ` <span class="gov-zh">${gov.zh}</span>` : ''}</div>
        <div class="gov-role">${gov.role}</div>
        <div class="gov-meta">
          <span class="gov-tenure">${gov.tenure}</span>
          <span class="gov-district">${gov.district}</span>
          <span class="gov-loc">📍 ${gov.location}</span>
        </div>
        ${gov.note ? `<div class="gov-note">${gov.note}</div>` : ''}
      </div>`;
    grid.appendChild(card);
  });
}

// ── Nav active section tracking ───────────────────────────────
function setupNav() {
  const sections = ['timeline', 'map', 'clubs', 'governors'];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        $$('.nav-link').forEach(l => l.classList.remove('active'));
        const link = $(`.nav-link[data-section="${entry.target.id}"]`);
        if (link) link.classList.add('active');
      }
    });
  }, { threshold: 0.3 });
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

// ── Fade-in on scroll ─────────────────────────────────────────
function setupFadeIn() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  $$('.section').forEach(el => obs.observe(el));
}

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  animateCounters();
  buildTimeline();
  buildMap();
  buildClubs();
  buildGovernors();
  setupNav();
  setupFadeIn();
});
