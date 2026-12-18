// Click tracking. The build loads this file only when analyticsId is set in site.config.json.
// It sends the facility id, the area and the page path. It never sends search text or email addresses.
const send=(name,data={})=>window.gtag?.('event',name,{page_path:location.pathname,...data});
document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[data-ev]');
  if(a)send(a.dataset.ev,a.dataset.f?{facility_id:a.dataset.f,area:a.dataset.area}:{});
});
document.querySelector('[data-filter]')?.addEventListener('change',e=>{
  if(e.target.type==='checkbox'&&e.target.checked)send('filter_use',{filter:e.target.value});
});
