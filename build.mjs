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
const telE164=f=>'+1'+f.phone.replace(/\D/g,'');
const monthYear=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',timeZone:'UTC'});
const maxChecked=l=>l.map(f=>f.checked).sort().at(-1)||latest;
function postal(f){
 const zip=f.address.match(/\d{5}$/);
 return {'@type':'PostalAddress',streetAddress:f.address.split(',')[0],addressLocality:f.city,addressRegion:'AZ',...(zip?{postalCode:zip[0]}:{}),addressCountry:'US'};
}
function facilityLd(f){
 return {'@type':'SelfStorage','@id':origin+'/facilities/'+f.id+'/#facility',name:f.name,address:postal(f),telephone:telE164(f),url:f.website};
}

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
function actions(f){
 const rel=f.sponsored?'sponsored noopener':'nofollow noopener';
 const ev=n=>`data-ev="${n}" data-f="${f.id}" data-area="${f.area}"`;
 return `<p class="act"><a class="btn" href="tel:${telE164(f)}" ${ev('call_click')}>Call ${f.phone}</a><a class="btn ghost" href="${esc(f.website)}" target="_blank" rel="${rel}" ${ev('website_click')}>Visit website</a><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(f.name+', '+f.address)}" target="_blank" rel="nofollow noopener" ${ev('directions_click')}>Directions</a></p>`;
}
function art(f){
 const covered=f.types.includes('covered');
 const enclosed=f.types.includes('enclosed')&&!covered;
 const label=covered?'Illustration of a covered space, not a photo of this facility':enclosed?'Illustration of an enclosed space, not a photo of this facility':'Illustration of an open storage space, not a photo of this facility';
 const roof=covered?'<path d="M8 26h104l-8 12H16z" fill="#e9dcc0"/><path d="M24 38v16M96 38v16" stroke="#e7f2ec" stroke-width="3" stroke-linecap="round"/>':'';
 const box=enclosed?'<rect x="36" y="22" width="48" height="28" rx="2" fill="#e7f2ec"/><path d="M60 22v28" stroke="#0b2340" stroke-width="2"/>':'';
 const open=!covered&&!enclosed?'<rect x="28" y="36" width="34" height="10" rx="1" fill="#e9dcc0"/><rect x="68" y="38" width="22" height="8" rx="1" fill="#d9c7a4"/>':'';
 return `<svg class="art" viewBox="0 0 120 64" role="img" aria-label="${label}"><rect width="120" height="64" fill="#0b2340"/><path d="M0 40c28-12 48 6 78-2s28 4 42-8v34H0z" fill="#1b4a38"/>${roof}${box}${open}<path d="M10 54h100" stroke="#57c38a" stroke-width="3" stroke-linecap="round"/></svg>`;
}
function card(f){
 const p=low(f);
 const tags=[...f.types,f.power&&'power',f.dumpStation&&'dump',f.access==='24 hours'&&'24h',p&&'price'].filter(Boolean).join(' ');
 const extra=[f.washBay&&'Has a wash bay or wash station.',f.paved&&'Paved parking is listed.',f.security&&`Security: ${esc(f.security)}.`,f.notes&&esc(f.notes)].filter(Boolean).join(' ');
 const q=esc(`${f.name} ${f.city} ${f.address}`.toLowerCase());
 return `<li class="card${f.sponsored?' sp':''}" id="${f.id}" data-tags="${tags}" data-q="${q}">${art(f)}<div class="card-main"><div class="card-body">${f.sponsored?'<p class="tag">Sponsored</p>':''}<h3><a href="/facilities/${f.id}/">${esc(f.name)}</a></h3><p class="ad">${esc(f.address)}</p>${p?`<p class="price">From <b>${money(p.monthly)}</b> a month (${esc(p.size)}, ${p.type})</p>`:'<p class="price na">No prices online. Call for a quote.</p>'}</div><dl>${details(f)}</dl>${extra?`<p class="note">${extra}</p>`:''}${actions(f)}<p class="src">Details checked on the facility's website on ${nice(f.checked)}.</p></div></li>`;
}
const filterBoxes=`<fieldset class="flt"><legend>Show only</legend>${[['covered','Covered'],['enclosed','Enclosed'],['power','Power'],['dump','Dump station'],['24h','24 hour access'],['price','Prices online']].map(([v,l])=>`<label><input type="checkbox" value="${v}">${l}</label>`).join('')}</fieldset><p class="cnt" data-count aria-live="polite"></p>`;
const filters=`<form data-filter hidden><label class="sr" for="q-list">Search these facilities</label><input class="list-search" id="q-list" data-q type="search" placeholder="Search these facilities" autocomplete="off">${filterBoxes}</form>`;
const filterChecks=`<form data-filter hidden>${filterBoxes}</form>`;
const list=l=>`<ol class="ls">${l.map(card).join('')}</ol>`;
const listLd=(name,l)=>({'@type':'ItemList',name,numberOfItems:l.length,itemListElement:l.map((f,i)=>({'@type':'ListItem',position:i+1,url:origin+'/facilities/'+f.id+'/',item:facilityLd(f)}))});
const faqLd=q=>({'@type':'FAQPage',mainEntity:q.map(([name,html])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:html.replace(/<[^>]+>/g,'')}}))});
function crumbItems(crumb, depthUrl){
 const items=[{name:'Home',item:origin+'/'}];
 const list=typeof crumb==='string'?[{name:crumb}]:crumb;
 list.forEach((c,i)=>{const last=i===list.length-1;items.push({name:c.name||c,item:last?depthUrl:origin+(c.href||'/')});});
 return items;
}
function crumbHtml(crumb){
 if(!crumb)return '';
 const bits=['<a href="/">Home</a>'];
 const list=typeof crumb==='string'?[{name:crumb}]:crumb;
 list.forEach((c,i)=>{const name=esc(c.name||c);const last=i===list.length-1;bits.push(last||!c.href?name:`<a href="${esc(c.href)}">${name}</a>`);});
 return `<nav class="cr" aria-label="Breadcrumb">${bits.join(' / ')}</nav>`;
}
const faqHtml=q=>`<section class="band"><div class="wrap"><h2>Common questions</h2><div class="faq">${q.map(([a,b])=>`<div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div></div></section>`;

const pages=[];
function page({url,title,desc,h1,intro,body,ld=[],noindex=false,crumb,home=false,lastmod}){
 const depthUrl=origin+url;
 const graph=home?[{'@type':'Organization','@id':origin+'/#org',name:cfg.siteName,url:origin+'/',...(cfg.contactEmail?{email:cfg.contactEmail}:{}),description:'Independent guide to RV and boat storage around Phoenix. This site does not own or operate a storage facility.'},{'@type':'WebSite','@id':origin+'/#website',name:cfg.siteName,url:origin+'/'}]:[];
 graph.push(...ld);
 if(crumb)graph.push({'@type':'BreadcrumbList',itemListElement:crumbItems(crumb,depthUrl).map((c,i)=>({'@type':'ListItem',position:i+1,name:c.name,item:c.item}))});
 const ga=cfg.analyticsId?`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.analyticsId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}(function(){function clean(a){try{var u=new URL(a);u.searchParams.delete('q');return u.toString()}catch(e){return ''}}gtag('js',new Date());gtag('config','${esc(cfg.analyticsId)}',{page_location:clean(location.href),page_referrer:clean(document.referrer),allow_google_signals:false,allow_ad_personalization_signals:false})})()</script><script src="/track.js" type="module"></script>`:'';
 const adv=cfg.advertise.enabled&&cfg.advertise.paymentLink;
 const here=href=>href===url?' aria-current="page"':'';
 const mark=`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h18L19 6.5H5z"/><path d="M6 10v8M18 10v8"/><path d="M4 18h16"/></svg>`;
 const sub=`<nav class="subnav" aria-label="Sections"><ul>${areas.map(a=>`<li><a href="/${a.slug}/"${here('/'+a.slug+'/')}>${mark.replace('width="26" height="26"','width="18" height="18"')}${a.name}</a></li>`).join('')}${day.length?`<li><a href="/24-hour/"${here('/24-hour/')}>${mark.replace('width="26" height="26"','width="18" height="18"')}24 hour access</a></li>`:''}</ul></nav>`;
 const head=`<header class="site-head"><div class="wrap head-row"><a class="logo" href="/" aria-label="${esc(cfg.siteName)}">${mark}<span><span class="logo-city">Phoenix </span>RV &amp; Boat Storage Guide</span></a><form class="head-search" action="/" method="get" role="search"><label class="sr" for="q-head">Search facilities</label><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q-head" name="q" type="search" placeholder="Search a facility or city" autocomplete="off"></form><nav class="head-links" aria-label="Main"><a href="/prices/"${here('/prices/')}>Prices</a><a href="/covered/"${here('/covered/')}>Covered</a><a href="/dump-station/"${here('/dump-station/')}>Dump stations</a><a href="/about/"${here('/about/')}>How we check</a></nav></div></header>${sub}`;
 const foot=`<footer class="site-foot"><div class="wrap foot-grid"><div><p><b>${esc(cfg.siteName)}</b> is an independent guide. We do not own or operate any storage facility. Prices and availability change, so confirm both with the facility before you book.</p>${cfg.contactEmail?`<p>Spotted something out of date? Email <a href="mailto:${esc(cfg.contactEmail)}" data-ev="correction_click">${esc(cfg.contactEmail)}</a>.</p>`:''}<button class="theme-btn" type="button" data-theme-toggle>Switch theme</button></div><div><h2>Areas</h2><ul>${areas.map(a=>`<li><a href="/${a.slug}/">${a.name}</a></li>`).join('')}</ul></div><div><h2>Compare</h2><ul><li><a href="/prices/">Prices</a></li><li><a href="/covered/">Covered storage</a></li><li><a href="/dump-station/">Dump stations</a></li>${day.length?'<li><a href="/24-hour/">24 hour access</a></li>':''}<li><a href="/how-to-choose/">What to compare</a></li><li><a href="/about/">How we check</a></li><li><a href="/privacy/">Privacy</a></li>${adv?'<li><a href="/advertise/">Advertise</a></li>':''}</ul></div></div></footer>`;
 const opener=home?`<section class="hero"><div class="hero-art" aria-hidden="true"><svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="640" fill="#0b2340"/><path d="M0 390c160-70 280-20 430-60s250-90 390-40 250 20 380-30v380H0z" fill="#14324f"/><path d="M0 470c180-40 300 30 480-10s280-20 420 20 180 10 300-20v180H0z" fill="#1b4a38"/><path d="M690 300h250l-16 28H706z" fill="#e9dcc0"/><path d="M724 328v70M906 328v70" stroke="#e7f2ec" stroke-width="6"/><path d="M700 398h230" stroke="#57c38a" stroke-width="6"/></svg></div><div class="inner"><div class="wrap"><h1 id="hero-h">${esc(h1)}</h1><p>${intro}</p><form class="big-search" action="/" method="get" role="search"><label class="sr" for="q-home">Search a facility or city</label><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q-home" data-q name="q" type="search" placeholder="Try a city like Mesa, or a facility name" autocomplete="off"></form></div></div></section>`:`<div class="page-head"><div class="wrap">${crumbHtml(crumb)}<h1>${esc(h1)}</h1><p>${intro}</p></div></div>`;
 const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex?`<meta name="robots" content="${noindex==='follow'?'noindex, follow':'noindex'}">`:`<link rel="canonical" href="${depthUrl}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(cfg.siteName)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${depthUrl}">
<meta property="og:image" content="${origin}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(cfg.siteName)}">
<meta name="twitter:card" content="summary_large_image">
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
 if(!noindex)pages.push({url,lastmod:lastmod||latest});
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
const priceAns=`In our ${monthYear(latest)} check, published monthly prices ran from ${money(u[0])} to ${money(u[1])} for uncovered spaces and from ${money(c[0])} to ${money(c[1])} for covered spaces. The final price depends on length, location and current promotions.`;
const faqs=[
 ['How much does RV storage cost in Phoenix?',priceAns+' See the <a href="/prices/">full price table</a>.'],
 ['Which Phoenix RV storage lots have a dump station?',`${dump.length} of the ${all.length} facilities in this guide list one on their website. See <a href="/dump-station/">RV storage with a dump station</a>.`],
 ['Is covered storage worth paying for in Phoenix?','Covered spaces cost more than open ones. Shade limits sun exposure on roofs, seals, tires and upholstery, so many owners consider it for storage through the summer.'],
 ['What should I ask before I book?','Ask for the exact space length and door clearance, whether power runs all day or on a timer, the gate hours, any admin fee, and whether the advertised price goes up after a promotion ends.']
];

const mapFile=JSON.parse(fs.readFileSync('data/map-positions.json','utf8'));
const pinById=new Map(mapFile.positions.map(p=>[p.id,p]));
for(const p of mapFile.positions){
 if(!all.some(f=>f.id===p.id))throw new Error('Map pin has no facility: '+p.id);
 if(!(p.lat>33&&p.lat<34&&p.lon<-111&&p.lon>-113))throw new Error('Map pin is outside the Valley: '+p.id);
}
const AREA_COLOR={'north-phoenix':'#7dcea0','west-valley':'#f0d78c','east-valley':'#f0b27a','south-west-phoenix':'#85c1e9'};
function mapBlock(highlight){
 const placed=all.flatMap(f=>{const p=pinById.get(f.id);return p?[{f,p}]:[];});
 const lats=placed.map(x=>x.p.lat),lons=placed.map(x=>x.p.lon);
 const latSpan=Math.max(...lats)-Math.min(...lats),lonSpan=Math.max(...lons)-Math.min(...lons);
 const minLat=Math.min(...lats)-latSpan*0.1,maxLat=Math.max(...lats)+latSpan*0.1;
 const minLon=Math.min(...lons)-lonSpan*0.1,maxLon=Math.max(...lons)+lonSpan*0.1;
 const W=800,H=440;
 const hi=highlight instanceof Set?highlight:null;
 const raw=placed.map(({f,p})=>({f,x:(p.lon-minLon)/(maxLon-minLon)*(W-96)+48,y:(maxLat-p.lat)/(maxLat-minLat)*(H-72)+32}));
 raw.sort((a,b)=>(hi&&hi.has(a.f.id)?1:0)-(hi&&hi.has(b.f.id)?1:0));
 const used=[];
 for(const dot of raw){
  let x=dot.x,y=dot.y;
  for(let n=0;n<18&&used.some(u=>Math.hypot(u.x-x,u.y-y)<26);n++){
   const ang=n*1.15;
   x=dot.x+Math.cos(ang)*(18+n*2.4);
   y=dot.y+Math.sin(ang)*(14+n*2);
  }
  used.push({f:dot.f,x:Math.max(20,Math.min(W-20,x)),y:Math.max(20,Math.min(H-20,y))});
 }
 const dots=used.map(({f,x,y})=>{
  const on=!hi||hi.has(f.id);
  return `<a class="pin${on?'':' dim'}" data-area="${f.area}" href="/facilities/${f.id}/"><circle class="hit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on?8:5}"></circle><title>${esc(f.name)}, ${esc(f.city)}</title></a>`;
 }).join('');
 const legend=areas.map(a=>`<li><i style="background:${AREA_COLOR[a.slug]}"></i><a href="/${a.slug}/">${esc(a.name)}</a></li>`).join('');
 return `<figure class="map-fig"><svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of published storage addresses around Phoenix"><rect class="map-bg" width="${W}" height="${H}"/><path class="map-ridge" d="M0 210c160-40 280 30 460-20s220 10 340-40v120c-120 40-220-10-340 20S160 250 0 300z"/><path class="map-ground" d="M0 430c180-50 300 20 480-10s220 10 320-30v230H0z"/>${dots}</svg><ul class="legend">${legend}</ul><figcaption>Each dot is the published street address, matched on December 18, 2026. Most matches are from the U.S. Census Bureau geocoder. Two are from OpenStreetMap. Dots on the same block are moved slightly apart so each one can be selected. Absolute RV in Guadalupe did not match, so it is not shown. These are not photos of the lots. &copy; OpenStreetMap contributors.</figcaption></figure>`;
}
const stats=`<div class="stats six"><div><b>${all.length}</b><span>facilities</span></div><div><b>${withPrice}</b><span>with prices online</span></div><div><b>${covered.length}</b><span>list covered spaces</span></div><div><b>${dump.length}</b><span>list a dump station</span></div><div><b>${day.length}</b><span>list 24 hour access</span></div><div><b>${cities}</b><span>${cities===1?'city':'cities'}</span></div></div>`;
const tiles=`<ul class="tiles">${areas.map(a=>tile('/'+a.slug+'/',a.name,`${a.list.length} facilities. ${a.blurb}.`)).join('')}${c?tile('/covered/','Covered storage',`${covered.length} facilities list a roof or canopy.`):''}${tile('/dump-station/','Dump stations',`${dump.length} facilities list an onsite dump station.`)}${day.length?tile('/24-hour/','24 hour access',`${day.length} facilities list round the clock gate access.`):''}${rows.length?tile('/prices/','Prices online',`${withPrice} facilities publish monthly prices.`):''}</ul>`;
const different=`<h2>How this guide is different</h2><div class="grid-2"><div class="panel"><h3>Facts from the facility</h3><p>Every price, gate hour and amenity comes from the facility's own website. If the site does not say, the listing says it is not listed online.</p></div><div class="panel"><h3>One listing, every match</h3><p>Each facility has its own page. A lot with covered spaces and a dump station also shows up on the covered page, the dump station page and its area page.</p></div><div class="panel"><h3>A date on every card</h3><p>Each listing shows the day we read that website. The latest check was ${nice(latest)}.</p></div></div>`;
page({url:'/',home:true,title:'Phoenix RV and Boat Storage, with the facts checked',desc:`Compare ${all.length} RV and boat storage facilities around Phoenix by price, space type, power, dump station and gate hours. Facts checked against each facility's own website.`,h1:'RV and boat storage in Phoenix, with the facts checked',intro:`${all.length} facilities across the Valley. Prices, space types, power and dump stations quoted from each facility's own website, with the date we checked.`,
 body:`<div class="wrap">${stats}<h2>Find storage by what you need</h2>${tiles}<h2>Where they are</h2>${mapBlock()}<h2 id="list">The facilities</h2>${filterChecks}${list(order(all))}${different}</div>${faqHtml(faqs)}`,
 ld:[listLd('RV and boat storage in Phoenix',order(all)),faqLd(faqs)],lastmod:latest});

for(const a of areas){
 const pr=a.list.filter(typed),d=a.list.filter(f=>f.dumpStation).length,cv=a.list.filter(f=>f.types.includes('covered')).length;
 const best=pr.length?pr.map(f=>({f,p:low(f)})).sort((x,y)=>x.p.monthly-y.p.monthly)[0]:null;
 const cnt=(n,x)=>`${n===0?'none list':n===1?'one lists':n+' list'} ${x}`;
 const sum=`Of the ${a.list.length} facilities here, ${cnt(cv,'covered spaces')} and ${cnt(d,'a dump station')}.${best?` The lowest published price is ${money(best.p.monthly)} a month at ${esc(best.f.name)} for ${/^(8|11|18)/.test(best.p.size)?'an':'a'} ${esc(best.p.size)} ${best.p.type==='parking'?'parking':best.p.type} space.`:''}`;
 page({url:`/${a.slug}/`,title:`${a.title} | Prices and Amenities`,desc:`${a.intro.split('.')[0]}. See space types, gate hours and published prices.`,h1:a.title,intro:a.intro,crumb:a.name,lastmod:maxChecked(a.list),
 body:`<section><div class="wrap"><p class="lead">${sum}</p>${mapBlock(new Set(a.list.map(f=>f.id)))}${filters}${list(a.list)}</div></section><section><div class="wrap"><h2>Other areas</h2><ul class="tiles">${areas.filter(x=>x!==a).map(x=>tile('/'+x.slug+'/',x.name,`${x.list.length} facilities. ${x.blurb}.`)).join('')}</ul></div></section>`,ld:[listLd(a.title,a.list)]});
}
page({url:'/prices/',title:`Phoenix RV and Boat Storage Prices by Size (${monthYear(latest)})`,desc:`Compare ${rows.length} published monthly prices for RV and boat storage around Phoenix, sorted from lowest to highest.`,h1:'RV and boat storage prices in Phoenix',intro:priceAns,crumb:'Prices',
 body:`<section><div class="wrap"><p class="lead">${withPrice} of the ${all.length} facilities in this guide publish vehicle storage prices. The table lists those prices from lowest to highest. Some are online promotions, and taxes or fees may be extra.</p><div class="tw" tabindex="0" role="region" aria-label="Storage prices"><table><thead><tr><th scope="col">Monthly price</th><th scope="col">Space</th><th scope="col">Type</th><th scope="col">Facility</th><th scope="col">City</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="n">${money(r.monthly)}</td><td>${esc(r.size)}</td><td>${cap(r.type)}</td><td><a href="/facilities/${r.f.id}/">${esc(r.f.name)}</a></td><td>${r.f.city}</td></tr>`).join('')}</tbody></table></div>${e?`<p class="lead">Published enclosed prices ran from ${money(e[0])} to ${money(e[1])} a month. Some of those are drive up storage units that the facility says can hold a vehicle.</p>`:''}</div></section>`,lastmod:maxChecked(all.filter(typed))});
page({url:'/covered/',title:'Covered RV and Boat Storage in Phoenix',desc:`Compare ${covered.length} Phoenix area facilities that list covered RV or boat storage, with prices where they are published.`,h1:'Covered RV and boat storage in Phoenix',intro:`These ${covered.length} facilities list covered spaces on their websites. Published covered prices ran from ${money(c[0])} to ${money(c[1])} a month in our latest check.`,crumb:'Covered storage',
 body:`<section><div class="wrap"><p class="lead">A covered space usually means a roof or canopy with open sides. Ask about roof clearance if you have a tall motorhome or a boat with a tower.</p>${filters}${list(covered)}</div></section>`,ld:[listLd('Covered RV and boat storage in Phoenix',covered)],lastmod:maxChecked(covered)});
page({url:'/dump-station/',title:'Phoenix RV Storage With a Dump Station',desc:`${dump.length} Phoenix area RV storage facilities that list an onsite dump station, with gate hours and space types.`,h1:'Phoenix RV storage with a dump station',intro:`These ${dump.length} facilities list an onsite dump station, so you can empty your tanks before you park.`,crumb:'Dump stations',
 body:`<section><div class="wrap"><p class="lead">Ask whether the dump station is included in your rent and whether it has its own hours.</p>${filters}${list(dump)}</div></section>`,ld:[listLd('Phoenix RV storage with a dump station',dump)],lastmod:maxChecked(dump)});
if(day.length)page({url:'/24-hour/',noindex:day.length<MIN?'follow':false,title:'Phoenix RV Storage With 24 Hour Access',desc:`${day.length} Phoenix area RV storage facilities that list 24 hour gate access on their websites.`,h1:'Phoenix RV storage with 24 hour access',intro:`These ${day.length} facilities list round the clock access on their websites. Ask whether the gate code works all night and whether the office keeps shorter hours.`,crumb:'24 hour access',
 body:`<section><div class="wrap"><p class="lead">Gate access and office hours are not always the same. Confirm both before you book.</p>${filters}${list(day)}</div></section>`,ld:[listLd('Phoenix RV storage with 24 hour access',day)],lastmod:maxChecked(day)});
function blurb(f){
 const p=low(f);
 const typeText=f.types.length?f.types.map(x=>x.toLowerCase()).join(', '):'';
 const sizeArticle=/^(8|11|18)/.test(p?.size||'')?'an':'a';
 const s=[];
 s.push(`${esc(f.name)} lists vehicle storage at ${esc(f.address)}.`);
 s.push(typeText?`The website lists ${esc(typeText)} spaces.`:'The website does not list a space type.');
 s.push(p?`The lowest published price is ${money(p.monthly)} a month for ${sizeArticle} ${esc(p.size)} ${p.type==='parking'?'parking':esc(p.type)} space.`:'No monthly price is published online.');
 s.push(f.dumpStation?'A dump station is listed.':'A dump station is not listed online.');
 s.push(f.power?`Power listed: ${esc(f.power)}.`:'Power is not listed online.');
 s.push(f.access?`Listed access is ${esc(f.access)}.`:'Gate hours are not listed online.');
 if(f.maxLength)s.push(`The longest listed space is ${esc(f.maxLength)}.`);
 if(f.security)s.push(`Security listed: ${esc(f.security)}.`);
 if(f.washBay)s.push('A wash bay or wash station is listed.');
 if(f.paved)s.push('Paved parking is listed.');
 if(f.notes)s.push(esc(f.notes));
 s.push(`We read the facility website on ${nice(f.checked)}. Confirm the price and whether a space is open before you book.`);
 return s.join(' ');
}
function plainDesc(f){
 const p=low(f);
 const price=p?`from ${money(p.monthly)} a month`:'no monthly price published online';
 const dump=f.dumpStation?'lists a dump station':'dump station not listed online';
 return `${f.name} in ${f.city}: ${price}, ${dump}. Checked ${nice(f.checked)}.`;
}
// Leaves out the city or the topic when the facility name already says it.
function facilityTitle(f){
 const place=f.name.toLowerCase().includes(f.city.toLowerCase())?f.name:`${f.name}, ${f.city}`;
 const topic=/\brv\b/i.test(f.name)?(f.prices.length?'Prices and Access':'Access and Amenities'):'RV and Boat Storage';
 return `${place}: ${topic}`;
}
for(const f of order(all)){
 const area=areas.find(a=>a.slug===f.area);
 const hubs=[];
 if(area)hubs.push(tile('/'+area.slug+'/',area.name,area.blurb));
 if(f.types.includes('covered'))hubs.push(tile('/covered/','Covered storage','Facilities that list a roof or canopy'));
 if(f.dumpStation)hubs.push(tile('/dump-station/','Dump stations','Facilities that list an onsite dump station'));
 if(f.access==='24 hours'&&day.length)hubs.push(tile('/24-hour/','24 hour access','Facilities that list round the clock gate access'));
 if(f.prices.length)hubs.push(tile('/prices/','Prices','Published monthly prices'));
 hubs.push(tile('/how-to-choose/','What to compare','Questions to ask before you book'));
 const rels=(area?area.list:order(all)).filter(x=>x.id!==f.id).slice(0,3);
 page({url:`/facilities/${f.id}/`,title:facilityTitle(f),desc:plainDesc(f),h1:f.name,intro:blurb(f),crumb:area?[{name:area.name,href:'/'+area.slug+'/'},{name:f.name}]:f.name,lastmod:f.checked,
  body:`<section><div class="wrap">${mapBlock(new Set([f.id]))}${pinById.has(f.id)?'':`<p class="lead">The published address did not match a Census or OpenStreetMap point, so this facility is not on the map.</p>`}<dl>${details(f)}</dl>${actions(f)}<p class="src">Details checked on the facility's website on ${nice(f.checked)}. <a href="/about/#corrections" data-ev="correction_click">Send a correction</a>.</p><h2>Compare this listing</h2><ul class="tiles">${hubs.join('')}</ul>${rels.length?`<h2>Other facilities in ${esc(area?area.name:f.city)}</h2><ul class="tiles">${rels.map(r=>tile('/facilities/'+r.id+'/',r.name,`${r.city}. ${r.address.split(',')[0]}`)).join('')}</ul>`:''}</div></section>`,
  ld:[facilityLd(f),{'@type':'WebPage',url:origin+'/facilities/'+f.id+'/',name:f.name,mainEntity:{'@id':origin+'/facilities/'+f.id+'/#facility'}}]});
}
page({url:'/how-to-choose/',title:'What to Compare Before You Book RV Storage in Phoenix',desc:`A checklist for Phoenix RV and boat storage: published prices, covered spaces, dump stations and gate hours, drawn from ${all.length} facility websites.`,h1:'What to compare before you book',intro:'Use this checklist with the listings in the guide. Every figure comes from a facility website, and the facility still has to confirm price and availability.',crumb:'What to compare',lastmod:latest,
 body:`<section><div class="wrap"><h2>Price</h2><p class="lead">${priceAns} <a href="/prices/">See every published price</a>.</p><h2>A roof or open parking</h2><p class="lead">${covered.length} facilities list covered spaces. Shade limits sun exposure on roofs, seals, tires and upholstery through a Phoenix summer. Ask about clearance if you have a tall motorhome or a boat with a tower. <a href="/covered/">Compare covered storage</a>.</p><h2>Dump station</h2><p class="lead">${dump.length} of ${all.length} facilities list an onsite dump station. Ask whether it is included in the rent and whether it keeps shorter hours than the gate. <a href="/dump-station/">See dump stations</a>.</p>${day.length?`<h2>Gate hours</h2><p class="lead">${day.length} facilities list 24 hour access. Gate hours and office hours are not always the same. <a href="/24-hour/">See 24 hour access</a>.</p>`:''}<h2>Questions to ask the facility</h2><p class="lead">Ask for the exact space length and door clearance, whether power runs all day or on a timer, the gate hours, any admin fee, and whether the advertised price goes up after a promotion ends.</p><p class="lead">The order of listings is not a rating. Read <a href="/about/">how we check</a> each website.</p></div></section>`});
page({url:'/about/',title:`How We Check Listings | ${cfg.siteName}`,desc:'How this guide chooses facilities, where the details come from and how the order works.',h1:'How we check listings',intro:'This guide helps RV and boat owners compare storage around Phoenix without opening 25 websites.'.replace('25',all.length),crumb:'How we check',lastmod:latest,
 body:`<section><div class="wrap"><h2>Where the details come from</h2><p class="lead">We read each facility's own website and record what it says about prices, space types, length, power, dump stations and access. If a website does not mention something, we say it is not listed online. We have not visited the facilities. Our last check was on ${nice(latest)}.</p><p class="lead">The drawings on each card are illustrations, not photos of the lot. The map marks the published street address. It is not a photo either.</p></div></section><section><div class="wrap"><h2>Which facilities are included</h2><p class="lead">A facility is listed only if its website says it stores RVs, boats or other vehicles. Storage facilities that we could not confirm are left out.</p></div></section><section><div class="wrap"><h2>How the order works</h2><p class="lead">Facilities with the most confirmed details appear first. The order is not a quality rating. Any paid placement will be labeled Sponsored and shown at the top.</p></div></section><section><div class="wrap"><h2 id="corrections">How to send a correction</h2><p class="lead">${cfg.contactEmail?`Email <a href="mailto:${esc(cfg.contactEmail)}" data-ev="correction_click">${esc(cfg.contactEmail)}</a> with`:'Send'} the facility name, the detail that looks wrong, and the page on the facility website that shows the current fact. We update the listing after we read that page.</p><p class="lead">For a short checklist before you call a facility, read <a href="/how-to-choose/">what to compare</a>.</p></div></section>`});
if(cfg.advertise.enabled&&cfg.advertise.paymentLink)page({url:'/advertise/',noindex:true,title:`Advertise | ${cfg.siteName}`,desc:'Advertise your storage facility.',h1:'Advertise your facility',intro:esc(cfg.advertise.offer),crumb:'Advertise',body:`<section><div class="wrap"><p class="act"><a class="btn p" href="${esc(cfg.advertise.paymentLink)}" rel="noopener">Get a sponsored listing</a></p></div></section>`});
const mail=cfg.contactEmail?`<a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>`:'';
page({url:'/privacy/',title:`Privacy | ${cfg.siteName}`,desc:'What this website collects, what it does not collect and how to contact us about it.',h1:'Privacy',intro:'You can use every page of this guide without an account and without giving us your name.',crumb:'Privacy',lastmod:'2026-12-18',
 body:`<section><div class="wrap">${cfg.analyticsId?'<h2>Visit statistics</h2><p class="lead">We use Google Analytics to count visits and clicks. It sets cookies in your browser and gives us the pages viewed, the general location, the type of device and which call, website or directions button was used. We turn off its advertising features, and we remove what you type in the search box from the page address before it is sent. You can block these cookies in your browser and the site will still work.</p>':'<h2>Visit statistics</h2><p class="lead">This site does not use an analytics service or advertising cookies.</p>'}<h2>Services that deliver the site</h2><p class="lead">Cloudflare hosts this site and Google Fonts supplies its lettering. Both receive your IP address when a page loads, because a browser cannot request a file without it.</p><h2>Your light or dark setting</h2><p class="lead">If you switch the theme, the choice is saved in your own browser. It is not sent to us.</p><h2>Links to facilities</h2><p class="lead">Calling a facility, opening its website or asking for directions takes you to another company with its own privacy policy.</p>${mail?`<h2>Email</h2><p class="lead">If you write to us, we use your address and message to answer you and to correct the guide. Questions about privacy can go to ${mail}.</p>`:''}</div></section>`});
page({url:'/404.html',noindex:true,title:`Page not found | ${cfg.siteName}`,desc:'Page not found.',h1:'We could not find that page',intro:'Go back to the <a href="/">full list of facilities</a> or choose an area below.',body:`<section><div class="wrap">${areaCards}</div></section>`});

fs.writeFileSync(path.join(OUT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p=>`<url><loc>${origin}${p.url}</loc><lastmod>${p.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Built ${pages.length} indexable pages for ${cfg.domain}`);
if(!cfg.contactEmail)console.log('Note: contactEmail is empty in site.config.json');
