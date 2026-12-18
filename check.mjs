// Fails if a built page has a broken internal link, missing title, duplicate title, or a bad facility record.
import fs from 'node:fs';import path from 'node:path';
const err=[];const files=[];
(function walk(d){for(const n of fs.readdirSync(d)){const p=path.join(d,n);fs.statSync(p).isDirectory()?walk(p):p.endsWith('.html')&&files.push(p)}})('dist');
const titles=new Map();
for(const f of files){
 const h=fs.readFileSync(f,'utf8');const t=h.match(/<title>(.*?)<\/title>/)?.[1];
 if(!t)err.push(`${f}: no title`);else if(titles.has(t))err.push(`${f}: same title as ${titles.get(t)}`);titles.set(t,f);
 if((h.match(/<h1/g)||[]).length!==1)err.push(`${f}: needs exactly one h1`);
 for(const m of h.matchAll(/href="(\/[^"]*)"/g)){const [u,hash]=m[1].split('#');const p=u.endsWith('/')?path.join('dist',u,'index.html'):path.join('dist',u);
  if(!fs.existsSync(p))err.push(`${f}: broken link ${m[1]}`);else if(hash&&!fs.readFileSync(p,'utf8').includes(`id="${hash}"`))err.push(`${f}: missing anchor ${m[1]}`)}
 for(const m of h.matchAll(/ld\+json">(.*?)<\/script>/g))JSON.parse(m[1]);
}
const data=JSON.parse(fs.readFileSync('data/facilities.json','utf8'));const ids=new Set();
for(const x of data){if(ids.has(x.id))err.push('duplicate id '+x.id);ids.add(x.id);
 if(!/^\d{3}-\d{3}-\d{4}$/.test(x.phone))err.push(x.id+': phone');if(!/AZ \d{5}$/.test(x.address))err.push(x.id+': address');
 if(!/^https?:\/\//.test(x.website))err.push(x.id+': website');if(!/^\d{4}-\d\d-\d\d$/.test(x.checked))err.push(x.id+': checked date')}
if(err.length){console.error(err.join('\n'));process.exit(1)}
console.log(`OK: ${files.length} pages, ${data.length} facilities, no broken internal links`);
