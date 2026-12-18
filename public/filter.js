// Progressive enhancement: with JavaScript off, every listing stays visible.
const form=document.querySelector('[data-filter]');
if(form){
  form.hidden=false;
  const cards=[...document.querySelectorAll('.card')],count=document.querySelector('[data-count]');
  const run=()=>{
    const on=[...form.querySelectorAll('input:checked')].map(i=>i.value);
    let n=0;
    for(const c of cards){const ok=on.every(v=>c.dataset.tags.split(' ').includes(v));c.hidden=!ok;if(ok)n++;}
    count.textContent=n===0?'No facilities match all of those. Remove a filter to see more.':`Showing ${n} of ${cards.length} facilities`;
  };
  form.addEventListener('change',run);run();
}
