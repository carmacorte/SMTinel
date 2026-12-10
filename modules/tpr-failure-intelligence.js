/* SMTinel | TPR Failure Intelligence V1/V2
 * Integrates inside the existing standalone Test Performance export.
 * Observational Repair Record correlation only; NOT verified FA/8D root cause.
 * No network request, no changes to official FPY, no synthetic repair data.
 */
(function (root) {
  "use strict";
  if (root.__SMTINEL_TPR_FI_LOADER_V1__) return;
  root.__SMTINEL_TPR_FI_LOADER_V1__ = true;

  function standaloneRuntime() {
    "use strict";
    if (window.__SMTINEL_TPR_FI_RUNTIME_V1__) return;
    window.__SMTINEL_TPR_FI_RUNTIME_V1__ = true;

    var holder = document.getElementById("tpr-fi-body");
    var dataNode = document.getElementById("tprStandaloneData");
    if (!holder || !dataNode) return;
    var P;
    try { P = JSON.parse(dataNode.textContent || "{}"); }
    catch (err) { holder.textContent = "Failure Intelligence: no fue posible leer la evidencia de Cesium."; return; }

    function t(x) { return String(x == null ? "" : x).trim(); }
    function u(x) { return t(x).toUpperCase(); }
    function key(x) { return u(x).replace(/\s+/g, ""); }
    function esc(x) { return t(x).replace(/[&<>"']/g, function(c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
    function valid(x) { return !!x && !/^(?:N\/?D|N\/?A|NA|NULL|UNKNOWN|UNCLASSIFIED|UNSPECIFIED|-)$/.test(u(x)); }
    function pct(n,d) { return d ? (100*n/d).toFixed(1)+"%" : "N/D"; }
    function ms(x) {
      if (x instanceof Date) return x.getTime();
      var n=Number(x);
      if (isFinite(n) && n>1e12) return n;
      if (isFinite(n) && n>1e9 && n<1e11) return n*1000;
      var z=Date.parse(t(x));
      return isFinite(z) ? z : NaN;
    }
    function when(x) { var v=ms(x); return isFinite(v) ? new Date(v).toLocaleString() : "Sin fecha"; }
    function isDebug(x) { return /\*|DEBUG|REPAIR|REWORK|MRB|SCRAP/.test(u(x)); }
    function controls() {
      var ids={from:"tprFFrom",to:"tprFTo",model:"tprFModel",sku:"tprFSku",
        wo:"tprFWo",week:"tprFWeek",station:"tprFArea",shift:"tprFShift",
        line:"tprFLine",search:"tprFSearch"};
      var out={};
      Object.keys(ids).forEach(function(k){var el=document.getElementById(ids[k]);out[k]=el?t(el.value):"";});
      return out;
    }
    var columns=P.columns||[], numeric={};
    (P.numeric||[]).forEach(function(x){numeric[x]=true;});
    var dict=P.dict||[];
    function decode(row) {
      var x={};
      columns.forEach(function(c,i) {
        var v=row[i];
        x[c]=numeric[c]?Number(v||0):(P.format==="dict-v1" ? t(dict[v]) : t(v));
      });
      return x;
    }
    var tests=(P.rows||[]).map(decode).filter(function(r){
      return (u(r.kind)==="PASS" || u(r.kind)==="FAIL") && !isDebug(r.station) && key(r.logicalKey||r.logicalUnit||r.testSn);
    });
    var eventsByUnitStation={};
    tests.forEach(function(r) {
      r.unit=key(r.logicalKey||r.logicalUnit||r.testSn);
      var uk=r.unit+"\u001f"+u(r.station);
      (eventsByUnitStation[uk]||(eventsByUnitStation[uk]=[])).push(r);
    });
    var first=[];
    Object.keys(eventsByUnitStation).forEach(function(k) {
      var seq=eventsByUnitStation[k].sort(function(a,b){return Number(a.timeMs||0)-Number(b.timeMs||0);});
      if (seq[0] && u(seq[0].kind)==="FAIL") {
        var f=seq[0], pass=seq.find(function(r){return u(r.kind)==="PASS"&&Number(r.timeMs)>Number(f.timeMs);});
        f.firstRecoveryAt=pass ? Number(pass.timeMs) : Infinity;
        first.push(f);
      }
    });

    var RE=P.repairs||{}, rcols=RE.columns||[], rawRepair=(RE.items||[]).map(function(arr) {
      var o={};
      rcols.forEach(function(c,i){o[c]=arr[i];});
      return o;
    }), links=RE.links||{};
    function aliases(r) {
      var a=[r.logicalKey,r.logicalUnit,r.testSn,r.parentSn,r.partSn,r.boxSn,r.sfcSn,r.sfcBox],seen={},out=[];
      a.forEach(function(v){v=key(v);if(v&&!seen[v]){seen[v]=1;out.push(v);}});
      return out;
    }
    function matches(r,rep) {
      // An explicit WO mismatch is a stop: serial aliases alone must not bridge different lots.
      var rw=t(rep.workOrder||rep.wo),tw=t(r.wo);
      if(valid(rw)&&valid(tw)&&key(rw)!==key(tw))return false;
      return true;
    }
    function repairsFor(r) {
      var idx={},out=[];
      aliases(r).forEach(function(alias){(links[alias]||links[u(alias)]||[]).forEach(function(j){idx[j]=1;});});
      Object.keys(idx).forEach(function(j) {var rec=rawRepair[Number(j)];if(rec&&matches(r,rec))out.push(rec);});
      return out;
    }
    function physicalLabel(rec) {
      var ref=u(rec.refdes||rec.failLocation||"");
      var m=u(rec.rawRootCause||rec.failureMode||rec.rootCause||"");
      if(!valid(m)||/^(?:TEST|RETEST|PASS|FAIL|REPAIR|REPARAR|NO DEFECT FOUND|NDF|NOT FOUND|DIAGNOSTIC PENDING)$/.test(m))return "";
      var defect="";
      if(/\bVOID(S|ING)?\b|POROSIDAD/.test(m))defect="Solder voids";
      else if(/\bBRIDG(E|ING)\b|PUENTE DE SOLDADURA|\bSOLDER SHORT\b/.test(m))defect="Solder bridge";
      else if(/\bOPEN\b|SIN SOLDADURA|NO SOLDER|LEVANTAD[OA]|LIFTED/.test(m))defect="Open / lifted";
      else if(/INVERT|REVERSE|POLARIDAD|ORIENTATION/.test(m))defect="Inverted / orientation";
      else if(/INSUFFICIENT|COLD SOLDER|FALTA DE SOLDADURA/.test(m))defect="Insufficient solder";
      else if(/CRACK|BROKEN|QUEBRAD[OA]|FRACTUR/.test(m))defect="Cracked / broken";
      else if(/CONTAMIN|CORROSION|FLUX RESIDUE|RESIDUO/.test(m))defect="Contamination";
      else if(/MISSING|FALTANTE|AUSENTE/.test(m))defect="Missing component";
      else if(/\bSHORT\b|CORTO/.test(m))defect="Short circuit";
      else if(/DAMAGE|DA[NÑ]AD|BURNED|QUEMAD/.test(m))defect="Physical damage";
      else if(/SOLDER|BGA|PAD|COMPONENT|CAPACITOR|RESISTOR/.test(m))defect=t(m).slice(0,55);
      // Do not present unstructured narratives or generic test outcomes as identified physical defects.
      if(!defect)return "";
      return (valid(ref)?ref:"RefDes N/D")+" · "+defect;
    }
    function categorize(f) {
      var repairs=repairsFor(f),phys={},dated=0,untimed=0,excluded=0,chosen=null;
      repairs.forEach(function(rep) {
        var label=physicalLabel(rep);if(!label)return;
        var rtime=ms(rep.repairTime);
        if(!isFinite(rtime)){untimed++;return;}
        if(rtime<Number(f.timeMs)||rtime>f.firstRecoveryAt){excluded++;return;}
        dated++;
        if(!phys[label])phys[label]=rep;
      });
      var found=Object.keys(phys);
      var status=found.length===1?"associated":found.length>1?"ambiguous":untimed?"time_unknown":repairs.length?"unclassified":"unlinked";
      if(found.length===1)chosen=phys[found[0]];
      return {status:status,defect:found.length===1?found[0]:"",repair:chosen,allRepairs:repairs.length,
        unverifiedTimes:untimed,unmatchedTimes:excluded,alternatives:found};
    }
    // Reuse the same unit-level repair decision for every ranking and heatmap cell.
    var classified=new Map();
    first.forEach(function(r){classified.set(r,categorize(r));});
    function inScope(r,f) {
      if(f.from&&r.opDate<f.from||f.to&&r.opDate>f.to)return false;
      for(var fields=["model","wo","week","shift","line"],i=0;i<fields.length;i++){
        var k=fields[i],v=t(f[k]);if(v&&v!=="ALL"&&u(r[k])!==u(v))return false;
      }
      if(f.station&&f.station!=="ALL"&&u(r.station)!==u(f.station))return false;
      if(f.sku&&f.sku!=="ALL"&&u(r.sku)!==u(f.sku)&&u(r.cesiumSku)!==u(f.sku)&&u(r.uutType)!==u(f.sku))return false;
      if(f.search&&u([r.testSn,r.parentSn,r.partSn,r.boxSn,r.logicalUnit,r.wo,r.model,r.sku].join(" ")).indexOf(u(f.search))<0)return false;
      return true;
    }
    var select=document.getElementById("tpr-fi-signature");
    var selected="";
    function signature(r){return u(r.station)+"\u001f"+u(r.failure||"UNSPECIFIED FAILURE");}
    function shortSignature(s){return s.replace("\u001f"," / ");}
    function selectedRows(rows,sig) {return rows.filter(function(r){return signature(r)===sig;});}
    function summarize(rows) {
      var g={},unknown=0,associated=0,ambiguous=0,untimed=0,details=[];
      rows.forEach(function(r) {
        var x=classified.get(r);
        if(x.status==="associated"){associated++;g[x.defect]=(g[x.defect]||0)+1;}
        else {unknown++;if(x.status==="ambiguous")ambiguous++;if(x.status==="time_unknown")untimed++;}
        details.push({row:r,x:x});
      });
      return {total:rows.length,associated:associated,unknown:unknown,ambiguous:ambiguous,untimed:untimed,counts:g,details:details};
    }
    function updateOptions(rows) {
      var map={};
      rows.forEach(function(r){var s=signature(r);map[s]=(map[s]||0)+1;});
      var choices=Object.keys(map).sort(function(a,b){return map[b]-map[a]||a.localeCompare(b);});
      if(!choices.length){select.innerHTML='<option value="">Sin first-attempt failures</option>';selected="";return choices;}
      if(choices.indexOf(selected)<0)selected=choices[0];
      select.innerHTML=choices.map(function(s){return '<option value="'+esc(s)+'">'+esc(shortSignature(s))+' · '+map[s]+' SN</option>';}).join("");
      select.value=selected;
      return choices;
    }
    function makeMatrix(rows,choices) {
      var totals={},top=[],matrix={};
      choices.forEach(function(s){
        matrix[s]=summarize(selectedRows(rows,s));
        Object.keys(matrix[s].counts).forEach(function(d){totals[d]=(totals[d]||0)+matrix[s].counts[d];});
      });
      top=Object.keys(totals).sort(function(a,b){return totals[b]-totals[a];}).slice(0,5);
      if(!choices.length)return '<div class="fi-empty">No hay firmas funcionales dentro de los filtros.</div>';
      return '<div class="fi-scroll"><table class="fi-matrix"><thead><tr><th>Functional failure × physical defect</th>'+
        top.map(function(d){return '<th>'+esc(d)+'</th>';}).join("")+'<th>Unknown</th></tr></thead><tbody>'+
        choices.slice(0,8).map(function(s){var m=matrix[s];return '<tr><th>'+esc(shortSignature(s))+'<small>'+m.total+' unique SN</small></th>'+
          top.map(function(d){var n=m.counts[d]||0;return '<td class="'+(n?"fi-hit":"")+'">'+(n||"–")+'</td>';}).join("")+
          '<td class="fi-unknown">'+(m.unknown||"–")+'</td></tr>';}).join("")+'</tbody></table></div>';
    }
    function render() {
      var f=controls(),rows=first.filter(function(r){return inScope(r,f);}),choices=updateOptions(rows);
      var signatureRows=selectedRows(rows,selected),sum=summarize(signatureRows);
      var order=Object.keys(sum.counts).sort(function(a,b){return sum.counts[b]-sum.counts[a]||a.localeCompare(b);});
      var cards='<div class="fi-stats"><div><small>Failed SN</small><b>'+sum.total+'</b><span>First observed attempt</span></div>'+
        '<div><small>Physical records linked</small><b>'+sum.associated+'</b><span>Unique, time-consistent</span></div>'+
        '<div><small>Diagnostic coverage</small><b>'+pct(sum.associated,sum.total)+'</b><span>Not validated FA causes</span></div>'+
        '<div><small>Unknown / ambiguous</small><b>'+sum.unknown+'</b><span>'+sum.ambiguous+' multiple · '+sum.untimed+' no time</span></div></div>';
      var bar=order.map(function(d){var n=sum.counts[d],w=sum.total?(100*n/sum.total).toFixed(1):0;return '<div class="fi-bar"><div><b>'+esc(d)+'</b><span>'+n+' / '+sum.total+' · '+pct(n,sum.total)+'</span></div><i><em style="width:'+w+'%"></em></i></div>';}).join("");
      if(!bar)bar='<div class="fi-empty">No existe un defecto físico único con Repair Record y secuencia temporal verificable. El diagnóstico permanece indeterminado.</div>';
      var detail=sum.details.slice(0,80).map(function(z){
        var r=z.row,x=z.x,rep=x.repair||{},state=x.status==="associated"?"Asociación histórica":x.status==="ambiguous"?"Múltiples reparaciones":x.status==="time_unknown"?"Fecha de reparación sin validar":x.status==="unclassified"?"Sin defecto físico clasificable":"Sin Repair Record";
        return '<tr><td><code>'+esc(r.testSn||r.logicalUnit||r.unit)+'</code></td><td>'+esc(when(r.timeMs))+'</td><td>'+esc(r.model||"N/D")+'</td><td>'+esc(r.wo||"N/D")+'</td><td>'+esc(x.defect||"Unknown")+'</td><td>'+esc(when(rep.repairTime))+'</td><td>'+esc(rep.partNumber||"N/D")+'</td><td>'+esc(state)+'</td></tr>';
      }).join("");
      holder.innerHTML=cards+
        '<div class="fi-grid"><div class="fi-card"><h4>Historical failure associations</h4>'+bar+
        '<p class="fi-note">Frecuencia = SN con defecto asociado / SN con la firma funcional. Una reparación física registrada no demuestra que sea la causa raíz.</p></div>'+
        '<div class="fi-card"><h4>Suggested diagnostic path</h4><p>'+(order.length?
         'Priorizar revisión de <b>'+esc(order[0])+'</b> con evidencia física (inspección, X-ray si aplica), historial de rework y confirmación eléctrica antes de atribuir causalidad.':
         'Revisar trazabilidad y Repair Record; si existe evidencia física pendiente, solicitar validación de ingeniería antes de establecer una causa.')+
         '</p><p class="fi-note">'+(sum.total<30?'Muestra limitada ('+sum.total+' SN). ':'')+
         'Las revisiones de PCBA no están presentes en el paquete TPR: no se afirma equivalencia de revisión. Eventos masivos de equipo/fixture/software requieren investigación separada.</p></div></div>'+
        '<div class="fi-card"><h4>Functional Failure × Physical Defect · Unique SN</h4>'+makeMatrix(rows,choices)+'</div>'+
        '<div class="fi-card"><h4>Serial evidence · Selected signature</h4><div class="fi-scroll"><table><thead><tr><th>Test SN</th><th>First FAIL</th><th>Model</th><th>WO</th><th>Physical association</th><th>Repair time</th><th>Component PN</th><th>Evidence status</th></tr></thead><tbody>'+
         (detail||'<tr><td colspan="8">Sin unidades en este alcance.</td></tr>')+
        '</tbody></table></div><p class="fi-note">Máximo 80 SN visibles; los cálculos consideran el alcance completo. Sin reparación física y cronología verificable, no se infiere una causa.</p></div>';
      window.__SMTINEL_TPR_FI_STATS={signature:shortSignature(selected),failed:sum.total,associated:sum.associated,
        unknown:sum.unknown,diagnosticCoverage:sum.total?sum.associated/sum.total:null};
    }
    select.addEventListener("change",function(){selected=select.value;render();});
    document.addEventListener("change",function(e){if(e.target&&/^tprF(?:From|To|Model|Sku|Wo|Week|Area|Shift|Line|Search|Failure)$/.test(e.target.id||""))render();});
    var apply=document.getElementById("tprApplyStandalone");
    if(apply)apply.addEventListener("click",function(){setTimeout(render,0);});
    // Clicking an existing Pareto/First-Attempt Failures row drives the diagnostic selection.
    document.addEventListener("click",function(e){
      var row=e.target&&e.target.closest&&e.target.closest("#sec-signal tbody tr, #sec-fail tbody tr, #sec-product-detail tbody tr");
      if(!row)return;
      var text=u(row.textContent),options=Array.prototype.slice.call(select.options||[]);
      var candidates=options.filter(function(opt){
        var parts=t(opt.value).split("\u001f");
        return parts.length===2&&text.indexOf(parts[0])>=0&&text.indexOf(parts[1])>=0;
      });
      if(candidates.length===1){selected=candidates[0].value;render();document.getElementById("sec-failure-intelligence").scrollIntoView({behavior:"smooth",block:"start"});}
    });
    render();
  }

  var STYLE = [
    '#sec-failure-intelligence{scroll-margin-top:65px;border-top:3px solid #315e87}',
    '#sec-failure-intelligence .fi-controls{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px}',
    '#sec-failure-intelligence .fi-controls label{font-weight:800;color:#254e71;font-size:11px}',
    '#sec-failure-intelligence select{font:inherit;font-size:12px;border:1px solid #b9c8d6;border-radius:7px;background:white;color:#25445c;padding:8px;max-width:100%;min-width:250px}',
    '#sec-failure-intelligence .fi-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:12px 0}',
    '#sec-failure-intelligence .fi-stats>div{background:white;border:1px solid #dce5eb;border-radius:9px;padding:12px}',
    '#sec-failure-intelligence .fi-stats small{font-size:10px;color:#597186;display:block;font-weight:750}',
    '#sec-failure-intelligence .fi-stats b{font-size:23px;color:#1d3c59;display:block;margin:4px 0}',
    '#sec-failure-intelligence .fi-stats span{font-size:10px;color:#60798a}',
    '#sec-failure-intelligence .fi-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '#sec-failure-intelligence .fi-card{background:#fff;border:1px solid #dde6eb;border-radius:10px;padding:13px;margin-bottom:10px;min-width:0}',
    '#sec-failure-intelligence .fi-card h4{color:#234968;margin:0 0 10px;font-size:13px}',
    '#sec-failure-intelligence .fi-note{font-size:10px;line-height:1.5;color:#667b8c;margin:10px 0 0}',
    '#sec-failure-intelligence .fi-bar{margin:0 0 12px}',
    '#sec-failure-intelligence .fi-bar>div{display:flex;justify-content:space-between;gap:7px;font-size:11px;margin-bottom:5px}',
    '#sec-failure-intelligence .fi-bar i{display:block;background:#eaf0f5;border-radius:7px;height:9px;overflow:hidden}',
    '#sec-failure-intelligence .fi-bar em{display:block;background:#517da3;height:100%}',
    '#sec-failure-intelligence .fi-empty{padding:14px;color:#708396;background:#f5f8fa;border-radius:6px;font-size:12px}',
    '#sec-failure-intelligence .fi-scroll{overflow:auto;max-width:100%}',
    '#sec-failure-intelligence table{width:100%;border-collapse:collapse;font-size:10px;min-width:650px}',
    '#sec-failure-intelligence th,#sec-failure-intelligence td{padding:7px;border:1px solid #e1e9ed;text-align:left;vertical-align:top}',
    '#sec-failure-intelligence th{background:#edf4f8;color:#30506a}',
    '#sec-failure-intelligence .fi-matrix th small{font-size:9px;display:block;font-weight:400}',
    '#sec-failure-intelligence .fi-matrix td{text-align:center;font-weight:800}',
    '#sec-failure-intelligence .fi-hit{background:#e0eef8;color:#245a85}',
    '#sec-failure-intelligence .fi-unknown{background:#f8efec;color:#98553f}',
    '@media(max-width:850px){#sec-failure-intelligence .fi-grid{grid-template-columns:1fr}#sec-failure-intelligence .fi-stats{grid-template-columns:repeat(2,1fr)}}',
    '@media print{#sec-failure-intelligence .fi-controls{display:none}}'
  ].join("\n");

  function augment(html) {
    html=String(html||"");
    if(html.indexOf('id="tprStandaloneData"')<0 || html.indexOf('id="sec-failure-intelligence"')>=0)return html;
    var pos=html.indexOf('id="sec-bridge"');
    if(pos>=0)pos=html.lastIndexOf("<section",pos);
    if(pos<0){pos=html.indexOf('id="sec-repair"');if(pos>=0)pos=html.lastIndexOf("<section",pos);}
    if(pos<0)return html;
    var section='<section class="tpr-section" id="sec-failure-intelligence">'+
      '<div class="tpr-section-head" data-tpr-toggle><span class="tpr-num">FI</span><div><b>Failure Intelligence — Diagnostic Correlation</b>'+
      '<small>First-attempt Cesium failures × timestamp-consistent physical Repair Record evidence · Observational V1/V2</small></div><i>−</i></div>'+
      '<div class="tpr-section-body"><div class="fi-controls"><label for="tpr-fi-signature">SELECTED FAILURE SIGNATURE</label>'+
      '<select id="tpr-fi-signature" aria-label="Selected functional failure signature"></select></div>'+
      '<div id="tpr-fi-body">Calculando asociaciones históricas...</div></div></section>';
    html=html.slice(0,pos)+section+html.slice(pos);
    var nav=html.indexOf("</aside>");
    if(nav>=0)html=html.slice(0,nav)+'<a class="tpr-nav" href="#sec-failure-intelligence" title="Failure Intelligence">FI</a>'+html.slice(nav);
    var extra='<style id="tpr-fi-style-v1">'+STYLE+'</style>'+
      '<scr'+'ipt id="tpr-fi-runtime-v1">('+standaloneRuntime.toString()+')();</scr'+'ipt>';
    var last=html.toLowerCase().lastIndexOf("</body>");
    if(last>=0)html=html.slice(0,last)+extra+html.slice(last);
    return html;
  }
  function install() {
    var api=root.SMTINEL_TEST_PERF_API;
    if(!api||typeof api.reportHtmlFor!=="function")return false;
    if(api.reportHtmlFor.__smtinelFailureIntelligenceV1)return true;
    var base=api.reportHtmlFor;
    function wrapped(filters){return augment(base.call(api,filters||{}));}
    try{Object.keys(base).forEach(function(k){wrapped[k]=base[k];});}catch(_){}
    wrapped.__smtinelFailureIntelligenceV1=true;
    wrapped.__base=base;
    api.reportHtmlFor=wrapped;
    return true;
  }
  root.SMTINEL_TPR_FAILURE_INTELLIGENCE={augment:augment,install:install,version:"V1/V2 Observational"};
  install();
  var tries=0,timer=setInterval(function(){tries++;if(install()||tries>=100)clearInterval(timer);},200);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);
  else setTimeout(install,0);
})(window);
