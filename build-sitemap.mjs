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
entries.unshift('<url><loc>' + host + '</loc></url>');
entries.push(...help);
const projects = ['web-installer','dashboard','audio','intentions','history-editor','intentions-editor'];
for (const path of projects.map(p => p + '/')) {
  entries.push('<url><loc>' + host + 'smartrosary-' + path + '</loc></url>');
}
const urls = entries.map(e => e.match(/<loc>(.*?)<\/loc>/)[1]);
if (new Set(urls).size !== urls.length) throw Error('Duplicate URL');
await writeFile('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ...entries.map(e => '  ' + e), '</urlset>', ''
].join('\n'));
console.log(urls.length, 'Smart Rosary URLs');
