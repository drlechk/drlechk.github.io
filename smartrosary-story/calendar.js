// Use the page language for the package selection, both lists and the prayer.
(() => {
  const section = document.getElementById('beispiel');
  const get = selector => section.querySelector(selector);
  const {ui, items} = JSON.parse(document.getElementById('monthly-data').textContent);
  const lang = document.documentElement.lang;
  const source = document.querySelector('[data-papal-source]');
  const source2026 = source?.href;
  const adoption = items.find(item => item.id === (lang === 'pl' ? 'duchowa-adopcja' : 'duchowa-adopcja-' + lang));
  const monthFormat = new Intl.DateTimeFormat(lang, {month:'long', year:'numeric'});
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  const roman = ['I','II','III','IV','V'];

  // The published example has its own assignments, independent of the papal texts.
  // Pairs are [mystery group, decade], both one-based in device order.
  const assignments = {
    '2026-12': [2,2],
    '2027-01': [3,1], '2027-02': [3,2], '2027-03': [3,3],
    '2027-04': [3,4], '2027-05': [3,5], '2027-06': [4,1],
    '2027-07': [3,4], '2027-08': [3,5], '2027-09': [4,1],
    '2027-10': [4,2], '2027-11': [4,3], '2027-12': [4,4],
  };

  function mystery(key) {
    const pair = assignments[key];
    if (!pair) return;
    const [set, part] = pair;
    const group = ui.groups[set - 1];
    return {set, mystery:group[0] + ' ' + roman[part - 1], name:group[part + 1]};
  }

  function prayerMonth(date) {
    // The December 2026 assignment runs through Sunday, 3 January 2027.
    return date.getFullYear() === 2027 && date.getMonth() === 0 && date.getDate() <= 3
      ? new Date(2026, 11, 1) : date;
  }

  function annual(catalog, id, year) {
    const pack = catalog.find(item => item?.id === id);
    if (pack?.months?.length !== 12 || pack.entries?.length !== 12 || !pack.label) return;
    if (Array.from({length:12}, (_, i) => i).every(i =>
        pack.months[i] === year + '-' + String(i+1).padStart(2,'0') &&
        typeof pack.entries[i]?.title === 'string' && pack.entries[i].title.trim() &&
        typeof pack.entries[i]?.desc === 'string' && pack.entries[i].desc.trim())) return pack;
  }

  // Mirror FocusList.h. The row stays in its layout slot while the card
  // shrinks towards a scrollable edge. Keep both end stops fully readable.
  function focusRows(list) {
    const height = list.clientHeight;
    if (!height) return;
    const top = list.getBoundingClientRect().top;
    const above = list.scrollTop, below = list.scrollHeight - height - above;
    const band = height * .34;
    for (const row of list.children) {
      const box = row.getBoundingClientRect();
      const y = box.top - top + box.height / 2;
      if (y < -box.height / 2 || y > height + box.height / 2) continue;
      const t = Math.max(0, Math.min(band-y,above), Math.min(band-height+y,below)) / band;
      const weight = t * t * (3 - 2 * t);
      row.style.setProperty('--alpha', 1 - weight * 120 / 255);
      row.style.setProperty('--zoom', 1 - weight * 36 / 256);
      row.style.setProperty('--offset', weight * 6 + '%');
    }
  }
  for (const list of section.querySelectorAll('.example-rows')) {
    list.addEventListener('scroll', () => focusRows(list), {passive:true});
    if (window.ResizeObserver) new ResizeObserver(() => focusRows(list)).observe(list);
  }

  function display(date, catalog) {
    const year = date.getFullYear(), month = date.getMonth();
    const pack = annual(catalog, 'papal-' + year + '-' + lang, year);
    if (source) {
      const pdf = pack?.sourceUrl;
      source.href = year === 2026 ? source2026 :
        typeof pdf === 'string' && /^https:\/\/www\.popesprayer\.va\/wp-content\/uploads\/[a-zA-Z0-9._/-]+\.pdf$/i.test(pdf)
          ? pdf : 'https://www.popesprayer.va/pray/';
      source.type = source.href.endsWith('.pdf') ? 'application/pdf' : 'text/html';
    }
    const current = pack?.entries[month];
    const label = monthFormat.format(date);
    const entries = [adoption.entries[0], ...(pack?.entries || [])];
    const chosen = mystery(pack?.months[month]);
    const suffix = chosen ? ' · ' + chosen.mystery : '';
    get('h3').textContent = fill(ui.heading, {month:label});
    const copy = get('.example-copy');
    copy.hidden = !!current && !chosen;
    copy.textContent = chosen ? fill(ui.choose, {title:current.title, ...chosen}) : current ? '' : ui.missing;
    get('.example-selection ul').replaceChildren(...[adoption,pack].filter(Boolean).map(item => {
      const row = document.createElement('li');
      row.textContent = item.label + ' (' + item.entries.length + ')';
      return row;
    }));
    get('.example-selection small').textContent = fill(ui.intentionsSelected, {count:entries.length});
    section.classList.toggle('no-year', !current);
    for (const screen of section.querySelectorAll('.example-screen')) {
      const view = screen.dataset.view;
      const figure = screen.closest('figure');
      figure.hidden = view !== 'year' && !current;
      if (view === 'prayer') {
        screen.querySelector('.example-head').textContent = current?.title || '';
        const decade = screen.querySelector('.example-decade');
        decade.hidden = !chosen;
        decade.dataset.set = chosen?.set || '';
        decade.textContent = chosen?.mystery || '';
        figure.querySelector('figcaption').textContent = current ? ui.prayerLabel + suffix : '';
        const text = screen.querySelector('.example-text');
        text.textContent = current?.desc || '';
        text.scrollTop = 0;
        continue;
      }
      const header = ui.listTitle + ' (' + entries.length + ')';
      screen.querySelector('.example-head').textContent = '♥  ' + header;
      const list = screen.querySelector('.example-rows');
      list.setAttribute('aria-label',header);
      const start = view === 'year' ? 0 : Math.max(1, month-2);
      const stop = view === 'year' ? entries.length : start+4;
      list.replaceChildren(...entries.slice(start,stop).map((entry,i) => {
        const index = start + i;
        const row = document.createElement('div');
        row.className = 'example-row';
        row.setAttribute('role','listitem');
        const title = document.createElement('span');
        title.textContent = entry.title;
        row.append(title);
        if (index) {
          const assigned = mystery(pack.months[index-1]);
          if (assigned) {
            const subtitle = document.createElement('small');
            row.dataset.set = assigned.set;
            subtitle.textContent = assigned.mystery;
            row.append(subtitle);
          }
          if (index === month+1) row.setAttribute('aria-current','date');
        }
        return row;
      }));
      list.scrollTop = 0;
      if (view === 'month') figure.querySelector('figcaption').textContent =
        current ? label + suffix : '';
    }
    const meaning = get('.sinn');
    meaning.hidden = !current;
    meaning.textContent = current?.desc || '';
    section.hidden = false;
    section.querySelectorAll('.example-rows').forEach(focusRows);
    return !!current;
  }

  let rendered, timer;
  async function refresh() {
    const now = new Date();
    const date = prayerMonth(now);
    const month = date.getFullYear() + '-' + date.getMonth();
    clearTimeout(timer);
    const tomorrow = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    timer = setTimeout(refresh, tomorrow-now+100);
    if (rendered === month) return;
    rendered = month;
    if (display(date,items)) return;
    // A later year may already be in the public catalogue before the next site build.
    try {
      const response = await fetch('/smartrosary-intentions/intentions-data.json',
        {credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(6000)});
      if (!response.ok) return;
      const latest = await response.json();
      if (rendered === month && Array.isArray(latest.items)) display(date, latest.items);
    } catch { /* Leave the dated, adoption-only example in place. */ }
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
