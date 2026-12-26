/* ============ Money Tracker · logika aplikacji ============ */
(() => {
  'use strict';

  /* ---------- Stałe ---------- */
  const STORAGE_KEY = 'money-tracker-v1';

  // paleta monochromatyczna (odcienie szarości) — kolejno dla kategorii
  const CATS = [
    { id: 'clothes', label: 'clothes', color: '#fafafa', icon: 'clothes' },
    { id: 'Shopping', label: 'Shopping', color: '#d4d4d8', icon: 'bag' },
    { id: 'Housing', label: 'Housing', color: '#a1a1aa', icon: 'home' },
    { id: 'Transportation', label: 'Transportation', color: '#8a8a93', icon: 'car' },
    { id: 'Entertainment', label: 'Entertainment', color: '#63636b', icon: 'film' },
    { id: 'Others', label: 'Others', color: '#4a4a52', icon: 'dots' },
  ];
  const CAT_MAP = Object.fromEntries(CATS.map(c => [c.id, c]));

  const SOURCES = [
    { id: 'Wynagrodzenie', icon: 'briefcase' },
    { id: 'Freelance', icon: 'laptop' },
    { id: 'Inwestycje', icon: 'trend' },
    { id: 'Prezent', icon: 'gift' },
    { id: 'Zwrot', icon: 'undo' },
    { id: 'Inne', icon: 'dots' },
  ];
  const SOURCE_MAP = Object.fromEntries(SOURCES.map(s => [s.id, s]));

  const ARR = { expense: 'expenses', income: 'incomes', upcoming: 'upcoming', pocket: 'pocket' };

  const MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
  const MONTHS_FULL = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

  /* ---------- Ikony liniowe (monochromatyczne) ---------- */
  const ico = (inner, sw = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICONS = {
    clothes: ico('<path d="M9 4 5 6 3.5 10 6 11.1V20h12v-8.9L20.5 10 19 6l-4-2a3.2 3.2 0 0 1-6 0Z"/>'),
    bag: ico('<path d="M6 8.5h12l1 11.5H5L6 8.5Z"/><path d="M9 8.5v-2a3 3 0 0 1 6 0v2"/>'),
    home: ico('<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>'),
    car: ico('<path d="M4 16v-4l2-5h12l2 5v4"/><path d="M3 16h18v3h-3v-2H6v2H3v-3Z"/>'),
    film: ico('<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M10.5 9.5 15 12l-4.5 2.5Z" fill="currentColor"/>'),
    dots: ico('<circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none"/>'),
    briefcase: ico('<rect x="3.5" y="7.5" width="17" height="11.5" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3.5 12.5h17"/>'),
    laptop: ico('<rect x="5" y="6" width="14" height="9" rx="2"/><path d="M3 18h18"/>'),
    trend: ico('<path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/>'),
    gift: ico('<path d="M4 9.5h16V20H4z"/><path d="M12 9.5V20"/><path d="M4 9.5v-2h16v2"/><path d="M12 7.5C10.5 5 7 5 7 6.7c0 1.5 3 1 5 .8Zm0 0C13.5 5 17 5 17 6.7c0 1.5-3 1-5 .8Z"/>'),
    undo: ico('<path d="M3.5 12a8.5 8.5 0 1 0 3-6.6"/><path d="M3 4v5h5"/>'),
    pencil: ico('<path d="M4 20h4L18.5 9.5a2.12 2.12 0 0 0-3-3L5 17v3Z"/><path d="M13.5 6.5l3 3"/>', 1.8),
    trash: ico('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>', 1.8),
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    receipt: ico('<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8v-17Z"/><path d="M9 8h6"/><path d="M9 12h6"/>', 1.5),
    wallet: ico('<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17"/><path d="M16 14.5h1.5"/>', 1.5),
    calendar: ico('<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16"/><path d="M8 3.5v4"/><path d="M16 3.5v4"/>', 1.5),
  };

  /* ---------- Pomocnicze ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const sum = list => list.reduce((a, b) => a + (Number(b) || 0), 0);
  const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const pad2 = n => String(n).padStart(2, '0');
  const toYMD = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const fromYMD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  const moneyFmt = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const intFmt = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  const compactFmt = new Intl.NumberFormat('pl-PL', { notation: 'compact', maximumFractionDigits: 1 });
  const fmt = v => moneyFmt.format(Number.isFinite(v) ? v : 0);
  const fmtShort = v => (Math.abs(v) >= 1000 ? compactFmt.format(v) + ' zł' : intFmt.format(v) + ' zł');
  const fmtAxis = v => compactFmt.format(v);
  const fmtDate = ymd => { const d = fromYMD(ymd); return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`; };
  const fmtDayMonth = d => `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;

  function plural(n, one, few, many) {
    if (n === 1) return `1 ${one}`;
    const d = n % 10, h = n % 100;
    if (d >= 2 && d <= 4 && !(h >= 12 && h <= 14)) return `${n} ${few}`;
    return `${n} ${many}`;
  }

  function rangeLabel(r) {
    const s = toYMD(r.start), e = toYMD(r.end);
    if (s === e) return new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(r.start);
    if (r.start.getFullYear() === r.end.getFullYear()) return `${fmtDayMonth(r.start)} – ${fmtDayMonth(r.end)} ${r.end.getFullYear()}`;
    return `${fmtDayMonth(r.start)} ${r.start.getFullYear()} – ${fmtDayMonth(r.end)} ${r.end.getFullYear()}`;
  }

  /* ---------- Stan i zapis ---------- */
  let state = loadState();
  const ui = { tab: 'przeglad', period: 'miesiac' };
  const seenRows = new Set();
  const shown = new Map();

  function normalizeItem(x) {
    return {
      id: String(x.id || uid()),
      name: String(x.name || ''),
      amount: Math.abs(num(x.amount)),
      date: /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') ? x.date : toYMD(today()),
      createdAt: num(x.createdAt) || Date.now(),
    };
  }

  function normalizePocketItem(x) {
    const slot = /^\d{4}-\d{2}-\d{2}$/.test(x.slot || '') ? x.slot : '';
    const it = normalizeItem(x);
    return {
      ...it,
      name: String(x.name || 'Kieszonkowe'),
      slot,
      auto: !!x.auto,
    };
  }

  function normalizeState(s) {
    const o = s && typeof s === 'object' ? s : {};
    const cfg = o.pocketCfg && typeof o.pocketCfg === 'object' ? o.pocketCfg : {};
    const cfgAmount = Math.abs(num(cfg.amount));
    return {
      startingBalance: num(o.startingBalance),
      expenses: (Array.isArray(o.expenses) ? o.expenses : []).map(x => ({
        ...normalizeItem(x),
        category: CAT_MAP[x.category] ? x.category : 'Others',
        type: x.type === 'Fixed' ? 'Fixed' : 'Flexible',
      })),
      incomes: (Array.isArray(o.incomes) ? o.incomes : []).map(x => ({
        ...normalizeItem(x),
        source: SOURCE_MAP[x.source] ? x.source : 'Inne',
        type: x.type === 'Fixed' ? 'Fixed' : 'Flexible',
      })),
      upcoming: (Array.isArray(o.upcoming) ? o.upcoming : []).map(x => ({
        ...normalizeItem(x),
        category: CAT_MAP[x.category] ? x.category : 'Others',
        type: x.type === 'Fixed' ? 'Fixed' : 'Flexible',
        paid: !!x.paid,
      })),
      pocket: (Array.isArray(o.pocket) ? o.pocket : []).map(normalizePocketItem),
      pocketCfg: { amount: cfgAmount > 0 ? cfgAmount : 50, enabled: cfg.enabled !== false },
      pocketSince: num(o.pocketSince),
      pocketSlots: (Array.isArray(o.pocketSlots) ? o.pocketSlots : []).map(String),
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object') return normalizeState(s);
      }
    } catch (e) { /* uszkodzone dane — zaczynamy od demo */ }
    return seedState();
  }

  let cloudApi = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('Nie udało się zapisać danych w przeglądarce');
    }
    if (cloudApi) cloudApi.onLocalChange();
  }

  // pierwsze uruchomienie: pusta aplikacja (bez danych przykładowych)
  function seedState() {
    return {
      startingBalance: 0, expenses: [], incomes: [], upcoming: [],
      pocket: [], pocketCfg: { amount: 50, enabled: true }, pocketSince: 0, pocketSlots: [],
    };
  }

  /* ---------- Animowane liczby ---------- */
  function setMoney(key, el, value, opts = {}) {
    if (!el) return;
    const prev = shown.get(key);
    const from = prev ? prev.value : 0;
    if (prev && prev.raf) cancelAnimationFrame(prev.raf);
    const rec = { value: from, raf: 0 };
    shown.set(key, rec);
    if (opts.instant || Math.abs(value - from) < 0.005) {
      el.textContent = fmt(value);
      rec.value = value;
      return;
    }
    const dur = opts.duration || 700;
    const t0 = performance.now();
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      rec.value = from + (value - from) * e;
      el.textContent = fmt(rec.value);
      if (p < 1) rec.raf = requestAnimationFrame(tick);
      else { rec.value = value; el.textContent = fmt(value); }
    };
    rec.raf = requestAnimationFrame(tick);
  }

  const afterInsert = fn => requestAnimationFrame(() => requestAnimationFrame(fn));

  /* ---------- Okresy ---------- */
  function allDatedItems() {
    return [
      ...state.expenses.map(x => ({ date: x.date, amount: x.amount, kind: 'exp' })),
      ...state.incomes.map(x => ({ date: x.date, amount: x.amount, kind: 'inc' })),
      ...state.pocket.map(x => ({ date: x.date, amount: x.amount, kind: 'inc' })),
      ...state.upcoming.filter(x => x.paid).map(x => ({ date: x.date, amount: x.amount, kind: 'up' })),
    ];
  }

  function dataExtent() {
    const t = toYMD(today());
    const dates = allDatedItems().map(x => x.date);
    if (!dates.length) return { min: t, max: t };
    let min = dates.reduce((a, b) => (a < b ? a : b));
    let max = dates.reduce((a, b) => (a > b ? a : b));
    if (max < t) max = t;
    if (min > t) min = t;
    return { min, max };
  }

  function getRange(period) {
    const now = today();
    if (period === 'dzien') return { start: new Date(now), end: new Date(now) };
    if (period === 'tydzien') {
      const dow = (now.getDay() + 6) % 7;
      const s = addDays(now, -dow);
      return { start: s, end: addDays(s, 6) };
    }
    if (period === 'miesiac') return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date(now.getFullYear(), now.getMonth() + 1, 0) };
    if (period === 'rok') return { start: new Date(now.getFullYear(), 0, 1), end: new Date(now.getFullYear(), 11, 31) };
    const { min, max } = dataExtent();
    return { start: fromYMD(min), end: fromYMD(max) };
  }

  const inRange = (date, r) => date >= toYMD(r.start) && date <= toYMD(r.end);

  /* ---------- Saldo konta ---------- */
  function balanceParts() {
    const inc = sum(state.incomes.map(x => x.amount)) + sum(state.pocket.map(x => x.amount));
    const exp = sum(state.expenses.map(x => x.amount));
    const up = sum(state.upcoming.filter(x => x.paid).map(x => x.amount));
    return { inc, exp, up, balance: state.startingBalance + inc - exp - up };
  }

  function metaChip(tone, label, value) {
    return `<span class="meta-chip" style="--tone:${tone}"><i></i>${label} <b>${value}</b></span>`;
  }

  function renderBalanceMetaOnly() {
    const p = balanceParts();
    const plus = v => (v >= 0 ? '+' : '−') + fmt(Math.abs(v));
    $('#balanceMeta').innerHTML = [
      metaChip('#8a8a93', 'Start', fmt(state.startingBalance)),
      metaChip('#ffffff', 'Dochody', plus(p.inc)),
      metaChip('#a1a1aa', 'Wydatki', '−' + fmt(p.exp)),
      metaChip('#d4d4d8', 'Opłacone upcoming', '−' + fmt(p.up)),
    ].join('');
  }

  function renderBalance() {
    const p = balanceParts();
    setMoney('balance', $('#balanceValue'), p.balance, { duration: 750 });
    renderBalanceMetaOnly();
  }

  function pulseBalance(dir, delta) {
    const el = $('#balanceValue');
    if (!el) return;
    el.classList.remove('pulse-up', 'pulse-down');
    void el.offsetWidth;
    el.classList.add(dir === 'up' ? 'pulse-up' : 'pulse-down');
    const hero = el.closest('.hero');
    const old = hero.querySelector('.delta-float');
    if (old) old.remove();
    const d = document.createElement('span');
    d.className = 'delta-float ' + (delta >= 0 ? 'pos' : 'neg');
    d.textContent = (delta >= 0 ? '+' : '−') + fmt(Math.abs(delta));
    hero.appendChild(d);
    d.addEventListener('animationend', () => d.remove());
  }

  /* ---------- Torba dolna (toast) ---------- */
  let toastTimer = 0;
  function toast(msg, undoFn) {
    const box = $('#toast');
    box.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = msg;
    box.appendChild(span);
    if (undoFn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Cofnij';
      btn.addEventListener('click', () => { hideToast(); undoFn(); }, { once: true });
      box.appendChild(btn);
    }
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, undoFn ? 5200 : 2600);
  }
  function hideToast() { $('#toast').classList.remove('show'); }

  /* ---------- Filtry i podsumowania ---------- */
  function renderFilters(r) {
    $$('#periodSeg button').forEach(b => b.classList.toggle('active', b.dataset.period === ui.period));
    $('#periodRange').textContent = rangeLabel(r);
  }

  function renderSummary(r) {
    const exps = state.expenses.filter(x => inRange(x.date, r));
    const incs = [...state.incomes, ...state.pocket].filter(x => inRange(x.date, r));
    const expT = sum(exps.map(x => x.amount));
    const incT = sum(incs.map(x => x.amount));
    const left = incT - expT;
    setMoney('sumExp', $('#sumExpense'), expT);
    setMoney('sumInc', $('#sumIncome'), incT);
    setMoney('sumLeft', $('#sumLeft'), left, { duration: 800 });
    $('#sumLeft').classList.toggle('negative', left < 0);
    $('#sumExpenseSub').textContent = exps.length ? plural(exps.length, 'transakcja', 'transakcje', 'transakcji') + ' w wybranym okresie' : 'Brak transakcji w tym okresie';
    $('#sumIncomeSub').textContent = incs.length ? plural(incs.length, 'transakcja', 'transakcje', 'transakcji') + ' w wybranym okresie' : 'Brak transakcji w tym okresie';
    let sub = 'Brak dochodów w tym okresie';
    if (incT > 0) {
      const pct = Math.round((left / incT) * 100);
      sub = left >= 0 ? `Zostaje ${pct}% dochodów` : `Wydatki przekraczają dochody o ${fmt(Math.abs(left))}`;
    } else if (expT > 0) {
      sub = 'Wydatki bez dochodów w tym okresie';
    }
    $('#sumLeftSub').textContent = sub;
  }

  /* ---------- Wykres: donut kategorii ---------- */
  function renderDonut(r) {
    const exps = state.expenses.filter(x => inRange(x.date, r));
    const total = sum(exps.map(x => x.amount));
    const byCat = CATS.map(c => ({ ...c, value: sum(exps.filter(x => x.category === c.id).map(x => x.amount)) }))
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value);
    const R = 58, C = 2 * Math.PI * R;
    setMoney('donutTotal', $('#donutTotal'), total, { duration: 750 });
    $('#donutSub').textContent = exps.length ? `Udział kategorii · ${rangeLabel(r)}` : 'Brak wydatków w tym okresie';
    const wrap = $('#donutChart');
    const legend = $('#donutLegend');
    if (!total) {
      wrap.innerHTML = `<svg viewBox="0 0 160 160" role="img" aria-label="Brak wydatków"><circle class="donut-track" cx="80" cy="80" r="${R}" stroke-width="18"/></svg>`;
      legend.innerHTML = '<li class="legend-empty">Dodaj wydatek, aby zobaczyć podział na kategorie.</li>';
      return;
    }
    const gap = byCat.length > 1 ? 14 : 0;
    let offset = 0;
    const segs = byCat.map(c => {
      const frac = c.value / total;
      const len = Math.max(frac * C - gap, 5);
      const off = -offset;
      offset += frac * C;
      return `<circle class="donut-seg" cx="80" cy="80" r="${R}" stroke="${c.color}" stroke-width="18" stroke-dasharray="0.01 ${C.toFixed(2)}" data-dash="${len.toFixed(2)} ${(C - len).toFixed(2)}" data-off="${off.toFixed(2)}"><title>${esc(c.label)}: ${fmt(c.value)}</title></circle>`;
    }).join('');
    wrap.innerHTML = `<svg viewBox="0 0 160 160" role="img" aria-label="Wydatki według kategorii"><circle class="donut-track" cx="80" cy="80" r="${R}" stroke-width="18"/>${segs}</svg>`;
    legend.innerHTML = byCat.map((c, i) => `<li style="animation-delay:${60 + i * 50}ms"><span class="dot" style="--c:${c.color}"></span><span class="l-name">${esc(c.label)}</span><span class="l-val">${fmt(c.value)}</span><span class="l-pct">${Math.round((c.value / total) * 100)}%</span></li>`).join('');
    const segEls = $$('.donut-seg', wrap);
    afterInsert(() => segEls.forEach(el => {
      el.style.strokeDasharray = el.dataset.dash;
      el.style.strokeDashoffset = el.dataset.off;
    }));
  }

  /* ---------- Wykres: saldo w czasie ---------- */
  function smoothLine(points) {
    if (points.length < 2) return '';
    const f = n => n.toFixed(2);
    if (points.length === 2) return `M${f(points[0][0])},${f(points[0][1])} L${f(points[1][0])},${f(points[1][1])}`;
    let d = `M${f(points[0][0])},${f(points[0][1])}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }

  function renderBalanceChart(r) {
    const now = today();
    let start = new Date(r.start), end = new Date(r.end);
    let sub = '';
    if (ui.period === 'dzien') {
      start = addDays(now, -6);
      end = new Date(now);
      sub = 'Ostatnie 7 dni · stan na dziś';
    }
    if (end > now) end = new Date(now);
    if (start > end) start = new Date(end);
    if (!sub) sub = rangeLabel({ start, end });

    const sY = toYMD(start), eY = toYMD(end);
    const daily = new Map();
    let base = state.startingBalance;
    for (const it of allDatedItems()) {
      const delta = it.kind === 'inc' ? it.amount : -it.amount;
      if (it.date < sY) base += delta;
      else if (it.date <= eY) daily.set(it.date, (daily.get(it.date) || 0) + delta);
    }
    const series = [];
    let cur = new Date(start);
    let val = base;
    let guard = 0;
    while (toYMD(cur) <= eY && guard++ < 4000) {
      val += daily.get(toYMD(cur)) || 0;
      series.push({ date: new Date(cur), value: val });
      cur = addDays(cur, 1);
    }
    const step = Math.max(1, Math.ceil(series.length / 90));
    let raw = series.filter((_, i) => i % step === 0 || i === series.length - 1);

    const body = $('#balanceChart');
    $('#balanceChartSub').textContent = sub;
    const lastVal = raw[raw.length - 1].value;
    setMoney('balChartKpi', $('#balanceChartKpi'), lastVal, { duration: 900 });
    if (!raw.length) { body.innerHTML = '<div class="chart-empty">Brak danych w tym okresie.</div>'; return; }
    const flat = raw.length === 1;
    if (flat) raw = [{ date: start, value: raw[0].value }, { date: end, value: raw[0].value }];

    const W = 640, H = 240, padL = 54, padR = 16, padT = 16, padB = 30;
    const vals = raw.map(p => p.value);
    let vMin = Math.min(...vals), vMax = Math.max(...vals);
    if (vMax - vMin < 1) {
      const p = Math.max(Math.abs(vMax) * 0.05, 100);
      vMin -= p; vMax += p;
    } else {
      const p = (vMax - vMin) * 0.16;
      vMin -= p; vMax += p;
    }
    const n = raw.length;
    const X = i => padL + (i / (n - 1)) * (W - padL - padR);
    const Y = v => padT + ((vMax - v) / (vMax - vMin)) * (H - padT - padB);
    const pts = raw.map((p, i) => [X(i), Y(p.value)]);

    let grid = '';
    for (let k = 0; k <= 3; k++) {
      const v = vMin + ((vMax - vMin) * k) / 3;
      const gy = Y(v);
      grid += `<line class="grid-line" x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}"/><text x="${padL - 10}" y="${(gy + 4).toFixed(1)}" text-anchor="end">${fmtAxis(v)}</text>`;
    }

    const multiYear = raw[0].date.getFullYear() !== raw[n - 1].date.getFullYear();
    const tickIdx = n <= 5 ? raw.map((_, i) => i) : [...new Set([0, Math.round((n - 1) * 0.25), Math.round((n - 1) * 0.5), Math.round((n - 1) * 0.75), n - 1])];
    const ticks = tickIdx.map(i => {
      const d = raw[i].date;
      const label = multiYear ? `${MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` : `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      return `<text x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">${label}</text>`;
    }).join('');

    const lineD = smoothLine(pts);
    const bottom = H - padB;
    const areaD = `${lineD} L${pts[n - 1][0].toFixed(2)},${bottom} L${pts[0][0].toFixed(2)},${bottom} Z`;
    let plen = 0;
    for (let i = 1; i < pts.length; i++) plen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    plen = Math.ceil(plen * 1.12) + 20;
    const ex = pts[n - 1][0].toFixed(2), ey = pts[n - 1][1].toFixed(2);

    body.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Saldo w czasie">
      <defs>
        <linearGradient id="lineStroke" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8a93"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#a1a1aa"/></linearGradient>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
      </defs>
      ${grid}${ticks}
      <path class="line-area" d="${areaD}" fill="url(#lineFill)"/>
      <path class="line-path" d="${lineD}" style="stroke-dasharray:${plen};stroke-dashoffset:${plen}"/>
      <circle class="line-dot-halo" cx="${ex}" cy="${ey}" r="11"/>
      <circle class="line-dot" cx="${ex}" cy="${ey}" r="4.8"/>
    </svg>`;
    const svg = body.firstElementChild;
    const path = $('.line-path', svg);
    afterInsert(() => {
      path.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)';
      path.style.strokeDashoffset = '0';
      $$('.line-area, .line-dot, .line-dot-halo', svg).forEach(el => el.classList.add('in'));
    });
  }

  /* ---------- Wykres: wydatki w bieżącym tygodniu ---------- */
  function renderWeek() {
    const now = today();
    const dow = (now.getDay() + 6) % 7;
    const mon = addDays(now, -dow);
    const names = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
    const ymdNow = toYMD(now);
    let sumMap = new Map();
    for (const x of state.expenses) sumMap.set(x.date, (sumMap.get(x.date) || 0) + x.amount);
    const totals = Array.from({ length: 7 }, (_, i) => sumMap.get(toYMD(addDays(mon, i))) || 0);
    const max = Math.max(...totals, 1);
    const weekTotal = sum(totals);
    const sun = addDays(mon, 6);
    $('#weekSub').textContent = `Bieżący tydzień · ${fmtDayMonth(mon)} – ${fmtDayMonth(sun)}`;
    setMoney('weekTotal', $('#weekTotal'), weekTotal, { duration: 750 });
    const wrap = $('#weekChart');
    wrap.innerHTML = totals.map((v, i) => {
      const y = toYMD(addDays(mon, i));
      const h = v > 0 ? Math.max(10, Math.round((v / max) * 128)) : 4;
      return `<div class="w-day ${y === ymdNow ? 'today' : ''}">
        <div class="w-bar-col">
          <span class="w-val">${v > 0 ? fmtShort(v) : ''}</span>
          <div class="w-bar ${v > 0 ? '' : 'zero'}" data-h="${h}" style="height:4px"></div>
        </div>
        <span class="w-dayname">${names[i]}</span>
      </div>`;
    }).join('');
    const bars = $$('.w-bar', wrap);
    afterInsert(() => bars.forEach(b => { b.style.height = b.dataset.h + 'px'; }));
  }

  function renderCharts(r) {
    renderBalanceChart(r);
    renderDonut(r);
    renderWeek();
  }

  /* ---------- Tabele ---------- */
  // ikony: zobacz ICONS powyżej

  function rowAttrs(id, i, extra = '') {
    const base = 'row' + (extra ? ' ' + extra : '');
    if (seenRows.has(id)) return `class="${base}"`;
    seenRows.add(id);
    return `class="${base} row-in" style="animation-delay:${Math.min(i, 12) * 35}ms"`;
  }

  function actBtns(kind, id) {
    return `<button type="button" class="icon-act" data-action="edit" data-kind="${kind}" data-id="${esc(id)}" aria-label="Edytuj" title="Edytuj">${ICONS.pencil}</button>`
      + `<button type="button" class="icon-act danger" data-action="delete" data-kind="${kind}" data-id="${esc(id)}" aria-label="Usuń" title="Usuń">${ICONS.trash}</button>`;
  }

  function typePill(type) {
    return type === 'Fixed' ? '<span class="type-pill fixed">Fixed</span>' : '<span class="type-pill flex">Flexible</span>';
  }

  function emptyState(ico, title, desc) {
    return `<div class="empty"><div class="empty-ico" aria-hidden="true">${ico}</div><b>${title}</b><span>${desc}</span></div>`;
  }

  function monthLabel(ymd) {
    const d = fromYMD(ymd);
    return `${MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}`;
  }

  function groupHeader(label, totalText, cols) {
    return `<tr class="month-row"><td colspan="${cols}"><div class="month-bar"><span class="month-name">${label}</span><span class="month-total">${totalText}</span></div></td></tr>`;
  }

  function groupByMonth(rows) {
    const map = new Map();
    for (const r of rows) {
      const k = r.date.slice(0, 7);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    }
    return Array.from(map.entries());
  }

  function amountCell(sign, amount, pct) {
    return `<td class="num amount-cell"><span class="amount ${sign === '+' ? 'pos' : 'neg'}">${sign}${fmt(amount)}</span><span class="amt-bar" aria-hidden="true"><i style="width:${pct}%"></i></span></td>`;
  }

  function renderExpenses() {
    const rows = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const total = sum(rows.map(x => x.amount));
    const max = Math.max(...rows.map(x => x.amount), 1);
    $('#expensesSub').textContent = rows.length
      ? `${plural(rows.length, 'wydatek', 'wydatki', 'wydatków')} · łącznie ${fmt(total)}`
      : 'Jeszcze nic tu nie ma';
    const card = $('#expensesCard');
    if (!rows.length) {
      card.innerHTML = emptyState(ICONS.receipt, 'Brak wydatków', 'Kliknij „+ Nowy wydatek”, aby dodać pierwszy wpis.');
      return;
    }
    let idx = 0;
    const body = groupByMonth(rows).map(([key, list]) => {
      const mTotal = sum(list.map(x => x.amount));
      let html = groupHeader(monthLabel(`${key}-01`), `−${fmt(mTotal)}`, 6);
      for (const x of list) {
        const cat = CAT_MAP[x.category] || CAT_MAP.Others;
        const pct = Math.max(5, Math.round((x.amount / max) * 100));
        html += `<tr data-id="${esc(x.id)}" ${rowAttrs(x.id, idx++)}>
          <td><div class="cell-name"><span class="avatar" aria-hidden="true">${ICONS[cat.icon] || ICONS.dots}</span><span class="name">${esc(x.name)}</span></div></td>
          <td><span class="badge" style="--c:${cat.color}">${cat.label}</span></td>
          <td>${typePill(x.type)}</td>
          <td class="muted nowrap">${fmtDate(x.date)}</td>
          ${amountCell('−', x.amount, pct)}
          <td class="num"><div class="actions">${actBtns('expense', x.id)}</div></td>
        </tr>`;
      }
      return html;
    }).join('');
    card.innerHTML = `<div class="table-scroll"><table class="data-table" aria-label="Tabela wydatków">
      <thead><tr><th scope="col">Nazwa</th><th scope="col">Kategoria</th><th scope="col">Typ</th><th scope="col">Data</th><th scope="col" class="num">Kwota</th><th scope="col" class="num"><span class="sr-only">Akcje</span></th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
  }

  function renderIncomes() {
    const rows = [...state.incomes].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const total = sum(rows.map(x => x.amount));
    const max = Math.max(...rows.map(x => x.amount), 1);
    $('#incomesSub').textContent = rows.length
      ? `${plural(rows.length, 'dochód', 'dochody', 'dochodów')} · łącznie ${fmt(total)}`
      : 'Jeszcze nic tu nie ma';
    const card = $('#incomesCard');
    if (!rows.length) {
      card.innerHTML = emptyState(ICONS.wallet, 'Brak dochodów', 'Kliknij „+ Nowy dochód”, aby dodać pierwszy wpis.');
      return;
    }
    let idx = 0;
    const body = groupByMonth(rows).map(([key, list]) => {
      const mTotal = sum(list.map(x => x.amount));
      let html = groupHeader(monthLabel(`${key}-01`), `+${fmt(mTotal)}`, 6);
      for (const x of list) {
        const src = SOURCE_MAP[x.source] || SOURCE_MAP.Inne;
        const pct = Math.max(5, Math.round((x.amount / max) * 100));
        html += `<tr data-id="${esc(x.id)}" ${rowAttrs(x.id, idx++)}>
          <td><div class="cell-name"><span class="avatar" aria-hidden="true">${ICONS[src.icon] || ICONS.dots}</span><span class="name">${esc(x.name)}</span></div></td>
          <td><span class="badge" style="--c:#a1a1aa">${esc(src.id)}</span></td>
          <td>${typePill(x.type)}</td>
          <td class="muted nowrap">${fmtDate(x.date)}</td>
          ${amountCell('+', x.amount, pct)}
          <td class="num"><div class="actions">${actBtns('income', x.id)}</div></td>
        </tr>`;
      }
      return html;
    }).join('');
    card.innerHTML = `<div class="table-scroll"><table class="data-table" aria-label="Tabela dochodów">
      <thead><tr><th scope="col">Nazwa</th><th scope="col">Źródło</th><th scope="col">Typ</th><th scope="col">Data</th><th scope="col" class="num">Kwota</th><th scope="col" class="num"><span class="sr-only">Akcje</span></th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
  }

  /* ---------- Kieszonkowe: co tydzień w niedzielę 20:00 (czas polski) ---------- */
  const WARSAW_TZ = 'Europe/Warsaw';
  const POCKET_HOUR = 20;
  const wFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: WARSAW_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });

  function warsawParts(ms) {
    const p = {};
    for (const part of wFmt.formatToParts(new Date(ms))) p[part.type] = part.value;
    return { y: Number(p.year), m: Number(p.month), d: Number(p.day), h: Number(p.hour), min: Number(p.minute), s: Number(p.second) };
  }

  // różnica czasu Warszawa − UTC w danym momencie (ms)
  function warsawOffset(ms) {
    const p = warsawParts(ms);
    return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1000) * 1000;
  }

  // godzina w Warszawie → znacznik czasu (ms)
  function warsawInstant(y, m, d, h, min) {
    const guess = Date.UTC(y, m - 1, d, h, min, 0);
    let t = guess - warsawOffset(guess);
    t = guess - warsawOffset(t);
    return t;
  }

  const shiftDate = (y, m, d, days) => {
    const x = new Date(Date.UTC(y, m - 1, d + days));
    return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() };
  };
  const slotKeyOf = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
  const slotInstant = (y, m, d) => warsawInstant(y, m, d, POCKET_HOUR, 0);
  const ymdInWarsaw = ms => { const p = warsawParts(ms); return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`; };

  // najbliższa niedziela 20:00 (czas polski) po podanym momencie
  function nextPocketSlot(nowMs) {
    const p = warsawParts(nowMs);
    const wd = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); // 0 = niedziela
    let ahead = (7 - wd) % 7;
    let dt = shiftDate(p.y, p.m, p.d, ahead);
    if (slotInstant(dt.y, dt.m, dt.d) <= nowMs) {
      ahead += 7;
      dt = shiftDate(p.y, p.m, p.d, ahead);
    }
    return { ...dt, key: slotKeyOf(dt.y, dt.m, dt.d), instant: slotInstant(dt.y, dt.m, dt.d) };
  }

  function grantPocket(slotKey, amount, dateYmd, auto, createdMs) {
    if (!state.pocketSlots.includes(slotKey)) state.pocketSlots.push(slotKey);
    const it = {
      id: 'pk-' + slotKey + (auto ? '' : '-' + uid()),
      name: 'Kieszonkowe',
      amount: Math.abs(num(amount)) || 50,
      date: dateYmd || toYMD(today()),
      createdAt: createdMs || Date.now(),
      slot: slotKey,
      auto: !!auto,
    };
    state.pocket.push(it);
    return it;
  }

  // dodaje zaległe kieszonkowe (niedziele 20:00, które już minęły, a nie zostały odebrane)
  function runPocketAuto(notify = true) {
    let changed = false;
    if (!state.pocketSince) {
      state.pocketSince = Date.now();
      changed = true;
    }
    if (state.pocketCfg.enabled) {
      const now = Date.now();
      const cur = nextPocketSlot(now);
      const due = [];
      for (let k = 1; k <= 60; k++) {
        const dt = shiftDate(cur.y, cur.m, cur.d, -7 * k);
        const inst = slotInstant(dt.y, dt.m, dt.d);
        if (inst <= state.pocketSince) break;
        if (inst > now) continue;
        const key = slotKeyOf(dt.y, dt.m, dt.d);
        if (!state.pocketSlots.includes(key)) due.push({ key, inst });
      }
      if (due.length) {
        due.sort((a, b) => a.inst - b.inst);
        for (const s of due) grantPocket(s.key, state.pocketCfg.amount, s.key, true, s.inst);
        changed = true;
        if (notify) {
          const total = due.length * (Math.abs(num(state.pocketCfg.amount)) || 50);
          toast(`Kieszonkowe dodane automatycznie: +${fmt(total)}`);
        }
      }
    }
    if (changed) saveState();
    return changed;
  }

  function claimPocket() {
    const now = Date.now();
    const cur = nextPocketSlot(now);
    if (state.pocket.some(x => x.slot === cur.key)) {
      toast('Kieszonkowe na ten tydzień jest już odebrane');
      return;
    }
    const amount = Math.abs(num(state.pocketCfg.amount)) || 50;
    grantPocket(cur.key, amount, ymdInWarsaw(now), false, now);
    saveState();
    renderAll();
    pulseBalance('up', amount);
    toast(`Odebrano kieszonkowe: +${fmt(amount)}`);
  }

  function renderPocket() {
    const rows = [...state.pocket].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const total = sum(rows.map(x => x.amount));
    const now = Date.now();
    const cur = nextPocketSlot(now);
    // przycisk blokuje się tylko wtedy, gdy wpis na ten tydzień jest na liście
    const claimed = state.pocket.some(x => x.slot === cur.key);
    const amount = Math.abs(num(state.pocketCfg.amount)) || 50;
    const dayFmt = new Intl.DateTimeFormat('pl-PL', { timeZone: WARSAW_TZ, weekday: 'long', day: 'numeric', month: 'long' });
    const timeFmt = new Intl.DateTimeFormat('pl-PL', { timeZone: WARSAW_TZ, hour: '2-digit', minute: '2-digit' });
    const nextTxt = `${dayFmt.format(cur.instant)} o ${timeFmt.format(cur.instant)}`;

    const base = rows.length
      ? `${plural(rows.length, 'wpis', 'wpisy', 'wpisów')} · łącznie ${fmt(total)}`
      : 'Jeszcze nic tu nie ma';
    let plan = '';
    if (claimed) plan = `Odebrane w tym tygodniu · następne ${nextTxt}`;
    else if (state.pocketCfg.enabled) plan = `Automatycznie ${nextTxt}, jeśli nie odbierzesz wcześniej`;
    else plan = 'Automat wyłączony · możesz odebrać ręcznie';
    $('#pocketSub').textContent = `${base} · ${plan}`;

    const btn = $('#pocketClaim');
    if (btn) {
      btn.disabled = claimed;
      btn.textContent = claimed ? 'Odebrane w tym tygodniu' : `Odbierz ${fmt(amount)}`;
    }

    const card = $('#pocketCard');
    if (!rows.length) {
      card.innerHTML = emptyState(ICONS.wallet, 'Brak kieszonkowego', `Kliknij „Odbierz”, aby dodać wpis od razu, albo poczekaj na automat (${nextTxt}).`);
      return;
    }
    const max = Math.max(...rows.map(x => x.amount), 1);
    let idx = 0;
    const body = groupByMonth(rows).map(([key, list]) => {
      const mTotal = sum(list.map(x => x.amount));
      let html = groupHeader(monthLabel(`${key}-01`), `+${fmt(mTotal)}`, 5);
      for (const x of list) {
        const pct = Math.max(5, Math.round((x.amount / max) * 100));
        html += `<tr data-id="${esc(x.id)}" ${rowAttrs(x.id, idx++)}>
          <td><div class="cell-name"><span class="avatar" aria-hidden="true">${ICONS.wallet}</span><span class="name">${esc(x.name)}</span></div></td>
          <td><span class="badge" style="--c:#a1a1aa">${x.auto ? 'Automatycznie' : 'Ręcznie'}</span></td>
          <td class="muted nowrap">${fmtDate(x.date)}</td>
          ${amountCell('+', x.amount, pct)}
          <td class="num"><div class="actions"><button type="button" class="icon-act danger" data-action="delete" data-kind="pocket" data-id="${esc(x.id)}" aria-label="Usuń" title="Usuń">${ICONS.trash}</button></div></td>
        </tr>`;
      }
      return html;
    }).join('');
    card.innerHTML = `<div class="table-scroll"><table class="data-table pocket-table" aria-label="Tabela kieszonkowego">
      <thead><tr><th scope="col">Nazwa</th><th scope="col">Sposób</th><th scope="col">Data</th><th scope="col" class="num">Kwota</th><th scope="col" class="num"><span class="sr-only">Akcje</span></th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
  }

  function renderUpcoming() {
    const todayY = toYMD(today());
    const rows = [...state.upcoming];
    const unpaid = rows.filter(x => !x.paid).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
    const paid = rows.filter(x => x.paid).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const overdue = unpaid.filter(x => x.date < todayY);
    const soon = unpaid.filter(x => x.date >= todayY);
    const paidTotal = sum(paid.map(x => x.amount));
    const unpaidTotal = sum(unpaid.map(x => x.amount));
    const max = Math.max(...rows.map(x => x.amount), 1);
    $('#upcomingSub').textContent = rows.length
      ? `${plural(rows.length, 'pozycja', 'pozycje', 'pozycji')} · do zapłaty ${fmt(unpaidTotal)} · opłacone ${fmt(paidTotal)}`
      : 'Brak zaplanowanych płatności';
    const card = $('#upcomingCard');
    if (!rows.length) {
      card.innerHTML = emptyState(ICONS.calendar, 'Brak nadchodzących płatności', 'Kliknij „+ Nowy upcoming”, aby zaplanować rachunek lub subskrypcję.');
      return;
    }
    let idx = 0;
    const rowHtml = x => {
      const cat = CAT_MAP[x.category] || CAT_MAP.Others;
      const pct = Math.max(5, Math.round((x.amount / max) * 100));
      return `<tr data-id="${esc(x.id)}" ${rowAttrs(x.id, idx++, 'up-row' + (x.paid ? ' paid' : ''))}>
        <td class="check-cell"><label class="check" title="${x.paid ? 'Odznacz, aby zwrócić kwotę do salda' : 'Zaznacz, aby od razu zmniejszyć saldo'}"><input type="checkbox" data-action="toggle-paid" data-id="${esc(x.id)}" ${x.paid ? 'checked' : ''} aria-label="Opłacone: ${esc(x.name)}"><span class="box" aria-hidden="true">${ICONS.check}</span></label></td>
        <td><div class="cell-name"><span class="avatar" aria-hidden="true">${ICONS[cat.icon] || ICONS.dots}</span><span class="name">${esc(x.name)}</span></div></td>
        <td><span class="badge" style="--c:${cat.color}">${cat.label}</span></td>
        <td>${typePill(x.type)}</td>
        <td class="muted nowrap">${fmtDate(x.date)}</td>
        ${amountCell('−', x.amount, pct)}
        <td class="num"><div class="actions">${actBtns('upcoming', x.id)}</div></td>
      </tr>`;
    };
    let body = '';
    if (overdue.length) body += groupHeader('Po terminie', `−${fmt(sum(overdue.map(x => x.amount)))}`, 7) + overdue.map(rowHtml).join('');
    if (soon.length) body += groupHeader('Do zapłaty', `−${fmt(sum(soon.map(x => x.amount)))}`, 7) + soon.map(rowHtml).join('');
    if (paid.length) body += groupHeader('Opłacone', `−${fmt(paidTotal)}`, 7) + paid.map(rowHtml).join('');
    card.innerHTML = `<div class="table-scroll"><table class="data-table wide" aria-label="Tabela upcoming expenses">
      <thead><tr><th scope="col" class="check-cell">Paid</th><th scope="col">Nazwa</th><th scope="col">Kategoria</th><th scope="col">Typ</th><th scope="col">Data</th><th scope="col" class="num">Kwota</th><th scope="col" class="num"><span class="sr-only">Akcje</span></th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
  }

  function renderAll() {
    const r = getRange(ui.period);
    renderBalance();
    renderFilters(r);
    renderSummary(r);
    renderCharts(r);
    renderExpenses();
    renderIncomes();
    renderPocket();
    renderUpcoming();
  }

  /* ---------- Modal: formularze ---------- */
  const modal = $('#modal');
  const modalForm = $('#modalForm');
  let modalCtx = null;

  function optionsHtml(pairs, selected) {
    return pairs.map(([v, l]) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(l)}</option>`).join('');
  }

  function amountField(value) {
    return `<div class="field"><label for="f-amount">Kwota</label><div class="amount-input"><input id="f-amount" name="amount" type="text" inputmode="decimal" placeholder="0,00" value="${esc(value)}" data-autofocus autocomplete="off"><span>zł</span></div></div>`;
  }

  function formFields(kind, item) {
    const amountVal = item.amount != null ? Number(item.amount).toFixed(2).replace('.', ',') : '';
    const dateVal = item.date || toYMD(today());
    const nameField = (ph) => `<div class="field"><label for="f-name">Nazwa</label><input id="f-name" name="name" type="text" maxlength="60" placeholder="${ph}" value="${esc(item.name || '')}" data-autofocus autocomplete="off"></div>`;
    const dateField = `<div class="field"><label for="f-date">Data</label><input id="f-date" name="date" type="date" value="${esc(dateVal)}"></div>`;
    const catField = `<div class="field"><label for="f-category">Kategoria</label><select id="f-category" name="category">${optionsHtml(CATS.map(c => [c.id, c.label]), item.category || 'Others')}</select></div>`;
    const typeField = `<div class="field"><label for="f-type">Typ</label><select id="f-type" name="type">${optionsHtml([['Fixed', 'Fixed'], ['Flexible', 'Flexible']], item.type || 'Flexible')}</select></div>`;

    if (kind === 'balance') {
      return amountField(amountVal)
        + '<p class="field-hint">Saldo konta = saldo startowe + dochody − wydatki − opłacone upcoming. Możesz wpisać kwotę ujemną, np. -250.</p>';
    }
    if (kind === 'expense') {
      return nameField('np. Zakupy spożywcze')
        + `<div class="field-row">${amountField(amountVal)}${dateField}</div>`
        + `<div class="field-row">${catField}${typeField}</div>`;
    }
    if (kind === 'pocket') {
      const on = item.enabled !== false;
      return amountField(amountVal)
        + `<label class="check check-field"><input type="checkbox" name="enabled"${on ? ' checked' : ''}><span class="box" aria-hidden="true">${ICONS.check}</span><span>Dodawaj automatycznie w niedzielę o 20:00</span></label>`
        + '<p class="field-hint">Czas polski (Warszawa). Jeśli klikniesz „Odbierz” wcześniej, wpis doda się od razu, a automat pominie ten tydzień. Kwota trafia do salda konta.</p>';
    }
    if (kind === 'income') {
      const sourceField = `<div class="field"><label for="f-source">Źródło / kategoria</label><select id="f-source" name="source">${optionsHtml(SOURCES.map(s => [s.id, s.id]), item.source || 'Wynagrodzenie')}</select></div>`;
      return nameField('np. Wynagrodzenie')
        + `<div class="field-row">${amountField(amountVal)}${dateField}</div>`
        + `<div class="field-row">${sourceField}${typeField}</div>`;
    }
    // upcoming
    return nameField('np. Rachunek za prąd')
      + `<div class="field-row">${amountField(amountVal)}${dateField}</div>`
      + `<div class="field-row">${catField}${typeField}</div>`
      + `<label class="check check-field"><input type="checkbox" name="paid"${item.paid ? ' checked' : ''}><span class="box" aria-hidden="true">${ICONS.check}</span><span>Opłacone (Paid) — od razu zmniejsza saldo</span></label>`;
  }

  function openModal(kind, item) {
    modalCtx = { kind, id: item && item.id ? item.id : null };
    const isEdit = !!(item && item.id);
    const titles = {
      expense: isEdit ? 'Edytuj wydatek' : 'Nowy wydatek',
      income: isEdit ? 'Edytuj dochód' : 'Nowy dochód',
      upcoming: isEdit ? 'Edytuj upcoming' : 'Nowy upcoming',
      balance: 'Saldo startowe',
      pocket: 'Kieszonkowe — ustawienia',
    };
    $('#modalTitle').textContent = titles[kind] || 'Nowy wpis';
    $('#modalSubmit').textContent = kind === 'balance' ? 'Zapisz saldo' : (kind === 'pocket' ? 'Zapisz' : (isEdit ? 'Zapisz zmiany' : 'Dodaj'));
    $('#modalBody').innerHTML = formFields(kind, item || {});
    const err = $('#formError');
    err.textContent = '';
    err.classList.remove('show');
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    requestAnimationFrame(() => {
      const f = $('#modalBody [data-autofocus]');
      if (f) { f.focus(); if (f.select) f.select(); }
    });
  }

  function parseAmount(str) {
    const s = String(str == null ? '' : str).trim().replace(/\s/g, '').replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
    const v = Number(s);
    return Number.isFinite(v) ? Math.round(v * 100) / 100 : NaN;
  }

  function findItem(kind, id) {
    const arr = state[ARR[kind]];
    return arr ? arr.find(x => x.id === id) : null;
  }

  modalForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!modalCtx) return;
    const { kind, id } = modalCtx;
    const fd = new FormData(modalForm);
    const fail = (msg, field) => {
      const el = $('#formError');
      el.textContent = msg;
      el.classList.add('show');
      if (field) { field.classList.add('invalid'); field.focus(); }
      return false;
    };
    const amountInput = $('#f-amount', modalForm);
    if (amountInput) amountInput.classList.remove('invalid');
    const amount = parseAmount(fd.get('amount'));

    if (kind === 'pocket') {
      if (!Number.isFinite(amount) || amount <= 0) return fail('Kwota musi być liczbą większą od zera.', amountInput);
      state.pocketCfg.amount = Math.round(amount * 100) / 100;
      state.pocketCfg.enabled = fd.get('enabled') === 'on';
      saveState();
      closeModal();
      renderAll();
      toast('Ustawienia kieszonkowego zapisane');
      return;
    }

    if (kind === 'balance') {
      if (!Number.isFinite(amount)) return fail('Podaj poprawną kwotę, np. 5200 lub 5200,50.', amountInput);
      state.startingBalance = amount;
      saveState();
      closeModal();
      renderAll();
      toast('Saldo startowe zaktualizowane');
      return;
    }

    const name = String(fd.get('name') || '').trim();
    const date = String(fd.get('date') || '');
    const nameInput = $('#f-name', modalForm);
    if (nameInput) nameInput.classList.remove('invalid');
    if (!name) return fail('Podaj nazwę.', nameInput);
    if (!Number.isFinite(amount) || amount <= 0) return fail('Kwota musi być liczbą większą od zera.', amountInput);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Wybierz poprawną datę.');
    const type = fd.get('type') === 'Fixed' ? 'Fixed' : 'Flexible';

    if (kind === 'expense') {
      const catRaw = String(fd.get('category') || 'Others');
      const category = CAT_MAP[catRaw] ? catRaw : 'Others';
      if (id) {
        const it = findItem('expense', id);
        if (!it) return;
        Object.assign(it, { name, amount, category, type, date });
      } else {
        state.expenses.push({ id: uid(), name, amount, category, type, date, createdAt: Date.now() });
      }
    } else if (kind === 'income') {
      const srcRaw = String(fd.get('source') || 'Inne');
      const source = SOURCE_MAP[srcRaw] ? srcRaw : 'Inne';
      if (id) {
        const it = findItem('income', id);
        if (!it) return;
        Object.assign(it, { name, amount, source, type, date });
      } else {
        state.incomes.push({ id: uid(), name, amount, source, type, date, createdAt: Date.now() });
      }
    } else if (kind === 'upcoming') {
      const catRaw = String(fd.get('category') || 'Others');
      const category = CAT_MAP[catRaw] ? catRaw : 'Others';
      const paid = fd.get('paid') === 'on';
      if (id) {
        const it = findItem('upcoming', id);
        if (!it) return;
        Object.assign(it, { name, amount, category, type, date, paid });
      } else {
        state.upcoming.push({ id: uid(), name, amount, category, type, date, paid, createdAt: Date.now() });
      }
    }
    saveState();
    closeModal();
    renderAll();
    toast(id ? 'Zmiany zapisane' : 'Dodano pozycję');
  });

  function closeModal() {
    modalCtx = null;
    if (typeof modal.close === 'function') { if (modal.open) modal.close(); }
    else modal.removeAttribute('open');
  }
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  modal.addEventListener('cancel', e => { e.preventDefault(); closeModal(); });

  /* ---------- Akcje: dodaj / edytuj / usuń / paid ---------- */
  function deleteItem(kind, id) {
    const key = ARR[kind];
    if (!key) return;
    const arr = state[key];
    const idx = arr.findIndex(x => x.id === id);
    if (idx < 0) return;
    const [item] = arr.splice(idx, 1);
    saveState();
    renderAll();
    const label = { expense: 'wydatek', income: 'dochód', upcoming: 'pozycję', pocket: 'wpis kieszonkowego' }[kind];
    toast(`Usunięto ${label}`, () => {
      arr.splice(Math.min(idx, arr.length), 0, item);
      saveState();
      renderAll();
      toast('Przywrócono');
    });
  }

  let paidRerender = 0;
  function onTogglePaid(input) {
    const item = state.upcoming.find(u => u.id === input.dataset.id);
    if (!item) return;
    item.paid = input.checked;
    saveState();
    const tr = input.closest('tr');
    if (tr) {
      tr.classList.toggle('paid', item.paid);
      const tag = tr.querySelector('.tag-late');
      if (tag) tag.style.display = item.paid ? 'none' : '';
    }
    const p = balanceParts();
    setMoney('balance', $('#balanceValue'), p.balance, { duration: 750 });
    pulseBalance(item.paid ? 'down' : 'up', item.paid ? -item.amount : item.amount);
    const r = getRange(ui.period);
    renderSummary(r);
    renderCharts(r);
    renderBalanceMetaOnly();
    clearTimeout(paidRerender);
    paidRerender = setTimeout(() => { renderUpcoming(); toast(item.paid ? `Opłacono: ${item.name}` : `Cofnięto płatność: ${item.name}`); }, 420);
  }

  /* ---------- Zakładki ---------- */
  function moveIndicator() {
    const btn = $('.tab.active');
    const ind = $('#tabIndicator');
    const tabs = $('#tabs');
    if (!btn || !ind) return;
    ind.style.left = btn.offsetLeft + 'px';
    ind.style.width = btn.offsetWidth + 'px';
    if (tabs && !tabs.classList.contains('ready')) requestAnimationFrame(() => tabs.classList.add('ready'));
  }

  function setTab(tab) {
    if (!$('#panel-' + tab)) return;
    ui.tab = tab;
    $$('.tab').forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + tab));
    moveIndicator();
    renderAll();
  }

  /* ---------- Zdarzenia ---------- */
  document.addEventListener('click', e => {
    const brand = e.target.closest('#brand');
    if (brand) {
      e.preventDefault();
      setTab('przeglad');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const tabBtn = e.target.closest('.tab');
    if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
    const pBtn = e.target.closest('#periodSeg button');
    if (pBtn) {
      if (ui.period !== pBtn.dataset.period) { ui.period = pBtn.dataset.period; renderAll(); }
      return;
    }
    const act = e.target.closest('[data-action]');
    if (!act) return;
    const action = act.dataset.action;
    if (action === 'add') openModal(act.dataset.kind, null);
    else if (action === 'edit') {
      const it = findItem(act.dataset.kind, act.dataset.id);
      if (it) openModal(act.dataset.kind, it);
    } else if (action === 'delete') deleteItem(act.dataset.kind, act.dataset.id);
    else if (action === 'close') closeModal();
    else if (action === 'pocket-claim') claimPocket();
    else if (action === 'pocket-settings') openModal('pocket', { amount: state.pocketCfg.amount, enabled: state.pocketCfg.enabled });
    else if (action === 'edit-balance') openModal('balance', { amount: state.startingBalance });
  });

  document.addEventListener('change', e => {
    const cb = e.target.closest('input[data-action="toggle-paid"]');
    if (cb) onTogglePaid(cb);
  });

  /* ---------- Gwiazdy w tle ---------- */
  function initStars() {
    const canvas = $('#stars');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, stars = [], shooting = [], nextShoot = 0, raf = 0;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(230, Math.round((w * h) / 9000));
      stars = Array.from({ length: count }, () => {
        const roll = Math.random();
        return {
          x: Math.random() * w, y: Math.random() * h,
          r: Math.random() * 1.15 + 0.25,
          a: Math.random() * 0.55 + 0.2,
          ph: Math.random() * Math.PI * 2,
          sp: 0.5 + Math.random() * 1.3,
          tint: roll < 0.45 ? '255, 255, 255' : roll < 0.75 ? '212, 212, 216' : '161, 161, 170',
        };
      });
    }

    function drawStars(t, twinkle) {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const alpha = twinkle ? s.a * (0.55 + 0.45 * Math.sin(t * 0.001 * s.sp + s.ph)) : s.a;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.1) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(${s.tint}, ${(alpha * 0.13).toFixed(3)})`;
          ctx.arc(s.x, s.y, s.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function spawnShoot(t) {
      const fromLeft = Math.random() < 0.6;
      shooting.push({
        x: fromLeft ? Math.random() * w * 0.55 : w * 0.45 + Math.random() * w * 0.55,
        y: Math.random() * h * 0.45,
        vx: (fromLeft ? 1 : -1) * (0.3 + Math.random() * 0.25),
        vy: 0.14 + Math.random() * 0.12,
        life: 0,
        max: 900 + Math.random() * 500,
      });
      nextShoot = t + 5500 + Math.random() * 7000;
    }

    function frame(t) {
      drawStars(t, true);
      if (t > nextShoot) spawnShoot(t);
      for (let i = shooting.length - 1; i >= 0; i--) {
        const sh = shooting[i];
        const dt = 16.7;
        sh.life += dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt;
        const p = sh.life / sh.max;
        const fade = Math.sin(Math.min(p, 1) * Math.PI);
        const tx = sh.x - sh.vx * 150, ty = sh.y - sh.vy * 150;
        const g = ctx.createLinearGradient(sh.x, sh.y, tx, ty);
        g.addColorStop(0, `rgba(255,255,255,${(0.85 * fade).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(tx, ty); ctx.stroke();
        if (p >= 1) shooting.splice(i, 1);
      }
      raf = requestAnimationFrame(frame);
    }

    resize();
    if (reduced) { drawStars(0, false); return; }
    nextShoot = performance.now() + 3800;
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', () => {
      resize();
      drawStars(performance.now(), true);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) raf = requestAnimationFrame(frame);
    });
  }

  /* ---------- Start ---------- */
  function init() {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) saveState();
    } catch (e) { /* localStorage niedostępny */ }
    if (window.MTCloud) {
      try {
        cloudApi = window.MTCloud.attach({
          getState: () => JSON.parse(JSON.stringify(state)),
          applyState(raw) {
            state = normalizeState(raw);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* brak miejsca */ }
            seenRows.clear();
            runPocketAuto(false);
            renderAll();
          },
          toast,
        });
      } catch (e) { cloudApi = null; }
    }
    runPocketAuto(false);
    setTab(ui.tab);
    // kieszonkowe: sprawdzaj też w trakcie działania aplikacji
    setInterval(() => { if (runPocketAuto()) renderAll(); }, 30000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && runPocketAuto()) renderAll();
    });
    blockMobileZoom();
    window.addEventListener('resize', moveIndicator);
    initStars();
    registerServiceWorker();
  }

  // Telefon: bez powiększania (pinch / podwójne dotknięcie) i bez przesuwania w bok
  function blockMobileZoom() {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => {
      document.addEventListener(ev, e => e.preventDefault(), { passive: false });
    });
    document.addEventListener('touchmove', e => {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  }

  // Aplikacja jako PWA: działa też bez internetu (pliki z pamięci podręcznej)
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const okProto = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!okProto) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* bez SW aplikacja też działa */ });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
