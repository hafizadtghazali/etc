(function(){
  const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];

  /* ---------- nav (all pages) ---------- */
  const nav=$('#nav'), hero=$('.hero');
  const pm=$('#productsMenu');
  if(pm){
    pm.querySelector('button').addEventListener('click',e=>{e.stopPropagation();pm.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',pm.classList.contains('open'))});
    document.addEventListener('click',()=>pm.classList.remove('open'));
  }
  $('#burger')?.addEventListener('click',()=>nav.classList.toggle('open'));
  $$('.menu a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');pm?.classList.remove('open')}));

  /* ---------- legacy heading (home) ---------- */
  const lt=$('#legacyText'); let words=[];
  if(lt){
    const mk=(txt,soft)=>txt.split(' ').map(w=> w==='[img]'
        ? '<span class="pill-img"><img src="assets/seats.jpg" alt=""></span>'
        : `<span class="w${soft?' soft':''}">${w}</span>`).join(' ');
    lt.innerHTML=mk(lt.dataset.dark,false)+' '+mk(lt.dataset.soft,true);
    words=$$('.w',lt);
  }
  function litWords(){
    if(!lt) return;
    const r=lt.getBoundingClientRect(), vh=innerHeight;
    const p=Math.min(1,Math.max(0,(vh*0.92-r.top)/(r.height+vh*0.35)));
    const n=Math.round(p*words.length*1.15);
    words.forEach((w,i)=>w.classList.toggle('lit',i<n));
  }

  function onScroll(){
    litWords();
  }
  addEventListener('scroll',onScroll,{passive:true}); onScroll();

  /* ---------- reveal on scroll ---------- */
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  $$('.reveal').forEach(el=>io.observe(el));


  /* ---------- STRAUB figures: count numbers, reveal words letter by letter ---------- */
  (function () {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const figs = [...document.querySelectorAll('[data-count],[data-letters]')];
    if (!figs.length) return;
    // Prepare words: wrap each letter so it can rise in.
    figs.filter(el => el.hasAttribute('data-letters')).forEach(el => {
      const word = el.textContent.trim();
      el.setAttribute('aria-label', word);
      const base = el.closest('.less') ? 0.85 : 0.25;   // wait for the card / figure to slide in first
      el.innerHTML = [...word].map((ch, i) => '<span class="ltr" aria-hidden="true" style="transition-delay:' + (base + i * 0.07).toFixed(2) + 's">' + (ch === ' ' ? '&nbsp;' : ch.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))) + '</span>').join('');
    });
    // Numbers start from their opposite end: 0 counts down from 10, others count up from 0.
    figs.filter(el => el.hasAttribute('data-count')).forEach(el => {
      const to = +el.dataset.count;
      el.dataset.from = to === 0 ? 10 : 0;
      if (!reduce) el.textContent = el.dataset.from;
    });
    const run = el => {
      if (el.hasAttribute('data-letters')) { el.classList.add('ltr-in'); return; }
      const from = +el.dataset.from, to = +el.dataset.count;
      if (reduce) { el.textContent = to; return; }
      const d = 1600, t0 = performance.now() + 250;   // start as the figure slides in
      (function step(t) {
        const k = Math.min(1, Math.max(0, (t - t0) / d)), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    };
    if (!('IntersectionObserver' in window)) { figs.forEach(run); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { threshold: .5 });
    figs.forEach(el => io.observe(el));
  })();


  /* ---------- rotating-slides banner ---------- */
  (function () {
    const hero = document.querySelector('.hero--slides');
    if (!hero) return;
    const slides = [...hero.querySelectorAll('.slide')], tabs = [...hero.querySelectorAll('.slide-tab')];
    if (slides.length < 2) return;
    const ms = parseInt(hero.dataset.interval, 10) || 7000;
    hero.style.setProperty('--slide-ms', ms + 'ms');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = 0, timer = null, paused = false;
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => { const on = k === cur; s.classList.toggle('is-on', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); s.querySelectorAll('a,button').forEach(el => el.tabIndex = on ? 0 : -1); });
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === cur ? 'true' : 'false'); t.tabIndex = k === cur ? 0 : -1;
        const bar = t.querySelector('.slide-tab__bar'); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } });
    }
    function start() { stop(); if (reduce || paused) return; timer = setTimeout(() => { show(cur + 1); start(); }, ms); }
    function stop() { clearTimeout(timer); timer = null; }
    function pause(p) { paused = p; hero.classList.toggle('is-paused', p); if (p) { stop(); } else { start(); } }
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { show(k); start(); });
      t.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (k + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; show(n); tabs[n].focus(); start(); }
      });
    });
    hero.addEventListener('mouseenter', () => pause(true));
    hero.addEventListener('mouseleave', () => pause(false));
    hero.addEventListener('focusin', () => pause(true));
    hero.addEventListener('focusout', e => { if (!hero.contains(e.relatedTarget)) pause(false); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (!paused) start(); });
    if (reduce) hero.classList.add('is-paused');
    show(0); start();
  })();

  /* ---------- accordions (scope + FAQ) ---------- */
  function accordion(sel){
    const items=$$(sel);
    items.forEach(it=>it.querySelector('button').addEventListener('click',()=>{
      const open=it.classList.contains('open');
      items.forEach(x=>x.classList.remove('open'));
      if(!open) it.classList.add('open');
    }));
  }
  accordion('#acc .acc-item'); accordion('#faq .q');

  /* ---------- divisions tabs ---------- */
  const card=$('#divCard');
  if(card){
    const divData=[
      {t:'ATFS-400 · HPHC',l:['Sustained G &amp; dynamic G training','Preventive maintenance','Functional testing','Performance checks']},
      {t:'STRAUB · Pipe Couplings',l:['Connection &amp; repair without welding','Temporary &amp; permanent repair','Leak-free sealing','Technical support']},
      {t:'Training Systems',l:['Night vision training','Water survival training','Advanced Disaster Management (ADMS)','Technical support']},
      {t:'Local Capability',l:['Trained local personnel','Continuous competency growth','Long-term sustainability','Dependable support']}
    ];
    const imgs=$$('#divMedia img');
    $$('#tabs .tab').forEach(t=>t.addEventListener('click',()=>{
      const i=+t.dataset.i;
      $$('#tabs .tab').forEach((x,k)=>x.classList.toggle('active',k===i));
      imgs.forEach((im,k)=>im.classList.toggle('show',k===i));
      card.classList.add('swap');
      setTimeout(()=>{card.innerHTML=`<h4>${divData[i].t}</h4><ul>${divData[i].l.map(x=>`<li>${x}</li>`).join('')}</ul>`;card.classList.remove('swap')},300);
    }));
  }

  /* ---------- STRAUB chips ---------- */
  const chips=$$('#chips .chip');
  if(chips.length){
    let ci=0;
    const timer=setInterval(()=>{ci=(ci+1)%chips.length;chips.forEach((c,k)=>c.classList.toggle('active',k===ci))},2800);
    chips.forEach((c,k)=>c.addEventListener('click',()=>{clearInterval(timer);ci=k;chips.forEach((x,j)=>x.classList.toggle('active',j===k))}));
  }

  /* ---------- vision / mission ---------- */
  const V=$('#vision');
  if(V){
    const vm=[
      {label:'Simulator',v:'To be a trusted and reliable provider of specialised simulator servicing and maintenance services.',m:'To deliver professional, effective support that ensures system reliability, safety and availability.'},
      {label:'Industrial',v:'To be a recognised and dependable supplier of quality industrial products for safe, sustainable infrastructure.',m:'To supply reliable, high-quality STRAUB products with responsive support and technical information.'}
    ];
    let vi=0; const M=$('#mission');
    const setVM=i=>{
      vi=(i+vm.length)%vm.length; V.classList.add('swap');M.classList.add('swap');
      setTimeout(()=>{V.textContent=vm[vi].v;M.textContent=vm[vi].m;V.classList.remove('swap');M.classList.remove('swap')},350);
    };
      $('#vmPrev').addEventListener('click',()=>setVM(vi-1));
    $('#vmNext').addEventListener('click',()=>setVM(vi+1));
  }

  /* ---------- gallery: filter + lightbox ---------- */
  const grid=$('#galleryGrid');
  if(grid){
    const tiles=$$('.g-item',grid), filters=$$('.g-filter');
    const countEl=$('#gCount');
    function applyFilter(cat){
      filters.forEach(f=>f.classList.toggle('active',f.dataset.cat===cat));
      let n=0;
      tiles.forEach(t=>{
        const show=cat==='all'||t.dataset.cat===cat;
        if(show){n++;t.hidden=false;requestAnimationFrame(()=>t.classList.remove('out'))}
        else{t.classList.add('out');t.hidden=true}
      });
      if(countEl) countEl.textContent=n+(n===1?' photo':' photos');
    }
    filters.forEach(f=>f.addEventListener('click',()=>applyFilter(f.dataset.cat)));
    const start=new URLSearchParams(location.search).get('cat');
    applyFilter(start && filters.some(f=>f.dataset.cat===start)?start:'all');

    const lb=$('#lightbox'), lbImg=$('#lbImg'), lbCap=$('#lbCap'), lbCat=$('#lbCat'), lbIdx=$('#lbIdx');
    let list=[], cur=0, lastFocus=null;
    function show(i){
      cur=(i+list.length)%list.length;
      const t=list[cur], img=t.querySelector('img');
      lbImg.classList.add('swap');
      setTimeout(()=>{lbImg.src=img.src;lbImg.alt=img.alt;lbCap.textContent=t.querySelector('h3').textContent;
        lbCat.textContent=t.querySelector('.g-cat').textContent;lbIdx.textContent=(cur+1)+' / '+list.length;lbImg.classList.remove('swap')},150);
    }
    function open(t){
      list=tiles.filter(x=>!x.hidden); lastFocus=document.activeElement;
      lb.hidden=false; requestAnimationFrame(()=>lb.classList.add('open'));
      document.body.style.overflow='hidden'; show(list.indexOf(t)); $('#lbClose').focus();
    }
    function close(){
      lb.classList.remove('open'); document.body.style.overflow='';
      setTimeout(()=>{lb.hidden=true},300); lastFocus?.focus();
    }
    tiles.forEach(t=>t.addEventListener('click',()=>open(t)));
    $('#lbClose').addEventListener('click',close);
    $('#lbPrev').addEventListener('click',()=>show(cur-1));
    $('#lbNext').addEventListener('click',()=>show(cur+1));
    lb.addEventListener('click',e=>{if(e.target===lb||e.target.classList.contains('lb-stage')) close()});
    addEventListener('keydown',e=>{
      if(lb.hidden) return;
      if(e.key==='Escape') close();
      if(e.key==='ArrowLeft') show(cur-1);
      if(e.key==='ArrowRight') show(cur+1);
    });
    let sx=null;
    lb.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
    lb.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)show(cur+(dx<0?1:-1));sx=null});
  }

  /* ---------- contact form ---------- */
  const form=$('#contactForm');
  if(form){
    // To receive submissions directly in your inbox without opening an email app,
    // paste a form endpoint here (e.g. https://formspree.io/f/xxxxxxx).
    // Left empty, the form opens the visitor's email app with the enquiry filled in.
    const FORM_ENDPOINT='';
    const TO='etctechnologym@gmail.com';

    const typeInputs=$$('input[name="enquiry"]',form);
    const msgs={
      name:'Please enter your full name.',
      email:'Please enter a valid email address.',
      phone:'Please enter a valid phone number.',
      enquiry:'Please choose an enquiry type.',
      message:'Please tell us a little about your enquiry (at least 10 characters).',
      consent:'Please agree so we can contact you about your enquiry.'
    };
    function check(name){
      const field=form.querySelector(`[data-field="${name}"]`); if(!field) return true;
      let ok=true;
      if(name==='name') ok=form.name.value.trim().length>1;
      if(name==='email') ok=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.value.trim());
      if(name==='phone'){const v=form.phone.value.trim(); ok=v===''||/^[+\d][\d\s-]{6,}$/.test(v)}
      if(name==='enquiry') ok=typeInputs.some(i=>i.checked);
      if(name==='message') ok=form.message.value.trim().length>=10;
      if(name==='consent') ok=form.consent.checked;
      field.classList.toggle('invalid',!ok);
      const err=field.querySelector('.err'); if(err) err.textContent=ok?'':msgs[name];
      return ok;
    }
    ['name','email','phone','message'].forEach(n=>{
      form[n].addEventListener('blur',()=>check(n));
      form[n].addEventListener('input',()=>{if(form.querySelector(`[data-field="${n}"]`).classList.contains('invalid'))check(n)});
    });
    typeInputs.forEach(i=>i.addEventListener('change',()=>check('enquiry')));
    form.consent.addEventListener('change',()=>check('consent'));
    const counter=$('#msgCount');
    form.message.addEventListener('input',()=>{counter.textContent=form.message.value.length+' / 1000'});

    // preselect enquiry type from ?type=straub etc.
    const pre=new URLSearchParams(location.search).get('type');
    if(pre){const t=typeInputs.find(i=>i.value.toLowerCase().includes(pre.toLowerCase())); if(t) t.checked=true}

    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(form.website.value) return; // spam trap
      const ok=['name','email','phone','enquiry','message','consent'].map(check).every(Boolean);
      if(!ok){form.querySelector('.invalid input, .invalid textarea')?.focus();return}
      const data={
        name:form.name.value.trim(), company:form.company.value.trim(), email:form.email.value.trim(),
        phone:form.phone.value.trim(), enquiry:typeInputs.find(i=>i.checked).value, message:form.message.value.trim()
      };
      const btn=$('#submitBtn'); btn.classList.add('loading'); btn.disabled=true;
      const done=(mode)=>{
        btn.classList.remove('loading'); btn.disabled=false;
        $('#formSuccess').hidden=false; form.hidden=true;
        $('#successName').textContent=data.name.split(' ')[0];
        $('#successNote').textContent= mode==='mail'
          ? 'Your email app should now be open with your enquiry filled in. Just press send and our team will get back to you.'
          : 'Thank you, your enquiry has been sent. Our team will get back to you promptly.';
      };
      if(FORM_ENDPOINT){
        try{
          const r=await fetch(FORM_ENDPOINT,{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/json'},body:JSON.stringify(data)});
          if(!r.ok) throw 0; done('api');
        }catch(_){
          btn.classList.remove('loading'); btn.disabled=false;
          $('#formError').hidden=false;
        }
      }else{
        const body=`Name: ${data.name}\nCompany / Organisation: ${data.company||'-'}\nEmail: ${data.email}\nPhone: ${data.phone||'-'}\nEnquiry type: ${data.enquiry}\n\n${data.message}`;
        location.href=`mailto:${TO}?subject=${encodeURIComponent('Website enquiry: '+data.enquiry+' ('+data.name+')')}&body=${encodeURIComponent(body)}`;
        setTimeout(()=>done('mail'),500);
      }
    });
    $('#sendAnother').addEventListener('click',()=>{form.reset();counter.textContent='0 / 1000';$('#formSuccess').hidden=true;form.hidden=false;form.name.focus()});
  }
})();
