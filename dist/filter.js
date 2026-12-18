// Progressive enhancement: with JavaScript off, every listing stays visible.
const form=document.querySelector('[data-filter]');
if(form){
  form.hidden=false;
  const cards=[...document.querySelectorAll('.card')],count=document.querySelector('[data-count]');
  const qInput=form.querySelector('[data-q]')||document.querySelector('[data-q]');
  const params=new URLSearchParams(location.search);
  if(qInput&&params.get('q'))qInput.value=params.get('q');
  const run=()=>{
    const on=[...form.querySelectorAll('input:checked')].map(i=>i.value);
    const q=(qInput?.value||'').trim().toLowerCase();
    let n=0;
    for(const c of cards){
      const ok=on.every(v=>c.dataset.tags.split(' ').includes(v))&&(!q||(c.dataset.q||'').includes(q));
      c.hidden=!ok;
      if(ok)n++;
    }
    count.textContent=n===0?'No facilities match. Remove a filter or try another name.':`Showing ${n} of ${cards.length} facilities`;
  };
  form.addEventListener('change',run);
  qInput?.addEventListener('input',run);
  run();
}
