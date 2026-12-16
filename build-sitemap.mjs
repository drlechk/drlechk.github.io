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
const chapters = ['010_onoff','011_charging','020_nav','030_praying','guide','dashboard','companion'];
const projects = ['web-installer','dashboard','audio','intentions','history-editor','intentions-editor'];
for (const path of [...chapters.map(c => 'howto/howto/' + c + '.html'), ...projects.map(p => p + '/')]) {
  entries.push('<url><loc>' + host + 'smartrosary-' + path + '</loc></url>');
}
const urls = entries.map(e => e.match(/<loc>(.*?)<\/loc>/)[1]);
if (new Set(urls).size !== urls.length) throw Error('Duplicate URL');
await writeFile('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ...entries.map(e => '  ' + e), '</urlset>', ''
].join('\n'));
console.log(urls.length, 'Smart Rosary URLs');
