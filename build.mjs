// Static site generator. No dependencies. Reads data/ and site.config.json, writes dist/.
import fs from 'node:fs';
import path from 'node:path';
const cfg=JSON.parse(fs.readFileSync('site.config.json','utf8'));
const all=JSON.parse(fs.readFileSync('data/facilities.json','utf8'));
const origin='https://'+cfg.domain;
const OUT='dist';
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
fs.cpSync('public',OUT,{recursive:true});

const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const money=n=>'$'+(Number.isInteger(n)?n:n.toFixed(2));
const cap=s=>s[0].toUpperCase()+s.slice(1);
const low=f=>f.prices.length?f.prices.reduce((a,b)=>b.monthly<a.monthly?b:a):null;
const typed=f=>f.prices.length;
// Sponsored first, then the listings with the most confirmed details, then by name.
const score=f=>[f.types.length,f.prices.length,f.power,f.dumpStation,f.access,f.maxLength,f.security].filter(Boolean).length;
const order=l=>[...l].sort((a,b)=>(b.sponsored-a.sponsored)||(score(b)-score(a))||a.name.localeCompare(b.name));
const latest=all.map(f=>f.checked).sort().at(-1);
const nice=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});

const AREAS={
 'north-phoenix':{name:'North Phoenix',title:'RV and Boat Storage in North Phoenix and Deer Valley',intro:'Compare RV and boat storage in Deer Valley, along Carefree Highway and near Desert Ridge. Several lots here sit close to I-17.',blurb:'Deer Valley, Carefree Highway and the I-17 corridor'},
 'west-valley':{name:'West Valley',title:'RV and Boat Storage in the West Valley',intro:'Compare RV and boat storage in El Mirage, Peoria, Glendale and Avondale, including large lots with dump stations.',blurb:'El Mirage, Peoria, Glendale and Avondale'},
 'east-valley':{name:'East Valley',title:'RV and Boat Storage in Mesa, Tempe and the East Valley',intro:'Compare RV and boat storage in Mesa, Tempe and Guadalupe. Two facilities in this group list 24 hour access.',blurb:'Mesa, Tempe and Guadalupe'},
 'south-west-phoenix':{name:'South and West Phoenix',title:'RV and Boat Storage in South and West Phoenix',intro:'Compare RV and boat storage in Ahwatukee, along Baseline Road and on the west side of Phoenix.',blurb:'Ahwatukee, Baseline Road and west Phoenix'}
};
const MIN=5; // An area needs this many confirmed facilities before it gets a page.
const areas=Object.entries(AREAS).map(([slug,a])=>({slug,...a,list:order(all.filter(f=>f.area===slug))})).filter(a=>a.list.length>=MIN);

function details(f){
 const na='<span class="na">Not listed online</span>';
 const t=f.types.length?f.types.map(cap).join(', '):na;
 return [['Space type',t],['Longest space',f.maxLength?esc(f.maxLength):na],['Power',f.power?esc(f.power):na],['Dump station',f.dumpStation?'Yes':na],['Access',f.access?esc(f.access):na]]
 .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}
function card(f){
 const p=low(f),tel='+1'+f.phone.replace(/\D/g,'');
 const tags=[...f.types,f.power&&'power',f.dumpStation&&'dump',f.access==='24 hours'&&'24h',p&&'price'].filter(Boolean).join(' ');
 const rel=f.sponsored?'sponsored noopener':'nofollow noopener';
 const extra=[f.washBay&&'Has a wash bay or wash station.',f.paved&&'Paved parking is listed.',f.security&&`Security: ${esc(f.security)}.`,f.notes&&esc(f.notes)].filter(Boolean).join(' ');
 const q=esc(`${f.name} ${f.city} ${f.address}`.toLowerCase());
 return `<li class="card${f.sponsored?' sp':''}" id="${f.id}" data-tags="${tags}" data-q="${q}"><div>${f.sponsored?'<p class="tag">Sponsored</p>':''}<h3>${esc(f.name)}</h3><p class="ad">${esc(f.address)}</p>${p?`<p class="price">From <b>${money(p.monthly)}</b> a month (${esc(p.size)}, ${p.type})</p>`:'<p class="price na">No prices online. Call for a quote.</p>'}</div><dl>${details(f)}</dl>${extra?`<p class="note">${extra}</p>`:''}<p class="act"><a class="btn" href="tel:${tel}">Call ${f.phone}</a><a class="btn ghost" href="${esc(f.website)}" target="_blank" rel="${rel}">Visit website</a><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(f.name+', '+f.address)}" target="_blank" rel="nofollow noopener">Directions</a></p><p class="src">Details checked on the facility's website on ${nice(f.checked)}.</p></li>`;
}
const filterBoxes=`<fieldset class="flt"><legend>Show only</legend>${[['covered','Covered'],['enclosed','Enclosed'],['power','Power'],['dump','Dump station'],['24h','24 hour access'],['price','Prices online']].map(([v,l])=>`<label><input type="checkbox" value="${v}">${l}</label>`).join('')}</fieldset><p class="cnt" data-count aria-live="polite"></p>`;
const filters=`<form data-filter hidden><label class="sr" for="q-list">Search these facilities</label><input class="list-search" id="q-list" data-q type="search" placeholder="Search these facilities" autocomplete="off">${filterBoxes}</form>`;
const filterChecks=`<form data-filter hidden>${filterBoxes}</form>`;
const list=l=>`<ol class="ls">${l.map(card).join('')}</ol>`;
const listLd=(name,l)=>({'@type':'ItemList',name,numberOfItems:l.length,itemListElement:l.map((f,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'SelfStorage',name:f.name,address:{'@type':'PostalAddress',streetAddress:f.address.split(',')[0],addressLocality:f.city,addressRegion:'AZ',postalCode:f.address.match(/\d{5}$/)[0],addressCountry:'US'},telephone:'+1'+f.phone.replace(/\D/g,''),url:f.website}}))});
const faqHtml=q=>`<section class="band"><div class="wrap"><h2>Common questions</h2><div class="faq">${q.map(([a,b])=>`<div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div></div></section>`;

const pages=[];
function page({url,title,desc,h1,intro,body,ld=[],noindex=false,crumb,home=false}){
 const depthUrl=origin+url;
 const graph=[{'@type':'WebSite',name:cfg.siteName,url:origin+'/'},...ld];
 if(crumb)graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},{'@type':'ListItem',position:2,name:crumb,item:depthUrl}]});
 const ga=cfg.analyticsId?`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.analyticsId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(cfg.analyticsId)}')</script>`:'';
 const adv=cfg.advertise.enabled&&cfg.advertise.paymentLink;
 const here=href=>href===url?' aria-current="page"':'';
 const mark=`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h18L19 6.5H5z"/><path d="M6 10v8M18 10v8"/><path d="M4 18h16"/></svg>`;
 const sub=`<nav class="subnav" aria-label="Sections"><ul>${areas.map(a=>`<li><a href="/${a.slug}/"${here('/'+a.slug+'/')}>${mark.replace('width="26" height="26"','width="18" height="18"')}${a.name}</a></li>`).join('')}${day.length?`<li><a href="/24-hour/"${here('/24-hour/')}>${mark.replace('width="26" height="26"','width="18" height="18"')}24 hour access</a></li>`:''}</ul></nav>`;
 const head=`<header class="site-head"><div class="wrap head-row"><a class="logo" href="/" aria-label="${esc(cfg.siteName)}">${mark}<span>Phoenix RV</span></a><form class="head-search" action="/" method="get" role="search"><label class="sr" for="q-head">Search facilities</label><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q-head" name="q" type="search" placeholder="Search a facility or city" autocomplete="off"></form><nav class="head-links" aria-label="Main"><a href="/prices/"${here('/prices/')}>Prices</a><a href="/covered/"${here('/covered/')}>Covered</a><a href="/dump-station/"${here('/dump-station/')}>Dump stations</a><a href="/about/"${here('/about/')}>How we check</a></nav></div></header>${sub}`;
 const foot=`<footer class="site-foot"><div class="wrap foot-grid"><div><p><b>${esc(cfg.siteName)}</b> is an independent guide. We do not own or operate any storage facility. Prices and availability change, so confirm both with the facility before you book.</p>${cfg.contactEmail?`<p>Spotted something out of date? Email <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p>`:''}<button class="theme-btn" type="button" data-theme-toggle>Switch theme</button></div><div><h2>Areas</h2><ul>${areas.map(a=>`<li><a href="/${a.slug}/">${a.name}</a></li>`).join('')}</ul></div><div><h2>Compare</h2><ul><li><a href="/prices/">Prices</a></li><li><a href="/covered/">Covered storage</a></li><li><a href="/dump-station/">Dump stations</a></li>${day.length?'<li><a href="/24-hour/">24 hour access</a></li>':''}<li><a href="/about/">How we check</a></li>${adv?'<li><a href="/advertise/">Advertise</a></li>':''}</ul></div></div></footer>`;
 const opener=home?`<section class="hero"><div class="hero-art" aria-hidden="true"><svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="640" fill="#0b2340"/><path d="M0 390c160-70 280-20 430-60s250-90 390-40 250 20 380-30v380H0z" fill="#14324f"/><path d="M0 470c180-40 300 30 480-10s280-20 420 20 180 10 300-20v180H0z" fill="#1b4a38"/><path d="M690 300h250l-16 28H706z" fill="#e9dcc0"/><path d="M724 328v70M906 328v70" stroke="#e7f2ec" stroke-width="6"/><path d="M700 398h230" stroke="#57c38a" stroke-width="6"/></svg></div><div class="inner"><div class="wrap"><h1 id="hero-h">${h1}</h1><p>${intro}</p><form class="big-search" action="/" method="get" role="search"><label class="sr" for="q-home">Search a facility or city</label><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q-home" data-q name="q" type="search" placeholder="Try a city like Mesa, or a facility name" autocomplete="off"></form></div></div></section>`:`<div class="page-head"><div class="wrap">${crumb?`<p class="cr"><a href="/">Home</a> / ${esc(crumb)}</p>`:''}<h1>${h1}</h1><p>${intro}</p></div></div>`;
 const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex?'<meta name="robots" content="noindex">':`<link rel="canonical" href="${depthUrl}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(cfg.siteName)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${depthUrl}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;9..144,650&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
${noindex?'':`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script>`}${ga}
</head>
<body>
<a class="sk" href="#main">Skip to content</a>
${head}
<main id="main">${opener}${body}</main>
${foot}
<script src="/theme.js" type="module"></script>
${body.includes('data-filter')||home?'<script src="/filter.js" type="module"></script>':''}
</body>
</html>
`;
 const file=url==='/404.html'?'404.html':path.join(url.slice(1),'index.html');
 fs.mkdirSync(path.dirname(path.join(OUT,file)),{recursive:true});
 fs.writeFileSync(path.join(OUT,file),html);
 if(!noindex)pages.push(url);
}

const roof=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h18L19 6.5H5z"/><path d="M6 10v8M18 10v8"/><path d="M4 18h16"/></svg>`;
const tile=(href,title,text)=>`<li><a href="${href}">${roof}<div><b>${esc(title)}</b><span>${esc(text)}</span></div></a></li>`;
const areaCards=`<ul class="tiles">${areas.map(a=>tile('/'+a.slug+'/',a.name,`${a.list.length} facilities. ${a.blurb}.`)).join('')}</ul>`;
const rows=all.flatMap(f=>f.prices.map(p=>({f,...p}))).sort((a,b)=>a.monthly-b.monthly);
const range=t=>{const r=rows.filter(x=>x.type===t).map(x=>x.monthly);return r.length?[Math.min(...r),Math.max(...r)]:null};
const [u,c,e]=['uncovered','covered','enclosed'].map(range);
const withPrice=all.filter(typed).length;
const covered=order(all.filter(f=>f.types.includes('covered')));
const dump=order(all.filter(f=>f.dumpStation));
const day=order(all.filter(f=>f.access==='24 hours'));
const cities=new Set(all.map(f=>f.city)).size;
const priceAns=`In our December 2026 check, published monthly prices ran from ${money(u[0])} to ${money(u[1])} for uncovered spaces and from ${money(c[0])} to ${money(c[1])} for covered spaces. The final price depends on length, location and current promotions.`;
const faqs=[
 ['How much does RV storage cost in Phoenix?',priceAns+' See the <a href="/prices/">full price table</a>.'],
 ['Which Phoenix RV storage lots have a dump station?',`${dump.length} of the ${all.length} facilities in this guide list one on their website. See <a href="/dump-station/">RV storage with a dump station</a>.`],
 ['Is covered storage worth paying for in Phoenix?','Covered spaces cost more than open ones. Shade limits sun exposure on roofs, seals, tires and upholstery, so many owners consider it for storage through the summer.'],
 ['What should I ask before I book?','Ask for the exact space length and door clearance, whether power runs all day or on a timer, the gate hours, any admin fee, and whether the advertised price goes up after a promotion ends.']
];

const stats=`<div class="stats six"><div><b>${all.length}</b><span>facilities</span></div><div><b>${withPrice}</b><span>with prices online</span></div><div><b>${covered.length}</b><span>list covered spaces</span></div><div><b>${dump.length}</b><span>list a dump station</span></div><div><b>${day.length}</b><span>list 24 hour access</span></div><div><b>${cities}</b><span>${cities===1?'city':'cities'}</span></div></div>`;
const tiles=`<ul class="tiles">${areas.map(a=>tile('/'+a.slug+'/',a.name,`${a.list.length} facilities. ${a.blurb}.`)).join('')}${c?tile('/covered/','Covered storage',`${covered.length} facilities list a roof or canopy.`):''}${tile('/dump-station/','Dump stations',`${dump.length} facilities list an onsite dump station.`)}${day.length?tile('/24-hour/','24 hour access',`${day.length} facilities list round the clock gate access.`):''}${rows.length?tile('/prices/','Prices online',`${withPrice} facilities publish monthly prices.`):''}</ul>`;
const different=`<h2>How this guide is different</h2><div class="grid-2"><div class="panel"><h3>Facts from the facility</h3><p>Every price, gate hour and amenity comes from the facility's own website. If the site does not say, the listing says it is not listed online.</p></div><div class="panel"><h3>One listing, every match</h3><p>A lot with covered spaces and a dump station shows up on the covered page, the dump station page and its area page.</p></div><div class="panel"><h3>A date on every card</h3><p>Each listing shows the day we read that website. The latest check was ${nice(latest)}.</p></div></div>`;
page({url:'/',home:true,title:'Phoenix RV and Boat Storage, with the facts checked',desc:`Compare ${all.length} RV and boat storage facilities around Phoenix by price, space type, power, dump station and gate hours. Facts checked against each facility's own website.`,h1:'RV and boat storage in Phoenix, with the facts checked',intro:`${all.length} facilities across the Valley. Prices, space types, power and dump stations quoted from each facility's own website, with the date we checked.`,
 body:`<div class="wrap">${stats}<h2>Find storage by what you need</h2>${tiles}<h2 id="list">The facilities</h2>${filterChecks}${list(order(all))}${different}</div>${faqHtml(faqs)}`,
 ld:[listLd('RV and boat storage in Phoenix',order(all))]});

for(const a of areas){
 const pr=a.list.filter(typed),d=a.list.filter(f=>f.dumpStation).length,cv=a.list.filter(f=>f.types.includes('covered')).length;
 const best=pr.length?pr.map(f=>({f,p:low(f)})).sort((x,y)=>x.p.monthly-y.p.monthly)[0]:null;
 const cnt=(n,x)=>`${n===0?'none list':n===1?'one lists':n+' list'} ${x}`;
 const sum=`Of the ${a.list.length} facilities here, ${cnt(cv,'covered spaces')} and ${cnt(d,'a dump station')}.${best?` The lowest published price is ${money(best.p.monthly)} a month at ${esc(best.f.name)} for ${/^(8|11|18)/.test(best.p.size)?'an':'a'} ${esc(best.p.size)} ${best.p.type==='parking'?'parking':best.p.type} space.`:''}`;
 page({url:`/${a.slug}/`,title:`${a.title} | Prices and Amenities`,desc:`${a.intro.split('.')[0]}. See space types, gate hours and published prices.`,h1:a.title,intro:a.intro,crumb:a.name,
 body:`<section><div class="wrap"><p class="lead">${sum}</p>${filters}${list(a.list)}</div></section><section><div class="wrap"><h2>Other areas</h2><ul class="tiles">${areas.filter(x=>x!==a).map(x=>tile('/'+x.slug+'/',x.name,`${x.list.length} facilities. ${x.blurb}.`)).join('')}</ul></div></section>`,ld:[listLd(a.title,a.list)]});
}
page({url:'/prices/',title:'Phoenix RV and Boat Storage Prices by Size (December 2026)',desc:`Compare ${rows.length} published monthly prices for RV and boat storage around Phoenix, sorted from lowest to highest.`,h1:'RV and boat storage prices in Phoenix',intro:priceAns,crumb:'Prices',
 body:`<section><div class="wrap"><p class="lead">${withPrice} of the ${all.length} facilities in this guide publish vehicle storage prices. The table lists those prices from lowest to highest. Some are online promotions, and taxes or fees may be extra.</p><div class="tw" tabindex="0" role="region" aria-label="Storage prices"><table><thead><tr><th scope="col">Monthly price</th><th scope="col">Space</th><th scope="col">Type</th><th scope="col">Facility</th><th scope="col">City</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="n">${money(r.monthly)}</td><td>${esc(r.size)}</td><td>${cap(r.type)}</td><td><a href="/#${r.f.id}">${esc(r.f.name)}</a></td><td>${r.f.city}</td></tr>`).join('')}</tbody></table></div>${e?`<p class="lead">Published enclosed prices ran from ${money(e[0])} to ${money(e[1])} a month. Some of those are drive up storage units that the facility says can hold a vehicle.</p>`:''}</div></section>`});
page({url:'/covered/',title:'Covered RV and Boat Storage in Phoenix',desc:`Compare ${covered.length} Phoenix area facilities that list covered RV or boat storage, with prices where they are published.`,h1:'Covered RV and boat storage in Phoenix',intro:`These ${covered.length} facilities list covered spaces on their websites. Published covered prices ran from ${money(c[0])} to ${money(c[1])} a month in our latest check.`,crumb:'Covered storage',
 body:`<section><div class="wrap"><p class="lead">A covered space usually means a roof or canopy with open sides. Ask about roof clearance if you have a tall motorhome or a boat with a tower.</p>${filters}${list(covered)}</div></section>`,ld:[listLd('Covered RV and boat storage in Phoenix',covered)]});
page({url:'/dump-station/',title:'Phoenix RV Storage With a Dump Station',desc:`${dump.length} Phoenix area RV storage facilities that list an onsite dump station, with gate hours and space types.`,h1:'Phoenix RV storage with a dump station',intro:`These ${dump.length} facilities list an onsite dump station, so you can empty your tanks before you park.`,crumb:'Dump stations',
 body:`<section><div class="wrap"><p class="lead">Ask whether the dump station is included in your rent and whether it has its own hours.</p>${filters}${list(dump)}</div></section>`,ld:[listLd('Phoenix RV storage with a dump station',dump)]});
if(day.length)page({url:'/24-hour/',title:'Phoenix RV Storage With 24 Hour Access',desc:`${day.length} Phoenix area RV storage facilities that list 24 hour gate access on their websites.`,h1:'Phoenix RV storage with 24 hour access',intro:`These ${day.length} facilities list round the clock access on their websites. Ask whether the gate code works all night and whether the office keeps shorter hours.`,crumb:'24 hour access',
 body:`<section><div class="wrap"><p class="lead">Gate access and office hours are not always the same. Confirm both before you book.</p>${filters}${list(day)}</div></section>`,ld:[listLd('Phoenix RV storage with 24 hour access',day)]});
page({url:'/about/',title:`How We Check Listings | ${cfg.siteName}`,desc:'How this guide chooses facilities, where the details come from and how the order works.',h1:'How we check listings',intro:'This guide helps RV and boat owners compare storage around Phoenix without opening 25 websites.'.replace('25',all.length),crumb:'How we check',
 body:`<section><div class="wrap"><h2>Where the details come from</h2><p class="lead">We read each facility's own website and record what it says about prices, space types, length, power, dump stations and access. If a website does not mention something, we say it is not listed online. We have not visited the facilities. Our last check was on ${nice(latest)}.</p></div></section><section><div class="wrap"><h2>Which facilities are included</h2><p class="lead">A facility is listed only if its website says it stores RVs, boats or other vehicles. Storage facilities that we could not confirm are left out.</p></div></section><section><div class="wrap"><h2>How the order works</h2><p class="lead">Facilities with the most confirmed details appear first. The order is not a quality rating. Any paid placement will be labeled Sponsored and shown at the top.</p></div></section>`});
if(cfg.advertise.enabled&&cfg.advertise.paymentLink)page({url:'/advertise/',noindex:true,title:`Advertise | ${cfg.siteName}`,desc:'Advertise your storage facility.',h1:'Advertise your facility',intro:esc(cfg.advertise.offer),crumb:'Advertise',body:`<section><div class="wrap"><p class="act"><a class="btn p" href="${esc(cfg.advertise.paymentLink)}" rel="noopener">Get a sponsored listing</a></p></div></section>`});
page({url:'/404.html',noindex:true,title:`Page not found | ${cfg.siteName}`,desc:'Page not found.',h1:'We could not find that page',intro:'Go back to the <a href="/">full list of facilities</a> or choose an area below.',body:`<section><div class="wrap">${areaCards}</div></section>`});

fs.writeFileSync(path.join(OUT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p=>`<url><loc>${origin}${p}</loc><lastmod>${latest}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Built ${pages.length} indexable pages for ${cfg.domain}`);
if(!cfg.contactEmail)console.log('Note: contactEmail is empty in site.config.json');
