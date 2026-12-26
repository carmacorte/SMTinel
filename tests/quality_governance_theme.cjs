'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../modules/quality-governance/theme.js'),'utf8');
function boot(search,embedded){
 const root={dataset:{}},meta={},button={setAttribute(){},addEventListener(k,f){this.click=f;}},handlers={};
 const parent=embedded?{}:null,window={addEventListener(k,f){handlers[k]=f;}};window.parent=parent||window;
 const location={search,origin:'https://smtinel.com'};
 vm.runInNewContext(source,{window,location,URLSearchParams,document:{documentElement:root,getElementById:()=>button,querySelector:()=>meta}});
 return {root,meta,button,handlers,parent};
}
test('standalone defaults to SMTinel light and supports explicit dark',()=>{const f=boot('',false);assert.equal(f.root.dataset.theme,'light');f.button.click();assert.equal(f.root.dataset.theme,'dark');assert.equal(f.meta.content,'#151b16');});
test('embedded adopts host theme and accepts only parent same-origin theme events',()=>{const f=boot('?embedded=1&theme=dark',true);assert.equal(f.root.dataset.embedded,'true');assert.equal(f.root.dataset.theme,'dark');const m=f.handlers.message;m({source:{},origin:'https://smtinel.com',data:{type:'smtinel:qg-theme',theme:'light'}});assert.equal(f.root.dataset.theme,'dark');m({source:f.parent,origin:'https://evil.invalid',data:{type:'smtinel:qg-theme',theme:'light'}});assert.equal(f.root.dataset.theme,'dark');m({source:f.parent,origin:'https://smtinel.com',data:{type:'smtinel:qg-theme',theme:'light'}});assert.equal(f.root.dataset.theme,'light');});
