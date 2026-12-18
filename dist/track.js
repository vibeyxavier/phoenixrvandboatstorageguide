// Sends click events only. Never reads the search box or any email address.
function track(name, fields){
  const data={page_path:location.pathname};
  if(fields.facility_id)data.facility_id=fields.facility_id;
  if(fields.area)data.area=fields.area;
  if(typeof gtag==='function')gtag('event', name, data);
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link)return;
  const facility_id=link.dataset.facility||'';
  const area=link.dataset.area||document.body.dataset.area||'';
  if(link.matches('a[href^="tel:"]'))track('call_click',{facility_id,area});
  else if(link.dataset.kind==='website')track('website_click',{facility_id,area});
  else if(link.dataset.kind==='directions')track('directions_click',{facility_id,area});
  else if(link.hash==='#corrections')track('correction_click',{facility_id,area});
});
document.addEventListener('change',event=>{
  if(event.target.matches('[data-filter] input[type="checkbox"]'))track('filter_use',{area:document.body.dataset.area||''});
});
