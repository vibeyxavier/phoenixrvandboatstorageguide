const btn=document.querySelector('[data-theme-toggle]');
const root=document.documentElement;
const darkNow=()=>root.dataset.theme==='dark'||(!root.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
function label(){if(btn)btn.textContent=darkNow()?'Switch to light':'Switch to dark'}
btn?.addEventListener('click',()=>{
  const next=darkNow()?'light':'dark';
  root.dataset.theme=next;
  try{localStorage.setItem('theme',next)}catch{}
  label();
});
label();
