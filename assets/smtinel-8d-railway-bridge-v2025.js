/* SMTinel 8D Railway Bridge V20.25.3.
   Lazy: no Railway or Supabase calls until Export Center is opened.
   Auth token stays in memory; no presentation/credentials in localStorage. */
(function () {
  'use strict';
  if (window.__SMTINEL_8D_RAILWAY_BRIDGE__) return;
  window.__SMTINEL_8D_RAILWAY_BRIDGE__ = true;
  var BASE = String(window.SMTINEL_8D_API_BASE || 'https://smtinel-production.up.railway.app/api/8d').replace(/\/+$/, '');
  var MAX = 60 * 1024 * 1024;
  var token = '', pendingFile = null, lastObjectUrl = '', ready = false, auth = null, running = false;
  var activeRoot = null;
  var CSS = [
    '.s8bridge{margin:14px 0;padding:17px;background:linear-gradient(125deg,#251821,#11161b);color:#f7f5f5;border:1px solid #8f4158;border-radius:18px;font-family:Inter,Segoe UI,Arial,sans-serif}',
    '.s8bridge *{box-sizing:border-box}.s8bridge .s8head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.s8bridge .s8head b{color:#fff;font-size:18px}.s8bridge .s8tag{color:#e9a9b6;font-size:10px;letter-spacing:.07em;font-weight:800}',
    '.s8bridge .s8drop{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:7px;min-height:108px;padding:15px;text-align:center;border:1.5px dashed #b86b82;border-radius:13px;background:rgba(168,40,73,.15);cursor:pointer;color:#fff}.s8bridge .s8drop strong{font-size:15px}.s8bridge .s8drop small{font-size:12px;color:#d0c0c5}.s8bridge .s8drop.drag{background:rgba(212,65,103,.35);border-color:#f589a5}',
    '.s8bridge .s8actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:11px}.s8bridge button,.s8bridge a.s8download{border:1px solid #9b5a70;border-radius:9px;background:#a52b4c;color:#fff;padding:10px 13px;font:700 12px Inter,Arial,sans-serif;min-height:40px;text-decoration:none;cursor:pointer}.s8bridge button.secondary{background:transparent;color:#efc6d0}.s8bridge button:disabled{opacity:.48;cursor:not-allowed}',
    '.s8bridge .s8status{font-size:12px;line-height:1.55;color:#ecc1cc;margin:11px 0 0;overflow-wrap:anywhere}.s8bridge .s8status[data-type=good]{color:#a0e0bd}.s8bridge .s8status[data-type=bad]{color:#ff91a5}.s8bridge [hidden]{display:none!important}.s8bridge .s8login{border-top:1px solid #624350;margin-top:12px;padding-top:13px}.s8bridge .s8login form{display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end}.s8bridge label.field{font-size:12px;color:#dac7cf}.s8bridge input.cred{display:block;width:100%;margin-top:5px;min-width:0;background:#211e27;border:1px solid #896577;color:#fff;border-radius:8px;padding:9px;font-size:14px}.s8bridge .s8note{font-size:11px;color:#c9bbc2;line-height:1.5;margin:11px 0 0}',
    '@media(max-width:700px){.s8bridge{padding:13px}.s8bridge .s8login form{grid-template-columns:1fr}.s8bridge .s8actions button,.s8bridge a.s8download{flex:1;text-align:center}}'
  ].join('') + "#smtinel8dRailwayBridge{width:100%!important;max-width:100%!important;min-width:0!important;margin:12px 0!important;overflow-wrap:anywhere;isolation:isolate}#smtinel8dRailwayBridge *{min-width:0}#smtinel8dRailwayBridge .s8head b,#smtinel8dRailwayBridge .s8drop strong{color:#fff!important;text-shadow:none!important;opacity:1!important}#smtinel8dRailwayBridge .s8drop{color:#fff!important;min-width:0!important;max-width:100%!important}#smtinel8dRailwayBridge .s8drop small{color:#e5d2d8!important;opacity:1!important}#smtinel8dRailwayBridge .s8tag{color:#ffbecf!important}#smtinel8dRailwayBridge .s8status{color:#ffe0e9!important;font-size:13px!important;line-height:1.5!important}#smtinel8dRailwayBridge .s8status[data-type=good]{color:#a7efc7!important}#smtinel8dRailwayBridge .s8status[data-type=bad]{color:#ff9aaf!important}#smtinel8dRailwayBridge .s8note{color:#d5c8ce!important;font-size:12px!important}#smtinel8dRailwayBridge button{color:#fff!important}#smtinel8dRailwayBridge button.secondary{background:#261c28!important;color:#ffcad7!important;border-color:#a76a7e!important}#smtinel8dRailwayBridge .s8drop.disabled{opacity:.8;cursor:not-allowed;background:rgba(90,50,62,.22)}#smtinel8dRailwayBridge .s8drop:focus-visible{outline:3px solid #ff8ca7;outline-offset:3px}@media(max-width:700px){html,body{min-width:0!important;max-width:100%!important;overflow-x:hidden!important}#exportLanding{width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:hidden!important;padding-left:12px!important;padding-right:12px!important}#emailModal,#emailModal .dialog.export-dialog,#emailModal .dialog-body{min-width:0!important;max-width:100%!important}#smtinel8dRailwayBridge{padding:14px!important;border-radius:14px!important}#smtinel8dRailwayBridge .s8head{align-items:flex-start!important}#smtinel8dRailwayBridge .s8head b{font-size:17px!important}#smtinel8dRailwayBridge .s8drop{min-height:105px!important;padding:14px 9px!important}#smtinel8dRailwayBridge .s8actions{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px!important}#smtinel8dRailwayBridge .s8actions button{width:100%!important;min-width:0!important;white-space:normal!important;padding:10px 7px!important;font-size:13px!important}#smtinel8dRailwayBridge .s8actions .s8refresh,#smtinel8dRailwayBridge .s8actions .s8download{grid-column:1/-1!important}#smtinel8dRailwayBridge .s8login form{grid-template-columns:minmax(0,1fr)!important}#smtinel8dRailwayBridge .s8note{line-height:1.5!important}}";
  function message(root, text, type) {
    var node = root.querySelector('.s8status');
    node.textContent = text;
    node.dataset.type = type || 'info';
  }
  async function readJSON(url, options) {
    var res = await fetch(url, Object.assign({mode:'cors',credentials:'omit',cache:'no-store'}, options || {}));
    var body = await res.json().catch(function(){return {};});
    if (!res.ok) throw new Error(body.detail || body.msg || body.error_description || 'HTTP ' + res.status);
    return body;
  }
  function resetOutput(root) {
    var a = root.querySelector('.s8download');
    if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
    lastObjectUrl = '';
    a.hidden = true;
    a.removeAttribute('href');
  }
  function authPanel(root, visible) {
    root.querySelector('.s8login').hidden = !visible;
    var email = root.querySelector('.s8email');
    email.hidden = !(auth && auth.mode === 'supabase');
    root.querySelector('.s8password').placeholder = email.hidden ? 'Clave de acceso temporal' : 'Contraseña';
    if (visible) root.querySelector(email.hidden ? '.s8password' : '.s8email input').focus();
  }
  function updateAccess(root) {
    root.querySelector('.s8access').textContent = token ? 'Cerrar acceso' : 'Acceso 8D';
  }
  async function check(root) {
    message(root, 'Comprobando motor Railway...', 'info');
    root.querySelector('.s8refresh').disabled = true;
    try {
      var x = await Promise.all([readJSON(BASE+'/health'), readJSON(BASE+'/auth-config')]);
      if (!root.isConnected) return;
      var health=x[0];auth=x[1];ready=health.ready===true && auth.configured===true;
      root.querySelector('.s8choose').disabled = !ready;
      root.querySelector('.s8access').disabled = !ready;
      root.querySelector('#s8file').disabled = !ready;
      root.querySelector('.s8drop').classList.toggle('disabled',!ready);
      root.querySelector('.s8drop').setAttribute('aria-disabled',String(!ready));
      if (ready) message(root, 'Motor disponible. Selecciona un PPT/PPTX; solo se enviará cuando autorices la conversión.', 'good');
      else if (health.converter_enabled===false || health.status==='disabled') message(root,'Railway y LibreOffice están operativos. Falta configurar el acceso autorizado y activar SMTINEL_CONVERTER_ENABLED=1 en Railway. No se ha enviado ningún archivo.', 'info');
      else if (!health.libreoffice_available) message(root,'LibreOffice no está disponible en Railway. Comprueba el contenedor Docker.','bad');
      else if (!auth.configured) message(root,'El motor está disponible, pero falta configurar el acceso 8D en Railway (Supabase Auth o token independiente).','info');
      else message(root,'El servicio aún no está disponible. Revisa las variables de Railway.','bad');
    } catch (err) {
      ready=false;
      root.querySelector('.s8choose').disabled=true;root.querySelector('.s8access').disabled=true;
      root.querySelector('#s8file').disabled=true;
      root.querySelector('.s8drop').classList.add('disabled');
      root.querySelector('.s8drop').setAttribute('aria-disabled','true');
      message(root, 'No se pudo contactar Railway: '+String(err.message||err)+'. Verifica la conexión y vuelve a comprobar.', 'bad');
    } finally {
      if(root.isConnected) root.querySelector('.s8refresh').disabled=false;
    }
  }
  async function signIn(root) {
    if (running || !auth) return;
    var passwordField=root.querySelector('.s8password'),password=passwordField.value;
    try {
      if (!password) throw new Error('Introduce la contraseña o clave.');
      if (auth.mode==='supabase') {
        var email=root.querySelector('.s8email input').value.trim();
        if (!email || !auth.supabase_url || !auth.supabase_anon_key) throw new Error('Faltan correo o ajustes de Supabase Auth.');
        var response=await readJSON(auth.supabase_url.replace(/\/+$/,'')+'/auth/v1/token?grant_type=password',{
          method:'POST',headers:{'apikey':auth.supabase_anon_key,'content-type':'application/json'},
          body:JSON.stringify({email:email,password:password})
        });
        if (!response.access_token) throw new Error('No se recibió token de sesión.');
        token=String(response.access_token);
      } else if(auth.mode==='token') token=password;
      else throw new Error('Modo de autenticación no soportado.');
      passwordField.value='';
      updateAccess(root);authPanel(root,false);
      message(root,'Acceso temporal autorizado. Preparando conversión...', 'good');
      if (pendingFile) { var file=pendingFile;pendingFile=null;await convert(root,file); }
    } catch(err) {
      token='';passwordField.value='';updateAccess(root);
      message(root, 'Acceso rechazado: '+String(err.message||err), 'bad');
    }
  }
  async function convert(root, file) {
    if (running || !file) return;
    if (!ready) { message(root,'Railway aún no permite conversiones. Configura el acceso y activa el servicio; tu presentación no se ha enviado.','bad'); return; }
    if (!/\.pptx?$/i.test(file.name||'')) { message(root,'Solo se admiten PPT y PPTX.','bad');return; }
    if (!file.size || file.size>MAX) {message(root,'El archivo debe ser menor de 60 MiB y no estar vacío.','bad');return;}
    if (!token) {pendingFile=file;authPanel(root,true);message(root,'Inicia sesión para convertir. Tu archivo todavía no se ha enviado.');return;}
    running=true;root.querySelector('.s8choose').disabled=true;resetOutput(root);
    message(root,'Procesando '+file.name+' ('+(file.size/1048576).toFixed(1)+' MiB). Conservando las diapositivas y adjuntos...');
    var abort=new AbortController(),timeout=setTimeout(function(){abort.abort();},330000);
    try {
      var form=new FormData();form.append('file',file,file.name);
      var res=await fetch(BASE+'/convert',{
        method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
        headers:{'Authorization':'Bearer '+token},body:form,signal:abort.signal
      });
      if (!res.ok) {
        var body=await res.json().catch(function(){return {};});
        if (res.status===401 || res.status===403) {token='';updateAccess(root);authPanel(root,true);}
        throw new Error(body.detail || 'HTTP '+res.status);
      }
      var output=await res.blob();
      if (output.size<500 || output.size>100*1024*1024) throw new Error('El HTML devuelto está incompleto o excede el límite.');
      lastObjectUrl=URL.createObjectURL(new Blob([output],{type:'text/html;charset=utf-8'}));
      var a=root.querySelector('.s8download');
      a.href=lastObjectUrl;
      a.download='SMTinel_8D_Interactive_'+file.name.replace(/\.pptx?$/i,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,80)+'.html';
      a.hidden=false;
      message(root,'Conversión lista: '+(output.size/1048576).toFixed(2)+' MiB. Descarga tu HTML autónomo.', 'good');
      // Manual click is reliable in Safari's Files preview and does not trigger popup blocking.
    } catch(err) {
      message(root,'Falló la conversión: '+String(err.message||err)+'. No se generó ningún reporte.', 'bad');
    } finally {
      clearTimeout(timeout);running=false;
      if(root.isConnected)root.querySelector('.s8choose').disabled=!ready;
    }
  }
  function mount(frame) {
    try {
      var doc=frame&&frame.contentDocument;
      if (!doc) return;
      var landing=doc.getElementById('exportLanding');
      if (!landing || !doc.head || doc.getElementById('smtinel8dRailwayBridge')) return;
      var cssNode=doc.createElement('style');cssNode.id='smtinel8dBridgeStyles';cssNode.textContent=CSS;doc.head.appendChild(cssNode);
      // Detach obsolete V20.24 same-origin handlers rather than double-upload.
      var old=doc.getElementById('smtinel8dDropWidget');if(old)old.remove();
      var root=doc.createElement('section');root.id='smtinel8dRailwayBridge';root.className='s8bridge';
      root.setAttribute('aria-label','SMTinel convertidor PowerPoint a HTML');
      root.innerHTML=
        '<div class="s8head"><b>8D Interactive Exporter</b><span class="s8tag">SHAININ RED X · PPT/PPTX → HTML</span></div>'+
        '<label class="s8drop disabled" for="s8file" tabindex="0" role="button" aria-disabled="true"><strong>Arrastra tu PPT / PPTX aquí</strong><small>O selecciona una presentación · Máximo 60 MiB</small></label>'+
        '<input id="s8file" type="file" accept=".ppt,.pptx" hidden disabled>'+
        '<div class="s8actions"><button class="s8choose" type="button" disabled>Elegir presentación</button><button class="s8access secondary" type="button" disabled>Acceso 8D</button><button class="s8refresh secondary" type="button">Revisar conexión</button><a class="s8download" download hidden>Descargar HTML</a></div>'+
        '<div class="s8status" role="status" aria-live="polite">Comprobando motor...</div>'+
        '<div class="s8login" hidden><div style="font-size:12px;margin-bottom:10px">Acceso independiente · Solo para conversiones 8D</div><form autocomplete="off"><label class="field s8email">Correo<input class="cred" type="email" autocomplete="username"></label><label class="field">Contraseña / clave<input class="cred s8password" type="password" autocomplete="off" required></label><button type="submit">Entrar y convertir</button></form></div>'+
        '<p class="s8note">La conversión utiliza Railway únicamente bajo demanda. No se almacenan PowerPoints ni HTML en Supabase, GitHub o el navegador.</p>';
      var foot=landing.querySelector('.export-landing-foot');if(foot)landing.insertBefore(root,foot);else landing.appendChild(root);
      activeRoot=root;
      var input=root.querySelector('#s8file'),drop=root.querySelector('.s8drop');
      root.querySelector('.s8choose').addEventListener('click',function(){if(ready)input.click();});
      root.querySelector('.s8refresh').addEventListener('click',function(){check(root);});
      drop.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&ready){e.preventDefault();input.click();}});
      input.addEventListener('change',function(){if(input.files&&input.files[0])convert(root,input.files[0]);input.value='';});
      root.querySelector('.s8access').addEventListener('click',function(){
        if(token){token='';pendingFile=null;updateAccess(root);authPanel(root,false);message(root,'Sesión de 8D cerrada. Los demás módulos no se alteraron.');}
        else authPanel(root,root.querySelector('.s8login').hidden);
      });
      root.querySelector('form').addEventListener('submit',function(e){e.preventDefault();signIn(root);});
      ['dragenter','dragover'].forEach(function(type){drop.addEventListener(type,function(e){e.preventDefault();drop.classList.add('drag');});});
      ['dragleave','dragend'].forEach(function(type){drop.addEventListener(type,function(e){e.preventDefault();drop.classList.remove('drag');});});
      drop.addEventListener('drop',function(e){e.preventDefault();drop.classList.remove('drag');if(e.dataTransfer&&e.dataTransfer.files[0])convert(root,e.dataTransfer.files[0]);});
      // Lazy health check: never contacts Supabase during ordinary SMTinel navigation.
      check(root);
    } catch(e){console.warn('[SMTinel 8D bridge]',e);}
  }
  function ensureMobileParentStyles() {
    if (document.getElementById('smtinel8dMobileParentFix')) return;
    var style=document.createElement('style');
    style.id='smtinel8dMobileParentFix';
    style.textContent="@media(max-width:720px){#exportcenter-section{box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:hidden!important}#exportcenter-section>section{box-sizing:border-box!important;max-width:100%!important;min-width:0!important}#smtinel-exportcenter-frame{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}}";
    document.head.appendChild(style);
  }
  function tryMount() {
    var frame=document.getElementById('smtinel-exportcenter-frame');
    if(!frame)return;
    if(!frame.__s8load){frame.__s8load=true;frame.addEventListener('load',function(){activeRoot=null;token='';pendingFile=null;setTimeout(tryMount,0);});}
    ensureMobileParentStyles();
    mount(frame);
  }
  // Manufacturing Atlas is a separate read-only module; the dock link is its only shell integration.
  function ensureAtlasEntry(nav){
    var atlas=document.getElementById('smtinelManufacturingAtlasEntry');
    if(!atlas){
      atlas=document.createElement('a');
      atlas.id='smtinelManufacturingAtlasEntry';
      atlas.href='./manufacturing-atlas.html';
      atlas.target='_blank';
      atlas.rel='noopener';
      atlas.className='smtinel-tab';
      atlas.setAttribute('aria-label','Abrir Manufacturing Atlas en otra pestaña');
      atlas.innerHTML='<span class="smtinel-tab-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14M6 9h3M15 9h3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span><span>Atlas</span>';
    }
    if(atlas.parentElement!==nav)nav.appendChild(atlas);
  }
  // Embedded Quality workspace; no case/ZIP data crosses this boundary.
  var qgWorkspace=null;
  function currentQualityTheme(){return document.documentElement.getAttribute('data-smtinel-theme')==='dark'?'dark':'light';}
  function syncQualityTheme(){
    if(!qgWorkspace)return;
    var theme=currentQualityTheme();
    qgWorkspace.panel.style.background=theme==='dark'?'#151b16':'#f3f5f2';
    qgWorkspace.bar.style.background=theme==='dark'?'#222a23':'#f3f5f2';
    qgWorkspace.bar.style.color=theme==='dark'?'#f1f5ee':'#182018';
    qgWorkspace.close.style.color=theme==='dark'?'#f1f5ee':'#182018';
    if(qgWorkspace.frame.contentWindow)qgWorkspace.frame.contentWindow.postMessage({type:'smtinel:qg-theme',theme:theme},window.location.origin);
  }
  function positionQualityWorkspace(){
    if(!qgWorkspace||qgWorkspace.panel.hidden)return;
    var dock=document.querySelector('.smtinel-bottom-nav'),side=document.getElementById('smtinel-desktop-sidebar');
    var dr=dock&&dock.getBoundingClientRect(),sr=side&&side.getBoundingClientRect();
    var bottom=dr&&dr.width>0&&dr.height>0?Math.max(0,window.innerHeight-dr.top+4):0;
    var left=sr&&sr.width>0&&sr.height>0&&sr.right>0?Math.max(0,sr.right):0;
    qgWorkspace.panel.style.left=left+'px';qgWorkspace.panel.style.bottom=bottom+'px';
  }
  function markQualityWorkspace(open){
    ['smtinelQualityGovernanceDockEntry','smtinelQualityGovernanceSideEntry'].forEach(function(id){
      var a=document.getElementById(id);if(!a)return;
      if(open){a.setAttribute('aria-current','page');a.classList.add('active');}
      else{a.removeAttribute('aria-current');a.classList.remove('active');}
    });
  }
  function closeQualityWorkspace(){
    if(!qgWorkspace)return;
    qgWorkspace.panel.hidden=true;qgWorkspace.panel.style.display='none';markQualityWorkspace(false);
    if(qgWorkspace.trigger&&qgWorkspace.trigger.isConnected)qgWorkspace.trigger.focus();
  }
  function openQualityWorkspace(e){
    // Preserve native open-in-new-tab modifiers, and portable file:// behavior.
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!/^https?:$/.test(window.location.protocol))return;
    e.preventDefault();
    if(!qgWorkspace){
      var panel=document.createElement('section');panel.id='smtinelQualityWorkspace';panel.setAttribute('aria-label','Quality Governance');
      panel.style.cssText='position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;display:flex;flex-direction:column;overflow:hidden;background:#f3f5f2;';
      var bar=document.createElement('div');bar.style.cssText='flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;border-bottom:1px solid #81927855;font-family:Inter,system-ui,sans-serif;font-weight:800;';
      var brand=document.createElement('span');brand.textContent='SMTinel · Quality';
      var close=document.createElement('button');close.type='button';close.textContent='← Volver';close.style.cssText='border:1px solid #81927866;border-radius:999px;padding:8px 14px;background:transparent;font:inherit;cursor:pointer;';close.addEventListener('click',closeQualityWorkspace);
      bar.appendChild(brand);bar.appendChild(close);
      var frame=document.createElement('iframe');frame.title='Quality Governance';frame.style.cssText='display:block;border:0;width:100%;min-height:0;flex:1 1 auto;background:transparent;';
      frame.src='./modules/quality-governance/index.html?embedded=1&theme='+currentQualityTheme();
      frame.addEventListener('load',syncQualityTheme);
      panel.appendChild(bar);panel.appendChild(frame);document.body.appendChild(panel);
      qgWorkspace={panel:panel,bar:bar,close:close,frame:frame,trigger:e.currentTarget};
      window.addEventListener('resize',positionQualityWorkspace);
      new MutationObserver(syncQualityTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-smtinel-theme']});
      document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&qgWorkspace&&!qgWorkspace.panel.hidden)closeQualityWorkspace();});
      document.addEventListener('click',function(ev){
        if(!qgWorkspace||qgWorkspace.panel.hidden)return;
        var a=ev.target&&ev.target.closest&&ev.target.closest('.smtinel-bottom-nav a,.smtinel-bottom-nav button,#smtinel-desktop-sidebar a,#smtinel-desktop-sidebar button');
        if(a&&a.id!=='smtinelQualityGovernanceDockEntry'&&a.id!=='smtinelQualityGovernanceSideEntry')closeQualityWorkspace();
      },true);
    }
    qgWorkspace.trigger=e.currentTarget;
    qgWorkspace.panel.hidden=false;qgWorkspace.panel.style.display='flex';
    positionQualityWorkspace();syncQualityTheme();markQualityWorkspace(true);qgWorkspace.close.focus();
  }
  // Quality Governance uses the existing navigation shell; keep the dashboard tab alive.
  function ensureQualityGovernanceEntry(nav){
    var href='./modules/quality-governance/index.html';
    var icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4v5c0 4-3.3 7.4-8 9-4.7-1.6-8-5-8-9V7zM8.5 12l2.4 2.4 4.6-4.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    function place(parent,id,cls,iconCls,label,labelCls){
      var link=document.getElementById(id);
      if(!parent){if(link)link.remove();return;}
      if(!link){
        link=document.createElement('a');link.id=id;link.href=href;
        link.target='_blank';link.rel='noopener';link.className=cls;
        link.title='Quality Governance';
        link.setAttribute('aria-label','Abrir Quality Governance');
        link.addEventListener('click',openQualityWorkspace);
        link.innerHTML='<span class="'+iconCls+'">'+icon+'</span><span class="'+labelCls+'">'+label+'</span>';
      }
      if(link.parentElement!==parent)parent.appendChild(link);
      if(qgWorkspace&&!qgWorkspace.panel.hidden){if(link.getAttribute('aria-current')!=='page')link.setAttribute('aria-current','page');link.classList.add('active');}
    }
    place(nav,'smtinelQualityGovernanceDockEntry','smtinel-tab','smtinel-tab-icon','Quality','');
    place(document.querySelector('#smtinel-desktop-sidebar .smtinel-side-group'),'smtinelQualityGovernanceSideEntry','smtinel-side-btn','smtinel-side-ico','Quality Governance','smtinel-side-label');
    positionQualityWorkspace();
  }
  // Place the independent 8D Studio entry inside SMTinel's generated dock.
  function ensureStudioEntry(){
    var link=document.getElementById('smtinel8dStudioEntry');
    var nav=document.querySelector('.smtinel-bottom-nav');
    if(!nav){
      ensureQualityGovernanceEntry(null);
      if(link)link.remove();
      return;
    }
    var style=document.getElementById('smtinel8dDockEntryStyles');
    if(!style){
      style=document.createElement('style');
      style.id='smtinel8dDockEntryStyles';
      style.textContent='html body .smtinel-bottom-nav{grid-template-columns:repeat(8,minmax(0,1fr))!important}html body .smtinel-bottom-nav .smtinel-tab{min-width:0!important;padding-left:2px!important;padding-right:2px!important}html body .smtinel-bottom-nav .smtinel-tab span:last-child{font-size:clamp(8px,2.5vw,11px)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}#smtinelQualityGovernanceDockEntry,#smtinelQualityGovernanceSideEntry{text-decoration:none!important}';
      (document.head||document.documentElement).appendChild(style);
    }
    if(link&&link.parentElement===nav){ensureAtlasEntry(nav);ensureQualityGovernanceEntry(nav);return;}
    if(!link){
      link=document.createElement('a');
      link.id='smtinel8dStudioEntry';
      link.href='/8d-studio.html';
      link.className='smtinel-tab';
      link.setAttribute('aria-label','Abrir modulo independiente 8D Studio');
      link.innerHTML='<span class="smtinel-tab-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v5h5M9 13h6M9 16.5h4"/></svg></span><span>8D Studio</span>';
    }else{
      link.className='smtinel-tab';
      link.removeAttribute('style');
      link.innerHTML='<span class="smtinel-tab-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v5h5M9 13h6M9 16.5h4"/></svg></span><span>8D Studio</span>';
    }
    nav.appendChild(link);
    ensureAtlasEntry(nav);
    ensureQualityGovernanceEntry(nav);
  }
  var studioDockObserver=new MutationObserver(ensureStudioEntry);
  studioDockObserver.observe(document.documentElement,{childList:true,subtree:true});
  function schedule(){[0,250,900].forEach(function(ms){setTimeout(tryMount,ms);});}
  function navigation(e){
    if(activeRoot&&activeRoot.isConnected)return;
    var frame=document.getElementById('smtinel-exportcenter-frame');
    if(frame){schedule();return;}
    var t=e.target&&e.target.closest&&e.target.closest('button,a,[role=tab]');
    var label=t ? String(t.textContent||'')+' '+String(t.getAttribute('aria-label')||'') : '';
    if(/export\s*center|centro\s*de\s*exportaci[oó]n/i.test(label))schedule();
  }
  document.addEventListener('click',navigation,true);
  document.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' ')navigation(e);},true);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){ensureStudioEntry();schedule();},{once:true});
  else {ensureStudioEntry();schedule();}
})();