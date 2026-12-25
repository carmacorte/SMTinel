'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../assets/smtinel-8d-railway-bridge-v2025.js'),'utf8');
const start=source.indexOf('  function ensureAtlasEntry(');
const end=source.indexOf('  var studioDockObserver',start);
assert.ok(start>=0&&end>start,'navigation integration found');
function fixture(){
  const make=tag=>({tag,children:[],parentElement:null,attrs:{},appendChild(n){n.remove();this.children.push(n);n.parentElement=this;return n;},remove(){if(this.parentElement){const p=this.parentElement;p.children=p.children.filter(n=>n!==this);this.parentElement=null;}},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}});
  const root=make('html'),head=root.appendChild(make('head')),body=root.appendChild(make('body'));
  let dock=body.appendChild(make('nav')),side=body.appendChild(make('div'));
  function walk(n,id){if(n.id===id)return n;for(const child of n.children){const hit=walk(child,id);if(hit)return hit;}return null;}
  const document={head,documentElement:root,createElement:make,getElementById:id=>walk(root,id),querySelector:s=>s==='.smtinel-bottom-nav'?dock:s==='#smtinel-desktop-sidebar .smtinel-side-group'?side:null};
  const mount=new Function('document',source.slice(start,end)+'\nreturn ensureStudioEntry;')(document);
  return {document, mount, get dock(){return dock;},get side(){return side;},resetDock(){dock.remove();dock=body.appendChild(make('nav'));},removeDock(){dock.remove();dock=null;},resetSide(){side.remove();side=body.appendChild(make('div'));}};
}
test('adds Quality after the existing Studio and Atlas without duplicates',()=>{
 const f=fixture();for(let i=0;i<3;i++)f.mount();
 assert.deepEqual(f.dock.children.map(x=>x.id),['smtinel8dStudioEntry','smtinelManufacturingAtlasEntry','smtinelQualityGovernanceDockEntry']);
 assert.equal(f.side.children.length,1);
 for(const id of ['smtinelQualityGovernanceDockEntry','smtinelQualityGovernanceSideEntry']){
  const link=f.document.getElementById(id);assert.equal(link.href,'./modules/quality-governance/index.html');assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener');assert.match(link.attrs['aria-label'],/Quality Governance/);
 }
 assert.match(f.document.getElementById('smtinel8dDockEntryStyles').textContent,/repeat\(8,minmax\(0,1fr\)\)/);
});
test('rebuilds navigation when the shell replaces the containers',()=>{
 const f=fixture();f.mount();f.resetDock();f.resetSide();f.mount();f.mount();
 assert.equal(f.dock.children.length,3);assert.equal(f.side.children.length,1);
});
test('desktop entry remains available if no mobile dock exists',()=>{
 const f=fixture();f.mount();f.removeDock();f.mount();
 assert.equal(f.document.getElementById('smtinelQualityGovernanceDockEntry'),null);
 assert.equal(f.side.children.length,1);
});
