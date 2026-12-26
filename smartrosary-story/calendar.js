// Use the page language for the package selection, both lists and the prayer.
(() => {
  const section = document.getElementById('beispiel');
  const get = selector => section.querySelector(selector);
  const {ui, items} = JSON.parse(document.getElementById('monthly-data').textContent);
  const lang = document.documentElement.lang;
  const adoption = items.find(item => item.id === (lang === 'pl' ? 'duchowa-adopcja' : 'duchowa-adopcja-' + lang));
  const monthFormat = new Intl.DateTimeFormat(lang, {month:'long', year:'numeric'});
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  const roman = ['I','II','III','IV','V'];

  function mystery(year, month) {
    // The example cycles through the twenty mysteries without resetting in January.
    const n = (((year - 2025) * 12 + month) % 20 + 20) % 20;
    const group = ui.groups[Math.floor(n / 5)];
    return {mystery:group[0] + ' ' + roman[n % 5], name:group[2 + n % 5]};
  }

  function annual(catalog, id, year) {
    const pack = catalog.find(item => item?.id === id);
    if (pack?.months?.length !== 12 || pack.entries?.length !== 12 || !pack.label) return;
    if (Array.from({length:12}, (_, i) => i).every(i =>
        pack.months[i] === year + '-' + String(i+1).padStart(2,'0') &&
        typeof pack.entries[i]?.title === 'string' && pack.entries[i].title.trim() &&
        typeof pack.entries[i]?.desc === 'string' && pack.entries[i].desc.trim())) return pack;
  }

  function parishEdition(catalog, year, polish) {
    if (lang === 'pl') return polish;
    const edition = annual(catalog, 'pmkdus-' + year + '-' + lang, year);
    if (edition) return edition;
    // The Düsseldorf package is in Polish. The story supplies reviewed renditions.
    const prayers = ui['parish' + year];
    if (!polish || prayers?.length !== 12 || !prayers.every(text => typeof text === 'string' && text.trim())) return;
    return {
      label: fill(ui.parishLabel, {year}),
      entries: prayers.map((desc, index) => {
        const label = monthFormat.format(new Date(year, index, 1));
        return {title:label[0].toLocaleUpperCase(lang) + label.slice(1), desc};
      })
    };
  }

  function display(date, catalog) {
    const year = date.getFullYear(), month = date.getMonth();
    const polish = annual(catalog, 'pmkdus-' + year, year);
    const parish = parishEdition(catalog, year, polish);
    const pack = parish || annual(catalog, 'papal-' + year + '-' + lang, year);
    const original = parish ? polish : annual(catalog, 'papal-' + year + '-pl', year);
    const current = pack?.entries[month];
    const label = monthFormat.format(date);
    const entries = [adoption.entries[0], ...(pack?.entries || [])];
    const chosen = mystery(year, month);
    get('h3').textContent = fill(ui.heading, {month:label});
    get('.example-copy').textContent = current
      ? fill(ui.choose, {year, title:current.title, ...chosen}) : fill(ui.missing, {year});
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
        screen.querySelector('.example-decade').textContent = current ? chosen.mystery : '';
        figure.querySelector('figcaption').textContent = current ? ui.prayerLabel + ' · ' + chosen.mystery : '';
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
          const subtitle = document.createElement('small');
          subtitle.textContent = mystery(year,index-1).mystery;
          row.append(subtitle);
          if (index === month+1) row.setAttribute('aria-current','date');
        }
        return row;
      }));
      list.scrollTop = 0;
      if (view === 'month') figure.querySelector('figcaption').textContent =
        current ? label + ' · ' + chosen.mystery : '';
    }
    const meaning = get('.sinn');
    meaning.hidden = !current;
    meaning.textContent = current?.desc || '';
    const details = get('.original');
    details.hidden = lang === 'pl' || !current || !original;
    get('.original p').textContent = details.hidden ? '' : original.entries[month].desc;
    section.hidden = false;
    return !!current;
  }

  let rendered, timer;
  async function refresh() {
    const now = new Date();
    const month = now.getFullYear() + '-' + now.getMonth();
    clearTimeout(timer);
    const tomorrow = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    timer = setTimeout(refresh, tomorrow-now+100);
    if (rendered === month) return;
    rendered = month;
    if (display(now,items)) return;
    // A later year may already be in the public catalogue before the next site build.
    try {
      const response = await fetch('/smartrosary-intentions/intentions-data.json',
        {credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(6000)});
      if (!response.ok) return;
      const latest = await response.json();
      if (rendered === month && Array.isArray(latest.items)) display(now, latest.items);
    } catch { /* Leave the dated, adoption-only example in place. */ }
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
