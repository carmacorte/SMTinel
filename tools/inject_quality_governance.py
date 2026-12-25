"""Opt-in More Modules navigation, no metric or runtime changes."""
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
START = "<!-- SMTINEL QUALITY GOVERNANCE NAV: BEGIN -->"
END = "<!-- SMTINEL QUALITY GOVERNANCE NAV: END -->"
LAUNCHER = """<script>
(function(){
'use strict';
if(window.__SMTINEL_QG_NAV__)return;window.__SMTINEL_QG_NAV__=true;
var id='smtinel-qg-module-link';
function mount(){
  if(document.getElementById(id))return;
  var headings=document.querySelectorAll('h1,h2,h3,h4,h5,div,span');
  for(var i=0;i<headings.length;i++){
    var h=headings[i];
    if((h.textContent||'').trim().toUpperCase()!=='MORE MODULES'||!h.getClientRects().length)continue;
    var p=h.parentElement;
    for(var j=0;j<6&&p;j++,p=p.parentElement){
      var buttons=p.querySelectorAll('button');
      if(buttons.length<3)continue;
      var b=document.createElement('button');b.id=id;b.type='button';b.textContent='Quality Governance';
      b.style.cssText='min-height:48px;padding:10px 16px;border:1px solid #51636a;border-left:4px solid #ef3547;border-radius:10px;background:#14232d;color:#eef5f6;font-weight:800;cursor:pointer;';
      b.addEventListener('click',function(){window.location.href=new URL('modules/quality-governance/index.html',document.baseURI).href;});
      (buttons[buttons.length-1].parentElement||p).appendChild(b);return;
    }
  }
}
function start(){mount();var pending=false;new MutationObserver(function(){if(!pending){pending=true;requestAnimationFrame(function(){pending=false;mount();});}}).observe(document.documentElement,{childList:true,subtree:true});document.addEventListener('click',function(){requestAnimationFrame(mount);},true);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
</script>"""
def inject(html):
    block = START + "\n" + LAUNCHER + "\n" + END + "\n"
    if START in html or END in html:
        if html.count(START)!=1 or html.count(END)!=1 or html.index(END)<html.index(START):
            raise ValueError("Partial, duplicate or reversed markers")
        a=html.index(START); b=html.index(END)+len(END)
        if html[b:b+1]=="\n": b+=1
        return html[:a]+block+html[b:]
    end=html.lower().rfind("</body>")
    if end<0: raise ValueError("Missing closing body")
    return html[:end]+block+html[end:]
if __name__=="__main__":
    path=ROOT/"index.html"
    before=path.read_bytes().decode("utf-8")
    after=inject(before)
    if before!=after: path.write_bytes(after.encode("utf-8"))
    print("Quality Governance launcher ready.")
