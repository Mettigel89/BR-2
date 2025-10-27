
(function(){
  async function lockScreen(){ try{ if('wakeLock' in navigator){ await navigator.wakeLock.request('screen'); } }catch(_){} }
  addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') lockScreen(); });
  addEventListener('beforeunload', e=>{ e.preventDefault(); e.returnValue=''; });
  function modal(html){
    let m=document.getElementById('__br_modal__');
    if(!m){ m=document.createElement('div'); m.id='__br_modal__';
      m.style.cssText='position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:9999;padding:12px;';
      document.body.appendChild(m);
    }
    m.innerHTML = `<div style="background:#111827;color:#e5eef9;max-width:96vw;width:900px;max-height:90svh;overflow:auto;border:1px solid #273245;border-radius:14px;padding:12px;position:relative;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial">
      <button id="__br_close__" style="position:absolute;top:8px;right:8px;background:#0b1220;color:#e5eef9;border:1px solid #273245;border-radius:999px;padding:.2rem .5rem;cursor:pointer">Schließen</button>
      ${html}
    </div>`;
    m.onclick = (e)=>{ if(e.target===m) m.remove(); };
    m.querySelector('#__br_close__').onclick=()=>m.remove();
    return m;
  }
  function ensurePrintStyle(){
    if(document.getElementById('__print_style__')) return;
    const st=document.createElement('style'); st.id='__print_style__';
    st.textContent='@media print{body{background:#fff!important;color:#000!important}body>*:not(#__print__){display:none!important}#__print__{display:block!important;padding:20px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial,sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px;text-align:left}h1{margin:0 0 8px 0;font-size:20px}}@page{size:auto;margin:12mm;}';
    document.head.appendChild(st);
  }
  window.brPrint = function(title, html){
    ensurePrintStyle();
    const id='__print__'; document.getElementById(id)?.remove();
    const c=document.createElement('div'); c.id=id; c.innerHTML = `<h1>${(title||'').replace(/[<>]/g,'')}</h1>` + html;
    document.body.appendChild(c); window.focus(); window.print(); setTimeout(()=>document.getElementById(id)?.remove(), 1200);
  };
  window.brPDF = async function(title, text){
    try{
      const safe = (s)=> String(s||'').replace(/[\\r\\n]+/g,' ').replace(/[()]/g,'').replace(/[^ \\x21-\\x7E]/g,'?');
      const lines = String(text||'').split(/\\r?\\n/);
      const margin=36, pageW=595, pageH=842, lineH=14, titleSize=16, textSize=11;
      let y=pageH - margin - titleSize - 6;
      let stream = `BT /F1 ${titleSize} Tf ${margin} ${y} Td (${safe(title)}) Tj ET\\n`;
      y -= (titleSize + 14);
      const pages=[];
      for (const L of lines){
        const cleaned = safe(L);
        if(y < margin + lineH){ pages.push(stream); stream=''; y=pageH - margin - lineH; }
        stream += `BT /F1 ${textSize} Tf ${margin} ${y} Td (${cleaned}) Tj ET\\n`; y -= lineH;
      }
      pages.push(stream);
      let pdf='%PDF-1.4\\n'; const offsets=[]; const add=(s)=>{ offsets.push(pdf.length); pdf+=s; };
      const N=pages.length, fontObj=1, firstContent=2, pagesObj=firstContent+N, firstPage=pagesObj+1, catalogObj=firstPage+N;
      add('1 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\\nendobj\\n');
      const contentIdx=[]; for(let i=0;i<N;i++){ const idx=firstContent+i; const content=pages[i]; add(idx+' 0 obj\\n<< /Length '+content.length+' >>\\nstream\\n'+content+'endstream\\nendobj\\n'); contentIdx.push(idx); }
      const kids=Array.from({length:N},(_,i)=>(firstPage+i)+' 0 R').join(' ');
      add(pagesObj+' 0 obj\\n<< /Type /Pages /Kids [ '+kids+' ] /Count '+N+' >>\\nendobj\\n');
      for(let i=0;i<N;i++){ const pageIndex=firstPage+i, cIndex=contentIdx[i]; add(pageIndex+' 0 obj\\n<< /Type /Page /Parent '+pagesObj+' 0 R /MediaBox [0 0 '+pageW+' '+pageH+'] /Resources << /Font << /F1 '+fontObj+' 0 R >> >> /Contents '+cIndex+' 0 R >>\\nendobj\\n'); }
      add(catalogObj+' 0 obj\\n<< /Type /Catalog /Pages '+pagesObj+' 0 R >>\\nendobj\\n');
      const xrefStart=pdf.length; pdf+='xref\\n0 '+(catalogObj+1)+'\\n0000000000 65535 f \\n'; offsets.forEach(o=>{ pdf+=String(o).padStart(10,'0')+' 00000 n \\n'; });
      pdf+='trailer\\n<< /Size '+(catalogObj+1)+' /Root '+catalogObj+' 0 R >>\\nstartxref\\n'+xrefStart+'\\n%%EOF';
      const blob=new Blob([pdf],{type:'application/pdf'});
      const filename=(String(title||'export').replace(/\\s+/g,'_'))+'.pdf';
      const url=URL.createObjectURL(blob);
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
      const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator.standalone===true);
      if(navigator.canShare && navigator.share){
        try{
          const file = new File([blob], filename, {type:'application/pdf'});
          if(navigator.canShare({files:[file]})){
            await navigator.share({files:[file], title: title||'PDF', text: title||''});
            setTimeout(()=>URL.revokeObjectURL(url), 5000);
            return;
          }
        }catch(_){}
      }
      if(isIOS && isStandalone){
        let w=null; try{ w=window.open(url,'_blank'); }catch(_){}
        if(!w){ location.href=url; }
        setTimeout(()=>URL.revokeObjectURL(url), 30000);
        return;
      }
      const a=document.createElement('a'); a.href=url; a.download=filename; a.target='_blank'; a.rel='noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),5000);
    }catch(err){ alert('PDF-Export fehlgeschlagen: '+err.message); }
  };
  window.brPDFfromText = (title, text)=> window.brPDF(title, text);
  window.brPDFfromElement = (title, el)=> window.brPDF(title, (el?.innerText||el?.textContent||document.body.innerText||''));
  function toast(msg){
    const t=document.createElement('div'); t.textContent=msg;
    t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#111827;color:#e5eef9;border:1px solid #273245;border-radius:12px;padding:.6rem 1rem;z-index:10000';
    document.body.appendChild(t); setTimeout(()=>t.remove(), 2500);
  }
  async function openQRScanner(){
    const m = modal(`<h3 style="margin:0 0 .6rem">QR-Code scannen</h3>
    <div style="display:grid;gap:.6rem">
      <video id="__br_qr_video" autoplay playsinline style="width:100%;background:#000;border-radius:10px"></video>
      <div id="__br_qr_msg" style="color:#9ca3af">Kamera wird geöffnet…</div>
      <div><button id="__br_qr_stop" style="background:#1f2937;color:#e5eef9;border:1px solid #273245;border-radius:10px;padding:.6rem 1rem">Abbrechen</button></div>
    </div>`);
    const vid = m.querySelector('#__br_qr_video');
    const stopBtn = m.querySelector('#__br_qr_stop');
    let stream;
    try{ stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}); vid.srcObject = stream; }
    catch(err){ m.querySelector('#__br_qr_msg').textContent = 'Kamera nicht verfügbar: '+err.message; return; }
    function stop(){ try{ stream.getTracks().forEach(t=>t.stop()); }catch(_){} m.remove(); }
    stopBtn.onclick = stop;
    let detector = ( 'BarcodeDetector' in window ? new BarcodeDetector({formats:['qr_code']}) : null );
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
    async function tick(){
      if(vid.readyState < 2){ requestAnimationFrame(tick); return; }
      if(detector){
        try{ const codes = await detector.detect(vid);
          if(codes && codes[0]?.rawValue){ onQR(codes[0].rawValue); stop(); return; }
        }catch(e){ detector = null; }
      }
      try{
        canvas.width = vid.videoWidth; canvas.height = vid.videoHeight;
        ctx.drawImage(vid,0,0,canvas.width,canvas.height);
        if(window.jsQR){ const imgData = ctx.getImageData(0,0,canvas.width,canvas.height);
          const res = window.jsQR(imgData.data, canvas.width, canvas.height); if(res?.data){ onQR(res.data); stop(); return; } }
      }catch(_){}
      requestAnimationFrame(tick);
    }
    tick();
    function onQR(text){
      try{ const obj = JSON.parse(text); autofillVehicle(obj); toast('QR erkannt und Formular befüllt.'); }
      catch(_){ toast('QR erkannt: '+text); }
    }
  }
  async function ensureQRCodeLib(){
    if(window.QRCode) return true;
    return await new Promise((resolve)=>{
      const s=document.createElement('script'); s.src='/assets/js/qrcode.min.js'; s.onload=()=>resolve(true); s.onerror=()=>resolve(false);
      document.head.appendChild(s);
    });
  }
  async function openQRGenerator(){
    const ok = await ensureQRCodeLib();
    const m = modal(`<h3 style="margin:0 0 .6rem">QR-Code erzeugen (Fahrzeug)</h3>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:.6rem">
        <div><label>Funkrufname</label><input id="q_frn" style="width:100%"></div>
        <div><label>Typ</label><input id="q_typ" style="width:100%"></div>
        <div><label>Kapazität liegend</label><input id="q_kl" type="number" min="0" value="0" style="width:100%"></div>
        <div><label>Kapazität sitzend</label><input id="q_ks" type="number" min="0" value="0" style="width:100%"></div>
        <div><label>Standort</label><input id="q_loc" style="width:100%"></div>
        <div><label>Bemerkung</label><input id="q_note" style="width:100%"></div>
      </div>
      <div style="margin:.6rem 0" id="q_preview"><div style="color:#9ca3af">${ok?'Noch kein QR erzeugt.':'Warnung: Platzhalter qrcode.min.js – bitte echte Bibliothek ersetzen.'}</div></div>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap">
        <button id="q_make" style="background:#16a34a;color:#00150a;border:none;border-radius:10px;padding:.6rem 1rem">QR erzeugen</button>
        <button id="q_save" style="background:#1f2937;color:#e5eef9;border:1px solid #273245;border-radius:10px;padding:.6rem 1rem">PNG speichern</button>
      </div>`);
    const data = ()=> JSON.stringify({
      frn: document.getElementById('q_frn').value.trim(),
      typ: document.getElementById('q_typ').value.trim().toUpperCase(),
      kL: parseInt(document.getElementById('q_kl').value||'0',10),
      kS: parseInt(document.getElementById('q_ks').value||'0',10),
      loc: document.getElementById('q_loc').value.trim(),
      note: document.getElementById('q_note').value.trim()
    });
    const prev = m.querySelector('#q_preview');
    function render(){
      prev.innerHTML='';
      if(window.QRCode){
        const el=document.createElement('div'); prev.appendChild(el);
        new QRCode(el, {text:data(), width:256, height:256, correctLevel: (window.QRCode.CorrectLevel?.M)||0});
      }else{
        const pre=document.createElement('pre'); pre.textContent=data(); prev.appendChild(pre);
      }
    }
    m.querySelector('#q_make').onclick=render;
    m.querySelector('#q_save').onclick=()=>{
      const canvas = prev.querySelector('canvas');
      if(!canvas){ alert('Bitte zuerst „QR erzeugen“ klicken.'); return; }
      const a=document.createElement('a'); a.href=canvas.toDataURL('image/png'); a.download='fahrzeug_qr.png'; a.click();
    };
  }
  function autofillVehicle(o){
    if(!o || typeof o!=='object') return;
    const mapping = {
      frn: ['frn','funk','ruf','funkrufname','fahrzeug','kennung'],
      typ: ['typ','type','fahrzeugtyp'],
      kL: ['kl','kapl','kap_l','liegend'],
      kS: ['ks','kaps','kap_s','sitzend'],
      loc:['loc','standort','ort','position'],
      note:['note','bem','bemerkung']
    };
    const inputs = Array.from(document.querySelectorAll('input,select,textarea'));
    function findInput(keys){
      const rx = new RegExp(keys.map(k=>k.replace(/[^a-z0-9]/gi,'')).join('|'),'i');
      return inputs.find(el=> rx.test((el.id||'')+(el.name||'')) ) || null;
    }
    const setVal=(el,val)=>{ if(!el) return; el.value = String(val??''); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); };
    setVal(findInput(mapping.frn), o.frn || o.FRN || o.funk || o.funkrufname || o.kennung || '');
    setVal(findInput(mapping.typ), (o.typ || o.type || '').toString().toUpperCase());
    setVal(findInput(mapping.kL), o.kL ?? o.kapL ?? o.liegend ?? '');
    setVal(findInput(mapping.kS), o.kS ?? o.kapS ?? o.sitzend ?? '');
    setVal(findInput(mapping.loc), o.loc ?? o.standort ?? '');
    setVal(findInput(mapping.note), o.note ?? o.bemerkung ?? '');
  }
  function addFloatingQR(){
    if(document.getElementById('__br_fab_qr')) return;
    const wrap = document.createElement('div');
    wrap.id='__br_fab_qr';
    wrap.style.cssText='position:fixed;right:16px;bottom:18px;z-index:10000;display:flex;flex-direction:column;gap:8px;';
    wrap.innerHTML = `
      <div id="__br_fab_menu" style="display:none;flex-direction:column;gap:6px;align-items:flex-end">
        <button id="__br_fab_scan" style="background:#16a34a;color:#00150a;border:none;border-radius:999px;padding:.6rem 1rem;box-shadow:0 6px 16px rgba(0,0,0,.35);font-weight:700">QR scannen</button>
        <button id="__br_fab_gen"  style="background:#1f2937;color:#e5eef9;border:1px solid #273245;border-radius:999px;padding:.6rem 1rem;box-shadow:0 6px 16px rgba(0,0,0,.35);font-weight:700">QR erstellen</button>
      </div>
      <button id="__br_fab_main" aria-label="QR" title="QR" style="width:56px;height:56px;border:none;border-radius:50%;background:#dc2626;color:white;font-weight:900;font-size:18px;box-shadow:0 10px 26px rgba(0,0,0,.45)">QR</button>
    `;
    document.body.appendChild(wrap);
    const menu = wrap.querySelector('#__br_fab_menu');
    const main = wrap.querySelector('#__br_fab_main');
    const scan = wrap.querySelector('#__br_fab_scan');
    const gen  = wrap.querySelector('#__br_fab_gen');
    main.onclick = ()=>{ menu.style.display = menu.style.display==='flex' ? 'none' : 'flex'; };
    scan.onclick = ()=>{ menu.style.display='none'; openQRScanner(); };
    gen.onclick  = ()=>{ menu.style.display='none'; openQRGenerator(); };
  }
  function ensureDarkStyle(){
    if(document.getElementById('__br_dark_style__')) return;
    const st=document.createElement('style'); st.id='__br_dark_style__';
    st.textContent=`body.__br_dark__{color-scheme:dark} body.__br_dark__{filter:invert(1) hue-rotate(180deg)}#__br_modal__{filter:none !important}`;
    document.head.appendChild(st);
  }
  function getTone(){ return localStorage.getItem('br_tone') || 'beep-short'; }
  function setTone(t){ localStorage.setItem('br_tone', t||'beep-short'); }
  function playTone(name){
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g=ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    let f=880, d=0.2;
    if(name==='beep-long'){ f=660; d=0.6; }
    if(name==='alarm'){ f=880; d=0.8; }
    o.frequency.value=f; o.type='square'; g.gain.value=0.1;
    o.start(); setTimeout(()=>{ o.stop(); ctx.close(); }, Math.floor(d*1000));
  }
  window.brPlayTone = ()=> playTone(getTone());
  window.brSetTone = (t)=> setTone(t);
  function addSettings(){
    if(document.getElementById('__br_fab_settings')) return;
    const wrap = document.createElement('div');
    wrap.id='__br_fab_settings';
    wrap.style.cssText='position:fixed;right:16px;bottom:86px;z-index:10000;display:flex;flex-direction:column;gap:8px;';
    wrap.innerHTML = `<button id="__br_settings_btn" aria-label="Einstellungen" title="Einstellungen" style="width:48px;height:48px;border:none;border-radius:50%;background:#1f2937;color:#e5eef9;font-weight:900;font-size:18px;box-shadow:0 10px 26px rgba(0,0,0,.45)">⚙️</button>`;
    document.body.appendChild(wrap);
    wrap.querySelector('#__br_settings_btn').onclick = openSettings;
  }
  function openSettings(){
    ensureDarkStyle();
    const isDark = !!localStorage.getItem('br_dark');
    const m = modal(`<h3 style="margin:0 0 .6rem">Einstellungen</h3>
      <div style="display:grid;gap:.6rem">
        <div><label><input type="checkbox" id="__br_dark_toggle"> Dark Mode (wirkt auch beim nächsten Start)</label></div>
        <div>
          <label>Tonauswahl (Timer)</label>
          <div style="display:flex;gap:.6rem;flex-wrap:wrap">
            <label><input type="radio" name="brtone" value="beep-short"> Beep kurz</label>
            <label><input type="radio" name="brtone" value="beep-long"> Beep lang</label>
            <label><input type="radio" name="brtone" value="alarm"> Alarm</label>
            <button id="__br_tone_test" style="margin-left:.6rem;background:#1f2937;color:#e5eef9;border:1px solid #273245;border-radius:10px;padding:.4rem .8rem">Probeton</button>
          </div>
        </div>
      </div>`);
    const dark = m.querySelector('#__br_dark_toggle');
    dark.checked = isDark;
    Array.from(m.querySelectorAll('input[name="brtone"]')).forEach(r=> r.checked = (r.value===getTone()));
    dark.onchange = ()=>{
      if(dark.checked){ ensureDarkStyle(); document.body.classList.add('__br_dark__'); localStorage.setItem('br_dark','1'); }
      else { document.body.classList.remove('__br_dark__'); localStorage.removeItem('br_dark'); }
    };
    m.querySelector('#__br_tone_test').onclick = ()=> playTone(getTone());
    m.querySelectorAll('input[name="brtone"]').forEach(r=> r.onchange = ()=> setTone(r.value));
  }
  function hideStartPrompts(){
    const candidates = Array.from(document.querySelectorAll('div,section,dialog'));
    candidates.forEach(el=>{
      const t=(el.innerText||'').toLowerCase();
      const pos = getComputedStyle(el).position;
      if((/smartphone|tablet|laptop/.test(t) || /hell|dunkel/.test(t)) && (pos==='fixed' || pos==='absolute' || el.getBoundingClientRect().height > window.innerHeight*0.6)){
        el.style.display='none';
      }
    });
  }
  document.addEventListener('DOMContentLoaded', ()=>{
    lockScreen();
    if(localStorage.getItem('br_dark')){ ensureDarkStyle(); document.body.classList.add('__br_dark__'); }
    hideStartPrompts();
    addFloatingQR();
    addSettings();
  });
  window.brOpenQRScanner = openQRScanner;
  window.brOpenQRGenerator = openQRGenerator;
})();