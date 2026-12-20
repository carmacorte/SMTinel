'use strict';
// Node-only regression: no network, production workbook writes, or third-party packages.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const page=process.env.ATLAS_HTML||path.join(__dirname,'../manufacturing-atlas.html');
const html=fs.readFileSync(page,'utf8');
const code=html.match(/<script id="atlas-core">([\s\S]*?)<\/script>/)[1];
const box=vm.createContext({});vm.runInContext(code,box);const core=box.SMTinelAtlasCore;
const f=[{'Finding ID':'LL-A',Product:'A',Finding:'Orientación',Active:'Y'},{'Finding ID':'LL-B',Product:'B',Finding:'Flux',Active:'N'}];
const a=[{'Action ID':'AP','Finding ID':'ll-a',Action:'AOI',Active:'Y'},{'Action ID':'AX','Finding ID':'LL-A',Action:'Retired',Active:'N'},{'Action ID':'AR','Finding ID':'LL-Z',Action:'Orphan',Active:'Y'}];
const rows=core.build(f,a);assert.equal(rows.length,2);assert.equal(rows[0].actions.length,2);assert.equal(rows[1].actions.length,0);
const select=(query='',product='',history=false)=>core.filter(rows,{query,product,history});
assert.equal(select().length,1);assert.equal(select('orientacion aoi').length,1);assert.equal(select('retired').length,0);assert.equal(select('retired','',true).length,1);assert.equal(select('flux','B',true).length,1);assert.equal(select('orphan','',true).length,0);assert.throws(()=>core.build([...f,f[0]],a),/duplicado/);
const XLSX={read:()=>({Sheets:{Findings:f,Actions:a}}),utils:{sheet_to_json:(sheet,opts)=>opts.header===1?[Object.keys(sheet[0])]:sheet}};
assert.equal(core.parseWorkbook(XLSX,new ArrayBuffer(1)).length,2);
assert.throws(()=>core.parseWorkbook({...XLSX,read:()=>({Sheets:{Findings:f}})},new ArrayBuffer(1)),/Falta la hoja Actions/);
assert.throws(()=>core.parseWorkbook({...XLSX,read:()=>({Sheets:{Findings:[{bad:'x'}],Actions:a}})},new ArrayBuffer(1)),/Columnas requeridas/);
console.log('Atlas unit checks passed');
if(process.env.ATLAS_FINDINGS&&process.env.ATLAS_ACTIONS){const realF=JSON.parse(fs.readFileSync(process.env.ATLAS_FINDINGS)),realA=JSON.parse(fs.readFileSync(process.env.ATLAS_ACTIONS));const real=core.build(realF,realA);const active=core.filter(real,{query:'',product:'',history:false});console.log(JSON.stringify({findings:real.length,active:active.length,linkedActions:real.reduce((n,r)=>n+r.actions.length,0),sourceActions:realA.length}));assert.equal(real.length,realF.filter(r=>r['Finding ID']).length);assert.equal(active.length,realF.filter(r=>core.active(r.Active)).length);assert(real.some(r=>r.actions.length));}
