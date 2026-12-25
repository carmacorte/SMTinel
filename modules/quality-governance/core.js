/* SMTinel Quality Governance UI: local, deterministic workspace model. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QGCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const stations={
 printer:['Screen Printer','Paste printing',0],spi:['SPI','Paste inspection',1],placement:['Pick & Place','Component mounting',2],reflow:['Reflow','Thermal profile',3],
 aoi:['AOI','Optical inspection',4],xray:['5DX / X-Ray','Radiographic inspection',5],wave:['Wave','Through-hole soldering',6],pressfit:['Press-Fit','Connector insertion',7],
 ict:['ICT / PICT','In-circuit test',8],functional:['Functional Test','System test',9],pth:['PTH Insertion','Manual insertion',10],router:['Router','Depanelization',11],
 cleaning:['Cleaning','Flux removal',10],visual:['Visual Inspection','Manual verification',10],stockin:['Stock-In','Inventory receipt',11]
};
const smt=['printer','spi','placement','reflow','aoi'];
const templates={
 'SMT Bottom + Top':['Bottom','Top'].flatMap(side=>smt.map(type=>({type,side}))).concat([{type:'xray'},{type:'ict'},{type:'functional'}]),
 'SMT single side':smt.map(type=>({type,side:'Top'})).concat([{type:'xray'},{type:'ict'},{type:'functional'}]),
 'SMT + PTH / Wave':smt.map(type=>({type,side:'Top'})).concat([{type:'pth'},{type:'wave'},{type:'pressfit'},{type:'ict'},{type:'functional'}]),
 'SMT + Press-Fit (no Wave)':smt.map(type=>({type,side:'Top'})).concat([{type:'pressfit'},{type:'ict'},{type:'functional'}]),
 'Custom':[]
};
const dimensions=[['problem_definition','Problem definition'],['evidence_traceability','Evidence traceability'],['containment','Containment adequacy'],['root_cause','Root cause depth'],['corrective_action','Corrective action linkage'],['verification','Verification strength'],['yokoten','Preventive / Yokoten'],['customer_readiness','Customer readiness']];
const checks=['sources_verified','scope_consistent','causality_supported','metric_integrity','privacy_checked','action_linkage'];
const roles=['Coordinator','Traceability / SFC','SMT / PTH','Test / QP','Data Analyst','8D / RCCA','Knowledge / DFM','Validation','Documentation'];
const states=['unknown','ok','issue','hold','not_applicable'];
const evidenceStates=['verified','observed','hypothesis','pending'];
const roleStates=['Pending','In progress','Complete','Blocked'];
const uid=()=> 'S-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
function instantiate(name){if(!Object.hasOwn(templates,name))throw Error('Unknown route template');return templates[name].map((s,i)=>({...s,id:uid()+'-'+i,side:s.side||'N/A',status:'unknown',note:''}));}
function blank(){return {version:1,mode:'local',model:'',revision:'',line:'',caseId:'',owner:'',scope:'',template:'Custom',route:[],evidence:[],roles:Object.fromEntries(roles.map(r=>[r,'Pending'])),scores:Object.fromEntries(dimensions.map(([k])=>[k,null])),checks:Object.fromEntries(checks.map(k=>[k,false])),reviewer:'',reviewNotes:'',decision:null};}
function demo(){const w=blank();w.mode='demo';w.model='DEMO-PCBA';w.revision='A1';w.line='SMT-01';w.caseId='DEMO-QG-001';w.owner='Demo Quality';w.scope='Synthetic solder-joint investigation';w.template='SMT single side';w.route=instantiate(w.template);w.route.forEach(s=>s.status=s.type==='aoi'?'issue':'ok');const step=w.route.find(s=>s.type==='aoi');step.note='Synthetic optical inspection alert';w.evidence=[{id:'E-01',stepId:step.id,source:'Demo AOI image',locator:'Synthetic image record',finding:'Joint appearance flagged; mechanism not confirmed',status:'observed'},{id:'E-02',stepId:step.id,source:'Demo inspection log',locator:'Example record 2',finding:'Inspection finding reviewed',status:'verified'},{id:'E-03',stepId:w.route.find(s=>s.type==='reflow').id,source:'Thermal profile',locator:'Requested profile',finding:'Awaiting validation',status:'pending'}];w.roles['Coordinator']='Complete';w.roles['Traceability / SFC']='Complete';w.roles['SMT / PTH']='In progress';w.roles['8D / RCCA']='In progress';dimensions.forEach(([key],i)=>w.scores[key]=i%2?4:5);return w;}
function assert(c,m){if(!c)throw Error(m);}
function str(x){return typeof x==='string'&&x.length<=10000;}
function record(x){return x&&typeof x==='object'&&!Array.isArray(x);}
function validate(w){assert(record(w)&&w.version===1,'Unsupported workspace version');assert(['local','demo'].includes(w.mode),'Invalid workspace mode');for(const k of ['model','revision','line','caseId','owner','scope','template','reviewer','reviewNotes'])assert(str(w[k]),'Invalid '+k);assert(Object.hasOwn(templates,w.template),'Unknown template');
assert(Array.isArray(w.route)&&w.route.length<=100,'Invalid route');const ids=new Set();
for(const s of w.route){assert(record(s)&&str(s.id)&&s.id&& !ids.has(s.id)&&Object.hasOwn(stations,s.type)&&['Top','Bottom','N/A'].includes(s.side)&&states.includes(s.status)&&str(s.note),'Invalid/duplicate route station');ids.add(s.id);}
assert(Array.isArray(w.evidence)&&w.evidence.length<=500,'Invalid evidence');const eids=new Set();for(const e of w.evidence){assert(record(e)&&str(e.id)&&e.id&&!eids.has(e.id)&&ids.has(e.stepId)&&['source','locator','finding'].every(k=>str(e[k])&&e[k].trim())&&evidenceStates.includes(e.status),'Invalid evidence or missing station');eids.add(e.id);}
assert(record(w.roles)&&roles.every(r=>roleStates.includes(w.roles[r])),'Invalid specialist statuses');assert(record(w.scores)&&dimensions.every(([k])=>w.scores[k]===null||(Number.isInteger(w.scores[k])&&w.scores[k]>=0&&w.scores[k]<=5)),'Invalid rubric');assert(record(w.checks)&&checks.every(k=>typeof w.checks[k]==='boolean'),'Invalid review checks');
assert(w.decision===null||(record(w.decision)&&['request_changes','recorded_approval'].includes(w.decision.kind)&&str(w.decision.name)&&str(w.decision.note)&&str(w.decision.at)),'Invalid decision');return w;}
function score(w){const vals=dimensions.map(([k])=>w.scores[k]);return vals.every(v=>Number.isInteger(v))?vals.reduce((a,b)=>a+b,0):null;}
function blockers(w){const out=[];if(w.mode==='demo')out.push('Demo only — create a local case');for(const [k,label] of [['model','Model'],['revision','Revision'],['caseId','Case ID'],['owner','Owner'],['scope','Scope']])if(!w[k].trim())out.push(label+' required');if(!w.route.length)out.push('Process route required');if(!w.evidence.some(e=>e.status==='verified'))out.push('Verified evidence required');if(w.evidence.some(e=>['pending','hypothesis'].includes(e.status)))out.push('Open evidence requires resolution or documented disposition outside this UI');if(score(w)===null||score(w)<36||dimensions.some(([k])=>w.scores[k]<4))out.push('Rubric: ≥36/40 and every dimension ≥4');if(!w.reviewer.trim()||w.reviewer.trim().toLowerCase()===w.owner.trim().toLowerCase())out.push('Independent reviewer required');if(!w.reviewNotes.trim())out.push('Reviewer rationale required');if(checks.some(k=>!w.checks[k]))out.push('Mandatory checks pending');return out;}
function invalidate(w){w.decision=null;w.reviewer='';w.reviewNotes='';w.scores=Object.fromEntries(dimensions.map(([k])=>[k,null]));w.checks=Object.fromEntries(checks.map(k=>[k,false]));}
function setTemplate(w,name){if(w.evidence.length)throw Error('Route contains evidence; remove evidence before replacing the route');w.template=name;w.route=instantiate(name);invalidate(w);}
function removeStep(w,id){if(w.evidence.some(e=>e.stepId===id))throw Error('Remove or relocate linked evidence first');w.route=w.route.filter(s=>s.id!==id);w.template='Custom';invalidate(w);}
function moveStep(w,id,delta){const i=w.route.findIndex(s=>s.id===id),j=i+delta;if(i<0||j<0||j>=w.route.length)return false;[w.route[i],w.route[j]]=[w.route[j],w.route[i]];w.template='Custom';invalidate(w);return true;}
function importWorkspace(text){if(typeof text!=='string'||text.length>2e6)throw Error('Workspace exceeds 2 MB');const w=validate(JSON.parse(text));w.decision=null;return w;}
return {stations,templates,dimensions,checks,roles,states,evidenceStates,roleStates,uid,instantiate,blank,demo,validate,score,blockers,invalidate,setTemplate,removeStep,moveStep,importWorkspace};
});
