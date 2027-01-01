{
  const $ = (s) => document.querySelector(s),
    esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const safe = (u) => (/^https?:\/\//i.test(u || '') ? esc(u) : '');
  const DEEP = '#123D2F',
    LIME = '#CDE34F',
    RED = '#C93A20';
  const TYPE = { brewery: 'Brewery', bar: 'Bar', biergarten: 'Beer garden', shop: 'Shop' };
  const STATUS = { open: 'In business', unknown: 'Not confirmed', closed: 'Closed for good' };
  const status = (p) => (p.tc ? 'Closed for now' : STATUS[p.s]);
  const START = {
    Kreuzberg: [13.418, 52.499],
    Mitte: [13.402, 52.523],
    Neukölln: [13.4354, 52.4811],
    Friedrichshain: [13.454, 52.5125],
    'Prenzlauer Berg': [13.42, 52.54],
    Wedding: [13.359, 52.549],
    Moabit: [13.343, 52.527],
    Charlottenburg: [13.305, 52.505],
    Schöneberg: [13.354, 52.485],
    Steglitz: [13.325, 52.457],
    Tegel: [13.285, 52.585],
    Pankow: [13.405, 52.568],
    Spandau: [13.2, 52.535],
    Köpenick: [13.575, 52.446],
    Potsdam: [13.06, 52.398],
    Bernau: [13.588, 52.676],
  };
  const MODES = {
    walk: [
      'Walk',
      'M8.5 3c1.9 0 3 2 3 4.5S10.3 12 8.5 12 5.500 10 5.500 7.500 6.600 3 8.500 3zM6.500 14.500h4v1a2 2 0 0 1-4 0zM16 8c1.900 0 3 2 3 4.500S17.800 17 16 17s-3-2-3-4.500S14.100 8 16 8zM14 19.500h4v1a2 2 0 0 1-4 0z',
    ],
    bike: [
      'Bike',
      'M5.500 12.500a4 4 0 1 0 .01 0zM18.500 12.500a4 4 0 1 0 .01 0zM5.500 16.500l4-7.500h6l3 7.500M9.500 9l3 7.500h-7M12.500 16.500l3-7.500M8 6.500h3M15.500 9l-1-3.500h3',
    ],
    dog: [
      'Dog',
      'M12 12c-2.900 0-5.500 2.900-5.500 5.400 0 1.900 1.400 2.600 2.800 2.600 1.100 0 1.700-.5 2.700-.5s1.600.5 2.700.5c1.400 0 2.800-.7 2.800-2.600 0-2.500-2.600-5.400-5.500-5.400zM3.200 11.500a1.600 2 0 1 0 3.200 0 1.600 2 0 1 0-3.200 0zM7.400 6.700a1.600 2.200 0 1 0 3.200 0 1.600 2.200 0 1 0-3.200 0zM13.400 6.700a1.600 2.200 0 1 0 3.200 0 1.600 2.200 0 1 0-3.200 0zM17.600 11.500a1.600 2 0 1 0 3.200 0 1.600 2 0 1 0-3.200 0z',
    ],
    train: [
      'Train',
      'M7.500 3h9a2.500 2.500 0 0 1 2.500 2.500V15a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5.500A2.500 2.500 0 0 1 7.500 3zM5 11h14M8.500 14.500h.01M15.500 14.500h.01M8 18l-2 3M16 18l2 3',
    ],
  };
  const TABS = {
    tonight: [
      'Tonight',
      'M8 4h8v14a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM16 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2',
    ],
    map: ['Map', 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14'],
    routes: [
      'Routes',
      'M6 21a2 2 0 1 0-.01 0zM18 7a2 2 0 1 0-.01 0zM8 19h7a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h7',
    ],
    passport: ['Passport', 'M6 3h12v18H6zM12 13a3 3 0 1 0-.01 0zM9 17h6'],
  };
  const ico = (d, n = 24, c = 'currentColor') =>
    `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const arrow = '<span aria-hidden="true">← </span>';
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const store = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      return null;
    }
  };

  // ---- data and state
  const PICKED = 'Picked point',
    OLD = { aksam: 'tonight', harita: 'map', rotalar: 'routes', pasaport: 'passport' }; // OLD: links from the first, Turkish version
  let NOTES = {},
    TAPS = {},
    P = [],
    by = Object.create(null),
    map = null,
    ready = false,
    back = null;
  const saved = store('bcbm-ayar') || {};
  // storage keys keep their first names so saved stamps and settings survive
  if (saved.from && !START[saved.from]) saved.from = PICKED;
  const S = {
    tab: 'tonight',
    from: saved.from || 'Kreuzberg',
    xy: saved.xy || START.Kreuzberg,
    on: saved.on || { walk: true, bike: false, dog: false, train: true },
    day: 0,
    i: 0,
    sel: null,
    route: null,
    q: '',
    list: false,
    placing: false,
    f: {
      types: [],
      tonight: false,
      kitchen: false,
      garden: false,
      note: false,
      unknown: true,
      closed: false,
    },
  };
  let stamps = store('bcbm-damga') || {};
  const keep = () => store('bcbm-ayar', { from: S.from, xy: S.xy, on: S.on });

  // ---- time (Berlin). Until 04:00 it still counts as the evening before.
  function berlin() {
    const g = {};
    for (const p of new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date()))
      g[p.type] = p.value;
    let d = Date.UTC(g.year, g.month - 1, g.day),
      m = +g.hour * 60 + +g.minute;
    if (m < 240) {
      d -= 864e5;
      m += 1440;
    }
    return { d, m };
  }
  function dayAt(k) {
    const t = new Date(berlin().d + k * 864e5);
    return { iso: t.toISOString().slice(0, 10), wd: (t.getUTCDay() + 6) % 7, t };
  }
  const longDay = (t, o = { weekday: 'long', day: 'numeric', month: 'long' }) =>
    new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(t);
  const holiday = (iso) => {
    const m = iso.slice(5);
    return m >= '12-24' || m <= '01-03';
  };
  // null: hours unknown, []: closed
  function hours(p, D) {
    if (p.w === 2 && winter(p, D)) return [];
    if (p.x && p.x.some(([a, b]) => D.iso >= a && D.iso <= b)) return [];
    const md = D.iso.slice(5);
    for (const [a, b, h] of p.se || []) if (md >= a && md <= b) return h[D.wd];
    return p.h ? p.h[D.wd] : null;
  }
  const hm = (m) =>
    String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const span = (iv) =>
    iv
      .map(([a, b, plus]) =>
        b == null ? `from ${hm(a)}` : `${hm(a)}-${hm(b)}${plus ? ' or later' : ''}`,
      )
      .join(', ');
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const winter = (p, D) => p.w && (D.iso.slice(5) >= '10-15' || D.iso.slice(5) <= '03-31');
  function evening(p, k) {
    if (p.s !== 'open' || p.nv || p.t === 'shop') return false;
    const D = dayAt(k);
    if (winter(p, D)) return false;
    const iv = hours(p, D);
    if (!iv) return false;
    const t0 = k ? 1020 : Math.max(1020, berlin().m);
    return iv.some(([a, b]) => {
      const end = b ?? 1440,
        start = Math.max(a, t0);
      return a <= Math.max(1260, t0 + 30) && end - start >= 60 && end >= 1170;
    });
  }
  function nowState(p) {
    const iv = hours(p, dayAt(0));
    if (!iv || p.s !== 'open') return '';
    if (p.w === 2 && winter(p, dayAt(0))) return 'Closed for winter';
    const m = berlin().m;
    for (const [a, b] of iv) {
      if (m >= a && m < (b ?? 1380)) return 'Open now';
      if (m < a) return 'Opens ' + hm(a);
    }
    return iv.length ? 'Closed for today' : 'Closed today';
  }

  // ---- distance and getting there
  const dist = (a, b) => Math.hypot((a[1] - b[1]) * 111.3, (a[0] - b[0]) * 67.8);
  const km = (x) =>
    x < 0.1
      ? 'under 100\u00a0m'
      : x < 0.95
        ? Math.round(x * 10) * 100 + '\u00a0m'
        : x.toFixed(1).replace('.0', '') + '\u00a0km';
  function reach(p) {
    const d = dist(p.xy, S.xy),
      o = S.on;
    if (!o.walk && !o.bike && !o.train) return d <= 25;
    if (o.walk && d <= 2) return true;
    if (o.bike && d <= 8) return true;
    return o.train && d <= 30 && p.sk <= (o.bike ? 6 : 1.2);
  }
  function how(p) {
    const d = dist(p.xy, S.xy),
      o = S.on,
      from = S.from === PICKED ? 'your picked point' : 'central ' + S.from;
    if (o.walk && d <= 2) return `${cap(km(d))} from ${from} in a straight line. Walk.`;
    if (o.bike && d <= 8) return `${cap(km(d))} from ${from} in a straight line. Cycle.`;
    return `Get off at ${p.st}, then ${p.sk > 1.2 ? 'cycle' : 'walk'} ${km(p.sk)}.`;
  }
  function hash(s) {
    let h = 7;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return (h % 1000) / 1000;
  }
  function tonight() {
    const D = dayAt(S.day),
      span = S.on.train ? 6 : S.on.bike ? 3 : 1;
    const score = (p) =>
      dist(p.xy, S.xy) / span +
      (p.c === 'site' ? 0 : 0.8) +
      (p.b || p.tp || p.f ? 0 : 1.5) +
      hash(p.id + D.iso) * 1.8 -
      (S.on.dog && !p.dog ? -50 : 0);
    return P.filter((p) => evening(p, S.day) && reach(p))
      .map((p) => [score(p), p])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]);
  }

  // ---- parts
  const ARC = [
    'M21.7 16.3A44 44 0 0 1 78.300 16.300',
    'M83.700 21.700A44 44 0 0 1 83.700 78.300',
    'M78.300 83.700A44 44 0 0 1 21.700 83.700',
    'M16.300 78.300A44 44 0 0 1 16.300 21.700',
  ];
  const edges = (p) => [p.sk <= 1.2, !!p.bk, !!p.dog, p.sk <= 1.2];
  const coaster = (p, n = 76) => {
    const e = edges(p),
      nm = ['foot', 'bike', 'with a dog', 'train'];
    return `<svg role="img" aria-label="Easy to reach by: ${
      e
        .map((x, i) => x && nm[i])
        .filter(Boolean)
        .join(', ') || 'no information'
    }" width="${n}" height="${n}" viewBox="0 0 100 100" fill="none">${ARC.map((d, i) => `<path d="${d}" stroke="${e[i] ? DEEP : '#C6D8CC'}" stroke-width="12"/>`).join('')}<g transform="translate(29 29) scale(1.75)" stroke="${DEEP}" stroke-width="1.7" stroke-linejoin="round"><path d="${TABS.tonight[1]}"/></g></svg>`;
  };
  const glyph = (p, n = 18) => {
    const c = p.s === 'open' ? DEEP : p.s === 'closed' ? '#9B5B4E' : '#5E8071',
      o =
        p.s === 'open'
          ? `fill="${c}"`
          : `fill="none" stroke="${c}" stroke-width="2" ${p.s === 'unknown' ? 'stroke-dasharray="2.500 2"' : ''}`;
    return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 18 18">${p.t === 'shop' ? `<rect x="3.500" y="3.500" width="11" height="11" ${o}/>` : p.t === 'biergarten' ? `<path d="M9 2.500l6.500 12h-13z" ${o}/>` : p.t === 'bar' && p.s === 'open' ? `<circle cx="9" cy="9" r="5" fill="none" stroke="${c}" stroke-width="3.200"/>` : `<circle cx="9" cy="9" r="6" ${o}/>`}</svg>`;
  };
  function line(p) {
    const st = p.s === 'open' ? nowState(p) : status(p);
    return `<li><button data-go="${p.id}">${glyph(p)}<b>${esc(p.n)}</b><span class="r ${st === 'Open now' ? 'ok' : ''}">${st || 'No hours'}</span><small>${esc(p.k)}, ${TYPE[p.t].toLowerCase()}</small></button></li>`;
  }
  const foot = `<div class="foot"><p class="by">A project by Salih. <a href="https://www.instagram.com/beermap.berlin/" rel="me noopener">Instagram: @beermap.berlin</a></p><p>For adults aged 18 and over. Alcohol-free beer counts too, so choose that if you are driving.</p><p>Dogs: in our experience, bars, breweries and beer gardens in Germany let them in. Only the areas where beer is made are off limits.</p><p>Venue details were checked between 27 and 31 December 2026. Address and map data: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>, <a href="https://overturemaps.org">Overture Maps Foundation</a>.</p><p><a href="https://mein.online-impressum.de/beermap-berlin/#impressum">Impressum</a> · <a href="privacy.html">Privacy</a></p></div>`;
  const HSRC = { osm: 'OpenStreetMap', google: 'Google Maps', guide: 'a beer guide' };
  const hourNote = (p) =>
    HSRC[p.c]
      ? `Hours from ${HSRC[p.c]}, not confirmed with the venue.`
      : p.c === 'gun'
        ? 'We read these hours only for the day we checked. Other days may differ.'
        : '';

  const mine = (t, cls = '') =>
    t
      ? `<div class="mine ${cls}"><p class="lab">Salih’s note</p><p class="y">${esc(t)}</p></div>`
      : '';
  // p.dog 1: OpenStreetMap says yes. 2: the general rule for bars, breweries and beer gardens. None: a shop or another exception.
  // Beer names per venue, from data/untappd.json. Names only: no count, style, rating or date.
  function taps(p) {
    const u = TAPS[p.id];
    if (!u) return '';
    const ul = (L) =>
        `<ul>${L.map((x) => `<li><b>${esc(x.b)}</b>${x.by ? ` <span class="muted">by ${esc(x.by)}</span>` : ''}</li>`).join('')}</ul>`,
      A = u.beers,
      cut = A.length > 6 ? 4 : A.length;
    return `<section class="taps" aria-labelledby="taps-h"><h2 id="taps-h">${u.buy ? 'Beers bought here' : 'Beers tried here'}</h2>${ul(A.slice(0, cut))}${cut < A.length ? `<details><summary>Show more</summary>${ul(A.slice(cut))}</details>` : ''}</section>`;
  }
  const tour = (p) => (/\btours?\b/i.test(p.ac || '') ? ' The brewery tour is not for dogs.' : '');
  const dogText = (p, rule = '') =>
    (p.mydog
      ? 'We have been here with a dog.'
      : p.dog === 1
        ? 'Dogs are allowed, according to OpenStreetMap.'
        : p.dog
          ? rule
          : p.nd || 'With a dog, ask first.') + (p.dog ? tour(p) : '');

  // ---- screens
  function vTonight() {
    const D = dayAt(S.day),
      L = tonight(),
      n = L.length,
      p = n ? L[S.i % n] : null,
      rest = L.filter((x) => x !== p).slice(0, 6);
    const names = Object.keys(START);
    if (!names.includes(S.from)) names.unshift(S.from);
    const when =
      S.day === 0
        ? 'tonight'
        : S.day === 1
          ? 'tomorrow evening'
          : 'on ' + longDay(D.t, { weekday: 'long' }) + ' evening';
    return `<div class="dark"><p class="day">${longDay(D.t)}</p><h1>Where should I drink ${when}?</h1>
  <div class="pick"><label for="from">From</label><div class="row"><select id="from">${names.map((x) => `<option ${x === S.from ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><button class="icon" data-do="place" aria-label="Pick the starting point on the map" title="Pick on the map">${ico('M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12zM12 11.500a2.500 2.500 0 1 0-.01 0z')}</button></div>
  <label for="day">When</label><select id="day">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}" ${k === S.day ? 'selected' : ''}>${k === 0 ? 'Tonight' : k === 1 ? 'Tomorrow evening' : longDay(dayAt(k).t)}</option>`).join('')}</select></div>
  <div class="modes" role="group" aria-label="How are you getting there?">${Object.entries(MODES)
    .map(
      ([k, [nm, d]]) =>
        `<button data-mode="${k}" aria-pressed="${S.on[k]}">${ico(d, 30)}<span>${nm}</span></button>`,
    )
    .join('')}</div></div>
  <div class="body">${
    p
      ? `<p class="muted lead">${n > 1 ? `${n} places suit you ${when}` : `This is the only place that suits you ${when}`}</p>
  <article class="card"><div><p class="muted">${esc(p.k)}</p><h2>${esc(p.n)}</h2></div><p class="y">${esc(p.y || `A ${TYPE[p.t].toLowerCase()} near ${p.st}. We have no beer tip for it yet.`)}</p>${mine(p.me)}
  ${p.b || p.tp || p.f ? `<div class="two">${p.b || p.tp ? `<div><p class="lab">${p.b ? 'Try this' : 'On tap'}</p><b>${esc(p.b ? p.b[0] : p.tp)}</b></div>` : ''}${p.f ? `<div><p class="lab">To eat</p><b>${esc(p.f)}</b></div>` : ''}</div>` : ''}
  <div><p class="strong">${esc(how(p))}</p><p class="muted">${cap(span(hours(p, D)))}. ${hourNote(p)}</p></div>
  ${S.on.dog ? `<p>${dogText(p, 'Fine with a dog, in our experience.')}</p>` : ''}
  ${holiday(D.iso) ? '<p class="warn">Hours may change around New Year. Check before you go.</p>' : ''}
  <div class="btns"><button class="btn lite" data-go="${p.id}">Details</button>${n > 1 ? '<button class="btn" data-do="next">Suggest another</button>' : `<button class="btn" data-do="tomap">Show on map</button>`}</div></article>
  ${rest.length ? `<h2>Other options</h2><ul class="list">${rest.map(line).join('')}</ul><button class="btn" data-do="tomap">Show all on map</button>` : ''}`
      : `<h2>No open places found this close ${when}.</h2><p>${S.on.train && S.on.bike ? 'Try another day or starting point.' : 'Turn on train or bike as well to get more options.'}</p>`
  }${foot}</div>`;
  }
  const fold = (t) =>
    String(t)
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  function shown(p) {
    const f = S.f;
    if (p.s === 'closed' && !f.closed) return false;
    if (p.s === 'unknown' && !f.unknown) return false;
    if (f.types.length && !f.types.includes(p.t)) return false;
    if (f.tonight && !evening(p, S.day)) return false;
    if ((f.kitchen && !p.kt) || (f.garden && !(p.bg || p.t === 'biergarten')) || (f.note && !p.me))
      return false;
    if (S.q) {
      if (
        !fold([p.n, p.fn, p.k, p.st, (p.b || []).join(' '), p.f].join(' ')).includes(
          fold(S.q.trim()),
        )
      )
        return false;
    }
    return true;
  }
  const chips = () =>
    `<div class="chips" role="group" aria-label="Filters">${[
      [
        'tonight',
        S.day
          ? 'Open ' + longDay(dayAt(S.day).t, { weekday: 'long' }) + ' evening'
          : 'Open tonight',
      ],
      ['note', 'Salih’s notes'],
      ['t:brewery', 'Breweries'],
      ['t:bar', 'Bars'],
      ['t:biergarten', 'Beer gardens'],
      ['t:shop', 'Shops'],
      ['kitchen', 'Serves food'],
      ['garden', 'Has a garden'],
      ['unknown', 'Not confirmed'],
      ['closed', 'Closed'],
    ]
      .map(
        ([k, n]) =>
          `<button data-f="${k}" aria-pressed="${k[1] === ':' ? S.f.types.includes(k.slice(2)) : S.f[k]}">${n}</button>`,
      )
      .join('')}</div>`;
  const found = () =>
    P.filter(shown).sort(
      (a, b) => (a.s !== 'open') - (b.s !== 'open') || dist(a.xy, S.xy) - dist(b.xy, S.xy),
    );
  const countText = (L) =>
    `${L.length} ${L.length === 1 ? 'place' : 'places'}, nearest to ${S.from === PICKED ? 'your picked point' : S.from} first.${L.some((p) => p.s === 'unknown') ? ' Places we could not confirm as open come last.' : ''}`;
  const rows = (L) =>
    L.length
      ? `<ul class="list">${L.map(line).join('')}</ul>`
      : '<p>No places match these filters. Turn one off or change the search.</p>';
  const key = `<div class="key"><span>${glyph({ s: 'open', t: 'brewery' })}Brewery</span><span>${glyph({ s: 'open', t: 'bar' })}Bar</span><span>${glyph({ s: 'open', t: 'biergarten' })}Beer garden</span><span>${glyph({ s: 'open', t: 'shop' })}Shop</span><span>${glyph({ s: 'unknown', t: 'bar' })}Not confirmed</span></div>`;
  const vList = () => {
    const L = found();
    return `<div class="body"><h1 class="vh">Map and list</h1><label><span class="lab">Search by name, district, station or beer</span><input type="search" id="q" value="${esc(S.q)}" placeholder="For example Wedding or Kölsch"></label>${chips()}${key}<p class="muted" id="count" role="status">${esc(countText(L))}</p><div id="results">${rows(L)}</div>${foot}</div>`;
  };

  function week(r) {
    return Array.from({ length: 7 }, (_, k) => {
      const D = dayAt(k),
        h = r.stops.map((i) => hours(by[i], D)),
        open = h.filter((x) => x && x.length).length,
        q = h.filter((x) => x === null).length;
      return { D, open, q, full: open + q === r.stops.length && open > 0 };
    });
  }
  const weekHTML = (r) =>
    `<div class="week" role="img" aria-label="Stops open over the next 7 days: ${week(r)
      .map((w) => DAYS[w.D.wd] + ' ' + w.open + ' of ' + r.stops.length)
      .join(', ')}">${week(r)
      .map(
        (w) =>
          `<span class="${w.full ? 'full' : ''}">${DAYS[w.D.wd]}<b>${w.open}/${r.stops.length}</b></span>`,
      )
      .join('')}</div>`;
  const len = (r) => {
    let a = r.xy,
      s = 0;
    for (const i of r.stops) {
      s += dist(a, by[i].xy);
      a = by[i].xy;
    }
    return s;
  };
  const done = (r) => r.stops.filter((i) => stamps[i]).length;
  const vRoutes = () =>
    `<div class="body"><h1>Ten routes</h1><p>Get off at a station and visit the stops in order. On lime days, every stop with known hours is open.</p>${ROUTES.map((r) => `<article class="route"><div class="top"><h2><button data-route="${r.id}">${esc(r.n)}</button></h2>${ico(MODES[r.go][1], 28, LIME)}<p>From ${esc(r.from)}, ${r.stops.length} stops, ${km(len(r))} in a straight line</p></div><div class="bot"><p>${esc(r.y)}</p>${weekHTML(r)}${done(r) ? `<p class="strong">${done(r)} of ${r.stops.length} stamps</p>` : ''}</div></article>`).join('')}${(NOTES.trips || []).map((t) => `<article class="card trip"><div><p class="lab">Trip idea</p><h2>${esc(t.title)}</h2></div><p class="muted">${esc(t.sub)}</p>${t.text.map((x) => `<p>${esc(x)}</p>`).join('')}</article>`).join('')}${foot}</div>`;
  function vRoute(r) {
    const w = week(r),
      q = r.stops.filter((i) => hours(by[i], dayAt(0)) === null);
    return `<div class="dark"><button class="back" data-do="routes">${arrow}All routes</button><h1>${esc(r.n)}</h1><p>${esc(r.y)}</p></div><div class="body">
  <div class="stack"><p class="lab">Stops open at some point on each of the next 7 days</p>${weekHTML(r)}${w.some((x) => holiday(x.D.iso)) ? '<p class="warn">Hours may change around New Year.</p>' : ''}${q.length ? `<p>Hours unknown: ${q.map((i) => esc(by[i].n)).join(', ')}.</p>` : ''}</div>
  <div class="card"><ol class="stops"><li><i class="start">${ico(MODES.train[1], 20, DEEP)}</i><div><b>${esc(r.from)}</b><p class="muted">${r.line ? esc(r.line) : 'Starting station'}</p></div></li>${r.stops
    .map((id, k) => {
      const p = by[id],
        a = k ? by[r.stops[k - 1]].xy : r.xy,
        iv = hours(p, dayAt(0));
      return `<li><i>${stamps[id] ? '<span role="img" aria-label="Stamped">✓</span>' : k + 1}</i><div><button data-go="${id}">${esc(p.n)}</button><p class="muted">${cap(km(dist(a, p.xy)))} from ${k ? 'the previous stop' : 'the station'}. Today: ${iv === null ? 'hours unknown' : iv.length ? span(iv) : 'closed'}.</p>${p.b ? `<p>Try this: ${esc(p.b[0])}</p>` : ''}</div></li>`;
    })
    .join('')}</ol></div>
  <p><b>Tip:</b> ${esc(r.tip)}</p>
  ${r.go === 'train' ? '<p>This map has no train times, and many lines have construction work in 2027. Check your train there and the last one back with <a href="https://www.vbb.de/">VBB</a>.</p>' : ''}
  <button class="btn only-m" data-do="tomap">Show the route on the map</button><p class="muted">Distances are straight lines, so the actual way is longer.</p>${foot}</div>`;
  }
  function cols() {
    const ids = Object.keys(stamps).filter((i) => by[i]),
      L = ids.map((i) => by[i]);
    return [
      ['Five different districts', Math.min(5, new Set(L.map((p) => p.k)).size), 5],
      ['All four kinds: brewery, bar, garden, shop', new Set(L.map((p) => p.t)).size, 4],
      ['Three places in Brandenburg', Math.min(3, L.filter((p) => p.bb).length), 3],
      ...ROUTES.map((r) => [r.n, done(r), r.stops.length]),
    ].sort((a, b) => b[1] / b[2] - a[1] / a[2]);
  }
  const fullDay = (t) => longDay(t, { day: 'numeric', month: 'long', year: 'numeric' }),
    stampDay = (d) => {
      const t = new Date(d);
      return isNaN(t) ? d : fullDay(t);
    };
  const short = (n) => (n.length > 16 ? n.slice(0, 15).trim() + '.' : n);
  const stampSVG = (p, d) => {
    const r = (hash(p.id) * 24 - 12).toFixed(1);
    return `<svg aria-hidden="true" viewBox="0 0 100 100" fill="none"><g transform="rotate(${r} 50 50)"><circle cx="50" cy="50" r="46" stroke="${RED}" stroke-width="4"/><circle cx="50" cy="50" r="39" stroke="${RED}" stroke-width="1.500"/><g transform="translate(35 15) scale(1.250)" stroke="${RED}" stroke-width="1.900" stroke-linejoin="round"><path d="${TABS.tonight[1]}"/></g><text x="50" y="58" text-anchor="middle" font-size="${p.n.length > 11 ? 9 : 12}" font-weight="700" fill="${RED}" font-family="Barlow Condensed,Arial Narrow,sans-serif">${esc(short(p.n))}</text><text x="50" y="72" text-anchor="middle" font-size="9.500" font-weight="600" fill="${RED}" font-family="Barlow,Arial,sans-serif">${esc(d.split('-').reverse().join('.'))}</text></g></svg>`;
  };
  function vPass() {
    const ids = Object.keys(stamps)
      .filter((i) => by[i])
      .sort((a, b) => (stamps[b] < stamps[a] ? -1 : 1));
    return `<div class="dark"><h1>Stamp passport</h1><p>Collect places, not beers. Each place gives one stamp, and an alcohol-free beer or just dropping in counts too.</p></div><div class="body">
  ${
    ids.length
      ? `<p class="strong">${ids.length} ${ids.length === 1 ? 'stamp' : 'stamps'}</p><div class="pass">${ids.map((i) => `<button data-go="${i}" aria-label="${esc(by[i].n)}, stamped on ${esc(stampDay(stamps[i]))}">${stampSVG(by[i], stamps[i])}</button>`).join('')}</div>`
      : `<div class="card"><h2>Your passport is empty</h2><p>Open a place you have been to and press “I’ve been here”.</p><button class="btn" data-do="routes">Start with a route</button></div>`
  }
  <h2>Collections</h2>${cols()
    .map(
      ([n, a, b]) =>
        `<div class="col"><div><span>${esc(n)}</span><span>${a === b ? 'Complete' : a + ' of ' + b}</span></div><div class="dots" aria-hidden="true">${Array.from({ length: b }, (_, i) => `<i class="${i < a ? 'on' : ''}"></i>`).join('')}</div></div>`,
    )
    .join('')}
  <p class="muted">Stamps are stored only in this browser and are not sent anywhere.</p>${foot}</div>`;
  }
  function vSheet(p) {
    const T = dayAt(0),
      D = Array.from({ length: 7 }, (_, k) => dayAt(k)),
      any = p.h || p.se,
      row = (a, b) => (b ? `<div><dt>${a}</dt><dd>${b}</dd></div>` : '');
    const big = (a, b) => `<b>${esc(a)}</b>${b ? `<p class="muted">${esc(b)}</p>` : ''}`;
    const R = ROUTES.filter((r) => r.stops.includes(p.id)),
      shut = p.x && p.x.find(([a, b]) => T.iso >= a && T.iso <= b);
    const link = (u, t) => (safe(u) ? `<a href="${safe(u)}">${esc(t)}</a>` : '');
    const src = [
      ...(p.src || []).map((s) =>
        /^https?:/i.test(s)
          ? link(s.split(' ')[0], new URL(s.split(' ')[0]).hostname.replace('www.', ''))
          : s === 'site'
            ? 'the venue’s website'
            : s === 'map2026'
              ? 'description on the 2026 map'
              : esc(s),
      ),
      p.ss ? link(p.ss, new URL(p.ss).hostname.replace('www.', '')) : '',
    ].filter(Boolean);
    return `<div class="sheet"><button class="back" data-do="close">${arrow}Back</button>
  <div class="head"><div><span class="tag ${p.s}">${status(p)}</span><h1>${esc(p.n)}</h1><p class="muted">${esc(p.a || p.k)}<br>${TYPE[p.t]}${p.s === 'open' && any ? ', ' + nowState(p).toLowerCase() : ''}</p></div>${coaster(p)}</div>
  ${p.s === 'unknown' ? `<p class="warn">We could not confirm that this place is open. ${esc(p.sn || '')} Call before you go.</p>` : p.s === 'closed' ? `<p class="warn">${esc(p.sn || 'It is reported as closed.')}</p>` : ''}
  ${shut ? `<p class="warn">Closed up to and including ${fullDay(new Date(shut[1]))}.</p>` : winter(p, T) && p.s === 'open' ? `<p class="warn">${p.w === 2 ? 'It is closed for the winter. Ask when it reopens before you go.' : 'This is a beer garden. It may be closed in winter, so ask before you go.'}</p>` : ''}
  ${p.y ? `<p class="y">${esc(p.y)}</p>` : ''}${mine(p.me)}
  ${p.s !== 'closed' ? `<div class="btns"><a class="btn red" href="https://www.google.com/maps/dir/?api=1&destination=${p.xy[1]},${p.xy[0]}">Get directions</a><button class="btn lite" data-stamp="${p.id}">${stamps[p.id] ? 'Remove stamp' : 'I’ve been here'}</button></div>` : ''}
  ${stamps[p.id] ? `<div class="mark">${stampSVG(p, stamps[p.id])}</div>` : ''}
  ${taps(p)}
  <dl class="rows">${row(p.b ? 'Try this' : 'On tap', p.b ? big(p.b[0], p.b.slice(1).join(', ') + (p.tp ? (p.b[1] ? '. ' : '') + p.tp : '')) : p.tp ? big(p.tp) : '')}
  ${row('To eat', p.f ? big(p.f) : p.kt ? 'Serves food. We have no dish to point out.' : '')}${row('To do', p.ac ? big(p.ac) : '')}
  ${
    p.s === 'closed'
      ? ''
      : row(
          'Hours',
          any
            ? `<ul class="hrs">${D.map((d, k) => {
                const iv = hours(p, d);
                return `<li class="${k ? '' : 'now'}"><span>${DAYS[d.wd]}</span><span>${iv === null ? 'unknown' : iv.length ? span(iv) : 'closed'}</span></li>`;
              }).join(
                '',
              )}</ul><p class="muted">${esc(p.ht || '')} ${hourNote(p) || (p.c === 'site' ? 'From the venue’s website.' : '')}${holiday(T.iso) ? ' May change around New Year.' : ''}</p>`
            : esc(p.ht || 'We found no current hours. Ask before you go.'),
        )
  }
  ${row('Getting there', big(`${p.st}, ${p.sk < 0.05 ? 'right next to it' : km(p.sk)}`, `${p.bk ? 'Bike parking nearby. ' : ''}${dogText(p)}`))}
  ${p.no ? row('Note', esc(p.no)) : ''}
  ${row('Routes', R.map((r) => `<a href="#route-${r.id}">${esc(r.n)}</a>`).join('<br>'))}
  ${row('Links', [link(p.web, 'Website'), link(p.u, 'Untappd page'), p.ph ? `<a href="tel:${esc(p.ph)}">${esc(p.ph)}</a>` : ''].filter(Boolean).join('<br>'))}
  ${row('Checked', `${p.cd ? fullDay(new Date(p.cd)) + '.' : ''}${p.s === 'open' && p.sn ? ' ' + esc(p.sn) : ''}${src.length ? `<br><span class="muted">${src.length > 1 ? 'Sources' : 'Source'}: ${src.join(', ')}</span>` : ''}`)}</dl></div>`;
  }

  // ---- drawing
  function draw(top = true) {
    document.body.className = (S.tab === 'map' ? 'v-map' : '') + (S.list ? ' as-list' : '');
    $('#tabs').innerHTML = Object.entries(TABS)
      .map(
        ([k, [n, d]]) =>
          `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${ico(d)}<span>${n}</span></button>`,
      )
      .join('');
    const el = $('#panel'),
      y = el.scrollTop;
    el.innerHTML =
      S.tab === 'tonight'
        ? vTonight()
        : S.tab === 'map'
          ? (S.list
              ? '<div class="body only-m tight"><button class="btn" data-do="list">Back to the map</button></div>'
              : '') + vList()
          : S.tab === 'routes'
            ? S.route
              ? vRoute(S.route)
              : vRoutes()
            : vPass();
    el.scrollTop = top ? 0 : y;
    $('#tools').innerHTML =
      S.tab === 'map'
        ? `<div class="srch row"><input type="search" id="q2" aria-label="Search places" value="${esc(S.q)}" placeholder="Search place, district or beer"><button class="icon" data-do="list" aria-label="${S.list ? 'Map' : 'List'}">${ico('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01')}</button></div><div class="srch">${chips()}</div>`
        : '';
    sheet();
    paint();
  }
  function sheet() {
    const el = $('#sheet'),
      p = S.sel && by[S.sel];
    el.hidden = !p;
    $('#panel').inert = !!p; // the sheet covers the panel, so keep focus out of what is behind it
    if (p) {
      el.setAttribute('aria-label', p.n);
      el.innerHTML = vSheet(p);
      el.scrollTop = 0;
    }
  }
  function setHash(h) {
    if (location.hash !== '#' + h) {
      own = h;
      location.hash = h;
    }
  }
  let own = null;
  function open(id, fly = true) {
    if (!S.sel) back = document.activeElement?.dataset?.go || null;
    S.sel = id;
    sheet();
    $('#sheet').focus({ preventScroll: true });
    paint();
    setHash(id);
    if (fly) focusMap([by[id].xy], 15);
  }
  function close() {
    S.sel = null;
    sheet();
    paint();
    setHash(S.route ? 'route-' + S.route.id : S.tab);
    if (back) document.querySelector(`[data-go="${back}"]`)?.focus({ preventScroll: true });
  }
  function stopPlacing() {
    S.placing = false;
    $('#maphint').hidden = true;
  }
  function go(tab) {
    stopPlacing();
    S.tab = tab;
    S.sel = null;
    S.list = false;
    if (tab !== 'routes' && tab !== 'map') S.route = null;
    setHash(tab);
    draw();
    view();
  }
  function route(r) {
    stopPlacing();
    S.tab = 'routes';
    S.route = r;
    S.sel = null;
    setHash('route-' + r.id);
    draw();
    view();
  }
  function fromHash() {
    let h = location.hash.slice(1);
    try {
      h = decodeURIComponent(h);
    } catch {}
    if (h === own) {
      own = null;
      return;
    }
    own = null;
    h = Object.hasOwn(OLD, h) ? OLD[h] : h.replace(/^rota-/, 'route-');
    stopPlacing();
    const r = h.startsWith('route-') && ROUTES.find((x) => 'route-' + x.id === h);
    if (r) {
      S.tab = 'routes';
      S.route = r;
      S.sel = null;
    } else if (by[h]) {
      S.sel = h;
    } else {
      S.tab = Object.hasOwn(TABS, h) ? h : 'tonight';
      S.sel = null;
      S.route = null;
    }
    draw();
    view();
    if (S.sel) focusMap([by[S.sel].xy], 15);
  }
  function view() {
    if (S.route) focusMap([S.route.xy, ...S.route.stops.map((i) => by[i].xy)], 15);
    else if (S.tab === 'tonight') {
      const L = tonight();
      if (L.length) focusMap([S.xy, L[S.i % L.length].xy], 14);
    }
  }
  function focusMap(pts, max) {
    if (!map) return;
    const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
    pts.forEach((p) => b.extend(p));
    const c = map.getContainer(),
      m = innerWidth < 700 && S.sel;
    map.fitBounds(b, {
      padding: {
        top: innerWidth < 700 ? 120 : 70,
        left: 50,
        right: 50,
        bottom: m ? Math.min(c.clientHeight * 0.62, c.clientHeight - 180) : 60,
      },
      maxZoom: max,
      duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 700,
    });
  }

  // ---- map
  const fc = (f) => ({ type: 'FeatureCollection', features: f });
  function icon(kind, s) {
    const n = s === 'sel' ? 68 : s === 'pick' ? 56 : 44,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      m = n / 2,
      r = m - 6;
    const path = (k) => {
      x.beginPath();
      if (kind === 'shop') x.rect(m - k * 0.82, m - k * 0.82, k * 1.64, k * 1.64);
      else if (kind === 'biergarten') {
        x.moveTo(m, m - k);
        x.lineTo(m + k, m + k * 0.8);
        x.lineTo(m - k, m + k * 0.8);
        x.closePath();
      } else x.arc(m, m, k, 0, 7);
    };
    x.lineJoin = 'round';
    if (s === 'unknown' || s === 'closed') {
      path(r - 5);
      x.fillStyle = '#FFFFFFD9';
      x.fill();
      x.setLineDash(s === 'closed' ? [] : [6, 4]);
      x.lineWidth = 4;
      x.strokeStyle = s === 'closed' ? '#9B5B4E' : '#5E8071';
      x.stroke();
    } else {
      path(r + 1);
      x.fillStyle = '#fff';
      x.fill();
      x.lineWidth = 4;
      x.strokeStyle = '#fff';
      x.stroke();
      path(r - 2);
      x.fillStyle = s === 'sel' ? RED : DEEP;
      x.fill();
      if (s === 'pick' || s === 'sel') {
        path(r - 3);
        x.lineWidth = 6;
        x.strokeStyle = LIME;
        x.stroke();
      }
      if (kind === 'bar') {
        x.beginPath();
        x.arc(m, m, r * 0.36, 0, 7);
        x.fillStyle = s === 'sel' ? '#fff' : LIME;
        x.fill();
      }
    }
    return x.getImageData(0, 0, n, n);
  }
  function stopIcon(t, start) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.beginPath();
    x.arc(32, 32, 28, 0, 7);
    x.fillStyle = start ? LIME : RED;
    x.fill();
    x.lineWidth = 5;
    x.strokeStyle = '#fff';
    x.stroke();
    x.fillStyle = start ? DEEP : '#fff';
    x.font = '600 32px Barlow,Arial';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, 32, 34);
    return x.getImageData(0, 0, 64, 64);
  }
  function paint() {
    if (!ready) return;
    const T = S.tab === 'tonight' ? tonight() : null,
      pick = T && T[S.i % T.length],
      r = S.tab === 'routes' ? S.route : null;
    const vis = P.filter(
      (p) =>
        p.id === S.sel ||
        (r
          ? false
          : S.tab === 'tonight'
            ? T.includes(p)
            : S.tab === 'map'
              ? shown(p)
              : S.tab === 'passport'
                ? p.s === 'open' || stamps[p.id]
                : ROUTES.some((q) => q.stops.includes(p.id))),
    );
    map.getSource('v').setData(
      fc(
        vis.map((p) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: p.xy },
          properties: {
            id: p.id,
            n: p.n,
            s: p.s,
            i:
              p.t +
              '-' +
              (p.id === S.sel
                ? 'sel'
                : p === pick || (S.tab === 'passport' && stamps[p.id])
                  ? 'pick'
                  : p.s),
            o: p.id === S.sel ? 0 : p === pick ? 1 : p.s === 'open' ? (p.b || p.tp ? 2 : 3) : 4,
          },
        })),
      ),
    );
    map.getSource('r').setData(
      fc(
        r
          ? [
              {
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: [r.xy, ...r.stops.map((i) => by[i].xy)],
                },
              },
            ]
          : [],
      ),
    );
    map.getSource('rs').setData(
      fc([
        ...(r
          ? [
              {
                type: 'Feature',
                properties: { i: 'stop0', n: r.from },
                geometry: { type: 'Point', coordinates: r.xy },
              },
              ...r.stops.map((id, k) => ({
                type: 'Feature',
                properties: { i: 'stop' + (k + 1), id, n: by[id].n },
                geometry: { type: 'Point', coordinates: by[id].xy },
              })),
            ]
          : []),
        ...(S.tab === 'tonight'
          ? [
              {
                type: 'Feature',
                properties: { i: 'home', n: 'Start' },
                geometry: { type: 'Point', coordinates: S.xy },
              },
            ]
          : []),
      ]),
    );
  }
  function startMap() {
    const F = 'Barlow Medium,Barlow,Arial',
      B = 'Barlow SemiBold,Barlow,Arial',
      src = () => ({ type: 'geojson', data: fc([]), tolerance: 0.3 });
    const k = (...a) =>
        a.length > 1 ? ['in', ['get', 'k'], ['literal', a]] : ['==', ['get', 'k'], a[0]],
      z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
    const fill = (id, s, f, c, x = {}) => ({
        id,
        type: 'fill',
        source: s,
        filter: f,
        paint: { 'fill-color': c },
        ...x,
      }),
      ln = (id, s, f, c, w, x = {}) => ({
        id,
        type: 'line',
        source: s,
        filter: f,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c, 'line-width': w },
        ...x,
      });
    const lab = (id, s, f, size, c, x = {}, l = {}) => ({
      id,
      type: 'symbol',
      source: s,
      filter: f,
      layout: {
        'text-field': ['get', 'n'],
        'text-font': [F],
        'text-size': size,
        'text-max-width': 8,
        ...l,
      },
      paint: { 'text-color': c, 'text-halo-color': '#fff', 'text-halo-width': 1.4 },
      ...x,
    });
    map = new maplibregl.Map({
      container: 'map',
      center: [13.4, 52.512],
      zoom: 11,
      minZoom: 6.5,
      maxZoom: 18,
      maxBounds: [
        [10.2, 50.9],
        [15.9, 54.1],
      ],
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
      locale: {
        'NavigationControl.ZoomIn': 'Zoom in',
        'NavigationControl.ZoomOut': 'Zoom out',
        'AttributionControl.ToggleAttribution': 'Sources',
        'Map.Title': 'Map',
      },
      style: {
        version: 8,
        sources: { b: src(), c: src(), v: src(), r: src(), rs: src() },
        layers: [
          { id: 'bg', type: 'background', paint: { 'background-color': '#DCE6DF' } },
          fill('land', 'b', k('land'), '#F5F8F4'),
          fill('forest', 'b', k('forest'), '#DAE7D8'),
          fill('berlin', 'b', k('berlin'), '#FFFFFF', {
            maxzoom: 10.5,
            paint: { 'fill-color': '#fff', 'fill-opacity': 0.65 },
          }),
          fill('cforest', 'c', k('forest'), '#D3E4D0', { minzoom: 10 }),
          fill('park', 'c', k('park'), '#DDEBD6', { minzoom: 10 }),
          fill('water', 'b', k('water'), '#AFD0D8'),
          fill('cwater', 'c', k('water'), '#AFD0D8', { minzoom: 10 }),
          ln('mw', 'b', k('mw'), '#D6DDD6', z(7, 1, 11, 2.5), { maxzoom: 11 }),
          ln('r3', 'c', k('r3'), '#E3E8E2', z(13, 0.6, 15, 3, 18, 16), { minzoom: 13 }),
          ln('r2', 'c', k('r2'), '#DDE3DC', z(11.5, 0.6, 14, 3, 18, 18), { minzoom: 11.5 }),
          ln('r1', 'c', k('r1'), '#D3DBD3', z(10, 0.7, 14, 4.5, 18, 22), { minzoom: 10 }),
          ln('r0', 'c', k('r0'), '#C7D1C8', z(10, 1.2, 14, 4, 18, 16), { minzoom: 10 }),
          ln('rail', 'b', k('rail'), '#7FA193', z(7, 0.8, 11, 1.5), { maxzoom: 11 }),
          ln('crail', 'c', k('rail', 'sbahn'), '#7FA193', z(11, 1.2, 15, 2.5), { minzoom: 11 }),
          ln('ubahn', 'c', k('ubahn'), '#A9BFE0', z(11, 1, 15, 2.5), {
            minzoom: 11.5,
            paint: {
              'line-color': '#A3B8D8',
              'line-width': z(11, 1, 15, 2.5),
              'line-dasharray': [2, 1.5],
            },
          }),
          ln('border', 'b', k('berlin'), '#B08F8A', 1.5, {
            paint: { 'line-color': '#B08F8A', 'line-width': 1.5, 'line-dasharray': [4, 2] },
          }),
          lab(
            'streets',
            'c',
            k('r1', 'r2', 'r3'),
            z(13, 11, 17, 14),
            '#66776D',
            { minzoom: 14 },
            { 'symbol-placement': 'line', 'text-max-angle': 30 },
          ),
          lab(
            'towns',
            'b',
            k('town'),
            z(7, 12, 11, 16),
            '#4B6257',
            { minzoom: 7.5 },
            { 'symbol-sort-key': ['-', 0, ['get', 'p']] },
          ),
          {
            ...lab('bl', 'b', k('berlin'), 20, '#0C2A20', { maxzoom: 9.5 }),
            layout: { 'text-field': 'Berlin', 'text-font': [B], 'text-size': 20 },
          },
          lab(
            'hoods',
            'c',
            k('hood'),
            z(10, 12, 14, 17),
            '#5B7266',
            { minzoom: 10.5, maxzoom: 15 },
            { 'symbol-sort-key': ['-', 0, ['get', 'p']] },
          ),
          {
            id: 'std',
            type: 'circle',
            source: 'c',
            minzoom: 12.5,
            filter: k('st'),
            paint: {
              'circle-radius': z(12, 2, 16, 5),
              'circle-color': '#fff',
              'circle-stroke-color': '#4F6F93',
              'circle-stroke-width': 1.6,
            },
          },
          lab(
            'stl',
            'c',
            k('st'),
            z(12, 11, 16, 14),
            '#3F5C7D',
            { minzoom: 13.2 },
            { 'text-anchor': 'top', 'text-offset': [0, 0.5], 'text-optional': true },
          ),
          ln('route', 'r', ['==', ['geometry-type'], 'LineString'], RED, 4, {
            paint: { 'line-color': RED, 'line-width': 4, 'line-dasharray': [0.1, 1.8] },
          }),
          {
            id: 'venues',
            type: 'symbol',
            source: 'v',
            layout: {
              'icon-image': ['get', 'i'],
              'icon-size': z(8, 0.32, 11, 0.42, 14, 0.6),
              'icon-allow-overlap': true,
              'symbol-sort-key': ['-', 9, ['get', 'o']],
            },
          },
          {
            id: 'vlab',
            type: 'symbol',
            source: 'v',
            filter: ['!=', ['get', 'o'], 4],
            layout: {
              'text-field': ['get', 'n'],
              'text-font': [B],
              'text-size': z(9, 12, 14, 15),
              'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
              'text-radial-offset': 1,
              'text-justify': 'auto',
              'text-max-width': 9,
              'symbol-sort-key': ['get', 'o'],
            },
            paint: { 'text-color': '#0C2A20', 'text-halo-color': '#fff', 'text-halo-width': 2 },
          },
          {
            id: 'vlab4',
            type: 'symbol',
            source: 'v',
            minzoom: 13.5,
            filter: ['==', ['get', 'o'], 4],
            layout: {
              'text-field': ['get', 'n'],
              'text-font': [F],
              'text-size': 13,
              'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
              'text-radial-offset': 1,
              'text-justify': 'auto',
              'text-max-width': 9,
            },
            paint: { 'text-color': '#4B6257', 'text-halo-color': '#fff', 'text-halo-width': 1.6 },
          },
          {
            id: 'stops',
            type: 'symbol',
            source: 'rs',
            layout: {
              'icon-image': ['get', 'i'],
              'icon-size': 0.5,
              'icon-allow-overlap': true,
              'text-field': ['get', 'n'],
              'text-font': [B],
              'text-size': 15,
              'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
              'text-radial-offset': 1.3,
              'text-justify': 'auto',
              'text-optional': true,
            },
            paint: { 'text-color': '#0C2A20', 'text-halo-color': '#fff', 'text-halo-width': 2 },
          },
        ],
      },
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://overturemaps.org">Overture Maps</a>',
      }),
      'bottom-left',
    );
    map.on('error', (e) => console.warn('map', e.error?.message));
    map.on('load', async () => {
      for (const t of Object.keys(TYPE))
        for (const s of ['open', 'unknown', 'closed', 'pick', 'sel'])
          map.addImage(t + '-' + s, icon(t, s));
      for (let i = 0; i < 6; i++) map.addImage('stop' + i, stopIcon(i || '●', !i));
      map.addImage('home', stopIcon('●', true));
      ready = true;
      paint();
      view();
      if (S.sel) focusMap([by[S.sel].xy], 15);
      const get = (n) =>
        fetch('data/' + n + '.json').then((r) => {
          if (!r.ok) throw Error(n);
          return r.json();
        });
      get('region')
        .then((d) => map.getSource('b').setData(fc(d)))
        .catch((e) => console.warn(e));
      get('city')
        .then((d) => map.getSource('c').setData(fc(d)))
        .catch((e) => console.warn(e));
    });
    const hit = (e) => {
      const b = [
        [e.point.x - 12, e.point.y - 12],
        [e.point.x + 12, e.point.y + 12],
      ];
      return map
        .queryRenderedFeatures(b, { layers: ['stops', 'venues', 'vlab'] })
        .filter((f) => f.properties.id)
        .sort((a, b) => {
          const q = (f) => {
            const s = map.project(f.geometry.coordinates);
            return Math.hypot(s.x - e.point.x, s.y - e.point.y);
          };
          return q(a) - q(b);
        })[0];
    };
    map.on('click', (e) => {
      if (S.placing) {
        stopPlacing();
        S.from = PICKED;
        S.xy = [+e.lngLat.lng.toFixed(5), +e.lngLat.lat.toFixed(5)];
        S.i = 0;
        keep();
        S.tab = 'tonight';
        setHash('tonight');
        draw();
        view();
        return;
      }
      const f = hit(e);
      if (f) open(f.properties.id, innerWidth < 700);
      else if (S.sel && innerWidth < 700) close();
    });
    map.on('mousemove', (e) => {
      map.getCanvas().style.cursor = S.placing ? 'crosshair' : hit(e) ? 'pointer' : '';
    });
  }

  // ---- events
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tab) go(d.tab);
    else if (d.go) open(d.go);
    else if (d.route) route(ROUTES.find((r) => r.id === d.route));
    else if (d.mode) {
      S.on[d.mode] = !S.on[d.mode];
      S.i = 0;
      keep();
      draw(false);
      $(`[data-mode=${d.mode}]`).focus();
      view();
    } else if (d.f) {
      const x = b.closest('.chips').scrollLeft,
        inTools = !!b.closest('#tools');
      if (d.f[1] === ':') {
        const t = d.f.slice(2),
          a = S.f.types;
        S.f.types = a.includes(t) ? a.filter((y) => y !== t) : [...a, t];
      } else S.f[d.f] = !S.f[d.f];
      draw(false);
      const q = inTools ? '#tools ' : '#panel ';
      $(q + '.chips').scrollLeft = x;
      $(q + `[data-f="${d.f}"]`).focus({ preventScroll: true });
    } else if (d.stamp) {
      if (stamps[d.stamp]) delete stamps[d.stamp];
      else stamps[d.stamp] = dayAt(0).iso;
      store('bcbm-damga', stamps);
      const y = $('#sheet').scrollTop;
      draw(false);
      $('#sheet').scrollTop = y;
      $(`[data-stamp=${d.stamp}]`)?.focus({ preventScroll: true });
    } else if (d.do === 'next') {
      S.i++;
      draw(false);
      $('[data-do=next]')?.focus({ preventScroll: true });
      view();
    } else if (d.do === 'close') close();
    else if (d.do === 'routes') {
      S.route = null;
      go('routes');
    } else if (d.do === 'list') {
      S.list = !S.list;
      draw();
    } else if (d.do === 'tomap') {
      const r = S.route;
      S.f.tonight = !r;
      if (innerWidth < 700 && r) {
        document.body.classList.add('v-map');
        $('#tools').innerHTML =
          `<button class="btn" data-do="backroute"><span>${arrow}Back to the route</span></button>`;
        map?.resize();
        view();
      } else {
        S.tab = 'map';
        S.sel = null;
        setHash('map');
        draw();
        map &&
          focusMap(
            tonight()
              .map((p) => p.xy)
              .concat([S.xy]),
            14,
          );
      }
    } else if (d.do === 'backroute') draw(false);
    else if (d.do === 'place') {
      S.placing = true;
      const h = $('#maphint');
      h.textContent =
        innerWidth < 700
          ? 'Tap the map to set your starting point'
          : 'Click the map to set your starting point';
      h.hidden = false;
      if (innerWidth < 700) document.body.classList.add('v-map');
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'from') {
      S.from = e.target.value;
      if (START[S.from]) S.xy = START[S.from];
      S.i = 0;
      keep();
      draw(false);
      $('#from').focus();
      view();
    }
    if (e.target.id === 'day') {
      S.day = +e.target.value;
      S.i = 0;
      draw(false);
      $('#day').focus();
      view();
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'q' || e.target.id === 'q2') {
      S.q = e.target.value;
      const L = found();
      $('#count').textContent = countText(L);
      $('#results').innerHTML = rows(L);
      const o = $(e.target.id === 'q' ? '#q2' : '#q');
      if (o) o.value = S.q;
      paint();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (S.placing) {
        stopPlacing();
        draw(false);
      } else if (S.sel) close();
    }
  });
  addEventListener('hashchange', fromHash);

  // The notes sit in their own file. Without them the map still works.
  const extra = (n) =>
      fetch('data/' + n + '.json')
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    notes = extra('notes'),
    untappd = extra('untappd');
  fetch('data/places.json')
    .then((r) => {
      if (!r.ok) throw Error(r.status);
      return r.json();
    })
    .then(async (d) => {
      NOTES = await notes;
      TAPS = await untappd;
      P = d;
      P.forEach((p) => {
        by[p.id] = p;
        p.me = NOTES.places?.[p.id];
        p.mydog = !!NOTES.dog?.includes(p.id);
      });
      fromHash();
      await Promise.race([
        Promise.all(
          ['500 24px Barlow', '600 24px Barlow', '700 24px "Barlow Condensed"'].map((f) =>
            document.fonts.load(f, 'Aaöß'),
          ),
        ),
        new Promise((r) => setTimeout(r, 2500)),
      ]).catch(() => {});
      try {
        startMap();
      } catch (e) {
        console.warn(e);
        $('#map').innerHTML =
          '<p class="wait">The map could not open in this browser. The list and routes still work.</p>';
      }
    })
    .catch((e) => {
      $('#panel').innerHTML =
        '<p class="wait">The places could not be loaded. Reload the page.</p>';
      console.error(e);
    });
}
