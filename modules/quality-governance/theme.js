(function(){
  'use strict';
  const root=document.documentElement,params=new URLSearchParams(location.search);
  const embedded=params.get('embedded')==='1'&&window.parent!==window;
  if(embedded)root.dataset.embedded='true';
  const button=document.getElementById('qgTheme');
  function apply(value){
    const theme=value==='dark'?'dark':'light';
    root.dataset.theme=theme;
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.content=theme==='dark'?'#151b16':'#f3f5f2';
    if(button){button.textContent=theme==='dark'?'☀ Light':'☾ Dark';button.setAttribute('aria-pressed',String(theme==='dark'));}
  }
  apply(params.get('theme'));
  if(button)button.addEventListener('click',()=>apply(root.dataset.theme==='dark'?'light':'dark'));
  if(embedded)window.addEventListener('message',event=>{
    if(event.source!==window.parent||event.origin!==location.origin||!event.data||event.data.type!=='smtinel:qg-theme')return;
    apply(event.data.theme);
  });
})();
