// Fails if a built page has a broken internal link, missing title, duplicate title, or a bad facility record.
import fs from 'node:fs';import path from 'node:path';
const err=[];const files=[];const canonicals=new Map();const descriptions=new Map();
(function walk(d){for(const n of fs.readdirSync(d)){const p=path.join(d,n);fs.statSync(p).isDirectory()?walk(p):p.endsWith('.html')&&files.push(p)}})('dist');
const titles=new Map();
for(const f of files){
 const h=fs.readFileSync(f,'utf8');const t=h.match(/<title>(.*?)<\/title>/)?.[1];
 if(!t)err.push(`${f}: no title`);else if(titles.has(t))err.push(`${f}: same title as ${titles.get(t)}`);titles.set(t,f);
 const desc=h.match(/<meta name="description" content="([^"]*)">/)?.[1];
 if(!desc)err.push(`${f}: no description`);else if(descriptions.has(desc))err.push(`${f}: same description as ${descriptions.get(desc)}`);else descriptions.set(desc,f);
 if((h.match(/<h1/g)||[]).length!==1)err.push(`${f}: needs exactly one h1`);
 const noindex=/name="robots" content="noindex/.test(h);
 const canon=[...h.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m=>m[1]);
 if(noindex&&canon.length)err.push(`${f}: noindex page has a canonical`);
 if(!noindex){if(canon.length!==1)err.push(`${f}: expected one canonical`);else if(canonicals.has(canon[0]))err.push(`${f}: duplicate canonical ${canon[0]}`);else canonicals.set(canon[0],f);}
 if(!noindex&&f!=='dist/index.html'&&!h.includes('aria-label="Breadcrumb"'))err.push(`${f}: missing breadcrumb`);
 for(const m of h.matchAll(/href="(\/[^"]*)"/g)){const [u,hash]=m[1].split('#');const p=u.endsWith('/')?path.join('dist',u,'index.html'):path.join('dist',u);
  if(!fs.existsSync(p))err.push(`${f}: broken link ${m[1]}`);else if(hash&&!fs.readFileSync(p,'utf8').includes(`id="${hash}"`))err.push(`${f}: missing anchor ${m[1]}`)}
 if(!h.includes('property="og:image"'))err.push(`${f}: no share image`);
 for(const m of h.matchAll(/ld\+json">(.*?)<\/script>/g)){const data=JSON.parse(m[1]);const blob=JSON.stringify(data);if(/aggregateRating|reviewCount|"review"/.test(blob))err.push(`${f}: schema includes a rating or review`);}
}
if(!fs.existsSync('dist/og.png'))err.push('dist/og.png is missing');
const sm=fs.readFileSync('dist/sitemap.xml','utf8');
const blocks=sm.split('<url>').slice(1);
const locs=blocks.map(b=>b.match(/<loc>([^<]+)<\/loc>/)[1]);
if(locs.length!==canonicals.size)err.push(`sitemap has ${locs.length} urls, pages have ${canonicals.size} canonicals`);
for(const block of blocks){const loc=block.match(/<loc>([^<]+)<\/loc>/)[1];if(!canonicals.has(loc))err.push('sitemap url missing on site '+loc);if(!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(block))err.push('bad lastmod '+loc);}
for(const [loc,file] of canonicals){if(!locs.includes(loc))err.push('indexable page missing from sitemap '+file);}
const data=JSON.parse(fs.readFileSync('data/facilities.json','utf8'));const ids=new Set();
for(const x of data){if(ids.has(x.id))err.push('duplicate id '+x.id);ids.add(x.id);
 if(!/^\d{3}-\d{3}-\d{4}$/.test(x.phone))err.push(x.id+': phone');if(!/AZ \d{5}$/.test(x.address))err.push(x.id+': address');
 if(!/^https?:\/\//.test(x.website))err.push(x.id+': website');if(!/^\d{4}-\d\d-\d\d$/.test(x.checked))err.push(x.id+': checked date')}
if(err.length){console.error(err.join('\n'));process.exit(1)}
console.log(`OK: ${files.length} pages, ${data.length} facilities, no broken internal links`);
