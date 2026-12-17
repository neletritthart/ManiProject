// CIUP Fast Track — single-page app (Supabase-backed)

// ── State ──────────────────────────────────────────────────────
const state = {
  user:              null,
  view:              'loading',
  search:            '',
  selectedProblem:   null,
  selectedHouse:     HOUSES[0],
  selectedQaId:      null, // answer picked from the search suggestions: shown first at step 2
  moreContacts:      false,
  aboutStep:         0, // current step of the About us timeline (0-based)
  qaStep:            0, // current Q&A slide (0-based)
  adminDays:         30,
  results:           [],
  expandedCard:      0,
  routeCard:         0, // contact whose location the route map shows
};

let isSubmitting = false;

// ── Icons ──────────────────────────────────────────────────────
const LOGO = `
<svg class="navbar-logo" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="32" height="32" rx="7" fill="#2C5A42"/>
  <path d="M16 9.5L23.5 22.5H8.5L16 9.5Z" fill="white"/>
</svg>`;

// Line icons sharing the same drawing style
function icon(paths, size = 17) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

// One icon per common problem (by name), with a neutral one for any new entry
const PROBLEM_ICONS = {
  'Heating or hot water':     '<path d="M14 14.8V3.5a2.5 2.5 0 0 0-5 0v11.3a4.5 4.5 0 1 0 5 0z"/>',
  'Wifi or internet':         '<path d="M5 12.6a10 10 0 0 1 14 0"/><path d="M8.5 16.1a5 5 0 0 1 7 0"/><path d="M1.5 9a15 15 0 0 1 21 0"/><path d="M12 20h.01"/>',
  'Rent and payments':        '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/>',
  'Lost key or badge':        '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m11.4 11.6 9.1-9.1"/><path d="m16 7 3 3"/><path d="m18.5 4.5 2 2"/>',
  'Package or mail':          '<path d="M21 8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  'Noise or neighbours':      '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  'Room change or extension': '<path d="M2 20v-9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v9"/><path d="M4 9V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M12 4v5"/><path d="M2 17h20"/>',
  'Cleaning or kitchen':      '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16v5"/><path d="M16.5 18.5h5"/><path d="M5 3v4"/><path d="M3 5h4"/>',
};
const DEFAULT_ICON = '<circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/>';

const IC = {
  back:      `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  search:    `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>`,
  warn:      `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" color="#D97706"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
  info:      `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  spin:      `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="animation:spin .8s linear infinite"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`,
  chevDown:  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  chevUp:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
  arrowRight:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  copy:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  ddSection: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>`,
  ddQA:      `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`,
  chevSmall: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  map:       icon('<path d="M14.1 5.6 9.9 3.5 3 6.5v14l6.9-3 4.2 2.1 6.9-3v-14z"/><path d="M9.9 3.5v14"/><path d="M14.1 5.6v14"/>'),
  phone:     icon('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
  mail:      icon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'),
};

// ── Utilities ──────────────────────────────────────────────────
function esc(str) {
  return String(str ?? '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
}

// Phone numbers open the dialler when tapped
const SECURITY_PHONE = '+33 1 44 16 65 00';
function phoneLink(number) {
  return `<a class="contact-link" href="tel:${esc(String(number).replace(/[^+\d]/g, ''))}">${esc(number)}</a>`;
}

function normalizeContact(row) {
  return {
    id:           row.id,
    name:         row.name,
    role:         row.role         ?? '',
    description:  row.description  ?? '',
    subtitle:     row.subtitle     ?? '',
    hours:        row.hours        ?? '',
    responseTime: row.response_time ?? null,
    email:        row.email        ?? null,
    phone:        row.phone        ?? null,
    location:     row.location     ?? null,
    languages:    row.languages    ?? null,
    alwaysOpen:   row.always_open  ?? false,
    wholeCampus:  row.whole_campus ?? false,
  };
}

// ── Navigation ─────────────────────────────────────────────────
let animateNext = false; // play the entrance animation on page changes only, not on every re-render
function navigate(view, patch = {}) {
  Object.assign(state, patch);
  state.view = view;
  if (view === 'step1' && state.user?.house) state.selectedHouse = state.user.house;
  if (view === 'about') {
    if (!/^#about/.test(location.hash)) history.pushState(null, '', '#about/' + (state.aboutStep + 1));
  } else if (view === 'qa') {
    if (!/^#qa/.test(location.hash)) history.pushState(null, '', '#qa/' + (state.qaStep + 1));
  } else if (/^#(about|qa)/.test(location.hash)) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  animateNext = true;
  renderApp();
  window.scrollTo({ top: 0 });
}

async function logout() {
  await supabaseClient.auth.signOut();
  state.user = null;
  navigate('login');
}

// ── Business logic ─────────────────────────────────────────────
// A search term counts when a word of the query starts with it ("heat" finds "heating"),
// or when the query is the beginning of the term ("pack" finds "package").
const SAFETY_TERMS = ['emergency', 'fire', 'flood', 'danger'];
const WEAK_TERMS   = ['night', 'weekend']; // only decide when nothing else matches

function matchContact(query) {
  const q = query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let best = null, bestScore = 0;
  for (const entry of SEARCH_INDEX) {
    let score = 0;
    for (const term of entry.terms) {
      const t = term.replace(/[^a-z0-9]+/g, ' ');
      if (!(` ${q}`.includes(` ${t}`) || (q.length >= 3 && t.startsWith(q)))) continue;
      if (SAFETY_TERMS.includes(term)) return entry.key; // safety first
      score += WEAK_TERMS.includes(term) ? 1 : t.length;  // longer terms are more specific
    }
    if (score > bestScore) { best = entry.key; bestScore = score; }
  }
  return best;
}

function searchByQuery(query) {
  if (!query.trim()) return null;
  const key = matchContact(query);
  if (!key) return { name: query, dept: 'Reception', key: 'reception' };
  return { name: query, dept: CONTACTS[key]?.role || '', key };
}

function buildResults(problem) {
  const key  = problem?.key || 'reception';
  const best = CONTACTS[key];
  const sec  = key !== 'reception' ? CONTACTS.reception : null;
  return [best, sec].filter(Boolean);
}

// ── Supabase data loading ──────────────────────────────────────
async function loadRemoteData() {
  try {
    const [contactsRes, housesRes, answersRes] = await Promise.all([
      supabaseClient.from('contacts').select('*'),
      supabaseClient.from('houses').select('id, name').order('name'),
      supabaseClient.from('quick_answers').select('*, houses(name)').order('position'),
    ]);
    if (contactsRes.data?.length) {
      for (const key of Object.keys(CONTACTS)) delete CONTACTS[key];
      contactsRes.data.forEach(row => { CONTACTS[row.id] = normalizeContact(row); });
    }
    if (housesRes.data?.length) {
      HOUSES.length = 0;
      housesRes.data.forEach(row => { HOUSES.push(row.name); HOUSE_IDS[row.name] = row.id; });
      if (!HOUSES.includes(state.selectedHouse)) state.selectedHouse = HOUSES[0];
    }
    // Answers written by the teams replace the built-in placeholders (an empty table keeps them)
    if (answersRes.data?.length) {
      QUICK_ANSWERS.length = 0;
      answersRes.data.forEach(r => QUICK_ANSWERS.push({
        id: String(r.id), key: r.topic, question: r.question, answer: r.answer,
        keywords: r.keywords || [], provisional: r.provisional, house: r.houses?.name || null,
      }));
    }
  } catch (_) { /* fall back to hardcoded data */ }
}

// ── Profile, house and usage tracking ──────────────────────────
const HOUSE_IDS = {}; // house name → id in the houses table

// Reads the profile of a signed-in user. Falls back to fewer columns if the SQL migration is not applied yet.
async function loadProfile(authUser) {
  let { data: profile, error } = await supabaseClient.from('profiles')
    .select('name, house, is_admin, houses(name)').eq('id', authUser.id).maybeSingle();
  if (error) ({ data: profile } = await supabaseClient.from('profiles').select('name, house').eq('id', authUser.id).maybeSingle());
  const house = profile?.houses?.name || profile?.house || null;
  state.user = {
    id: authUser.id, email: authUser.email,
    name: profile?.name || authUser.email.split('@')[0],
    house, isAdmin: !!profile?.is_admin,
  };
  state.selectedHouse = house || HOUSES[0];
}

// The resident's own house, saved on the account (the profile menu and the "set your house" banner)
async function saveHouse(name) {
  if (!name || !state.user) return;
  const row = { house: name };
  if (HOUSE_IDS[name]) row.house_id = HOUSE_IDS[name];
  if (state.user.id) {
    const { error } = await supabaseClient.from('profiles').update(row).eq('id', state.user.id);
    if (error) { alert('Your house could not be saved. Please try again.'); return; }
  }
  state.user.house = name;
  state.selectedHouse = name;
  renderApp();
}

// Anonymous usage events for the admin tab. Never blocks the interface; failures are ignored.
function track(event, { query = null, topic = null, qaId = null, meta = null } = {}) {
  if (!state.user?.id) return; // the localhost dev login has no session
  supabaseClient.from('search_events').insert({
    event, query: query ? String(query).slice(0, 200) : null, topic, qa_id: qaId != null ? String(qaId) : null,
    house_id: HOUSE_IDS[state.selectedHouse] ?? null, meta,
  }).then(() => {}, () => {});
}

// ── Supabase auth ──────────────────────────────────────────────
async function doLogin() {
  if (isSubmitting) return;
  const email = document.getElementById('l-email')?.value?.trim();
  const pass  = document.getElementById('l-pass')?.value;
  const err   = document.getElementById('login-err');
  if (!email || !pass) { err.innerHTML = '<div class="error-msg">Please enter your email and password.</div>'; return; }

  isSubmitting = true;
  setBtnLoading('login-btn', 'Logging in…');

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: pass });
  if (error) {
    err.innerHTML = `<div class="error-msg">${esc(error.message)}</div>`;
    setBtnLoading('login-btn', 'Log in', false);
    isSubmitting = false;
    return;
  }
  await loadProfile(data.user);
  isSubmitting = false;
  navigate('step1');
}

// Dev shortcut: only available when served from localhost (never on the deployed site).
const IS_DEV_HOST = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);

function devLogin() {
  if (!IS_DEV_HOST) return;
  state.user = { id: null, name: 'Dev user', email: 'dev@localhost', house: HOUSES[0], isAdmin: false };
  state.selectedHouse = state.user.house;
  navigate('step1');
}

async function doRegister() {
  if (isSubmitting) return;
  const name  = document.getElementById('r-name')?.value?.trim();
  const email = document.getElementById('r-email')?.value?.trim();
  const house = document.getElementById('r-house')?.value;
  const pass  = document.getElementById('r-pass')?.value;
  const err   = document.getElementById('reg-err');

  if (!name || !email || !pass) { err.innerHTML = '<div class="error-msg">Please fill in all required fields.</div>'; return; }
  if (!house)                   { err.innerHTML = '<div class="error-msg">Please select your house.</div>'; return; }
  if (pass.length < 8)          { err.innerHTML = '<div class="error-msg">Password must be at least 8 characters.</div>'; return; }

  isSubmitting = true;
  setBtnLoading('register-btn', 'Creating account…');

  // name and house travel with the sign-up: the database creates the profile from them
  const { data, error } = await supabaseClient.auth.signUp({ email, password: pass, options: { data: { name, house } } });
  if (error) {
    err.innerHTML = `<div class="error-msg">${esc(error.message)}</div>`;
    setBtnLoading('register-btn', 'Create account', false);
    isSubmitting = false;
    return;
  }
  if (!data.session) {
    err.innerHTML = `<div class="error-msg" style="color:#166534;background:#DCFCE7;border-color:#86EFAC">
      Account created! Check your email to confirm it, then log in.</div>`;
    setBtnLoading('register-btn', 'Create account', false);
    isSubmitting = false;
    return;
  }
  state.user = { id: data.user?.id ?? null, name, email, house, isAdmin: false };
  state.selectedHouse = house;
  isSubmitting = false;
  navigate('step1');
}

function setBtnLoading(id, text, loading = true) {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.disabled  = loading;
  btn.innerHTML = loading ? `${IC.spin} ${esc(text)}` : esc(text);
}

// ── Theme (light / dark) ───────────────────────────────────────
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('ciup-theme', next); } catch (_) { /* storage blocked: the choice just won't persist */ }
}
function themeIcons() {
  return {
    moon: icon('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>'),
    sun:  icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  };
}
function themeButton() {
  const { moon, sun } = themeIcons();
  return `<button class="theme-toggle" type="button" onclick="toggleTheme()" aria-label="Switch between light and dark mode" title="Light / dark mode"><span class="theme-moon">${moon}</span><span class="theme-sun">${sun}</span></button>`;
}

// ── Opening status ("Open now" / "Closed") ─────────────────────
// Reads hours such as "Mon–Fri, 9:00–17:00" in Paris time; anything else shows no badge.
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function parisNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t)?.value;
  return { day: DAYS.indexOf(get('weekday')), minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}
function parseHours(str) {
  const m = /^(\w{3})\s*[–-]\s*(\w{3}),?\s*(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})$/.exec(String(str || '').trim());
  if (!m) return null;
  const d1 = DAYS.indexOf(m[1]), d2 = DAYS.indexOf(m[2]);
  if (d1 < 0 || d2 < 0) return null;
  return { d1, d2, open: +m[3] * 60 + +m[4], close: +m[5] * 60 + +m[6] };
}
const clock    = mins => `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
const dayOpen  = (h, d) => h.d1 <= h.d2 ? d >= h.d1 && d <= h.d2 : d >= h.d1 || d <= h.d2;
function openStatus(c) {
  if (c.alwaysOpen || /always open/i.test(c.hours || '')) return { open: true, text: 'Open 24/7' };
  const h = parseHours(c.hours);
  if (!h) return null;
  const { day, minutes } = parisNow();
  if (day < 0) return null;
  if (dayOpen(h, day) && minutes >= h.open && minutes < h.close) return { open: true, text: `Open now · until ${clock(h.close)}` };
  for (let i = 0; i <= 7; i++) {
    const d = (day + i) % 7;
    if (!dayOpen(h, d)) continue;
    if (i === 0 && minutes >= h.open) continue; // today's slot is over
    return { open: false, text: `Closed · opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[d]} ${clock(h.open)}` };
  }
  return { open: false, text: 'Closed now' };
}

// One icon per contact (by id), with a neutral one for any new entry
const CONTACT_ICONS = {
  maintenance:  '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  reception:    '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  admin:        '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  director:     '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  it:           PROBLEM_ICONS['Wifi or internet'],
  housekeeping: PROBLEM_ICONS['Cleaning or kitchen'],
  security:     '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
};

// ── Progress indicator (steps 1 to 3) ──────────────────────────
function stepProgress(n) {
  const steps = ['Search', 'Details', 'Contacts'];
  const check = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
  return `<ol class="progress" aria-label="Step ${n} of 3">${steps.map((label, i) => {
    const num = i + 1, cls = num < n ? 'done' : num === n ? 'current' : '';
    return `<li class="pstep ${cls}"${num === n ? ' aria-current="step"' : ''}><span class="pdot">${num < n ? check : num}</span><span class="plabel">${label}</span></li>`;
  }).join('')}</ol>`;
}

// ── Navbar ─────────────────────────────────────────────────────
function navbar(mode) {
  let actions = '';
  if (mode === 'login')    actions = `${aboutLink()}<button class="btn-nav" onclick="navigate('register')">Create an account</button>`;
  if (mode === 'register') actions = `${aboutLink()}<span class="navbar-hint">Already have an account?</span> <button class="link" onclick="navigate('login')">Log in</button>`;
  if (mode === 'about')    actions = `<button class="btn-nav" type="button" onclick="navigate(state.user ? 'step1' : 'login')">${IC.back}<span class="nav-about-text">Back to the site</span></button>`;
  if (mode === 'app')      actions = `${emergencyPill()}${profileMenu()}`;
  const brand = mode === 'app' || mode === 'about'
    ? `<span class="navbar-brand clickable" onclick="navigate(state.user ? 'step1' : 'login')">${LOGO} CIUP Fast Track</span>`
    : `<span class="navbar-brand">${LOGO} CIUP Fast Track</span>`;
  return `<nav class="navbar">${brand}<div class="navbar-actions">${mode === 'app' ? '' : themeButton()}${actions}</div></nav>`;
}

function aboutLink() {
  const info = icon('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>');
  return `<button class="btn-nav nav-about" type="button" onclick="navigate('about')" aria-label="About us">${info}<span class="nav-about-text">About us</span></button>`;
}

function emergencyPill() {
  const tel = SECURITY_PHONE.replace(/ /g, '');
  return `<div class="emergency-pill" role="group" aria-label="Emergency">
    ${IC.warn}<span class="ep-label">Emergency:</span>
    <a href="tel:112">Call <strong>112</strong></a>
    <span class="ep-or">or</span>
    <a class="ep-security" href="tel:${tel}">CIUP security <strong>${SECURITY_PHONE}</strong></a>
  </div>`;
}

// The menu (three bars): account, house, campus map, About us, light/dark mode, dashboard, log out
function profileMenu() {
  const name = state.user?.name || 'Account';
  const bars = icon('<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>', 22);
  const { moon, sun } = themeIcons();
  const info = icon('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>', 18);
  return `
  <details class="profile">
    <summary class="btn-nav menu-btn" aria-label="Menu" title="Menu">${bars}</summary>
    <div class="profile-menu">
      <div class="profile-name">${esc(name)}</div>
      <div class="profile-email">${esc(state.user?.email)}</div>
      <div class="profile-field">
        <label for="profile-house">My house</label>
        <select class="form-select" id="profile-house" onchange="saveHouse(this.value)">
          ${state.user?.house ? '' : '<option value="" disabled selected>Choose your house…</option>'}
          ${HOUSES.map(h => `<option value="${esc(h)}" ${h === state.user?.house ? 'selected' : ''}>${esc(h)}</option>`).join('')}
        </select>
      </div>
      <div class="profile-list">
        <a class="profile-item" href="cite-u-3d/index.html">${IC.map} Campus map</a>
        <button class="profile-item" type="button" onclick="closeProfileMenu();navigate('about')">${info} About us</button>
        <button class="profile-item" type="button" onclick="closeProfileMenu();navigate('qa')">${icon('<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>', 18)} Q&amp;A</button>
        <button class="profile-item theme-item" type="button" onclick="toggleTheme()">
          <span class="ti-moon">${moon}</span><span class="ti-sun">${sun}</span>
          <span class="ti-dark-label">Dark mode</span><span class="ti-light-label">Light mode</span>
        </button>
        ${state.user?.isAdmin ? `<button class="profile-item" type="button" onclick="closeProfileMenu();navigate('admin')">${icon('<path d="M3 3v18h18"/><path d="M7 15v3"/><path d="M12 10v8"/><path d="M17 6v12"/>', 18)} Usage dashboard</button>` : ''}
      </div>
      <button class="profile-logout" type="button" onclick="logout()">Log out</button>
    </div>
  </details>`;
}

// Email button: lets the user pick Gmail, Outlook or their default mail app
function mailChoice(email, cid) {
  const to = encodeURIComponent(email);
  return `
  <details class="mail-choice">
    <summary class="contact-btn">${IC.mail} Email ${IC.chevSmall}</summary>
    <div class="mail-menu">
      <a href="https://mail.google.com/mail/?view=cm&fs=1&to=${to}" target="_blank" rel="noopener" onclick="trackContact('${esc(cid)}','gmail')">Gmail</a>
      <a href="https://outlook.live.com/mail/0/deeplink/compose?to=${to}" target="_blank" rel="noopener" onclick="trackContact('${esc(cid)}','outlook')">Outlook</a>
      <a href="mailto:${esc(email)}" onclick="trackContact('${esc(cid)}','mailto')">Default mail app</a>
    </div>
  </details>`;
}

// The menus close on a click elsewhere, or with Escape
function closeProfileMenu() { document.querySelector('.profile[open]')?.removeAttribute('open'); }
function closeMailMenus(except) { document.querySelectorAll('.mail-choice[open]').forEach(d => { if (d !== except) d.removeAttribute('open'); }); }
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.profile')) closeProfileMenu();
  closeMailMenus(e.target.closest('.mail-choice'));
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeProfileMenu(); closeMailMenus(); } });

// ── Page: Loading ──────────────────────────────────────────────
function pageLoading() {
  return `<div class="loading-screen" role="status" aria-label="Loading">
    ${LOGO.replace('class="navbar-logo"','class="loading-logo"')}
    <div class="skel-stack" aria-hidden="true">
      <div class="skel skel-title"></div>
      <div class="skel skel-bar"></div>
      <div class="skel-grid">${'<div class="skel skel-card"></div>'.repeat(6)}</div>
    </div>
  </div>`;
}

// Stylised campus skyline for the login page (replace it with a photo through --hero-image in styles.css)
const HERO_ART = `
<svg class="hero-art" viewBox="0 0 600 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle cx="470" cy="80" r="62" fill="#F6D58E" opacity=".12"/>
  <circle cx="470" cy="80" r="36" fill="#F6D58E" opacity=".92"/>
  <g fill="#fff" opacity=".09">
    <rect x="20" y="120" width="90" height="140"/><rect x="118" y="92" width="64" height="168"/>
    <path d="M196 260V118l42-30 42 30v142z"/><rect x="296" y="132" width="112" height="128"/>
    <rect x="418" y="100" width="78" height="160"/><rect x="504" y="146" width="96" height="114"/>
  </g>
  <g fill="#1E4430">
    <path d="M-6 172 60 130l66 42v88H-6z"/><path d="M124 152 180 114l56 38v108H124z"/>
    <path d="M244 182 295 148l51 34v78h-102z"/><path d="M354 142 420 100l66 42v118H354z"/>
    <path d="M494 177 550 142l56 35v83H494z"/><rect y="246" width="600" height="14" fill="#17382A"/>
  </g>
  <g fill="#2F6B4B"><circle cx="126" cy="218" r="22"/><circle cx="247" cy="228" r="18"/><circle cx="348" cy="224" r="20"/><circle cx="490" cy="222" r="22"/></g>
  <g fill="#F6D58E" opacity=".75">
    <rect x="30" y="190" width="14" height="18" rx="2"/><rect x="76" y="190" width="14" height="18" rx="2"/>
    <rect x="148" y="176" width="14" height="18" rx="2"/><rect x="194" y="176" width="14" height="18" rx="2"/>
    <rect x="262" y="200" width="14" height="18" rx="2"/><rect x="306" y="200" width="14" height="18" rx="2"/>
    <rect x="378" y="166" width="14" height="18" rx="2"/><rect x="424" y="166" width="14" height="18" rx="2"/><rect x="448" y="204" width="14" height="18" rx="2"/>
    <rect x="516" y="196" width="14" height="18" rx="2"/><rect x="562" y="196" width="14" height="18" rx="2"/>
  </g>
</svg>`;

// ── Page: Login ─────────────────────────────────────────────────
function pageLogin() {
  return `
${navbar('login')}
<div class="login-layout">
  <div class="login-hero">
    ${HERO_ART}
    <h1>Something wrong in your house? Find the right person in a few clicks.</h1>
    <p>Search your problem, tell us which house you live in, and get the email or phone number of the staff member who can actually help.</p>
    <span class="tagline">For residents of the Cité internationale universitaire de Paris</span>
  </div>
  <div class="login-form-side">
    <div class="login-form-box">
      <h2>Log in</h2>
      <p class="subtitle">Use the email and password of your Fast Track account.</p>
      <div id="login-err"></div>
      <div class="form-group">
        <label class="form-label" for="l-email">Email</label>
        <input class="form-input" type="email" id="l-email" placeholder="you@example.com" autocomplete="email">
      </div>
      <div class="form-group">
        <div class="form-label-row">
          <label class="form-label" style="margin-bottom:0" for="l-pass">Password</label>
          <button class="link" style="font-size:13px" type="button">Forgot password?</button>
        </div>
        <input class="form-input" type="password" id="l-pass" placeholder="••••••••" autocomplete="current-password" enterkeyhint="go">
      </div>
      <button class="btn btn-primary" id="login-btn" onclick="doLogin()">Log in</button>
      ${IS_DEV_HOST ? `<button class="btn btn-outline" style="width:100%;margin-top:10px;border-style:dashed" type="button" onclick="devLogin()">Dev: continue without logging in</button>` : ''}

      <div class="info-notice info-notice-white" style="margin-top:20px;margin-bottom:0">
        <span>${IC.info}</span>
        <div>
          <div style="font-weight:700;margin-bottom:4px">New here? You need a Fast Track account</div>
          <div style="color:var(--muted);font-size:13px;margin-bottom:14px">This app has its own accounts. Your CIUP account won't work here, even if you already have one. Creating an account takes about a minute.</div>
          <button class="btn btn-outline" style="width:100%" onclick="navigate('register')">Create an account</button>
        </div>
      </div>
    </div>
  </div>
</div>`;
}

// ── Page: Register ──────────────────────────────────────────────
function pageRegister() {
  return `
${navbar('register')}
<div class="register-page">
  <h2>Create your Fast Track account</h2>
  <p class="subtitle">One account, then you can find the right contact any time.</p>

  <div class="info-notice info-notice-green">
    ${IC.info}
    <span><strong>This is a separate account.</strong> It is not linked to your CIUP account, so choose a new password here even if you already have a CIUP login.</span>
  </div>

  <div class="register-card">
    <div id="reg-err"></div>
    <div class="form-group">
      <label class="form-label" for="r-name">Full name</label>
      <input class="form-input" type="text" id="r-name" placeholder="Your full name" autocomplete="name">
    </div>
    <div class="form-group">
      <label class="form-label" for="r-email">Email</label>
      <input class="form-input" type="email" id="r-email" placeholder="you@example.com" autocomplete="email">
    </div>
    <div class="form-group">
      <label class="form-label" for="r-house">Your house</label>
      <select class="form-select" id="r-house">
        <option value="" disabled selected>Choose your house…</option>
        ${HOUSES.map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('')}
      </select>
      <div class="field-hint">We'll pre-fill this when you search. You can change it later.</div>
    </div>
    <div class="form-group" style="margin-bottom:20px">
      <label class="form-label" for="r-pass">Create a password</label>
      <input class="form-input" type="password" id="r-pass" placeholder="At least 8 characters" autocomplete="new-password">
      <div class="field-hint">At least 8 characters.</div>
    </div>
    <button class="btn btn-primary" id="register-btn" onclick="doRegister()">Create account</button>
  </div>
</div>`;
}

// ── Page: Step 1 ────────────────────────────────────────────────
function pageStep1() {
  return `
${navbar('app')}
<div class="page-wrap">
  ${stepProgress(1)}
  <h1 class="page-title">What do you need help with?</h1>
  ${state.user?.house ? '' : `<div class="house-banner">
    <div><strong>Which house do you live in?</strong><span>Save it once and we'll remember it for next time.</span></div>
    <select class="form-select" aria-label="Your house" onchange="saveHouse(this.value)">
      <option value="" disabled selected>Choose your house…</option>
      ${HOUSES.map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('')}
    </select>
  </div>`}
  <div class="search-row">
    <div class="search-input-wrap">
      <span class="search-icon">${IC.search}</span>
      <input class="search-input" type="text" id="search-q"
        placeholder="e.g. heating, wifi, rent…"
        value="${esc(state.search)}"
        onkeydown="if(event.key==='Enter'){hideDropdown();doSearch()}"
        autocomplete="off" enterkeyhint="search">
      <div class="search-dropdown" id="search-dropdown"></div>
    </div>
    <button class="search-btn" onclick="hideDropdown();doSearch()">Search</button>
  </div>

  <div class="section-label">Common problems</div>
  <div class="problems-grid">
    ${COMMON_PROBLEMS.map((p, i) => `
      <div class="problem-card" onclick="selectProblem(${i})">
        <span class="problem-icon">${icon(PROBLEM_ICONS[p.name] || DEFAULT_ICON, 20)}</span>
        <div>
          <div class="problem-name">${esc(p.name)}</div>
          <div class="problem-dept">${esc(p.dept)}</div>
        </div>
      </div>`).join('')}
  </div>

  <section class="map-section">
    <div class="map-head">
      <div>
        <h2 class="map-title">Campus 3D map</h2>
      </div>
      <a class="map-fullscreen" href="cite-u-3d/index.html">Open full screen ${IC.arrowRight}</a>
    </div>
    <div class="map-frame" id="map-frame" onpointerleave="if(event.pointerType==='mouse')lockMap()">
      <iframe src="cite-u-3d/index.html?embed${IS_TOUCH ? '&preview' : ''}" title="3D campus map" loading="lazy"></iframe>
      <button class="map-unlock" type="button" onclick="unlockMap()"><span>${IS_TOUCH ? 'Tap to open the map' : 'Click to explore the map'}</span></button>
    </div>
  </section>
</div>`;
}

// ── Page: Step 2 ────────────────────────────────────────────────
// "For <house>" line shared by steps 2 and 3, with a way to look at another house without changing the account
function houseContext() {
  const own   = state.user?.house;
  const other = own && state.selectedHouse !== own;
  const pin   = icon('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>', 16);
  return `
  <div class="house-context">
    <div class="hc-row">
      <span class="hc-label">${pin} For <strong>${esc(state.selectedHouse)}</strong></span>
      ${other ? `<button class="link" type="button" onclick="setViewedHouse(state.user.house)">Back to my house</button>` : ''}
      <details class="hc-change">
        <summary class="link">Another house?</summary>
        <select class="form-select" aria-label="House to look at" onchange="setViewedHouse(this.value)">
          ${HOUSES.map(h => `<option value="${esc(h)}" ${h === state.selectedHouse ? 'selected' : ''}>${esc(h)}</option>`).join('')}
        </select>
      </details>
    </div>
    ${other ? '<div class="hc-note">This is not your house. Your account is unchanged.</div>' : ''}
  </div>`;
}

function setViewedHouse(name) {
  if (!name) return;
  state.selectedHouse = name;
  if (name !== state.user?.house) track('other_house', { topic: state.selectedProblem?.key });
  renderApp();
}

// Answers for the topic of the search: same for every house unless an answer names one
function answersFor(problem) {
  const key  = problem?.key || 'reception';
  const list = QUICK_ANSWERS.filter(q => q.key === key && (!q.house || q.house === state.selectedHouse));
  if (state.selectedQaId) list.sort((x, y) => (y.id === state.selectedQaId) - (x.id === state.selectedQaId));
  return list;
}

function qaCardHtml(q, i) {
  const id = esc(q.id);
  return `
  <details class="qa-card" ${i === 0 ? 'open' : ''}>
    <summary onclick="trackAnswerOpen('${id}', this)">
      <span class="qa-icon">${IC.ddQA}</span>
      <span class="qa-q">${esc(q.question)}</span>
      <span class="qa-chev">${IC.chevSmall}</span>
    </summary>
    <div class="qa-body">
      <p class="qa-a">${esc(q.answer)}</p>
      ${q.provisional ? '<span class="qa-prov" title="This text will be replaced by the CIUP teams">Provisional answer</span>' : ''}
      <div class="qa-feedback" id="fb-${id}">
        <span>Did this help?</span>
        <button class="chip" type="button" onclick="answerFeedback('${id}', true)">Yes</button>
        <button class="chip" type="button" onclick="answerFeedback('${id}', false)">No, show me contacts</button>
      </div>
    </div>
  </details>`;
}

function pageStep2() {
  const p    = state.selectedProblem;
  const list = answersFor(p);
  const name = p?.name || state.search || 'your problem';
  return `
${navbar('app')}
<div class="page-wrap">
  <button class="back-btn" onclick="navigate('step1')">${IC.back} Back to search</button>
  ${stepProgress(2)}
  <h1 class="page-title">Quick answers</h1>
  <div class="searched-for">
    You searched for <span class="searched-tag">${esc(name)}</span>
  </div>
  ${houseContext()}

  ${list.length
    ? `<div class="qa-list">${list.map(qaCardHtml).join('')}</div>`
    : `<div class="qa-empty">We don't have a quick answer for this yet. The team below can help you directly.</div>`}

  <div class="qa-cta">
    <div>
      <div class="qa-cta-title">${list.length ? 'Still need help?' : 'Who can help you'}</div>
      <div class="qa-cta-sub">See who to contact and how to reach them.</div>
    </div>
    <button class="btn btn-primary qa-cta-btn" onclick="doShowContacts()">Show contacts ${IC.arrowRight}</button>
  </div>
</div>`;
}

function trackAnswerOpen(id, summaryEl) {
  if (!summaryEl.parentElement.open) track('answer_open', { qaId: id, topic: state.selectedProblem?.key });
}

function answerFeedback(id, helpful) {
  track(helpful ? 'answer_helpful' : 'answer_not_helpful', { qaId: id, topic: state.selectedProblem?.key });
  if (!helpful) { doShowContacts(); return; }
  const el = document.getElementById('fb-' + id);
  if (el) el.innerHTML = `<span class="qa-thanks">Glad it helped!</span> <button class="link" type="button" onclick="navigate('step1',{search:'',selectedProblem:null})">Start a new search</button>`;
}

function trackContact(cid, via) { track('contact_click', { topic: cid, meta: { via } }); }

// ── Page: Step 3 (accordion) ────────────────────────────────────
function pageStep3() {
  const r    = state.results;
  const tags = [state.selectedProblem?.name].filter(Boolean);

  return `
${navbar('app')}
<div class="page-wrap">
  <button class="back-btn" onclick="navigate('step2')">${IC.back} Back to answers</button>
  ${stepProgress(3)}
  <h1 class="page-title">${r.length ? `${r.length} contact${r.length!==1?'s':''} can help you` : 'No contact found'}</h1>
  ${r.length ? '<p class="page-subtitle" style="margin-bottom:20px">Choose a contact to see their details.</p>' : ''}

  <p class="search-summary">${tags.map(esc).join(' · ')}</p>
  ${houseContext()}

  ${r.length ? `
  <div class="acc-cards">
    ${r.map((c, i) => accCardHtml(c, i, i === state.expandedCard)).join('')}
  </div>
  ${state.moreContacts ? '' : `<button class="link more-contacts" id="more-btn" type="button" onclick="showMoreContacts()">Not the right person? See the other contacts</button>`}

  ${routeSectionHtml()}` : `
  <div class="empty-state">
    <span class="empty-icon">${icon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/><path d="M8 11h6"/>', 26)}</span>
    <h2>We couldn't find a matching contact</h2>
    <p>We don't have a contact for this topic yet. Try another search and we'll suggest the best fit.</p>
    <button class="btn btn-primary empty-btn" onclick="navigate('step1')">New search</button>
  </div>`}

  <div class="new-search" style="margin-top:24px">
    Not what you need?
    <button class="link" onclick="navigate('step1',{search:'',selectedProblem:null})">Start a new search.</button>
  </div>
</div>`;
}

function accCardHtml(c, idx, expanded) {
  const isBest     = idx === 0;
  const houseLabel = c.wholeCampus ? 'Whole campus' : state.selectedHouse;
  const status     = openStatus(c);

  const header = `
    <div class="acc-header" onclick="toggleCard(${idx})">
      <span class="acc-avatar">${icon(CONTACT_ICONS[c.id] || DEFAULT_ICON, 22)}</span>
      <div class="acc-header-left">
        <div class="acc-badges">
          ${isBest ? '<span class="best-badge">Best match</span>' : ''}
          ${status ? `<span class="status-badge ${status.open ? 'is-open' : 'is-closed'}"><i></i>${esc(status.text)}</span>` : ''}
        </div>
        <div class="acc-name">${esc(c.name)}</div>
        <div class="acc-subtitle">${esc(houseLabel)} · ${esc(c.subtitle)}</div>
      </div>
      <span class="acc-chevron">${expanded ? IC.chevUp : IC.chevDown}</span>
    </div>`;

  if (!expanded) return `<div class="acc-card" id="acc-${idx}">${header}</div>`;

  const infoGrid = `
    <div class="acc-info-grid">
      <div>
        <div class="acc-info-label">Opening hours</div>
        <div class="acc-info-value">${esc(c.hours)}</div>
      </div>
      ${c.location ? `<div>
        <div class="acc-info-label">Where to find them</div>
        <div class="acc-info-value">${esc(c.location)}</div>
      </div>` : '<div></div>'}
      ${c.languages ? `<div>
        <div class="acc-info-label">Languages</div>
        <div class="acc-info-value">${esc(c.languages)}</div>
      </div>` : '<div></div>'}
    </div>`;

  const contactRow = (c.email || c.phone) ? `
    <div class="acc-contact-row">
      <div class="acc-contact-data">
        ${c.email ? `<div><strong>Email</strong> <a class="contact-link" href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>` : ''}
        ${c.phone ? `<div><strong>Phone</strong> ${phoneLink(c.phone)}</div>` : ''}
      </div>
      <div class="acc-actions">
        ${c.phone ? `<a class="contact-btn" href="tel:${esc(String(c.phone).replace(/[^+\d]/g, ''))}" onclick="trackContact('${esc(c.id)}','call')">${IC.phone} Call</a>` : ''}
        ${c.email ? mailChoice(c.email, c.id) : ''}
        ${c.email ? `<button class="btn-copy-email" id="copy-btn-${idx}" onclick="trackContact('${esc(c.id)}','copy');copyEmail('${esc(c.email)}',${idx})">${IC.copy} Copy email</button>` : ''}
      </div>
    </div>` : '';

  return `
    <div class="acc-card expanded" id="acc-${idx}">
      ${header}
      <div class="acc-body">
        ${infoGrid}
        ${contactRow}
      </div>
    </div>`;
}

// ── Event handlers ─────────────────────────────────────────────
function doSearch() {
  const q = document.getElementById('search-q')?.value?.trim();
  if (!q) return;
  state.search = q;
  state.selectedProblem = searchByQuery(q);
  state.selectedQaId = null;
  track('search', { query: q, topic: state.selectedProblem?.key, meta: { source: 'typed', matched: !!matchContact(q) } });
  navigate('step2');
}

function selectProblem(idx) {
  const p = COMMON_PROBLEMS[idx];
  state.selectedProblem = p;
  state.search = p.name;
  state.selectedQaId = null;
  track('search', { query: p.name, topic: p.key, meta: { source: 'common', matched: true } });
  navigate('step2');
}

function doShowContacts() {
  state.results      = buildResults(state.selectedProblem);
  state.expandedCard = 0;
  state.routeCard    = 0;
  state.moreContacts = false;
  track('contacts_view', { topic: state.selectedProblem?.key, meta: { from: 'answers' } });
  navigate('step3');
}

// "Not the right person?": add every other contact (except security) after the suggested ones
function showMoreContacts() {
  const shown  = new Set(state.results.map(c => c.id));
  const others = Object.values(CONTACTS).filter(c => !shown.has(c.id) && c.id !== 'security');
  state.results      = [...state.results, ...others];
  state.moreContacts = true;
  track('more_contacts', { topic: state.selectedProblem?.key });
  document.getElementById('more-btn')?.remove();
  const cardsEl = document.querySelector('.acc-cards');
  if (cardsEl) cardsEl.innerHTML = state.results.map((c, i) => accCardHtml(c, i, i === state.expandedCard)).join('');
}

function toggleCard(idx) {
  state.expandedCard = state.expandedCard === idx ? null : idx;
  // The route map follows the contact that was opened last
  if (state.expandedCard !== null && state.routeCard !== state.expandedCard) { state.routeCard = state.expandedCard; updateRoute(); }
  // Re-render only the cards section to avoid scroll-to-top
  const cardsEl = document.querySelector('.acc-cards');
  if (cardsEl) {
    cardsEl.innerHTML = state.results.map((c, i) =>
      accCardHtml(c, i, i === state.expandedCard)
    ).join('');
  }
}

function copyEmail(email, idx) {
  const finish = (ok) => {
    const btn = document.getElementById(`copy-btn-${idx}`);
    if (!btn) return;
    btn.innerHTML = `${IC.copy} ${ok ? 'Copied!' : 'Copy email'}`;
    if (ok) {
      btn.classList.add('copied');
      setTimeout(() => { btn.innerHTML = `${IC.copy} Copy email`; btn.classList.remove('copied'); }, 2000);
    }
  };
  if (navigator.clipboard) {
    navigator.clipboard.writeText(email).then(() => finish(true)).catch(() => finish(false));
  } else {
    const ta = Object.assign(document.createElement('textarea'), { value: email });
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    finish(true);
  }
}

// ── Embedded campus map ────────────────────────────────────────
// A cover sits over the map until clicked, so scrolling the page doesn't zoom or rotate it by accident.
// On touch screens the embedded map is only a preview: tapping it opens the full-screen map,
// which leaves room for gestures and never traps page scrolling.
const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;
function unlockMap() {
  if (IS_TOUCH) { location.href = 'cite-u-3d/index.html'; return; }
  document.getElementById('map-frame')?.classList.add('active');
}
function lockMap()   { document.getElementById('map-frame')?.classList.remove('active'); }

// Touch screens have no "mouse leaves": lock again on a tap anywhere outside the map.
document.addEventListener('pointerdown', e => { if (!e.target.closest('#map-frame')) lockMap(); });

// ── Search autocomplete ────────────────────────────────────────
function updateDropdown() {
  const q  = document.getElementById('search-q')?.value?.trim().toLowerCase() || '';
  const dd = document.getElementById('search-dropdown');
  if (!dd) return;
  if (!q) { dd.style.display = 'none'; return; }

  const matchProblems = COMMON_PROBLEMS.filter(p =>
    p.name.toLowerCase().includes(q) || p.dept.toLowerCase().includes(q)
  );
  const matchQA = QUICK_ANSWERS.filter(qa =>
    qa.question.toLowerCase().includes(q) || qa.keywords.some(k => k.includes(q))
  );

  if (!matchProblems.length && !matchQA.length) {
    dd.innerHTML = `<div class="dd-empty">No suggestion for “${esc(q)}”. Press <strong>Search</strong> and we'll point you to the best team.</div>`;
    dd.style.display = 'block';
    return;
  }

  let html = '';
  if (matchProblems.length) {
    html += `<div class="dd-section">Sections</div>`;
    matchProblems.forEach(p => {
      const idx = COMMON_PROBLEMS.indexOf(p);
      html += `<div class="dd-item" onmousedown="selectProblem(${idx})">
        <span class="dd-item-icon">${IC.ddSection}</span>
        <span style="flex:1">${esc(p.name)}</span>
        <span class="dd-item-dept">${esc(p.dept)}</span>
      </div>`;
    });
  }
  if (matchQA.length) {
    html += `<div class="dd-section">Quick answers</div>`;
    matchQA.forEach(qa => {
      html += `<div class="dd-item" onmousedown="selectQuickAnswer('${esc(qa.id)}')">
        <span class="dd-item-icon">${IC.ddQA}</span>
        <div>
          <div class="dd-qa-q">${esc(qa.question)}</div>
          <div class="dd-qa-a">${esc(qa.answer)}</div>
        </div>
      </div>`;
    });
  }

  dd.innerHTML = html;
  dd.style.display = 'block';
}

function hideDropdown() {
  const dd = document.getElementById('search-dropdown');
  if (dd) dd.style.display = 'none';
}

function selectQuickAnswer(qaId) {
  const qa = QUICK_ANSWERS.find(q => q.id === qaId);
  if (!qa) return;
  state.search = qa.question;
  state.selectedProblem = { name: qa.question, dept: CONTACTS[qa.key]?.role || '', key: qa.key };
  state.selectedQaId = qa.id;
  track('search', { query: qa.question, topic: qa.key, qaId: qa.id, meta: { source: 'suggestion', matched: true } });
  navigate('step2');
}

// ── Page: Admin (usage dashboard) ──────────────────────────────
// Read-only view of the anonymous events. Access is enforced by the database (row-level security),
// this page just hides itself from non-admins.
let adminEvents = [];

function pageAdmin() {
  return `
${navbar('app')}
<div class="page-wrap admin-page">
  <button class="back-btn" onclick="navigate('step1')">${IC.back} Back to the site</button>
  <h1 class="page-title">Usage dashboard</h1>
  <p class="page-subtitle">What residents search for and whether the answers help. Anonymous: no names or emails are stored.</p>
  <div class="admin-range">
    ${[7, 30, 90].map(d => `<button class="chip ${state.adminDays === d ? 'active' : ''}" onclick="setAdminDays(${d})">Last ${d} days</button>`).join('')}
    <button class="btn btn-outline btn-sm" id="csv-btn" type="button" onclick="downloadEvents()" disabled>Download CSV</button>
  </div>
  <div id="admin-body" aria-live="polite">
    <div class="skel-stack"><div class="skel skel-bar"></div><div class="skel-grid">${'<div class="skel skel-card"></div>'.repeat(3)}</div></div>
  </div>
</div>`;
}

function setAdminDays(d) { state.adminDays = d; renderApp(); }

async function loadAdmin() {
  const body = document.getElementById('admin-body');
  if (!body) return;
  const since = new Date(Date.now() - state.adminDays * 864e5).toISOString();
  const events = [];
  // The API returns at most 1000 rows per request: read page by page (capped at 10,000 events)
  for (let from = 0; from < 10000; from += 1000) {
    const { data, error } = await supabaseClient.from('search_events')
      .select('created_at, event, query, topic, qa_id, house_id, meta')
      .gte('created_at', since).order('created_at', { ascending: false }).range(from, from + 999);
    if (state.view !== 'admin') return;
    if (error) {
      body.innerHTML = `<div class="empty-state"><h2>The data could not be loaded</h2><p>Check that the SQL migration has been run and that your account is marked as admin.</p></div>`;
      return;
    }
    events.push(...data);
    if (data.length < 1000) break;
  }
  adminEvents = events;
  document.getElementById('csv-btn')?.removeAttribute('disabled');
  body.innerHTML = adminHtml(events);
}

const pctOf = (n, d) => d ? Math.round(n / d * 100) + '%' : '—';

function barRows(rows, empty = 'No data yet.') {
  if (!rows.length) return `<p class="admin-empty">${empty}</p>`;
  const max = Math.max(...rows.map(r => r[1]));
  return `<div class="bars">${rows.map(([label, n, extra]) => `
    <div class="bar-row" title="${esc(label)}: ${n}">
      <span class="bar-label">${esc(label)}${extra ? ` <em>${esc(extra)}</em>` : ''}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${Math.max(2, n / max * 100)}%"></span></span>
      <span class="bar-val">${n}</span>
    </div>`).join('')}</div>`;
}

function countBy(list, keyFn) {
  const m = new Map();
  for (const x of list) { const k = keyFn(x); if (k == null || k === '') continue; m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((p, q) => q[1] - p[1]);
}

function adminHtml(events) {
  const of_       = name => events.filter(e => e.event === name);
  const searches  = of_('search');
  const unmatched = searches.filter(e => e.meta?.matched === false);
  const yes = of_('answer_helpful').length, no = of_('answer_not_helpful').length;
  const houseName = id => Object.keys(HOUSE_IDS).find(n => HOUSE_IDS[n] === id) || 'Unknown';
  const topicName = k => CONTACTS[k]?.name || k;
  const norm      = q => String(q || '').toLowerCase().replace(/\s+/g, ' ').trim();

  const kpi = (label, value, sub = '') => `<div class="kpi"><div class="kpi-val">${value}</div><div class="kpi-label">${label}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ''}</div>`;
  const kpis = [
    kpi('Searches', searches.length),
    kpi('Not understood', pctOf(unmatched.length, searches.length), `${unmatched.length} searches with no matching topic`),
    kpi('Answer helped', pctOf(yes, yes + no), `${yes} yes · ${no} no`),
    kpi('Went on to contacts', pctOf(of_('contacts_view').length, searches.length)),
    kpi('Contact actions', of_('contact_click').length, 'call, email or copy'),
  ].join('');

  const topQueries = countBy(searches, e => norm(e.query)).slice(0, 15)
    .map(([q, n]) => [q, n, searches.find(e => norm(e.query) === q)?.meta?.matched === false ? 'not understood' : '']);
  const topUnmatched = countBy(unmatched, e => norm(e.query)).slice(0, 15);

  // Per answer: opened / helped / not helped
  const ids = [...new Set(events.filter(e => e.qa_id).map(e => e.qa_id))];
  const answerRows = ids.map(id => {
    const mine = events.filter(e => e.qa_id === id);
    const o = mine.filter(e => e.event === 'answer_open').length;
    const y = mine.filter(e => e.event === 'answer_helpful').length;
    const n = mine.filter(e => e.event === 'answer_not_helpful').length;
    return { q: QUICK_ANSWERS.find(x => String(x.id) === id)?.question || `(answer ${id}, removed)`, o, y, n };
  }).sort((p, q) => (q.y + q.n + q.o) - (p.y + p.n + p.o));

  // Searches per day (a column per day over the chosen period)
  const days = [];
  for (let i = state.adminDays - 1; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
  const perDay = Object.fromEntries(days.map(d => [d, 0]));
  searches.forEach(e => { const d = e.created_at.slice(0, 10); if (d in perDay) perDay[d]++; });
  const maxDay = Math.max(1, ...Object.values(perDay));
  const spark = `<div class="spark" role="img" aria-label="Searches per day">${days.map(d =>
    `<span class="spark-col" title="${d}: ${perDay[d]} search${perDay[d] === 1 ? '' : 'es'}" style="height:${Math.max(3, perDay[d] / maxDay * 100)}%"></span>`).join('')}</div>
    <div class="spark-axis"><span>${days[0]}</span><span>${days[days.length - 1]}</span></div>`;

  return `
  <div class="kpis">${kpis}</div>
  <div class="admin-grid">
    <section class="admin-card wide"><h2>Searches per day</h2>${spark}</section>
    <section class="admin-card"><h2>Most frequent searches</h2>${barRows(topQueries)}</section>
    <section class="admin-card"><h2>Searches we did not understand</h2>
      <p class="admin-hint">These went to Reception by default: the best candidates for new answers or keywords.</p>
      ${barRows(topUnmatched, 'None. Every search matched a topic.')}</section>
    <section class="admin-card"><h2>By topic</h2>${barRows(countBy(searches, e => e.topic).map(([k, n]) => [topicName(k), n]))}</section>
    <section class="admin-card"><h2>By house</h2>${barRows(countBy(events, e => e.house_id).map(([id, n]) => [houseName(id), n]))}
      <p class="admin-hint">All events, including the houses residents looked at.</p></section>
    <section class="admin-card wide"><h2>Answers: do they help?</h2>
      ${answerRows.length ? `<div class="table-wrap"><table class="admin-table">
        <thead><tr><th>Answer</th><th>Opened</th><th>Helped</th><th>Not helped</th><th>Helped %</th></tr></thead>
        <tbody>${answerRows.map(r => `<tr><td>${esc(r.q)}</td><td>${r.o}</td><td>${r.y}</td><td>${r.n}</td><td>${pctOf(r.y, r.y + r.n)}</td></tr>`).join('')}</tbody>
      </table></div>` : '<p class="admin-empty">No answer has been opened yet.</p>'}
    </section>
  </div>
  <p class="admin-hint">${events.length} events in this period${events.length >= 10000 ? ' (capped at 10,000: shorten the period)' : ''}.</p>`;
}

function downloadEvents() {
  const cell = v => {
    let s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stops spreadsheets from running a search text as a formula
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const houseName = id => Object.keys(HOUSE_IDS).find(n => HOUSE_IDS[n] === id) || '';
  const head = ['created_at', 'event', 'query', 'topic', 'qa_id', 'house', 'meta'];
  const rows = adminEvents.map(e => [e.created_at, e.event, e.query, e.topic, e.qa_id, houseName(e.house_id), e.meta].map(cell).join(','));
  const blob = new Blob(['\ufeff' + [head.join(','), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `fast-track-usage-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// ── Page: About us (project timeline) ──────────────────────────
// A presentation of the project: one step at a time, arrow keys / click / swipe to move.
// All the text comes from about-timeline.js. No login needed.
// Line drawings for the About page (same style as the other icons)
const ABOUT_ICONS = {
  assume:   '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  discover: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 10h8"/><path d="M8 14h5"/>',
  solve:    '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  need:     '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  person:   '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  persona:  '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  suitcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect x="2" y="6" width="20" height="14" rx="2"/>',
  droplet:  '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  bell:     '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  shield:   '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  help:     '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  alert:    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  personCheck: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  globe:    '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  clock:    '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  search:   '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  pen:      '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  mail:     '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  bulb:     '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
};

// The persona slide: persona → problem → confusion, then what the persona needs. Almost no text.
function personaBodyHtml(s) {
  const ic = (name, size = 28) => icon(ABOUT_ICONS[name] || ABOUT_ICONS.help, size);
  const arrow = '<span class="pj-arrow" aria-hidden="true">' + IC.arrowRight + '</span>';
  const options = (s.confusion?.options || []).map(o => `<span class="pj-option"><span class="pj-option-icon">${ic(o.icon, 24)}</span>${esc(o.label)}</span>`).join('');
  return `
  <div class="tl-body tl-persona">
    <p class="tl-headline">${esc(s.headline)}</p>
    <div class="pj">
      <div class="pj-card pj-who">
        <span class="pj-avatar">${ic('person', 56)}<span class="pj-badge pj-badge-bag">${ic('suitcase', 18)}</span><span class="pj-badge pj-badge-mood">?</span></span>
        <div class="pj-name">${esc(s.persona?.name || '')}</div>
        <div class="pj-sub">${esc(s.persona?.mood || '')}</div>
      </div>
      ${arrow}
      <div class="pj-card pj-issue">
        <span class="pj-issue-icon">${ic(s.issue?.icon || 'alert', 44)}</span>
        <div class="pj-name">${esc(s.issue?.label || '')}</div>
        <span class="pj-tag">${esc(s.issue?.tag || '')}</span>
      </div>
      ${arrow}
      <div class="pj-card pj-confused">
        <div class="pj-thought">${esc(s.confusion?.thought || '')}</div>
        <div class="pj-options">${options}</div>
      </div>
    </div>
    <div class="pj-needs-label">${esc(s.needsLabel || '')}</div>
    <div class="pj-needs">${(s.needs || []).map((n, i) => `<div class="pj-need"><span class="pj-need-num">${i + 1}</span><span class="pj-need-icon">${ic(n.icon, 26)}</span>${esc(n.label)}</div>`).join('')}</div>
  </div>`;
}

function pageAbout() {
  return `
${navbar('about')}
<main class="about-page" id="about-root" aria-label="Project story">
  <header class="about-head">
    <h1 class="about-title">About us</h1>
    <div class="about-count" id="about-count-top" aria-hidden="true"></div>
  </header>
  <div id="about-body">${aboutBodyHtml()}</div>
</main>`;
}

function aboutBodyHtml() {
  const steps = ABOUT_TIMELINE, last = steps.length - 1;
  const cur = Math.min(Math.max(state.aboutStep, 0), last);

  // "5/5" becomes five people, all highlighted (any "a/b" works)
  const people = value => {
    const m = /^(\d+)\/(\d+)$/.exec(String(value).trim());
    if (!m || Number(m[2]) > 12) return '';
    const person = icon(ABOUT_ICONS.person, 26);
    return `<span class="tl-people" aria-hidden="true">${Array.from({ length: Number(m[2]) }, (_, k) => `<span class="${k < Number(m[1]) ? 'on' : ''}">${person}</span>`).join('')}</span>`;
  };
  const crops = ['18% 22%', '82% 30%', '50% 12%', '50% 58%', '30% 82%']; // a different part of the campus photo for each part

  const detail = (s, idx) => {
    const live  = s.live ? `<a class="btn btn-primary tl-live" href="${esc(s.live.href || ABOUT_LIVE_HOME)}"${s.live.newTab ? ' target="_blank" rel="noopener"' : ''}>${esc(s.live.label || 'See it live')} ${IC.arrowRight}</a>` : '';
    const stat  = s.stat ? `<div class="tl-stat">${people(s.stat.value)}<div class="tl-stat-row"><span class="tl-stat-val">${esc(s.stat.value)}</span><span class="tl-stat-text">${esc(s.stat.text)}</span></div></div>` : '';
    const quote = s.quote ? `<figure class="tl-quote"><blockquote>${esc(s.quote.text)}</blockquote><figcaption>${esc(s.quote.author)}</figcaption></figure>` : '';
    const image = s.image ? `<img class="tl-image" src="${esc(s.image.src)}" alt="${esc(s.image.alt || '')}">` : '';
    const learned = s.learned ? `<div class="tl-learned"><span class="tl-learned-icon">${icon(ABOUT_ICONS.bulb, 24)}</span><div><span class="tl-learned-label">${esc(s.learnedLabel || 'What we learned')}</span>${esc(s.learned)}</div></div>` : '';
    const points = `<ul class="tl-bullets">${(s.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>`;
    // A part with a number, a quote or an image is laid out in two balanced columns (text and points | visuals),
    // with the lesson across the full width underneath. The other parts keep text on the left and points on the right.
    const body = s.layout === 'persona' ? personaBodyHtml(s) : (s.stat || s.quote || s.image)
      ? `<div class="tl-body tl-split">
          <div class="tl-col"><p class="tl-headline">${esc(s.headline)}</p>${points}</div>
          <div class="tl-col">${stat}${quote}${image}</div>
          ${learned}${live}
        </div>`
      : `<div class="tl-body">
          <div class="tl-main"><p class="tl-headline">${esc(s.headline)}</p>${learned}${live}</div>
          ${points}
        </div>`;
    const art = ABOUT_ICONS[s.icon] ? `<span class="tl-banner-icon" aria-hidden="true">${icon(ABOUT_ICONS[s.icon], 64)}</span>` : '';
    return `
    <section class="tl-detail" id="tl-panel" role="tabpanel" aria-labelledby="tl-tab-${idx}" aria-live="polite">
      <header class="tl-banner" style="--pos:${crops[idx % crops.length]}">
        <span class="tl-bignum">${String(idx + 1).padStart(2, '0')}</span>
        <h2 class="tl-h">${esc(s.title)}</h2>
        ${art}
      </header>
      ${body}
    </section>`;
  };

  const nodes = steps.map((s, i) => `
    <div class="tl-step ${i < cur ? 'done' : ''} ${i === cur ? 'active' : ''}">
      <button class="tl-node" type="button" role="tab" id="tl-tab-${i}" aria-selected="${i === cur}" aria-controls="tl-panel" tabindex="${i === cur ? 0 : -1}" onclick="setAboutStep(${i}, true)">
        <span class="tl-dot">${i + 1}</span>
        <span class="tl-title">${esc(s.title)}</span>
      </button>
      ${i === cur ? detail(s, i) : ''}
    </div>`).join('');

  return `
  <div class="tl" role="tablist" aria-label="Project story" style="--tl-n:${steps.length}">${nodes}</div>
  <div class="tl-controls">
    <button class="btn btn-outline tl-nav" type="button" onclick="setAboutStep(${cur - 1})" ${cur === 0 ? 'disabled' : ''} aria-label="Previous part">${IC.back} Previous</button>
    <div class="about-count">${cur + 1} / ${steps.length}</div>
    <button class="btn btn-primary tl-nav" type="button" onclick="setAboutStep(${cur + 1})" ${cur === last ? 'disabled' : ''} aria-label="Next part">Next ${IC.arrowRight}</button>
  </div>
  <p class="about-hint">Use the ← → keys, click a part, or swipe.</p>`;
}

// Moves to a step. `focus` puts the keyboard focus back on that step's tab after the redraw.
function setAboutStep(i, focus = false) {
  const last = ABOUT_TIMELINE.length - 1;
  state.aboutStep = Math.min(Math.max(i, 0), last);
  history.replaceState(null, '', '#about/' + (state.aboutStep + 1));
  const body = document.getElementById('about-body');
  if (!body) return;
  body.innerHTML = aboutBodyHtml();
  const top = document.getElementById('about-count-top');
  if (top) top.textContent = (state.aboutStep + 1) + ' / ' + ABOUT_TIMELINE.length;
  if (focus) document.getElementById('tl-tab-' + state.aboutStep)?.focus({ preventScroll: true });
}

// "#about/4" in the address opens the timeline on step 4 (returns null for any other address)
function aboutFromHash() {
  const m = /^#about(?:\/(\d+))?$/.exec(location.hash);
  if (!m) return null;
  const n = m[1] ? Number(m[1]) - 1 : 0;
  return Math.min(Math.max(n, 0), ABOUT_TIMELINE.length - 1);
}

document.addEventListener('keydown', e => {
  if (state.view !== 'about' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.('input, select, textarea, a, summary')) return;
  const keys = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };
  if (e.key in keys)        { e.preventDefault(); setAboutStep(state.aboutStep + keys[e.key], true); }
  else if (e.key === 'Home') { e.preventDefault(); setAboutStep(0, true); }
  else if (e.key === 'End')  { e.preventDefault(); setAboutStep(ABOUT_TIMELINE.length - 1, true); }
});

// Swipe: a mostly horizontal drag of 60px or more changes step
let swipeStart = null;
document.addEventListener('touchstart', e => {
  swipeStart = state.view === 'about' && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!swipeStart || state.view !== 'about') return;
  const t = e.changedTouches[0], dx = t.clientX - swipeStart.x, dy = t.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5) setAboutStep(state.aboutStep + (dx < 0 ? 1 : -1));
}, { passive: true });

// ── Page: Q&A (final pitch slides) ─────────────────────────────
// Content comes from qa-data.js. No login needed. Address: "#qa/3".
function qaFromHash() {
  const m = /^#qa(?:\/(\d+))?$/.exec(location.hash);
  if (!m) return null;
  return Math.min(Math.max((parseInt(m[1], 10) || 1) - 1, 0), QA_SLIDES.length - 1);
}

function qaBodyHtml() {
  const last = QA_SLIDES.length - 1;
  const cur = Math.min(Math.max(state.qaStep, 0), last);
  const s = QA_SLIDES[cur];
  const tabs = QA_GROUPS.map((g, gi) => {
    const first = QA_SLIDES.findIndex(x => x.group === gi);
    return `<button class="qa-tab" type="button" role="tab" aria-selected="${gi === s.group}" onclick="setQaStep(${first})"><b>${g.q}</b><span>${esc(g.label)}</span></button>`;
  }).join('');
  const inGroup = QA_SLIDES.filter(x => x.group === s.group);
  const sub = inGroup.length > 1 ? ` <span class="qa-sub">${inGroup.indexOf(s) + 1}/${inGroup.length}</span>` : '';
  return `
  <div class="qa-tabs" role="tablist" aria-label="Questions">${tabs}</div>
  <section class="qa-slide" role="tabpanel" aria-live="polite">
    <div class="qa-kicker">${esc(s.kicker)}${sub}</div>
    <h2 class="qa-title">${esc(s.title)}</h2>
    ${s.html || '<div class="qa-empty">Answer still to be written.</div>'}
  </section>
  <div class="tl-controls">
    <button class="btn btn-outline tl-nav" type="button" onclick="setQaStep(${cur - 1})" ${cur === 0 ? 'disabled' : ''}>${IC.back} Previous</button>
    <div class="about-count">${cur + 1} / ${QA_SLIDES.length}</div>
    <button class="btn btn-primary tl-nav" type="button" onclick="setQaStep(${cur + 1})" ${cur === last ? 'disabled' : ''}>Next ${IC.arrowRight}</button>
  </div>
  <p class="about-hint">Use the ← → keys, click a question, or swipe.</p>`;
}

function pageQa() {
  return `
${navbar('about')}
<main class="about-page qa-page" aria-label="Questions and answers">
  <header class="about-head"><h1 class="about-title">Q&amp;A</h1></header>
  <div id="qa-body">${qaBodyHtml()}</div>
</main>`;
}

function setQaStep(i) {
  state.qaStep = Math.min(Math.max(i, 0), QA_SLIDES.length - 1);
  history.replaceState(null, '', '#qa/' + (state.qaStep + 1));
  const body = document.getElementById('qa-body');
  if (body) body.innerHTML = qaBodyHtml();
}

document.addEventListener('keydown', e => {
  if (state.view !== 'qa' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); setQaStep(state.qaStep + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); setQaStep(state.qaStep - 1); }
});
let qaSwipe = null;
document.addEventListener('touchstart', e => {
  qaSwipe = state.view === 'qa' && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!qaSwipe || state.view !== 'qa') return;
  const dx = e.changedTouches[0].clientX - qaSwipe.x, dy = e.changedTouches[0].clientY - qaSwipe.y;
  qaSwipe = null;
  if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5) setQaStep(state.qaStep + (dx < 0 ? 1 : -1));
}, { passive: true });

// Back / forward and shared "#about/…" / "#qa/…" links
window.addEventListener('hashchange', () => {
  const i = aboutFromHash();
  const q = qaFromHash();
  if (i !== null) { state.aboutStep = i; state.view === 'about' ? renderApp() : navigate('about'); }
  else if (q !== null) { state.qaStep = q; state.view === 'qa' ? renderApp() : navigate('qa'); }
  else if (state.view === 'about' || state.view === 'qa') navigate(state.user ? 'step1' : 'login');
});

// ── Keyboard / event wiring ────────────────────────────────────
function attachKeys() {
  const lEmail = document.getElementById('l-email');
  const lPass  = document.getElementById('l-pass');
  if (lEmail) lEmail.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  if (lPass)  lPass.addEventListener('keydown',  e => { if (e.key === 'Enter') doLogin(); });

  const rPass = document.getElementById('r-pass');
  if (rPass) rPass.addEventListener('keydown', e => { if (e.key === 'Enter') doRegister(); });

  const sq = document.getElementById('search-q');
  if (sq) {
    sq.addEventListener('input', updateDropdown);
    sq.addEventListener('blur',  () => setTimeout(hideDropdown, 150));
  }
}

// ── Render ─────────────────────────────────────────────────────
const AUTH_VIEWS = ['step1','step2','step3','admin'];

function renderApp() {
  if (AUTH_VIEWS.includes(state.view) && !state.user) state.view = 'login';
  if (state.view === 'admin' && !state.user?.isAdmin) state.view = 'step1';
  const pages = { loading: pageLoading, login: pageLogin, register: pageRegister,
                  step1: pageStep1, step2: pageStep2, step3: pageStep3, admin: pageAdmin, about: pageAbout, qa: pageQa };
  const root = document.getElementById('app');
  root.classList.toggle('anim', animateNext);
  animateNext = false;
  root.innerHTML = (pages[state.view] || pageLogin)();
  attachKeys();
  if (state.view === 'step3') updateRoute();
  if (state.view === 'admin') loadAdmin();
  if (state.view === 'about') { const top = document.getElementById('about-count-top'); if (top) top.textContent = (state.aboutStep + 1) + ' / ' + ABOUT_TIMELINE.length; }
}

// ── Spin animation ─────────────────────────────────────────────
const _style = document.createElement('style');
_style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
document.head.appendChild(_style);

// ── Bootstrap ──────────────────────────────────────────────────
async function initApp() {
  renderApp();
  const [, sessionResult] = await Promise.all([
    loadRemoteData(),
    supabaseClient.auth.getSession(),
  ]);
  const session = sessionResult?.data?.session;
  const aboutStart = aboutFromHash(); // opened on a "#about/…" link
  if (aboutStart !== null) state.aboutStep = aboutStart;
  const qaStart = qaFromHash(); // opened on a "#qa/…" link
  if (qaStart !== null) state.qaStep = qaStart;
  const special = aboutStart !== null ? 'about' : qaStart !== null ? 'qa' : null;
  if (session) {
    await loadProfile(session.user);
    navigate(special || 'step1');
  } else {
    navigate(special || 'login');
  }
  supabaseClient.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && AUTH_VIEWS.includes(state.view)) {
      state.user = null;
      navigate('login');
    }
  });
}

initApp();
