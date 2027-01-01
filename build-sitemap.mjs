// Run with Node 22+ after updating the Smart Rosary landing page.
import { readFile, writeFile } from 'node:fs/promises';
const host = 'https://drlechk.github.io/';
const project = host + 'smartrosary/';
const source = process.argv[2] ? await readFile(process.argv[2], 'utf8') :
  await fetch(project + 'sitemap.xml').then(r => {
    if (!r.ok) throw Error('Landing sitemap HTTP ' + r.status);
    return r.text();
  });
const entries = [...source.matchAll(/<url>[\s\S]*?<\/url>/g)].map(m => m[0]);
if (!entries.length || entries.some(e => !e.includes('<loc>' + project))) throw Error('Unexpected landing sitemap');
const handbook = host + 'smartrosary-howto/';
const guide = process.argv[3] ? await readFile(process.argv[3], 'utf8') :
  await fetch(handbook + 'sitemap.xml').then(r => {
    if (!r.ok) throw Error('Handbook sitemap HTTP ' + r.status);
    return r.text();
  });
const help = [...guide.matchAll(/<url>[\s\S]*?<\/url>/g)].map(m => m[0]);
if (!help.length || help.some(e => !e.includes('<loc>' + handbook))) throw Error('Unexpected handbook sitemap');
// Dates of substantive changes to the site and standalone tools. The two
// imported sitemaps already carry their own per-page content dates.
const modified = {
  '': '2026-12-28',
  'smartrosary-web-installer/': '2027-01-01',
  'smartrosary-dashboard/': '2027-01-01',
  'smartrosary-audio/': '2026-12-16',
  'smartrosary-intentions/': '2026-12-20',
  'smartrosary-history-editor/': '2026-12-21',
  'smartrosary-intentions-editor/': '2026-12-24',
  'smartrosary-filemanager/': '2026-12-28'
};
// Language pickers at these roots use en.html as their canonical page.
const appLanguages = ['de', 'en', 'es', 'fr', 'pl', 'pt'];
for (const [site, languages, date] of [
  ['smartrosary-case', [...appLanguages, 'it', 'la'], '2026-12-23'],
  ['smartrosary-desktop-app', appLanguages, '2027-01-01'],
  ['smartrosary-ha', appLanguages, '2026-12-29']
]) {
  for (const language of languages) modified[site + '/' + language + '.html'] = date;
}
const [home,...tools] = Object.entries(modified).map(([path,date]) =>
  '<url><loc>'+host+path+'</loc><lastmod>'+date+'</lastmod></url>');
entries.unshift(home);
entries.push(...help,...tools);
for (const entry of entries) {
  const dates = [...entry.matchAll(/<lastmod>(.*?)<\/lastmod>/g)];
  const date = dates[0]?.[1];
  if (dates.length !== 1 || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0,10) !== date || Date.parse(date) > Date.now()) {
    throw Error('Missing or invalid content date for ' + entry.match(/<loc>(.*?)<\/loc>/)?.[1]);
  }
}
const urls = entries.map(e => e.match(/<loc>(.*?)<\/loc>/)[1]);
if (new Set(urls).size !== urls.length) throw Error('Duplicate URL');
await writeFile('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ...entries.map(e => '  ' + e), '</urlset>', ''
].join('\n'));
console.log(urls.length, 'Smart Rosary URLs');
