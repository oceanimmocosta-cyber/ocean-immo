
  // ===== Require at least one of Email / Teléfono per form =====
  (function(){
    function setup(formSelector, emailId, phoneId, errorId){
      var form=document.querySelector(formSelector);
      var email=document.getElementById(emailId), phone=document.getElementById(phoneId), error=document.getElementById(errorId);
      if(!form||!email||!phone||!error) return;
      function clearError(){ error.classList.remove('show'); }
      email.addEventListener('input', clearError);
      phone.addEventListener('input', clearError);
      form.addEventListener('submit', function(e){
        if(!email.value.trim() && !phone.value.trim()){
          e.preventDefault();
          error.classList.add('show');
          email.focus();
        }
      });
    }
    setup('.contact-form form', 'cf-email', 'cf-phone', 'cf-error');
    setup('.cta-card form', 'd-cta-email', 'd-cta-phone', 'd-cta-error');
  })();

  // ===== Enviar formularios sin salir de la página (AJAX) =====
  (function(){
    document.querySelectorAll('.ajax-form').forEach(function(form){
      form.addEventListener('submit', function(e){
        e.preventDefault();
        // Si la validación de email/teléfono ya bloqueó el envío (mensaje visible), no continuar.
        if(form.querySelector('.field-error.show')) return;

        var successBox = document.getElementById(form.id + '-success');
        var errorBox = form.querySelector('[data-form-error]');
        if(errorBox) errorBox.classList.remove('show');
        form.classList.add('submitting');

        var ajaxUrl = form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
        fetch(ajaxUrl, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        }).then(function(r){
          if(!r.ok) throw new Error('Envío fallido');
          return r.json();
        }).then(function(){
          form.style.display = 'none';
          if(successBox) successBox.style.display = '';
        }).catch(function(){
          form.classList.remove('submitting');
          if(errorBox) errorBox.classList.add('show');
        });
      });
    });
  })();

  // ===== Newsletter (Brevo) — se envía a un iframe oculto para no salir de la página =====
  (function(){
    var form=document.getElementById('news-form');
    var successMsg=document.getElementById('news-form-success');
    if(!form) return;
    form.addEventListener('submit', function(){
      // Cada idioma tiene su propio formulario (y su propia lista) en Brevo: se elige según el idioma en que se ve la web.
      try{
        var BASE='https://ceabbe05.sibforms.com/serve/';
        var FORMS={
          ca:'MUIFAHzbMoRpK0lr3xnDdkxd1aCZUMrUEeE8CVvva8UxpJ8S6jXZYw5PFnHA3srfxeHx4hYei5RCaAR5vHNhlaqf5CH8M_gG6vXu4h4V3aNlnCh1mrJYPMhgM_flhp_UcqStWVMq63QKPWJ4Reyfl8uodSHPrYZgOAPk3HvgEVWBgNvEooD3ttBrkbrixzxyPrmxBfmFPgmaIHibog==',
          en:'MUIFAHmUE5AtJ_kZldgV5j241celZQhfc3KWC5Nuj3ZxGOKL9fetIPU2YOYUmn-_dIL-tRmUUjyniGVhHI7zvzpyvO047z_sbqPjy7bYRl6Z9C5nJw5BqbvEifvnufEtpoemo50w7-3fRLv9uB8rIIIMFf2Fx3-2jFEQipr3pObWMgKbC-LmRWmqb-xQaBdPf5W9QqfgSLJVuVzndw==',
          fr:'MUIFAK3xoj-Xh0Z4X1rvTFyTmWTWt3N3ApAzpKcea_Dojq2vdXPda31d1aZb49Ugl3LWkZfEbCC_sw-bczxXeppqxDmfkXXNE36fyfXawSJVpTCokoZKtB1hdT0abNLCexRHV0LbgIHrceEEUBbOTiqSR-KXSCVfEpRTMqYUJxDMUKiVantw5xz1E9m3piV88RWSfK0kyQNkrVSNeA=='
        };
        var lg=(typeof currentLang!=='undefined'&&currentLang)||window.__LANG||document.documentElement.lang||'es';
        lg=String(lg).toLowerCase().slice(0,2);
        if(FORMS[lg]){ if(!form.getAttribute('data-es-action')) form.setAttribute('data-es-action', form.getAttribute('action')); form.setAttribute('action', BASE+FORMS[lg]); }
        else if(form.getAttribute('data-es-action')){ form.setAttribute('action', form.getAttribute('data-es-action')); }
      }catch(e){}
      // El envío real ocurre de forma normal (hacia el iframe oculto), solo mostramos el aviso.
      setTimeout(function(){
        form.style.display='none';
        if(successMsg) successMsg.style.display='block';
      }, 600);
    });
  })();

  // ===== Visit scheduling toggle in property detail CTA =====
  (function(){
    var chk=document.getElementById('d-visit-check');
    var fields=document.getElementById('d-visit-fields');
    var btn=document.getElementById('d-cta-btn');
    if(!chk||!fields||!btn) return;
    var LBL={
      es:{ask:'Solicitar información',visit:'Solicitar visita'},
      ca:{ask:'Sol·licitar informació',visit:'Sol·licitar visita'},
      fr:{ask:'Demander des informations',visit:'Demander une visite'},
      en:{ask:'Request information',visit:'Request a visit'}
    };
    chk.addEventListener('change', function(){
      fields.classList.toggle('open', chk.checked);
      var lang=(typeof currentLang!=='undefined')?currentLang:'es';
      var l=LBL[lang]||LBL.es;
      btn.textContent = chk.checked ? l.visit : l.ask;
      var subj=document.getElementById('d-cta-subject');
      if(subj){
        var base=subj.value.replace(/^\[VISITA\] /,'');
        subj.value = chk.checked ? '[VISITA] '+base : base;
      }
    });
  })();

  // ===== Trust bar: fade-in + count-up animation (replays each time it becomes visible again) =====
  (function(){
    var items=document.querySelectorAll('.trust-item');
    var trustEl=document.querySelector('.trust');
    if(!items.length || !trustEl) return;
    var played=false;
    var anims=[]; // running rAF ids, so a replay can cancel any in-flight count
    function easeOutCubic(t){ return 1-Math.pow(1-t,3); }
    function animateCount(el){
      var target=parseInt(el.getAttribute('data-target'),10)||0;
      var duration=2800, start=null;
      function step(ts){
        if(!start) start=ts;
        var progress=Math.min((ts-start)/duration,1);
        el.textContent=Math.round(easeOutCubic(progress)*target);
        if(progress<1){ var id=requestAnimationFrame(step); anims.push(id); }
        else el.textContent=target;
      }
      var id=requestAnimationFrame(step);
      anims.push(id);
    }
    function playOnce(){
      if(played) return; played=true;
      items.forEach(function(it){ it.classList.add('in-view'); });
      document.querySelectorAll('.trust .count').forEach(function(c){ animateCount(c); });
    }
    // Resets state so the animation can play again next time the trust bar
    // becomes visible (e.g. after leaving the home page and coming back).
    function resetTrustStats(){
      played=false;
      anims.forEach(function(id){ cancelAnimationFrame(id); });
      anims=[];
      items.forEach(function(it){ it.classList.remove('in-view'); });
      document.querySelectorAll('.trust .count').forEach(function(c){ c.textContent='0'; });
    }
    window.resetTrustStats=resetTrustStats;
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting) playOnce(); });
    },{threshold:.3});
    io.observe(trustEl);
  })();

  // "Cercanía de barrio": la sección se queda fija y las 4 tarjetas aparecen una a una al hacer scroll.
  // Solo en pantallas grandes y sin "reducir movimiento"; en móvil se ve la sección normal.
  (function(){
    var sec=document.getElementById('por-que');
    if(!sec||!window.matchMedia) return;
    var mq=window.matchMedia('(min-width:1101px) and (min-height:760px) and (prefers-reduced-motion:no-preference)');
    var cards=[].slice.call(sec.querySelectorAll('.why-card'));
    var dots=[].slice.call(sec.querySelectorAll('.why-dots span'));
    var fill=sec.querySelector('.why-line-fill');
    var note=sec.querySelector('.why-note-wrap');
    var ticking=false;
    var tMax=0, startedEver=false, finished=false;
    function update(){
      ticking=false;
      if(finished || !sec.classList.contains('why-pin-on')) return;
      // Con la portada oculta (estando en una zona, Comprar, etc.) no se calcula nada: si no, la animación se daría por terminada.
      if(!sec.getClientRects().length) return;
      var r=sec.getBoundingClientRect(), vh=window.innerHeight;
      var span=r.height-vh;
      var p=span>0 ? Math.min(1,Math.max(0,-r.top/span)) : 1;
      var t=Math.min(1,Math.max(0,(p-0.04)/0.80));
      // La animación solo avanza: al volver hacia arriba no se deshace ni empieza de nuevo.
      if(r.top<=vh*0.04) startedEver=true;
      if(startedEver && t>tMax) tMax=t;
      if(fill) fill.style.transform='scaleX('+tMax.toFixed(3)+')';
      cards.forEach(function(c,i){
        var on = startedEver && tMax>=i/3-0.0001;
        c.classList.toggle('is-on',on);
        if(dots[i]) dots[i].classList.toggle('is-on',on);
      });
      if(note) note.classList.toggle('is-on', startedEver && tMax>=1);
      // Terminada y ya superada la sección: se quita el bloqueo para que, al subir, se vea normal.
      if(tMax>=1 && r.bottom<0){
        var nx=sec.nextElementSibling; var before=nx?nx.getBoundingClientRect().top:0;
        finished=true;
        sec.classList.add('why-done');
        sec.classList.remove('why-pin-on');
        var diff=nx?nx.getBoundingClientRect().top-before:0;
        if(Math.abs(diff)>0.5) window.scrollBy({top:diff,left:0,behavior:'instant'});
      }
    }
    function onScroll(){ if(!ticking){ ticking=true; requestAnimationFrame(update); } }
    function apply(){
      if(finished) return;
      var enable=mq.matches;
      sec.classList.toggle('why-pin-on',enable);
      if(!enable){
        cards.forEach(function(c){ c.classList.remove('is-on'); });
        dots.forEach(function(d){ d.classList.remove('is-on'); });
        if(note) note.classList.remove('is-on');
        if(fill) fill.style.transform='';
      }
      update();
    }
    if(mq.addEventListener) mq.addEventListener('change',apply); else if(mq.addListener) mq.addListener(apply);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onScroll);
    apply();
  })();

  // Aparición suave al hacer scroll: propiedades destacadas, "Nosotros" y "Vender".
  // Solo movimiento y opacidad; se desactiva con "reducir movimiento" o sin IntersectionObserver.
  (function(){
    if(!('IntersectionObserver' in window)) return;
    if(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var CLS=['rv','rv-up','rv-left','rv-pop','rv-in'];
    function reveal(el){
      var d=parseInt(el.getAttribute('data-rv-d')||'0',10);
      el.style.transitionDelay=d+'ms';
      el.classList.add('rv-in');
      // Al terminar, se quitan las clases para que vuelvan los efectos originales (hover, etc.).
      setTimeout(function(){
        CLS.forEach(function(c){ el.classList.remove(c); });
        el.style.transitionDelay='';
        el.removeAttribute('data-rv-d');
      }, d+900);
    }
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(!e.isIntersecting) return;
        io.unobserve(e.target);
        reveal(e.target);
      });
    // La animación empieza cuando el elemento ya está bien dentro de la pantalla (no al asomar por abajo).
    },{threshold:0.15,rootMargin:'0px 0px -30% 0px'});
    function add(el,type,delay){
      if(!el || el.classList.contains('rv')) return;
      el.classList.add('rv','rv-'+type);
      el.setAttribute('data-rv-d',String(delay||0));
      io.observe(el);
    }
    function addAll(sel,type,step,mod){
      [].slice.call(document.querySelectorAll(sel)).forEach(function(el,i){
        add(el,type,((mod?i%mod:i))*step);
      });
    }
    // Nosotros
    add(document.querySelector('#nosotros .about-photo'),'left',0);
    addAll('#nosotros .about-copy > .eyebrow, #nosotros .about-copy > h2, #nosotros .about-copy > p','up',110);
    addAll('#nosotros .founders .founder','pop',130);
    // Vender
    addAll('#vender .val-copy > .eyebrow, #vender .val-copy > h2, #vender .val-copy > p','up',100);
    addAll('#vender .val-points li','up',140);
    add(document.querySelector('#vender .val-form'),'up',220);
    // Propiedades destacadas: las tarjetas reales se crean con JS al cargar properties.json,
    // que llama a window.ocRevealCards. Solo se animan la primera vez que se pintan.
    var cardsDone=false;
    window.ocRevealCards=function(grid){
      if(cardsDone || !grid) return;
      var cards=[].slice.call(grid.children).filter(function(c){ return c.classList && c.classList.contains('prop'); });
      if(!cards.length) return;
      if(grid.scrollWidth>grid.clientWidth+8){
        // Carrusel horizontal (móvil): aparecen todas juntas cuando el carrusel entra en pantalla,
        // para no dejar huecos vacíos mientras se desliza.
        cards.forEach(function(c,i){
          c.classList.add('rv','rv-up');
          c.setAttribute('data-rv-d',String(Math.min(i,3)*90));
        });
        var gio=new IntersectionObserver(function(es){
          if(!es[0].isIntersecting) return;
          gio.disconnect();
          cards.forEach(reveal);
        },{threshold:0.3,rootMargin:'0px 0px -22% 0px'});
        gio.observe(grid);
      } else {
        cards.forEach(function(c,i){ add(c,'up',(i%3)*90); });
      }
      cardsDone=true;
    };
  })();

  // Header: shadow on scroll + hide on scroll down / show on scroll up
  const header=document.getElementById('header');
  let lastY=window.scrollY;
  window.addEventListener('scroll',()=>{
    const y=window.scrollY;
    header.classList.toggle('scrolled', y>20);
    if(mm.classList.contains('open')){ /* no ocultar la cabecera con el menú móvil abierto */ }
    else if(y>lastY && y>140){ header.classList.add('header-hidden'); }
    else { header.classList.remove('header-hidden'); }
    lastY=y;
  },{passive:true});

  // Mobile menu
  const burger=document.getElementById('burger'),mm=document.getElementById('mobileMenu'),mmClose=document.getElementById('mmClose'),mmBackdrop=document.getElementById('mmBackdrop');
  function openMobileMenu(){ mm.classList.add('open'); mmBackdrop.classList.add('open'); burger.classList.add('is-open'); document.body.classList.add('mm-open'); }
  function closeMobileMenu(){ mm.classList.remove('open'); mmBackdrop.classList.remove('open'); burger.classList.remove('is-open'); document.body.classList.remove('mm-open'); }
  burger.addEventListener('click',()=>{ mm.classList.contains('open') ? closeMobileMenu() : openMobileMenu(); });
  mmClose.addEventListener('click',closeMobileMenu);
  mmBackdrop.addEventListener('click',closeMobileMenu);
  mm.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMobileMenu));

  // Search tabs
  document.querySelectorAll('.search-tabs button').forEach(b=>{
    b.addEventListener('click',()=>{
      document.querySelectorAll('.search-tabs button').forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  // ===== Multilingual system (ES / CA / FR / EN) =====
  const I18N = {"ca": {"Comprar": "Comprar", "Alquilar": "Llogar", "Vender tu casa": "Ven casa teva", "Nosotros": "Nosaltres", "Contacto": "Contacte", "Llamar · 632 25 14 70": "Trucar · 632 25 14 70", "La nueva generación de agencias inmobiliarias": "La nova generació d'agències immobiliàries", "Tu hogar junto al": "La teva llar vora el", "mar": "mar", "en la Costa Brava": "a la Costa Brava", "Compraventa y alquiler en Roses con trato cercano y atención en cuatro idiomas. Conocemos cada rincón porque llevamos aquí toda la vida.": "Compravenda i lloguer a Roses amb tracte proper i atenció en quatre idiomes. Coneixem cada racó perquè hi portem tota la vida.", "Ver propiedades en venta": "Veure propietats en venda", "Ver alquileres": "Veure lloguers", "Encuentra tu propiedad": "Troba la teva propietat", "Busca entre nuestras viviendas en venta y alquiler en Roses y alrededores.": "Cerca entre els nostres habitatges en venda i lloguer a Roses i rodalies.", "Tipo": "Tipus", "Cualquiera": "Qualsevol", "Piso": "Pis", "Casa": "Casa", "Estudio": "Estudi", "Terreno": "Terreny", "Local": "Local", "Habitaciones": "Habitacions", "Precio máximo": "Preu màxim", "Sin límite": "Sense límit", "Hasta 150.000 €": "Fins a 150.000 €", "Hasta 250.000 €": "Fins a 250.000 €", "Hasta 400.000 €": "Fins a 400.000 €", "Hasta 600.000 €": "Fins a 600.000 €", "Más de 600.000 €": "Més de 600.000 €", "Buscar": "Cercar", "de conocimiento local en Roses": "de coneixement local a Roses", "propiedades gestionadas": "propietats gestionades", "valoración media de clientes": "valoració mitjana de clients", "¿Qué necesitas?": "Què necessites?", "Dos formas de vivir la Costa Brava": "Dues maneres de viure la Costa Brava", "Tanto si buscas comprar tu hogar frente al mar como si necesitas alquilar —de vacaciones, todo el año o un local—, te acompañamos en cada paso.": "Tant si vols comprar la teva llar davant del mar com si necessites llogar —de vacances, tot l'any o un local—, t'acompanyem en cada pas.", "Comprar y vender": "Comprar i vendre", "Compra tu casa junto al mar": "Compra casa teva vora el mar", "Viviendas seleccionadas en Roses y alrededores, con acompañamiento completo en la compra: del NIE a las llaves.": "Habitatges seleccionats a Roses i rodalies, amb acompanyament complet en la compra: del NIE a les claus.", "Ver propiedades": "Veure propietats", "Alquiler para cada necesidad": "Lloguer per a cada necessitat", "Vacacional, de larga temporada (todo el año) y locales comerciales. Sea cual sea tu caso, encontramos la opción que encaja contigo.": "Vacacional, de llarga temporada (tot l'any) i locals comercials. Sigui quin sigui el teu cas, trobem l'opció que encaixa amb tu.", "Selección Ocean Immo": "Selecció Ocean Immo", "Propiedades destacadas": "Propietats destacades", "Una muestra de lo que tenemos disponible. Y como trabajamos con casi todo el mercado de la zona, si no ves lo que buscas, lo encontramos por ti.": "Una mostra del que tenim disponible. I com que treballem amb gairebé tot el mercat de la zona, si no veus el que busques, t'ho trobem nosaltres.", "Venta": "Venda", "Alquiler": "Lloguer", "Ver detalles": "Veure detalls", "← Desliza para ver más propiedades →": "← Llisca per veure més propietats →", "Casa con vistas al mar y piscina": "Casa amb vistes al mar i piscina", "Piso junto a los canales con terraza": "Pis vora els canals amb terrassa", "Apartamento a 2 min de la playa": "Apartament a 2 min de la platja", "Villa moderna con jardín y garaje": "Vil·la moderna amb jardí i garatge", "Estudio en primera línea de canal": "Estudi en primera línia de canal", "Casa de pueblo rehabilitada con encanto": "Casa de poble rehabilitada amb encant", "Ático con terraza y vistas despejadas": "Àtic amb terrassa i vistes obertes", "Parcela con proyecto y licencia": "Parcel·la amb projecte i llicència", "Piso amplio para todo el año": "Pis ampli per a tot l'any", "Casa con jardín, larga temporada": "Casa amb jardí, llarga temporada", "Local comercial a pie de calle": "Local comercial a peu de carrer", "Local / oficina en zona comercial": "Local / oficina en zona comercial", "/ semana": "/ setmana", "/ mes": "/ mes", "4 hab": "4 hab", "3 hab": "3 hab", "2 hab": "2 hab", "1 hab": "1 hab", "5 hab": "5 hab", "3 baños": "3 banys", "2 baños": "2 banys", "1 baño": "1 bany", "2 aseos": "2 lavabos", "1 aseo": "1 lavabo", "¿Quieres": "Vols", "vender": "vendre", "tu propiedad?": "la teva propietat?", "Te damos una valoración gratuita y sin compromiso, basada en el conocimiento real del mercado de Roses. Sin sorpresas y con total transparencia.": "Et donem una valoració gratuïta i sense compromís, basada en el coneixement real del mercat de Roses. Sense sorpreses i amb total transparència.", "Valoración gratuita y sin compromiso": "Valoració gratuïta i sense compromís", "Precio ajustado al mercado local real": "Preu ajustat al mercat local real", "Difusión internacional en 4 idiomas": "Difusió internacional en 4 idiomes", "Te acompañamos hasta la firma": "T'acompanyem fins a la signatura", "Solicita tu valoración": "Sol·licita la teva valoració", "Rellena estos datos y te contactamos en menos de 24h.": "Omple aquestes dades i et contactem en menys de 24h.", "Dirección de la propiedad": "Adreça de la propietat", "Tipo de vivienda": "Tipus d'habitatge", "Selecciona…": "Selecciona…", "Email o teléfono": "Email o telèfon", "Solicitar valoración gratuita": "Sol·licitar valoració gratuïta", "Por qué Ocean Immo": "Per què Ocean Immo", "Cercanía de barrio, mentalidad nueva": "Proximitat de barri, mentalitat nova", "En Ocean Immo apostamos por una atención personalizada, una comunicación clara y una forma de trabajar actual. Nos implicamos en cada propiedad y acompañamos a cada cliente durante todo el proceso.": "A Ocean Immo apostem per una atenció personalitzada, una comunicació clara i una manera de treballar actual. Ens impliquem en cada propietat i acompanyem cada client durant tot el procés.", "Trato cercano y personalizado": "Tracte proper i personalitzat", "No eres un número. Te escuchamos y adaptamos cada gestión a lo que necesitas de verdad.": "No ets un número. T'escoltem i adaptem cada gestió al que necessites de veritat.", "Atención en tu idioma": "Atenció en el teu idioma", "Español, catalán, francés e inglés. Te entendemos y te acompañamos sin barreras.": "Espanyol, català, francès i anglès. T'entenem i t'acompanyem sense barreres.", "Conocimiento local de Roses": "Coneixement local de Roses", "Más de 26 años viviendo aquí. Conocemos cada calle, cada barrio y cada oportunidad de la Costa Brava.": "Més de 26 anys vivint aquí. Coneixem cada carrer, cada barri i cada oportunitat de la Costa Brava.", "Te acompañamos en todo": "T'acompanyem en tot", "Del NIE a los impuestos y la firma ante notario: te guiamos en todo el proceso de compra en España.": "Del NIE als impostos i la signatura davant notari: et guiem en tot el procés de compra a Espanya.", "Tenemos acceso a la mayoría de propiedades del mercado en la zona": "Tenim accés a la majoria de propietats del mercat a la zona", "Alba & Daniel, al frente de Ocean Immo en Roses": "Alba & Daniel, al capdavant d'Ocean Immo a Roses", "Foto del equipo próximamente": "Foto de l'equip properament", "Una agencia hecha en Roses": "Una agència feta a Roses", "Ocean Immo nace con una idea clara: ser": "Ocean Immo neix amb una idea clara: ser", "la nueva generación de agencias inmobiliarias": "la nova generació d'agències immobiliàries", "de la Costa Brava. Una forma de trabajar que combina la cercanía de siempre con una mentalidad fresca, digital y multilingüe.": "de la Costa Brava. Una manera de treballar que combina la proximitat de sempre amb una mentalitat fresca, digital i multilingüe.", "Detrás de Ocean Immo estamos": "Al darrere d'Ocean Immo hi som", "Alba y Daniel": "Alba i Daniel", ", con más de 26 años de experiencia viviendo en Roses y un profundo conocimiento de nuestro entorno. Conocemos lo que hace especial a esta zona y entendemos lo que busca cada persona que confía en nosotros. Por eso cuidamos cada propiedad y cada proceso de principio a fin, ofreciendo un servicio cercano, personalizado y profesional.": ", amb més de 26 anys d'experiència vivint a Roses i un coneixement profund del nostre entorn. Sabem què fa especial aquesta zona i entenem què busca cada persona que confia en nosaltres. Per això cuidem cada propietat i cada procés de principi a fi, oferint un servei proper, personalitzat i professional.", "Lo que dicen de nosotros": "El que diuen de nosaltres", "Clientes que ya tienen su hogar": "Clients que ja tenen la seva llar", "Valoración en Google": "Valoració a Google", "Nos ayudaron a comprar nuestro apartamento desde Francia y todo fue impecable. Nos atendieron en francés y resolvieron cada duda con paciencia.": "Ens van ajudar a comprar el nostre apartament des de França i tot va ser impecable. Ens van atendre en francès i van resoldre cada dubte amb paciència.", "Compra en Santa Margarida": "Compra a Santa Margarida", "Gestión del alquiler de nuestra casa perfecta. Profesionales, cercanos y siempre disponibles. Los recomiendo totalmente.": "Gestió del lloguer de casa nostra perfecta. Professionals, propers i sempre disponibles. Els recomano totalment.", "Alquiler en Empuriabrava": "Lloguer a Empuriabrava", "Vendimos nuestro piso en tiempo récord y al precio que nos dijeron. Conocen el mercado de Roses de verdad. Un trato de diez.": "Vam vendre el nostre pis en temps rècord i al preu que ens van dir. Coneixen el mercat de Roses de veritat. Un tracte de deu.", "Venta en Roses Centro": "Venda a Roses Centro", "Guía del comprador internacional": "Guia del comprador internacional", "Comprar en España, paso a paso": "Comprar a Espanya, pas a pas", "Resolvemos las dudas más habituales de quienes compran una vivienda en la Costa Brava desde el extranjero.": "Resolem els dubtes més habituals de qui compra un habitatge a la Costa Brava des de l'estranger.", "Cómo comprar una vivienda siendo extranjero": "Com comprar un habitatge sent estranger", "Todo lo que necesitas saber antes de dar el paso: requisitos, plazos y a qué prestar atención.": "Tot el que necessites saber abans de fer el pas: requisits, terminis i a què parar atenció.", "Leer más": "Llegir més", "El NIE y los impuestos, paso a paso": "El NIE i els impostos, pas a pas", "Qué es el NIE, cómo obtenerlo y qué impuestos debes prever al comprar en España.": "Què és el NIE, com obtenir-lo i quins impostos has de preveure en comprar a Espanya.", "Documentación necesaria": "Documentació necessària", "La lista completa de documentos para que tu compra vaya sobre ruedas, sin sorpresas de última hora.": "La llista completa de documents perquè la teva compra vagi sobre rodes, sense sorpreses d'última hora.", "Sé el primero en ver las nuevas propiedades": "Sigues el primer a veure les noves propietats", "Suscríbete y recibe en primicia las viviendas que entran en nuestra cartera, antes que nadie.": "Subscriu-te i rep en primícia els habitatges que entren a la nostra cartera, abans que ningú.", "Suscribirme": "Subscriure'm", "Hablemos de tu proyecto": "Parlem del teu projecte", "Cuéntanos qué buscas y te respondemos lo antes posible, en tu idioma.": "Explica'ns què busques i et responem tan aviat com puguem, en el teu idioma.", "Nombre": "Nom", "Email": "Email", "Teléfono": "Telèfon", "Mensaje": "Missatge", "Enviar mensaje": "Enviar missatge", "Oficina": "Oficina", "Horario": "Horari", "Lunes a domingo": "De dilluns a diumenge", "Escríbenos por WhatsApp": "Escriu-nos per WhatsApp", "Volver al inicio": "Tornar a l'inici", "Propiedades en venta": "Propietats en venda", "Viviendas seleccionadas en Roses y alrededores. Y como trabajamos con casi todo el mercado de la zona, si no ves lo que buscas, lo encontramos por ti.": "Habitatges seleccionats a Roses i rodalies. I com que treballem amb gairebé tot el mercat de la zona, si no veus el que busques, t'ho trobem nosaltres.", "Precio": "Preu", "Hasta 300.000 €": "Fins a 300.000 €", "Hasta 500.000 €": "Fins a 500.000 €", "Más de 500.000 €": "Més de 500.000 €", "Mostrando 6 propiedades en venta": "Mostrant 6 propietats en venda", "Alquileres": "Lloguers", "Alquiler vacacional, de larga temporada (todo el año) y locales comerciales. Sea cual sea tu caso, encontramos la opción que encaja contigo.": "Lloguer vacacional, de llarga temporada (tot l'any) i locals comercials. Sigui quin sigui el teu cas, trobem l'opció que encaixa amb tu.", "Modalidad": "Modalitat", "Todas": "Totes", "Vacacional": "Vacacional", "Todo el año": "Tot l'any", "Local comercial": "Local comercial", "Mostrando 6 alquileres disponibles": "Mostrant 6 lloguers disponibles", "Volver": "Tornar", "Descripción": "Descripció", "Características": "Característiques", "Ubicación": "Ubicació", "¿Te interesa esta propiedad?": "T'interessa aquesta propietat?", "Solicita más información sin compromiso.": "Sol·licita més informació sense compromís.", "Solicitar información": "Sol·licitar informació", "Tu agencia inmobiliaria en Roses. Compraventa y alquiler en la Costa Brava, con atención en cuatro idiomas.": "La teva agència immobiliària a Roses. Compravenda i lloguer a la Costa Brava, amb atenció en quatre idiomes.", "Explora": "Explora", "Propiedades": "Propietats", "Idioma": "Idioma", "Datos de la agencia": "Dades de l'agència", "© 2025 Ocean Immo. Todos los derechos reservados.": "© 2025 Ocean Immo. Tots els drets reservats.", "Aviso legal": "Avís legal", "Privacidad": "Privacitat", "Cookies": "Cookies", "PH::Calle, número, zona": "Carrer, número, zona", "PH::Para poder contactarte": "Per poder contactar-te", "PH::Tu correo electrónico": "El teu correu electrònic", "PH::Tu nombre": "El teu nom", "PH::¿En qué podemos ayudarte?": "En què et podem ajudar?", "Servicios": "Serveis", "Nuestros servicios": "Els nostres serveis", "Además de comprar, vender y alquilar, te ayudamos con las gestiones que más dudas generan al instalarte o invertir en España.": "A més de comprar, vendre i llogar, t'ajudem amb els tràmits que generen més dubtes en instal·lar-te o invertir a Espanya.", "Valoraciones gratuitas y sin compromiso": "Valoracions gratuïtes i sense compromís", "Te decimos el valor real de tu propiedad en el mercado de Roses, sin coste y sin ningún compromiso por tu parte.": "Et diem el valor real de la teva propietat al mercat de Roses, sense cost i sense cap compromís per la teva part.", "Solicitar valoración": "Sol·licitar valoració", "¿Necesitas obtener tu NIE en España?": "Necessites obtenir el teu NIE a Espanya?", "Te acompañamos en todo el trámite del Número de Identidad de Extranjero, paso imprescindible para comprar, trabajar o instalarte aquí.": "T'acompanyem en tot el tràmit del Número d'Identitat d'Estranger, pas imprescindible per comprar, treballar o instal·lar-te aquí.", "Más información": "Més informació", "Cédula de habitabilidad": "Cèdula d'habitabilitat", "Valoración gratuita": "Valoració gratuïta", "Gestión del NIE": "Gestió del NIE", "Gestionamos la cédula de habitabilidad de tu vivienda, un documento clave para vender, alquilar o dar de alta los suministros.": "Gestionem la cèdula d'habitabilitat del teu habitatge, un document clau per vendre, llogar o donar d'alta els subministraments.", "Certificado energético": "Certificat energètic", "Tramitamos el certificado de eficiencia energética, obligatorio para vender o alquilar cualquier propiedad en España.": "Tramitem el certificat d'eficiència energètica, obligatori per vendre o llogar qualsevol propietat a Espanya.", "Seguros": "Assegurances", "Te ayudamos a contratar el seguro de hogar, vida o comunidad que mejor se adapta a tu propiedad, con las mejores condiciones.": "T'ajudem a contractar l'assegurança de la llar, vida o comunitat que millor s'adapta a la teva propietat, amb les millors condicions.", "Hipotecas": "Hipoteques", "Te ayudamos a encontrar y tramitar la hipoteca más ventajosa para tu compra, acompañándote en todo el proceso.": "T'ajudem a trobar i tramitar la hipoteca més avantatjosa per a la teva compra, acompanyant-te en tot el procés.", "años": "anys", "idiomas": "idiomes", "Quiero reservar una visita a esta propiedad": "Vull reservar una visita a aquesta propietat", "Fecha preferida": "Data preferida", "Solicitar visita": "Sol·licitar visita", "Te confirmaremos la visita por WhatsApp o email lo antes posible.": "Et confirmarem la visita per WhatsApp o email al més aviat possible.", "Hora preferida": "Hora preferida", "Indica al menos un email o un teléfono de contacto.": "Indica com a mínim un email o un telèfon de contacte.", "Una guía clara con los pasos reales que sigue un comprador internacional en la Costa Brava, de principio a fin.": "Una guia clara amb els passos reals que segueix un comprador internacional a la Costa Brava, de principi a fi.", "Comprar una vivienda en España siendo extranjero es un proceso perfectamente accesible, con o sin residencia. No necesitas ser residente para comprar: cada año cientos de personas de Francia, Alemania, Reino Unido y otros países compran en Roses y la Costa Brava. Estos son los pasos reales que seguirás.": "Comprar un habitatge a Espanya sent estranger és un procés perfectament accessible, amb o sense residència. No cal ser resident per comprar: cada any centenars de persones de França, Alemanya, el Regne Unit i altres països compren a Roses i la Costa Brava. Aquests són els passos reals que seguiràs.", "1. Obtén tu NIE": "1. Obtén el teu NIE", "El NIE (Número de Identidad de Extranjero) es el primer paso y es obligatorio para cualquier compra. Sin él no puedes firmar ni ante notario ni pagar impuestos. Se puede tramitar en un consulado español en tu país o ya en España, en comisaría o a través de un representante autorizado.": "El NIE (Número d'Identitat d'Estranger) és el primer pas i és obligatori per a qualsevol compra. Sense ell no pots signar davant notari ni pagar impostos. Es pot tramitar en un consolat espanyol al teu país o ja a Espanya, a comissaria o mitjançant un representant autoritzat.", "2. Abre una cuenta bancaria en España": "2. Obre un compte bancari a Espanya", "La necesitarás para pagar la compra, los impuestos y los suministros de la vivienda. La mayoría de bancos la abren con tu NIE, pasaporte y un justificante de ingresos. Nosotros podemos orientarte hacia bancos habituados a trabajar con clientes internacionales.": "La necessitaràs per pagar la compra, els impostos i els subministraments de l'habitatge. La majoria de bancs l'obren amb el teu NIE, passaport i un justificant d'ingressos. Nosaltres et podem orientar cap a bancs acostumats a treballar amb clients internacionals.", "3. Firma el contrato de arras": "3. Signa el contracte d'arres", "Antes de la escritura final, es habitual firmar un contrato de arras: reserva la propiedad a tu nombre a cambio de una señal (normalmente el 10% del precio), con las condiciones ya pactadas. Te acompañamos en la redacción para proteger tus intereses.": "Abans de l'escriptura final, és habitual signar un contracte d'arres: reserva la propietat al teu nom a canvi d'una senyal (normalment el 10% del preu), amb les condicions ja pactades. T'acompanyem en la redacció per protegir els teus interessos.", "4. Impuestos y gastos de la compra": "4. Impostos i despeses de la compra", "Debes prever el Impuesto de Transmisiones Patrimoniales (o IVA si es obra nueva), el Impuesto de Actos Jurídicos Documentados en algunos casos, notaría, registro de la propiedad y gestoría. En conjunto, calcula entre un 10% y un 13% adicional sobre el precio de compra.": "Has de preveure l'Impost de Transmissions Patrimonials (o IVA si és obra nova), l'Impost d'Actes Jurídics Documentats en alguns casos, notaria, registre de la propietat i gestoria. En conjunt, calcula entre un 10% i un 13% addicional sobre el preu de compra.", "5. Firma ante notario e inscripción": "5. Signatura davant notari i inscripció", "La compra se formaliza con la firma de la escritura pública ante notario. Después, se inscribe en el Registro de la Propiedad, momento en el que la vivienda queda legalmente a tu nombre. Nosotros te acompañamos en cada cita, traduciendo y resolviendo dudas en tu idioma.": "La compra es formalitza amb la signatura de l'escriptura pública davant notari. Després, s'inscriu al Registre de la Propietat, moment en què l'habitatge queda legalment al teu nom. Nosaltres t'acompanyem en cada cita, traduint i resolent dubtes en el teu idioma.", "¿Quieres que te acompañemos en tu compra?": "Vols que t'acompanyem en la teva compra?", "Te guiamos en cada paso, desde el NIE hasta la firma, en tu idioma.": "Et guiem en cada pas, des del NIE fins a la signatura, en el teu idioma.", "Hablar con Ocean Immo": "Parlar amb Ocean Immo", "Todo lo que necesitas saber sobre el NIE y la fiscalidad de comprar una propiedad en España desde el extranjero.": "Tot el que necessites saber sobre el NIE i la fiscalitat de comprar una propietat a Espanya des de l'estranger.", "¿Qué es el NIE y para qué sirve?": "Què és el NIE i per a què serveix?", "El NIE (Número de Identidad de Extranjero) es el identificador fiscal que necesita cualquier persona extranjera para operaciones legales en España: comprar una vivienda, abrir una cuenta bancaria, contratar suministros o pagar impuestos. Es obligatorio, no opcional.": "El NIE (Número d'Identitat d'Estranger) és l'identificador fiscal que necessita qualsevol persona estrangera per a operacions legals a Espanya: comprar un habitatge, obrir un compte bancari, contractar subministraments o pagar impostos. És obligatori, no opcional.", "Cómo solicitar el NIE": "Com sol·licitar el NIE", "Tienes dos vías:": "Tens dues vies:", "En el consulado español de tu país de residencia, antes de viajar": "Al consolat espanyol del teu país de residència, abans de viatjar", "En España, en una comisaría de policía con cita previa, o mediante representante autorizado con poder notarial": "A Espanya, en una comissaria de policia amb cita prèvia, o mitjançant representant autoritzat amb poder notarial", "Documentación necesaria para el NIE": "Documentació necessària per al NIE", "Pasaporte en vigor": "Passaport en vigor", "Formulario oficial (EX-15) cumplimentado": "Formulari oficial (EX-15) emplenat", "Justificación del motivo de la solicitud (ej. compra de vivienda)": "Justificació del motiu de la sol·licitud (p. ex. compra d'habitatge)", "Tasa administrativa abonada": "Taxa administrativa abonada", "Impuestos al comprar una vivienda": "Impostos en comprar un habitatge", "Los principales impuestos que debes prever son:": "Els principals impostos que has de preveure són:", "ITP (Impuesto de Transmisiones Patrimoniales) en segunda mano, variable según Cataluña": "ITP (Impost de Transmissions Patrimonials) en segona mà, variable segons Catalunya", "IVA + AJD si es vivienda de obra nueva": "IVA + AJD si és habitatge d'obra nova", "Plusvalía municipal, normalmente a cargo del vendedor": "Plusvàlua municipal, normalment a càrrec del venedor", "IBI (Impuesto de Bienes Inmuebles), anual, desde el momento de la compra": "IBI (Impost de Béns Immobles), anual, des del moment de la compra", "Si eres no residente fiscal": "Si ets no resident fiscal", "Si no resides en España, deberás presentar anualmente el Modelo 210 del IRNR (Impuesto sobre la Renta de No Residentes), incluso si no alquilas la vivienda. Te podemos poner en contacto con gestorías especializadas en no residentes.": "Si no resideixes a Espanya, hauràs de presentar anualment el Model 210 de l'IRNR (Impost sobre la Renda de No Residents), fins i tot si no llogues l'habitatge. Et podem posar en contacte amb gestories especialitzades en no residents.", "¿Dudas sobre tu caso concreto?": "Dubtes sobre el teu cas concret?", "Cada situación fiscal es distinta. Cuéntanos la tuya y te orientamos sin compromiso.": "Cada situació fiscal és diferent. Explica'ns la teva i t'orientem sense compromís.", "Documentación del comprador": "Documentació del comprador", "NIE (Número de Identidad de Extranjero)": "NIE (Número d'Identitat d'Estranger)", "Pasaporte o DNI en vigor": "Passaport o DNI en vigor", "Justificante del origen de los fondos (para prevención de blanqueo)": "Justificant de l'origen dels fons (per a prevenció de blanqueig)", "Cuenta bancaria española activa": "Compte bancari espanyol actiu", "Documentación de la propiedad": "Documentació de la propietat", "Nota simple actualizada del Registro de la Propiedad": "Nota simple actualitzada del Registre de la Propietat", "Cédula de habitabilidad vigente": "Cèdula d'habitabilitat vigent", "Certificado de eficiencia energética": "Certificat d'eficiència energètica", "Último recibo del IBI pagado": "Últim rebut de l'IBI pagat", "Certificado de estar al corriente de pago de la comunidad de propietarios": "Certificat d'estar al corrent de pagament de la comunitat de propietaris", "Documentación adicional según el caso": "Documentació addicional segons el cas", "Poder notarial, si no puedes firmar en persona": "Poder notarial, si no pots signar en persona", "Certificado de no residente fiscal, si aplica": "Certificat de no resident fiscal, si aplica", "Traducción jurada de documentos extranjeros, si el notario la requiere": "Traducció jurada de documents estrangers, si el notari la requereix", "Checklist final antes de firmar": "Checklist final abans de signar", "Antes de la firma ante notario, en Ocean Immo revisamos contigo que toda esta documentación esté en regla, para que la firma sea un trámite tranquilo y sin sobresaltos de última hora.": "Abans de la signatura davant notari, a Ocean Immo revisem amb tu que tota aquesta documentació estigui en regla, perquè la signatura sigui un tràmit tranquil i sense ensurts d'última hora.", "¿Quieres que revisemos tu documentación?": "Vols que revisem la teva documentació?", "Te ayudamos a reunir y comprobar todo lo necesario antes de firmar.": "T'ajudem a reunir i comprovar tot el necessari abans de signar.", "Propiedades similares": "Propietats similars", "Ver todas las propiedades en": "Veure totes les propietats a", "Ver todas las propiedades en venta": "Veure totes les propietats en venda", "Otras propiedades que también te pueden interesar.": "Altres propietats que també et poden interessar.", "Gracias Alba y Dani por acompañarnos durante la compra de nuestro piso. Habéis sido superatentos y profesionales. Muchas gracias por todo.": "Gràcies Alba i Dani per acompanyar-nos durant la compra del nostre pis. Heu estat superatents i professionals. Moltes gràcies per tot.", "Compra de vivienda · Google": "Compra d'habitatge · Google", "Primera vivienda · Google": "Primer habitatge · Google", "Compra en Roses · Google": "Compra a Roses · Google", "Compra de terreno · Google": "Compra de terreny · Google", "Alquiler vacacional · Google": "Lloguer vacacional · Google", "Alba y su equipo nos facilitaron la entrada al piso. Además nos atendieron en una emergencia. Super flexibles": "Alba i el seu equip ens van facilitar l'entrada al pis. A més ens van atendre en una emergència. Super flexibles", "Alquiler · Google": "Lloguer · Google", "Certificación energética": "Certificació energètica", "Consumo energético": "Consum energètic", "Emisiones CO₂": "Emissions CO₂", "Vendido": "Venut", "Reservado": "Reservat", "Esta propiedad ya no está disponible": "Aquesta propietat ja no està disponible", "Se ha vendido recientemente. Echa un vistazo a las propiedades similares más abajo, o contáctanos para encontrar algo parecido.": "S'ha venut recentment. Fes un cop d'ull a les propietats similars més avall, o contacta'ns per trobar alguna cosa semblant.", "Población": "Població", "Todas las poblaciones": "Totes les poblacions", "Fundadora": "Fundadora", "Cofundadora de Ocean Immo": "Cofundadora d'Ocean Immo", "Fundador": "Fundador", "Cofundador de Ocean Immo": "Cofundador d'Ocean Immo", "Agente Inmobiliario": "Agent immobiliari", "Buscar por referencia": "Cercar per referència", "No hemos encontrado ninguna propiedad con esa referencia.": "No hem trobat cap propietat amb aquesta referència.", "PH::Ej. RP0022": "Ex. RP0022", "¡Gracias! Solicitud enviada.": "Gràcies! Sol·licitud enviada.", "Te contactaremos en menos de 24h con la valoración de tu propiedad.": "Et contactarem en menys de 24h amb la valoració de la teva propietat.", "¡Gracias! Mensaje enviado.": "Gràcies! Missatge enviat.", "Te responderemos lo antes posible, en tu idioma.": "Et respondrem tan aviat com puguem, en el teu idioma.", "No se pudo enviar. Prueba de nuevo o escríbenos por WhatsApp.": "No s'ha pogut enviar. Torna-ho a provar o escriu-nos per WhatsApp.", "Nos pondremos en contacto contigo lo antes posible.": "Ens posarem en contacte amb tu com més aviat millor.", "Amarre": "Amarratge", "Otros": "Altres", "Ático": "Àtic", "Dúplex": "Dúplex", "Garaje / Parking": "Garatge / Pàrquing", "Compra tu casa en la Costa Brava": "Compra la teva casa a la Costa Brava", "Te acompañamos en todo el proceso de compra de tu vivienda en Roses y alrededores, con acompañamiento completo de principio a fin.": "T'acompanyem en tot el procés de compra del teu habitatge a Roses i rodalies, amb acompanyament complet de principi a fi.", "Encuentra lo que buscas en la Costa Brava": "Troba el que busques a la Costa Brava", "Viviendas listas para entrar a vivir, o terrenos para construir el proyecto que imaginas. Te acompañamos en todo el proceso.": "Habitatges llestos per entrar-hi a viure, o terrenys per construir el projecte que imagines. T'acompanyem en tot el procés.", "Terrenos y parcelas": "Terrenys i parcel·les", "Ver terrenos": "Veure terrenys", "Solares urbanos y fincas rústicas en Roses y alrededores. Cada terreno tiene su propia normativa: te asesoramos sobre las posibilidades reales de cada parcela.": "Solars urbans i finques rústiques a Roses i rodalies. Cada terreny té la seva pròpia normativa: t'assessorem sobre les possibilitats reals de cada parcel·la.", "Terrenos en la Costa Brava": "Terrenys a la Costa Brava", "Certificado energético en Roses y la Costa Brava": "Certificat energètic a Roses i la Costa Brava", "Gestionamos por ti el certificado de eficiencia energética, obligatorio para vender o alquilar cualquier vivienda en España.": "Gestionem per tu el certificat d'eficiència energètica, obligatori per vendre o llogar qualsevol habitatge a Espanya.", "¿Qué es el certificado energético?": "Què és el certificat energètic?", "Es un informe oficial que evalúa el consumo de energía de tu inmueble y le asigna una calificación (de la A a la G). Es obligatorio desde 2013 y debe estar disponible antes de anunciar la vivienda o de firmar un contrato de compraventa o alquiler.": "És un informe oficial que avalua el consum d'energia del teu immoble i li assigna una qualificació (de l'A a la G). És obligatori des de 2013 i ha d'estar disponible abans d'anunciar l'habitatge o de signar un contracte de compravenda o lloguer.", "¿Por qué necesitas este certificado?": "Per què necessites aquest certificat?", "Es obligatorio": "És obligatori", "para vender o alquilar cualquier propiedad": "per vendre o llogar qualsevol propietat", "Evita sanciones": "Evita sancions", "y garantiza que tu vivienda cumple con la normativa vigente": "i garanteix que el teu habitatge compleix la normativa vigent", "Transparencia:": "Transparència:", "informa al comprador o inquilino sobre el consumo energético del inmueble": "informa el comprador o llogater sobre el consum energètic de l'immoble", "¿Necesitas el certificado energético de tu vivienda?": "Necessites el certificat energètic del teu habitatge?", "Te lo gestionamos de principio a fin, sin que tengas que hacer nada más que abrirle la puerta al técnico.": "T'ho gestionem de principi a fi, sense que hagis de fer res més que obrir-li la porta al tècnic.", "Solicitar certificado": "Sol·licitar certificat", "Gestión del NIE en Roses y la Costa Brava": "Gestió del NIE a Roses i la Costa Brava", "Te acompañamos en todo el trámite del Número de Identidad de Extranjero, el primer paso imprescindible para comprar, trabajar o instalarte en España.": "T'acompanyem en tot el tràmit del Número d'Identitat d'Estranger, el primer pas imprescindible per comprar, treballar o instal·lar-te a Espanya.", "¿Qué es el NIE?": "Què és el NIE?", "El NIE (Número de Identidad de Extranjero) es el identificador fiscal que necesita cualquier persona extranjera para realizar operaciones legales en España: comprar una vivienda, abrir una cuenta bancaria, firmar ante notario o pagar impuestos. Es obligatorio, no un trámite opcional.": "El NIE (Número d'Identitat d'Estranger) és l'identificador fiscal que necessita qualsevol persona estrangera per fer operacions legals a Espanya: comprar un habitatge, obrir un compte bancari, signar davant notari o pagar impostos. És obligatori, no un tràmit opcional.", "Cómo te ayudamos en Ocean Immo": "Com t'ajudem a Ocean Immo", "Te acompañamos en todo el proceso, de principio a fin, sin dejarte solo en ningún paso:": "T'acompanyem en tot el procés, de principi a fi, sense deixar-te sol en cap pas:", "Te decimos exactamente qué vía te conviene según tu situación (consulado en tu país, o representante autorizado en España)": "Et diem exactament quina via et convé segons la teva situació (consolat al teu país, o representant autoritzat a Espanya)", "Preparamos contigo toda la documentación y el formulario oficial": "Preparem amb tu tota la documentació i el formulari oficial", "Si lo necesitas, gestionamos el trámite mediante representante autorizado, sin que tengas que desplazarte": "Si ho necessites, gestionem el tràmit mitjançant representant autoritzat, sense que hagis de desplaçar-te", "En definitiva: te acompañamos en absolutamente todo el proceso, para que no tengas que preocuparte por nada.": "En definitiva: t'acompanyem en absolutament tot el procés, perquè no t'hagis de preocupar de res.", "Plazos habituales": "Terminis habituals", "El plazo puede variar según la comisaría o consulado, pero en Roses y la comarca del Alt Empordà suele resolverse en unas semanas. Te recomendamos iniciarlo en cuanto decidas seguir adelante con la compra, para que no te frene en ningún momento del proceso.": "El termini pot variar segons la comissaria o consolat, però a Roses i la comarca de l'Alt Empordà sol resoldre's en unes setmanes. Et recomanem iniciar-lo tan bon punt decideixis seguir endavant amb la compra, perquè no et frenin en cap moment del procés.", "¿Necesitas tramitar tu NIE?": "Necessites tramitar el teu NIE?", "Te acompañamos en cada paso, en tu idioma, para que sea rápido y sin complicaciones.": "T'acompanyem en cada pas, en el teu idioma, perquè sigui ràpid i sense complicacions.", "Cédula de habitabilidad en Roses y la Costa Brava": "Cèdula d'habitabilitat a Roses i la Costa Brava", "¿Qué es la cédula de habitabilidad?": "Què és la cèdula d'habitabilitat?", "Es un documento oficial que acredita que una vivienda cumple los requisitos mínimos de habitabilidad: superficie útil, ventilación, instalaciones básicas, seguridad y salubridad. Es obligatoria para vender, alquilar o dar de alta los suministros de luz, agua y gas.": "És un document oficial que acredita que un habitatge compleix els requisits mínims d'habitabilitat: superfície útil, ventilació, instal·lacions bàsiques, seguretat i salubritat. És obligatòria per vendre, llogar o donar d'alta els subministraments de llum, aigua i gas.", "¿Por qué es importante?": "Per què és important?", "Obligatoria por ley": "Obligatòria per llei", "para vender o transmitir una vivienda": "per vendre o transmetre un habitatge", "y problemas legales durante la venta o alquiler": "i problemes legals durant la venda o el lloguer", "Facilita los trámites": "Facilita els tràmits", "con las compañías de luz, agua y gas": "amb les companyies de llum, aigua i gas", "¿Necesitas la cédula de tu vivienda?": "Necessites la cèdula del teu habitatge?", "Te decimos si sigue vigente y, si no, nos encargamos de tramitarla de nuevo.": "Et diem si segueix vigent i, si no, ens encarreguem de tramitar-la de nou.", "Valoración gratuita de tu vivienda en Roses y la Costa Brava": "Valoració gratuïta del teu habitatge a Roses i la Costa Brava", "¿Por qué una valoración gratuita?": "Per què una valoració gratuïta?", "Antes de vender, es normal tener dudas sobre el precio real de tu vivienda. Una valoración ajustada al mercado local evita dos errores habituales: pedir de más (la propiedad se queda meses sin moverse) o pedir de menos (dejar dinero sobre la mesa).": "Abans de vendre, és normal tenir dubtes sobre el preu real del teu habitatge. Una valoració ajustada al mercat local evita dos errors habituals: demanar de més (la propietat es queda mesos sense moure's) o demanar de menys (deixar diners sobre la taula).", "Qué tenemos en cuenta": "Què tenim en compte", "Ventas reales recientes de propiedades comparables en tu zona (no solo precios de anuncio)": "Vendes reals recents de propietats comparables a la teva zona (no només preus d'anunci)", "Estado de conservación, orientación, vistas y características propias de la vivienda": "Estat de conservació, orientació, vistes i característiques pròpies de l'habitatge", "Demanda actual en tu barrio o población concreta": "Demanda actual al teu barri o població concreta", "Y muchos más factores — cada vivienda es distinta, así que afinamos la valoración con todo lo que hace única a la tuya.": "I molts més factors — cada habitatge és diferent, així que afinem la valoració amb tot allò que fa única la teva.", "Cómo funciona": "Com funciona", "Nos escribes con la dirección de tu propiedad, si puede ser con algunos datos básicos (m², habitaciones, estado). En menos de 24h te contactamos para concretar una visita o, si lo prefieres, te damos una primera estimación por teléfono o WhatsApp. Sin compromiso de venta por tu parte en ningún momento.": "Ens escrius amb l'adreça de la teva propietat, si pot ser amb algunes dades bàsiques (m², habitacions, estat). En menys de 24h et contactem per concretar una visita o, si ho prefereixes, et donem una primera estimació per telèfon o WhatsApp. Sense cap compromís de venda per la teva part en cap moment.", "¿Quieres saber cuánto vale tu propiedad?": "Vols saber quant val la teva propietat?", "Pide tu valoración gratuita, sin ningún compromiso.": "Demana la teva valoració gratuïta, sense cap compromís.", "Seguros en Roses y la Costa Brava": "Assegurances a Roses i la Costa Brava", "Te ayudamos a contratar cualquier tipo de seguro para tu propiedad y tu día a día, con las mejores condiciones del mercado.": "T'ajudem a contractar qualsevol tipus d'assegurança per a la teva propietat i el teu dia a dia, amb les millors condicions del mercat.", "Todo tipo de seguros, en un mismo sitio": "Tot tipus d'assegurances, en un mateix lloc", "Da igual lo que necesites asegurar — te lo gestionamos con la mejor compañía para tu caso.": "Tant se val què necessitis assegurar — t'ho gestionem amb la millor companyia per al teu cas.", "Hogar": "Llar", "Vida": "Vida", "Coche": "Cotxe", "Moto": "Moto", "Salud": "Salut", "Decesos": "Decessos", "Viaje": "Viatge", "Embarcaciones": "Embarcacions", "Dental": "Dental", "Mascotas": "Mascotes", "Responsabilidad civil": "Responsabilitat civil", "Ahorro e inversión": "Estalvi i inversió", "No solo seguros de hogar": "No només assegurances de llar", "Aunque lo más habitual es que nos preguntes por el seguro de tu vivienda, en Ocean Immo te ayudamos a contratar cualquier tipo de seguro, no solo el del hogar:": "Encara que el més habitual és que ens preguntis per l'assegurança del teu habitatge, a Ocean Immo t'ajudem a contractar qualsevol tipus d'assegurança, no només la de la llar:", "Hogar (vivienda habitual, segunda residencia o alquiler)": "Llar (habitatge habitual, segona residència o lloguer)", "Comunidad de propietarios": "Comunitat de propietaris", "Coche y moto": "Cotxe i moto", "Y muchos más — si necesitas asegurar algo que no ves en la lista, pregúntanos igualmente.": "I molts més — si necessites assegurar alguna cosa que no veus a la llista, pregunta'ns igualment.", "Te ponemos en contacto con corredurías de seguros de confianza que trabajan habitualmente con propietarios de la zona, para cualquier tipo de póliza que necesites, y comparas condiciones reales sin tener que buscar tú mismo entre decenas de opciones.": "Et posem en contacte amb corredories d'assegurances de confiança que treballen habitualment amb propietaris de la zona, per a qualsevol tipus de pòlissa que necessitis, i compares condicions reals sense haver de buscar tu mateix entre desenes d'opcions.", "¿Quieres asegurar tu vivienda en Roses?": "Vols assegurar el teu habitatge a Roses?", "Te ayudamos a comparar y contratar el seguro que mejor encaja contigo, con un estudio totalmente gratuito y sin compromiso.": "T'ajudem a comparar i contractar l'assegurança que millor encaixa amb tu, amb un estudi totalment gratuït i sense compromís.", "Hipotecas en Roses y la Costa Brava": "Hipoteques a Roses i la Costa Brava", "Comparamos con toda la banca para ti": "Comparem amb tota la banca per a tu", "Trabajamos con brokers que negocian tu hipoteca con las principales entidades del mercado español.": "Treballem amb brokers que negocien la teva hipoteca amb les principals entitats del mercat espanyol.", "¿Por qué buscar tu hipoteca con nosotros?": "Per què buscar la teva hipoteca amb nosaltres?", "Ir banco por banco tú solo tiene un coste real: cada entidad te da sus propias condiciones, y sin comparar de verdad es fácil quedarte con la primera oferta sin saber si es la mejor que podrías conseguir. Trabajando con nosotros:": "Anar banc per banc tu sol té un cost real: cada entitat et dona les seves pròpies condicions, i sense comparar de veritat és fàcil quedar-te amb la primera oferta sense saber si és la millor que podries aconseguir. Treballant amb nosaltres:", "Comparamos varias entidades a la vez, no solo una": "Comparem diverses entitats alhora, no només una", "Negociamos en tu nombre con brokers que tratan con estos bancos habitualmente": "Negociem en el teu nom amb brokers que tracten amb aquests bancs habitualment", "Te ahorramos tiempo y visitas innecesarias a sucursales": "T'estalviem temps i visites innecessàries a sucursals", "Asesoramiento sin coste — decides tú, con toda la información encima de la mesa": "Assessorament sense cost — decideixes tu, amb tota la informació sobre la taula", "Hipoteca joven: te ayudamos a llegar al 100%": "Hipoteca jove: t'ajudem a arribar al 100%", "Si eres joven y compras tu primera vivienda habitual, existen ayudas públicas (en Cataluña y a nivel estatal) que, bien combinadas, pueden permitirte acceder a una hipoteca al 100% sin tener que aportar la entrada de tu bolsillo. El problema es que no son automáticas: hay requisitos de edad, ingresos, precio de la vivienda y documentación que hay que cumplir y tramitar bien para que la operación no se caiga por el camino. Ahí es donde entramos nosotros:": "Si ets jove i compres el teu primer habitatge habitual, existeixen ajudes públiques (a Catalunya i a nivell estatal) que, ben combinades, poden permetre't accedir a una hipoteca al 100% sense haver d'aportar l'entrada de la teva butxaca. El problema és que no són automàtiques: hi ha requisits d'edat, ingressos, preu de l'habitatge i documentació que cal complir i tramitar bé perquè l'operació no caigui pel camí. Aquí és on entrem nosaltres:", "Te decimos si tu perfil encaja con estas ayudas antes de que pierdas tiempo": "Et diem si el teu perfil encaixa amb aquestes ajudes abans que perdis temps", "Te acompañamos en toda la tramitación, junto con el resto de gestiones": "T'acompanyem en tota la tramitació, juntament amb la resta de gestions", "Coordinamos con el banco y con la administración para que todas las piezas encajen a tiempo": "Coordinem amb el banc i amb l'administració perquè totes les peces encaixin a temps", "Tipo fijo, variable o mixto": "Tipus fix, variable o mixt", "No hay una opción mejor para todo el mundo — depende de tu situación y de lo que busques:": "No hi ha una opció millor per a tothom — depèn de la teva situació i del que busquis:", "Fijo:": "Fix:", "la cuota no cambia en toda la vida del préstamo, pase lo que pase con los tipos de interés": "la quota no canvia en tota la vida del préstec, passi el que passi amb els tipus d'interès", "Variable:": "Variable:", "la cuota se revisa periódicamente según el euríbor, puede subir o bajar": "la quota es revisa periòdicament segons l'euríbor, pot pujar o baixar", "Mixto:": "Mixt:", "un primer tramo a tipo fijo y, después, el resto a variable": "un primer tram a tipus fix i, després, la resta a variable", "Te explicamos las ventajas de cada una para tu caso concreto, sin que tengas que decidir a ciegas.": "T'expliquem els avantatges de cadascuna per al teu cas concret, sense que hagis de decidir a cegues.", "¿Necesitas financiación para tu compra?": "Necessites finançament per a la teva compra?", "Te ayudamos a encontrar la hipoteca que mejor encaja con tu situación.": "T'ajudem a trobar la hipoteca que millor encaixa amb la teva situació.", "Simulador de hipoteca": "Simulador d'hipoteca", "Calcula una estimación orientativa de la cuota mensual para esta propiedad.": "Calcula una estimació orientativa de la quota mensual per a aquesta propietat.", "Precio de la vivienda": "Preu de l'habitatge", "Entrada": "Entrada", "Interés anual (%)": "Interès anual (%)", "Plazo (años)": "Termini (anys)", "Cuota mensual estimada": "Quota mensual estimada", "Importe a financiar": "Import a finançar", "Entrada necesaria": "Entrada necessària", "Total a pagar (intereses incl.)": "Total a pagar (interessos inclosos)", "Estimación orientativa sin validez contractual. La cuota real depende del banco, tu perfil financiero y las condiciones del momento.": "Estimació orientativa sense validesa contractual. La quota real depèn del banc, el teu perfil financer i les condicions del moment.", "Habla con nuestro asesor hipotecario": "Parla amb el nostre assessor hipotecari", "Introducción de datos": "Introducció de dades", "Resultado": "Resultat", "Importe del inmueble": "Import de l'immoble", "Importe de entrada": "Import d'entrada", "(si procede)": "(si escau)", "Valor de su vivienda a cambio": "Valor del seu habitatge a canvi", "Interés anual": "Interès anual", "Plazo de amortización": "Termini d'amortització", "Cuota mensual": "Quota mensual", "Número de recibos": "Nombre de rebuts", "Total a pagar": "Total a pagar", "Calcular": "Calcular", "10 años": "10 anys", "15 años": "15 anys", "20 años": "20 anys", "25 años": "25 anys", "30 años": "30 anys", "35 años": "35 anys", "40 años": "40 anys", "1 año": "1 any", "2 años": "2 anys", "3 años": "3 anys", "4 años": "4 anys", "5 años": "5 anys", "6 años": "6 anys", "7 años": "7 anys", "8 años": "8 anys", "9 años": "9 anys", "11 años": "11 anys", "12 años": "12 anys", "13 años": "13 anys", "14 años": "14 anys", "16 años": "16 anys", "17 años": "17 anys", "18 años": "18 anys", "19 años": "19 anys", "21 años": "21 anys", "22 años": "22 anys", "23 años": "23 anys", "24 años": "24 anys", "26 años": "26 anys", "27 años": "27 anys", "28 años": "28 anys", "29 años": "29 anys", "31 años": "31 anys", "32 años": "32 anys", "33 años": "33 anys", "34 años": "34 anys", "36 años": "36 anys", "37 años": "37 anys", "38 años": "38 anys", "39 años": "39 anys", "41 años": "41 anys", "42 años": "42 anys", "43 años": "43 anys", "44 años": "44 anys", "45 años": "45 anys", "46 años": "46 anys", "47 años": "47 anys", "48 años": "48 anys", "49 años": "49 anys", "50 años": "50 anys", "* Campo opcional": "* Camp opcional", "Compartir": "Compartir", "Enlace copiado": "Enllaç copiat", "Compraventa en Roses con trato cercano y atención en cuatro idiomas. Conocemos cada rincón porque llevamos aquí toda la vida.": "Compravenda a Roses amb tracte proper i atenció en quatre idiomes. Coneixem cada racó perquè hi portem tota la vida.", "✓ ¡Gracias! Ya estás suscrito/a.": "✓ Gràcies! Ja estàs subscrit/a.", "Avisos legales": "Avisos legals", "Según lo dispuesto en el artículo 9 de la Ley 34/2002 de 11 de Julio de Servicios de la Sociedad de la Información y Comercio Electrónico, se hace constar que el presente sitio web es propiedad de Ocean Immo y con domicilio social en Carrer de Bernat Desclot, 17, 17480 Roses (Girona).": "Segons el que disposa l'article 9 de la Llei 34/2002, d'11 de juliol, de Serveis de la Societat de la Informació i Comerç Electrònic, es fa constar que aquest lloc web és propietat d'Ocean Immo, amb domicili social al Carrer de Bernat Desclot, 17, 17480 Roses (Girona).", "1. Protección de datos": "1. Protecció de dades", "En el marco del cumplimiento de la legislación vigente, recogida en el Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo de 27 de abril de 2016, relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales y a la libre circulación de estos datos y por el que se deroga la Directiva 95/46/CE, en adelante conocido como Reglamento general de protección de datos o RGPD; Ocean Immo informa a los usuarios de que los datos introducidos en los formularios de contacto, y de contratar se almacenarán en tratamientos propiedad de Ocean Immo. Asimismo Ocean Immo se compromete a cumplir con lo dispuesto por la normativa sobre protección de datos anteriormente mencionada, así como a hacer cumplir las medidas de seguridad técnicas y organizativas implantadas al personal a su servicio que trate datos de carácter personal, evitando de esta forma la pérdida, alteración y acceso no autorizado a los mismos. Dicho personal se halla sujeto al deber de secreto y confidencialidad respecto a los datos que trata en los mismos términos que Ocean Immo.": "En el marc del compliment de la legislació vigent, recollida en el Reglament (UE) 2016/679 del Parlament Europeu i del Consell, de 27 d'abril de 2016, relatiu a la protecció de les persones físiques pel que fa al tractament de dades personals i a la lliure circulació d'aquestes dades i pel qual es deroga la Directiva 95/46/CE, d'ara endavant Reglament general de protecció de dades o RGPD, Ocean Immo informa els usuaris que les dades introduïdes als formularis de contacte i de contractació s'emmagatzemaran en tractaments propietat d'Ocean Immo. Així mateix, Ocean Immo es compromet a complir el que disposa la normativa de protecció de dades esmentada, així com a fer complir les mesures de seguretat tècniques i organitzatives implantades al personal al seu servei que tracti dades de caràcter personal, evitant així la pèrdua, l'alteració i l'accés no autoritzat a aquestes dades. Aquest personal està subjecte al deure de secret i confidencialitat respecte a les dades que tracta, en els mateixos termes que Ocean Immo.", "2. Derecho de acceso, rectificación, supresión u olvido, limitación, oposición, portabilidad y a retirar el consentimiento prestado": "2. Dret d'accés, rectificació, supressió o oblit, limitació, oposició, portabilitat i a retirar el consentiment prestat", "El titular de los datos tiene el derecho de acceso, rectificación, supresión u olvido, limitación, oposición, portabilidad y a retirar el consentimiento prestado con respecto a los datos personales ofrecidos. Para ejercitar estos derechos, los titulares de los datos pueden dirigir una petición escrita por correo postal a la dirección postal Carrer de Bernat Desclot, 17, 17480 Roses (Girona), al email de contacto oceanimmocosta@gmail.com, o bien pueden contactar a través del teléfono +34 632 25 14 70.": "El titular de les dades té dret d'accés, rectificació, supressió o oblit, limitació, oposició, portabilitat i a retirar el consentiment prestat respecte a les dades personals facilitades. Per exercir aquests drets, els titulars de les dades poden adreçar una petició escrita per correu postal a l'adreça Carrer de Bernat Desclot, 17, 17480 Roses (Girona), al correu electrònic de contacte oceanimmocosta@gmail.com, o bé contactar pel telèfon +34 632 25 14 70.", "3. Divulgación de la información a terceras partes": "3. Divulgació de la informació a tercers", "Ocean Immo se compromete a no vender o transferir la información personal recabada en sus sitios web a otras entidades para su utilización sin su aprobación expresa y ofreciéndole la oportunidad de ejercer sus derechos mencionados anteriormente.": "Ocean Immo es compromet a no vendre ni transferir la informació personal recollida als seus llocs web a altres entitats perquè la utilitzin sense la vostra aprovació expressa i oferint-vos l'oportunitat d'exercir els drets esmentats anteriorment.", "4. Enlaces externos": "4. Enllaços externs", "Si el usuario opta a abandonar este sitio web a través de enlaces a páginas web no pertenecientes a nuestra empresa, Ocean Immo no se hará responsable de las políticas de privacidad de dichos sitios web ni de las cookies que estos puedan almacenar en el ordenador del usuario.": "Si l'usuari decideix abandonar aquest lloc web a través d'enllaços a pàgines web que no pertanyen a la nostra empresa, Ocean Immo no es fa responsable de les polítiques de privadesa d'aquests llocs web ni de les cookies que puguin emmagatzemar a l'ordinador de l'usuari.", "5. Cuestiones legales": "5. Qüestions legals", "Este es un sitio web que está sujeto a la Ley española. Ocean Immo podrá disponer de la información personal proporcionada por el usuario sin su consentimiento cuando le sea exigido legalmente, o bien actuando de buena fe siempre y cuando dicha acción sea necesaria para investigar o proteger a los invitados, visitantes o asociados de Ocean Immo o a bienes de su propiedad (incluyendo este sitio web).": "Aquest és un lloc web subjecte a la llei espanyola. Ocean Immo podrà disposar de la informació personal facilitada per l'usuari sense el seu consentiment quan li sigui exigit legalment, o bé actuant de bona fe sempre que aquesta acció sigui necessària per investigar o protegir els convidats, visitants o associats d'Ocean Immo o béns de la seva propietat (inclòs aquest lloc web).", "6. Cambios en la Política de Privacidad de este sitio web": "6. Canvis en la Política de Privadesa d'aquest lloc web", "Ocean Immo podrá incluir cambios en la Política de Privacidad de este sitio web. Todos los cambios serán puestos a su disposición en esta web, para mantener informado al usuario.": "Ocean Immo podrà introduir canvis en la Política de Privadesa d'aquest lloc web. Tots els canvis es posaran a la vostra disposició en aquesta web, per mantenir informat l'usuari.", "Política de Cookies": "Política de cookies", "En cumplimiento del artículo 22.2 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), Ocean Immo informa a los usuarios de este sitio web sobre el uso de cookies que se realiza en él.": "En compliment de l'article 22.2 de la Llei 34/2002, d'11 de juliol, de Serveis de la Societat de la Informació i de Comerç Electrònic (LSSI-CE), Ocean Immo informa els usuaris d'aquest lloc web sobre l'ús de cookies que s'hi fa.", "1. ¿Qué son las cookies?": "1. Què són les cookies?", "Las cookies son pequeños archivos de texto que los sitios web almacenan en el dispositivo del usuario al navegar por ellos. Permiten, entre otras cosas, recordar preferencias, reconocer al visitante en sucesivas visitas y elaborar estadísticas de uso del sitio. Las cookies se asocian únicamente a un usuario anónimo y su dispositivo, y no proporcionan por sí mismas datos que permitan identificarle personalmente.": "Les cookies són petits fitxers de text que els llocs web emmagatzemen al dispositiu de l'usuari quan hi naveguen. Permeten, entre altres coses, recordar preferències, reconèixer el visitant en visites successives i elaborar estadístiques d'ús del lloc. Les cookies s'associen únicament a un usuari anònim i al seu dispositiu, i no proporcionen per si soles dades que permetin identificar-lo personalment.", "2. Cookies utilizadas en esta web": "2. Cookies utilitzades en aquesta web", "Esta web utiliza principalmente cookies técnicas necesarias para su funcionamiento correcto. Además, algunas páginas incluyen mapas de Google Maps para mostrar la ubicación de las propiedades y de nuestra oficina; al cargarse, Google puede instalar sus propias cookies conforme a su política de privacidad, ajena a Ocean Immo.": "Aquesta web utilitza principalment cookies tècniques necessàries per al seu bon funcionament. A més, algunes pàgines inclouen mapes de Google Maps per mostrar la ubicació de les propietats i de la nostra oficina; en carregar-se, Google pot instal·lar les seves pròpies cookies d'acord amb la seva política de privadesa, aliena a Ocean Immo.", "Actualmente esta web no utiliza cookies propias de análisis, publicidad, remarketing, ni comparte datos con redes sociales.": "Actualment aquesta web no utilitza cookies pròpies d'anàlisi, publicitat o remàrqueting, ni comparteix dades amb xarxes socials.", "3. Tipología y finalidad de las cookies": "3. Tipologia i finalitat de les cookies", "Según su permanencia, las cookies pueden ser de": "Segons la seva permanència, les cookies poden ser de", "sesión": "sessió", "(se eliminan al cerrar el navegador) o": "(s'eliminen en tancar el navegador) o", "persistentes": "persistents", "(permanecen durante un tiempo determinado o hasta que se borran manualmente). En esta web se utilizan:": "(romanen durant un temps determinat o fins que s'esborren manualment). En aquesta web s'utilitzen:", "Cookies técnicas:": "Cookies tècniques:", "necesarias para el funcionamiento básico de la web, como cargar correctamente los mapas de ubicación.": "necessàries per al funcionament bàsic de la web, com carregar correctament els mapes d'ubicació.", "4. Cómo deshabilitar las cookies en los principales navegadores": "4. Com desactivar les cookies als principals navegadors", "El usuario puede permitir, bloquear o eliminar en cualquier momento las cookies instaladas en su equipo mediante la configuración del navegador:": "L'usuari pot permetre, bloquejar o eliminar en qualsevol moment les cookies instal·lades al seu equip mitjançant la configuració del navegador:", "Configuración → Privacidad y seguridad → Cookies y otros datos de sitios.": "Configuració → Privadesa i seguretat → Cookies i altres dades de llocs.", "Opciones → Privacidad y seguridad → Cookies y datos del sitio.": "Opcions → Privadesa i seguretat → Cookies i dades del lloc.", "Preferencias → Privacidad.": "Preferències → Privadesa.", "Configuración → Cookies y permisos del sitio.": "Configuració → Cookies i permisos del lloc.", "5. Qué ocurre si se deshabilitan las cookies": "5. Què passa si es desactiven les cookies", "Deshabilitar las cookies no impide el acceso a los contenidos de esta web, aunque puede afectar a la correcta visualización de los mapas de ubicación de las propiedades.": "Desactivar les cookies no impedeix l'accés als continguts d'aquesta web, tot i que pot afectar la correcta visualització dels mapes d'ubicació de les propietats.", "6. Cambios en la Política de Cookies": "6. Canvis en la Política de Cookies", "Ocean Immo podrá modificar esta Política de Cookies en función de exigencias legislativas o con el fin de adaptarla a las instrucciones dictadas por la Agencia Española de Protección de Datos. Cualquier cambio será publicado en esta misma página.": "Ocean Immo podrà modificar aquesta Política de Cookies en funció d'exigències legislatives o per adaptar-la a les instruccions dictades per l'Agència Espanyola de Protecció de Dades. Qualsevol canvi es publicarà en aquesta mateixa pàgina.", "Política de Privacidad": "Política de privadesa", "En Ocean Immo nos tomamos en serio la privacidad de nuestros usuarios y clientes. Esta política explica qué datos personales recogemos a través de esta web, con qué finalidad, y qué derechos tienes al respecto, en cumplimiento del Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos y Garantía de los Derechos Digitales (LOPDGDD).": "A Ocean Immo ens prenem seriosament la privadesa dels nostres usuaris i clients. Aquesta política explica quines dades personals recollim a través d'aquesta web, amb quina finalitat, i quins drets tens al respecte, en compliment del Reglament (UE) 2016/679 (RGPD) i de la Llei orgànica 3/2018 de protecció de dades personals i garantia dels drets digitals (LOPDGDD).", "1. Responsable del tratamiento": "1. Responsable del tractament", "Teléfono: +34 632 25 14 70": "Telèfon: +34 632 25 14 70", "2. Qué datos recogemos y con qué finalidad": "2. Quines dades recollim i amb quina finalitat", "Esta web recoge datos personales únicamente a través de los formularios que el usuario rellena voluntariamente:": "Aquesta web recull dades personals únicament a través dels formularis que l'usuari omple voluntàriament:", "Formulario de contacto": "Formulari de contacte", "(nombre, email y/o teléfono, mensaje): para responder a tu consulta.": "(nom, correu electrònic i/o telèfon, missatge): per respondre a la teva consulta.", "Formulario de valoración": "Formulari de valoració", "(dirección de la propiedad, tipo de vivienda, email o teléfono): para elaborar y enviarte una valoración gratuita de tu propiedad.": "(adreça de la propietat, tipus d'habitatge, correu electrònic o telèfon): per elaborar i enviar-te una valoració gratuïta de la teva propietat.", "Formulario de interés en una propiedad": "Formulari d'interès en una propietat", "(nombre, email y/o teléfono, mensaje y, si lo solicitas, fecha y hora preferida): para gestionar tu consulta sobre esa propiedad y, en su caso, coordinar una visita.": "(nom, correu electrònic i/o telèfon, missatge i, si ho sol·icites, data i hora preferides): per gestionar la teva consulta sobre aquesta propietat i, si escau, coordinar una visita.", "Suscripción al boletín": "Subscripció al butlletí", "(email): para enviarte información sobre nuevas propiedades disponibles.": "(correu electrònic): per enviar-te informació sobre noves propietats disponibles.", "No recogemos datos personales a través de cookies propias, ni realizamos perfilado ni toma de decisiones automatizada.": "No recollim dades personals a través de cookies pròpies, ni fem perfilat ni presa de decisions automatitzada.", "3. Legitimación": "3. Legitimació", "La base legal para el tratamiento de tus datos es el": "La base legal per al tractament de les teves dades és el", "consentimiento": "consentiment", "que nos proporcionas voluntariamente al rellenar y enviar cualquiera de los formularios de esta web.": "que ens proporciones voluntàriament en omplir i enviar qualsevol dels formularis d'aquesta web.", "4. Destinatarios y encargados del tratamiento": "4. Destinataris i encarregats del tractament", "Los formularios de esta web se gestionan a través de": "Els formularis d'aquesta web es gestionen a través de", ", un servicio externo que actúa como encargado del tratamiento para hacernos llegar los mensajes por email, sin utilizar los datos para ningún otro fin. Ocean Immo no vende ni cede tus datos personales a terceros para uso comercial.": ", un servei extern que actua com a encarregat del tractament per fer-nos arribar els missatges per correu electrònic, sense utilitzar les dades per a cap altra finalitat. Ocean Immo no ven ni cedeix les teves dades personals a tercers per a ús comercial.", "5. Conservación de los datos": "5. Conservació de les dades", "Tus datos se conservarán durante el tiempo necesario para atender tu consulta o gestión, y posteriormente durante los plazos legalmente exigibles, salvo que solicites su supresión con anterioridad.": "Les teves dades es conservaran durant el temps necessari per atendre la teva consulta o gestió, i posteriorment durant els terminis legalment exigibles, tret que sol·licitis la seva supressió amb anterioritat.", "6. Derechos del usuario": "6. Drets de l'usuari", "Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión, limitación, oposición y portabilidad, así como retirar el consentimiento prestado, escribiendo a": "Pots exercir en qualsevol moment els teus drets d'accés, rectificació, supressió, limitació, oposició i portabilitat, així com retirar el consentiment prestat, escrivint a", ", por correo postal a la dirección indicada arriba, o llamando al": ", per correu postal a l'adreça indicada a dalt, o trucant al", ". Asimismo, tienes derecho a presentar una reclamación ante la": ". Així mateix, tens dret a presentar una reclamació davant de l'", "Agencia Española de Protección de Datos (AEPD)": "Agència Espanyola de Protecció de Dades (AEPD)", "si consideras que no hemos atendido correctamente tu solicitud.": "si consideres que no hem atès correctament la teva sol·licitud.", "7. Medidas de seguridad": "7. Mesures de seguretat", "Ocean Immo aplica las medidas técnicas y organizativas necesarias para garantizar la seguridad de los datos personales y evitar su alteración, pérdida, tratamiento o acceso no autorizado.": "Ocean Immo aplica les mesures tècniques i organitzatives necessàries per garantir la seguretat de les dades personals i evitar-ne l'alteració, la pèrdua, el tractament o l'accés no autoritzat.", "8. Cambios en esta política": "8. Canvis en aquesta política", "Ocean Immo podrá actualizar esta Política de Privacidad para adaptarla a novedades legislativas o cambios en el funcionamiento de la web. Cualquier modificación será publicada en esta misma página.": "Ocean Immo podrà actualitzar aquesta Política de Privadesa per adaptar-la a novetats legislatives o canvis en el funcionament de la web. Qualsevol modificació es publicarà en aquesta mateixa pàgina."}, "fr": {"Comprar": "Acheter", "Alquilar": "Louer", "Vender tu casa": "Vendre votre maison", "Nosotros": "À propos", "Contacto": "Contact", "Llamar · 632 25 14 70": "Appeler · 632 25 14 70", "La nueva generación de agencias inmobiliarias": "La nouvelle génération d'agences immobilières", "Tu hogar junto al": "Votre maison au bord de la", "mar": "mer", "en la Costa Brava": "sur la Costa Brava", "Compraventa y alquiler en Roses con trato cercano y atención en cuatro idiomas. Conocemos cada rincón porque llevamos aquí toda la vida.": "Achat, vente et location à Roses avec un accompagnement de proximité et un service en quatre langues. Nous connaissons chaque recoin car nous vivons ici depuis toujours.", "Ver propiedades en venta": "Voir les biens à vendre", "Ver alquileres": "Voir les locations", "Encuentra tu propiedad": "Trouvez votre bien", "Busca entre nuestras viviendas en venta y alquiler en Roses y alrededores.": "Cherchez parmi nos biens à vendre et à louer à Roses et ses environs.", "Tipo": "Type", "Cualquiera": "Tous", "Piso": "Appartement", "Casa": "Maison", "Estudio": "Studio", "Terreno": "Terrain", "Local": "Local", "Habitaciones": "Chambres", "Precio máximo": "Prix maximum", "Sin límite": "Sans limite", "Hasta 150.000 €": "Jusqu'à 150 000 €", "Hasta 250.000 €": "Jusqu'à 250 000 €", "Hasta 400.000 €": "Jusqu'à 400 000 €", "Hasta 600.000 €": "Jusqu'à 600 000 €", "Más de 600.000 €": "Plus de 600 000 €", "Buscar": "Rechercher", "de conocimiento local en Roses": "de connaissance locale à Roses", "propiedades gestionadas": "biens gérés", "valoración media de clientes": "note moyenne des clients", "¿Qué necesitas?": "De quoi avez-vous besoin ?", "Dos formas de vivir la Costa Brava": "Deux façons de vivre la Costa Brava", "Tanto si buscas comprar tu hogar frente al mar como si necesitas alquilar —de vacaciones, todo el año o un local—, te acompañamos en cada paso.": "Que vous souhaitiez acheter votre maison face à la mer ou louer —en vacances, à l'année ou un local—, nous vous accompagnons à chaque étape.", "Comprar y vender": "Acheter et vendre", "Compra tu casa junto al mar": "Achetez votre maison au bord de la mer", "Viviendas seleccionadas en Roses y alrededores, con acompañamiento completo en la compra: del NIE a las llaves.": "Des biens sélectionnés à Roses et ses environs, avec un accompagnement complet à l'achat : du NIE aux clés.", "Ver propiedades": "Voir les biens", "Alquiler para cada necesidad": "Une location pour chaque besoin", "Vacacional, de larga temporada (todo el año) y locales comerciales. Sea cual sea tu caso, encontramos la opción que encaja contigo.": "Saisonnier, longue durée (à l'année) et locaux commerciaux. Quel que soit votre cas, nous trouvons l'option qui vous convient.", "Selección Ocean Immo": "Sélection Ocean Immo", "Propiedades destacadas": "Biens à la une", "Una muestra de lo que tenemos disponible. Y como trabajamos con casi todo el mercado de la zona, si no ves lo que buscas, lo encontramos por ti.": "Un aperçu de ce que nous proposons. Et comme nous travaillons avec presque tout le marché local, si vous ne trouvez pas votre bonheur, nous le trouvons pour vous.", "Venta": "Vente", "Alquiler": "Location", "Ver detalles": "Voir les détails", "← Desliza para ver más propiedades →": "← Faites glisser pour voir plus de biens →", "Casa con vistas al mar y piscina": "Maison avec vue mer et piscine", "Piso junto a los canales con terraza": "Appartement près des canaux avec terrasse", "Apartamento a 2 min de la playa": "Appartement à 2 min de la plage", "Villa moderna con jardín y garaje": "Villa moderne avec jardin et garage", "Estudio en primera línea de canal": "Studio en première ligne de canal", "Casa de pueblo rehabilitada con encanto": "Maison de village rénovée avec charme", "Ático con terraza y vistas despejadas": "Attique avec terrasse et vue dégagée", "Parcela con proyecto y licencia": "Terrain avec projet et permis", "Piso amplio para todo el año": "Grand appartement à l'année", "Casa con jardín, larga temporada": "Maison avec jardin, longue durée", "Local comercial a pie de calle": "Local commercial en rez-de-chaussée", "Local / oficina en zona comercial": "Local / bureau en zone commerciale", "/ semana": "/ semaine", "/ mes": "/ mois", "4 hab": "4 ch", "3 hab": "3 ch", "2 hab": "2 ch", "1 hab": "1 ch", "5 hab": "5 ch", "3 baños": "3 sdb", "2 baños": "2 sdb", "1 baño": "1 sdb", "2 aseos": "2 WC", "1 aseo": "1 WC", "¿Quieres": "Voulez-vous", "vender": "vendre", "tu propiedad?": "votre bien ?", "Te damos una valoración gratuita y sin compromiso, basada en el conocimiento real del mercado de Roses. Sin sorpresas y con total transparencia.": "Nous vous offrons une estimation gratuite et sans engagement, fondée sur une connaissance réelle du marché de Roses. Sans surprises et en toute transparence.", "Valoración gratuita y sin compromiso": "Estimation gratuite et sans engagement", "Precio ajustado al mercado local real": "Prix ajusté au marché local réel", "Difusión internacional en 4 idiomas": "Diffusion internationale en 4 langues", "Te acompañamos hasta la firma": "Nous vous accompagnons jusqu'à la signature", "Solicita tu valoración": "Demandez votre estimation", "Rellena estos datos y te contactamos en menos de 24h.": "Remplissez ces informations et nous vous contactons sous 24h.", "Dirección de la propiedad": "Adresse du bien", "Tipo de vivienda": "Type de bien", "Selecciona…": "Sélectionnez…", "Email o teléfono": "E-mail ou téléphone", "Solicitar valoración gratuita": "Demander une estimation gratuite", "Por qué Ocean Immo": "Pourquoi Ocean Immo", "Cercanía de barrio, mentalidad nueva": "Proximité de quartier, esprit neuf", "En Ocean Immo apostamos por una atención personalizada, una comunicación clara y una forma de trabajar actual. Nos implicamos en cada propiedad y acompañamos a cada cliente durante todo el proceso.": "Chez Ocean Immo, nous misons sur une attention personnalisée, une communication claire et une façon de travailler actuelle. Nous nous impliquons dans chaque bien et accompagnons chaque client tout au long du processus.", "Trato cercano y personalizado": "Un accompagnement proche et personnalisé", "No eres un número. Te escuchamos y adaptamos cada gestión a lo que necesitas de verdad.": "Vous n'êtes pas un numéro. Nous vous écoutons et adaptons chaque démarche à vos besoins réels.", "Atención en tu idioma": "Un service dans votre langue", "Español, catalán, francés e inglés. Te entendemos y te acompañamos sin barreras.": "Espagnol, catalan, français et anglais. Nous vous comprenons et vous accompagnons sans barrières.", "Conocimiento local de Roses": "Connaissance locale de Roses", "Más de 26 años viviendo aquí. Conocemos cada calle, cada barrio y cada oportunidad de la Costa Brava.": "Plus de 26 ans à vivre ici. Nous connaissons chaque rue, chaque quartier et chaque opportunité de la Costa Brava.", "Te acompañamos en todo": "Nous vous accompagnons en tout", "Del NIE a los impuestos y la firma ante notario: te guiamos en todo el proceso de compra en España.": "Du NIE aux impôts et à la signature chez le notaire : nous vous guidons dans tout le processus d'achat en Espagne.", "Tenemos acceso a la mayoría de propiedades del mercado en la zona": "Nous avons accès à la plupart des biens du marché local", "Alba & Daniel, al frente de Ocean Immo en Roses": "Alba & Daniel, à la tête d'Ocean Immo à Roses", "Foto del equipo próximamente": "Photo de l'équipe bientôt", "Una agencia hecha en Roses": "Une agence née à Roses", "Ocean Immo nace con una idea clara: ser": "Ocean Immo est née avec une idée claire : être", "la nueva generación de agencias inmobiliarias": "la nouvelle génération d'agences immobilières", "de la Costa Brava. Una forma de trabajar que combina la cercanía de siempre con una mentalidad fresca, digital y multilingüe.": "de la Costa Brava. Une façon de travailler qui allie la proximité de toujours à un esprit frais, digital et multilingue.", "Detrás de Ocean Immo estamos": "Derrière Ocean Immo, il y a", "Alba y Daniel": "Alba et Daniel", ", con más de 26 años de experiencia viviendo en Roses y un profundo conocimiento de nuestro entorno. Conocemos lo que hace especial a esta zona y entendemos lo que busca cada persona que confía en nosotros. Por eso cuidamos cada propiedad y cada proceso de principio a fin, ofreciendo un servicio cercano, personalizado y profesional.": ", avec plus de 26 ans d'expérience à vivre à Roses et une connaissance approfondie de notre environnement. Nous savons ce qui rend cette région spéciale et comprenons ce que recherche chaque personne qui nous fait confiance. C'est pourquoi nous prenons soin de chaque bien et de chaque étape du processus, du début à la fin, en offrant un service proche, personnalisé et professionnel.", "Lo que dicen de nosotros": "Ce qu'ils disent de nous", "Clientes que ya tienen su hogar": "Des clients qui ont déjà leur maison", "Valoración en Google": "Note sur Google", "Nos ayudaron a comprar nuestro apartamento desde Francia y todo fue impecable. Nos atendieron en francés y resolvieron cada duda con paciencia.": "Ils nous ont aidés à acheter notre appartement depuis la France et tout a été impeccable. Ils nous ont reçus en français et ont répondu à chaque question avec patience.", "Compra en Santa Margarida": "Achat à Santa Margarida", "Gestión del alquiler de nuestra casa perfecta. Profesionales, cercanos y siempre disponibles. Los recomiendo totalmente.": "Gestion de la location de notre maison parfaite. Professionnels, proches et toujours disponibles. Je les recommande vivement.", "Alquiler en Empuriabrava": "Location à Empuriabrava", "Vendimos nuestro piso en tiempo récord y al precio que nos dijeron. Conocen el mercado de Roses de verdad. Un trato de diez.": "Nous avons vendu notre appartement en un temps record et au prix annoncé. Ils connaissent vraiment le marché de Roses. Un service au top.", "Venta en Roses Centro": "Vente à Roses Centro", "Guía del comprador internacional": "Guide de l'acheteur international", "Comprar en España, paso a paso": "Acheter en Espagne, étape par étape", "Resolvemos las dudas más habituales de quienes compran una vivienda en la Costa Brava desde el extranjero.": "Nous répondons aux questions les plus fréquentes de ceux qui achètent un bien sur la Costa Brava depuis l'étranger.", "Cómo comprar una vivienda siendo extranjero": "Comment acheter un bien en tant qu'étranger", "Todo lo que necesitas saber antes de dar el paso: requisitos, plazos y a qué prestar atención.": "Tout ce qu'il faut savoir avant de se lancer : conditions, délais et points de vigilance.", "Leer más": "Lire plus", "El NIE y los impuestos, paso a paso": "Le NIE et les impôts, étape par étape", "Qué es el NIE, cómo obtenerlo y qué impuestos debes prever al comprar en España.": "Ce qu'est le NIE, comment l'obtenir et quels impôts prévoir lors d'un achat en Espagne.", "Documentación necesaria": "Documents nécessaires", "La lista completa de documentos para que tu compra vaya sobre ruedas, sin sorpresas de última hora.": "La liste complète des documents pour que votre achat se déroule sans accroc, sans surprises de dernière minute.", "Sé el primero en ver las nuevas propiedades": "Soyez le premier à voir les nouveaux biens", "Suscríbete y recibe en primicia las viviendas que entran en nuestra cartera, antes que nadie.": "Abonnez-vous et recevez en avant-première les biens qui entrent dans notre portefeuille, avant tout le monde.", "Suscribirme": "M'abonner", "Hablemos de tu proyecto": "Parlons de votre projet", "Cuéntanos qué buscas y te respondemos lo antes posible, en tu idioma.": "Dites-nous ce que vous cherchez et nous vous répondons au plus vite, dans votre langue.", "Nombre": "Nom", "Email": "E-mail", "Teléfono": "Téléphone", "Mensaje": "Message", "Enviar mensaje": "Envoyer le message", "Oficina": "Bureau", "Horario": "Horaires", "Lunes a domingo": "Du lundi au dimanche", "Escríbenos por WhatsApp": "Écrivez-nous sur WhatsApp", "Volver al inicio": "Retour à l'accueil", "Propiedades en venta": "Biens à vendre", "Viviendas seleccionadas en Roses y alrededores. Y como trabajamos con casi todo el mercado de la zona, si no ves lo que buscas, lo encontramos por ti.": "Des biens sélectionnés à Roses et ses environs. Et comme nous travaillons avec presque tout le marché local, si vous ne trouvez pas votre bonheur, nous le trouvons pour vous.", "Precio": "Prix", "Hasta 300.000 €": "Jusqu'à 300 000 €", "Hasta 500.000 €": "Jusqu'à 500 000 €", "Más de 500.000 €": "Plus de 500 000 €", "Mostrando 6 propiedades en venta": "6 biens à vendre affichés", "Alquileres": "Locations", "Alquiler vacacional, de larga temporada (todo el año) y locales comerciales. Sea cual sea tu caso, encontramos la opción que encaja contigo.": "Location saisonnière, longue durée (à l'année) et locaux commerciaux. Quel que soit votre cas, nous trouvons l'option qui vous convient.", "Modalidad": "Type de location", "Todas": "Toutes", "Vacacional": "Saisonnier", "Todo el año": "À l'année", "Local comercial": "Local commercial", "Mostrando 6 alquileres disponibles": "6 locations disponibles affichées", "Volver": "Retour", "Descripción": "Description", "Características": "Caractéristiques", "Ubicación": "Emplacement", "¿Te interesa esta propiedad?": "Ce bien vous intéresse ?", "Solicita más información sin compromiso.": "Demandez plus d'informations sans engagement.", "Solicitar información": "Demander des informations", "Tu agencia inmobiliaria en Roses. Compraventa y alquiler en la Costa Brava, con atención en cuatro idiomas.": "Votre agence immobilière à Roses. Achat, vente et location sur la Costa Brava, avec un service en quatre langues.", "Explora": "Explorer", "Propiedades": "Biens", "Idioma": "Langue", "Datos de la agencia": "Informations de l'agence", "© 2025 Ocean Immo. Todos los derechos reservados.": "© 2025 Ocean Immo. Tous droits réservés.", "Aviso legal": "Mentions légales", "Privacidad": "Confidentialité", "Cookies": "Cookies", "PH::Calle, número, zona": "Rue, numéro, secteur", "PH::Para poder contactarte": "Pour pouvoir vous contacter", "PH::Tu correo electrónico": "Votre adresse e-mail", "PH::Tu nombre": "Votre nom", "PH::¿En qué podemos ayudarte?": "Comment pouvons-nous vous aider ?", "Servicios": "Services", "Nuestros servicios": "Nos services", "Además de comprar, vender y alquilar, te ayudamos con las gestiones que más dudas generan al instalarte o invertir en España.": "En plus d'acheter, vendre et louer, nous vous aidons dans les démarches qui posent le plus de questions lors d'une installation ou d'un investissement en Espagne.", "Valoraciones gratuitas y sin compromiso": "Estimations gratuites et sans engagement", "Te decimos el valor real de tu propiedad en el mercado de Roses, sin coste y sin ningún compromiso por tu parte.": "Nous vous indiquons la valeur réelle de votre bien sur le marché de Roses, sans frais et sans aucun engagement de votre part.", "Solicitar valoración": "Demander une estimation", "¿Necesitas obtener tu NIE en España?": "Besoin d'obtenir votre NIE en Espagne ?", "Te acompañamos en todo el trámite del Número de Identidad de Extranjero, paso imprescindible para comprar, trabajar o instalarte aquí.": "Nous vous accompagnons dans toute la démarche du Numéro d'Identité d'Étranger, une étape indispensable pour acheter, travailler ou vous installer ici.", "Más información": "Plus d'informations", "Cédula de habitabilidad": "Certificat d'habitabilité", "Valoración gratuita": "Estimation gratuite", "Gestión del NIE": "Gestion du NIE", "Gestionamos la cédula de habitabilidad de tu vivienda, un documento clave para vender, alquilar o dar de alta los suministros.": "Nous nous occupons du certificat d'habitabilité de votre logement, un document essentiel pour vendre, louer ou souscrire les fournitures.", "Certificado energético": "Certificat énergétique", "Tramitamos el certificado de eficiencia energética, obligatorio para vender o alquilar cualquier propiedad en España.": "Nous obtenons le certificat de performance énergétique, obligatoire pour vendre ou louer tout bien en Espagne.", "Seguros": "Assurances", "Te ayudamos a contratar el seguro de hogar, vida o comunidad que mejor se adapta a tu propiedad, con las mejores condiciones.": "Nous vous aidons à souscrire l'assurance habitation, vie ou copropriété la mieux adaptée à votre bien, aux meilleures conditions.", "Hipotecas": "Prêts hypothécaires", "Te ayudamos a encontrar y tramitar la hipoteca más ventajosa para tu compra, acompañándote en todo el proceso.": "Nous vous aidons à trouver et à mettre en place le prêt hypothécaire le plus avantageux pour votre achat, en vous accompagnant à chaque étape.", "años": "ans", "idiomas": "langues", "Quiero reservar una visita a esta propiedad": "Je souhaite réserver une visite de ce bien", "Fecha preferida": "Date souhaitée", "Solicitar visita": "Demander une visite", "Te confirmaremos la visita por WhatsApp o email lo antes posible.": "Nous confirmerons la visite par WhatsApp ou e-mail dans les meilleurs délais.", "Hora preferida": "Heure souhaitée", "Indica al menos un email o un teléfono de contacto.": "Indiquez au moins un e-mail ou un numéro de téléphone.", "Una guía clara con los pasos reales que sigue un comprador internacional en la Costa Brava, de principio a fin.": "Un guide clair avec les étapes réelles que suit un acheteur international sur la Costa Brava, du début à la fin.", "Comprar una vivienda en España siendo extranjero es un proceso perfectamente accesible, con o sin residencia. No necesitas ser residente para comprar: cada año cientos de personas de Francia, Alemania, Reino Unido y otros países compran en Roses y la Costa Brava. Estos son los pasos reales que seguirás.": "Acheter un bien en Espagne en tant qu'étranger est un processus parfaitement accessible, avec ou sans résidence. Il n'est pas nécessaire d'être résident pour acheter : chaque année, des centaines de personnes venues de France, d'Allemagne, du Royaume-Uni et d'autres pays achètent à Roses et sur la Costa Brava. Voici les étapes réelles que vous suivrez.", "1. Obtén tu NIE": "1. Obtenez votre NIE", "El NIE (Número de Identidad de Extranjero) es el primer paso y es obligatorio para cualquier compra. Sin él no puedes firmar ni ante notario ni pagar impuestos. Se puede tramitar en un consulado español en tu país o ya en España, en comisaría o a través de un representante autorizado.": "Le NIE (Numéro d'Identité d'Étranger) est la première étape et il est obligatoire pour tout achat. Sans lui, vous ne pouvez ni signer chez le notaire ni payer d'impôts. Il peut être obtenu dans un consulat espagnol de votre pays ou déjà en Espagne, au commissariat ou via un représentant autorisé.", "2. Abre una cuenta bancaria en España": "2. Ouvrez un compte bancaire en Espagne", "La necesitarás para pagar la compra, los impuestos y los suministros de la vivienda. La mayoría de bancos la abren con tu NIE, pasaporte y un justificante de ingresos. Nosotros podemos orientarte hacia bancos habituados a trabajar con clientes internacionales.": "Vous en aurez besoin pour payer l'achat, les impôts et les fournitures du logement. La plupart des banques l'ouvrent avec votre NIE, passeport et un justificatif de revenus. Nous pouvons vous orienter vers des banques habituées à travailler avec une clientèle internationale.", "3. Firma el contrato de arras": "3. Signez le contrat d'arrhes", "Antes de la escritura final, es habitual firmar un contrato de arras: reserva la propiedad a tu nombre a cambio de una señal (normalmente el 10% del precio), con las condiciones ya pactadas. Te acompañamos en la redacción para proteger tus intereses.": "Avant l'acte final, il est courant de signer un contrat d'arrhes : il réserve le bien à votre nom contre un acompte (généralement 10 % du prix), avec les conditions déjà convenues. Nous vous accompagnons dans sa rédaction pour protéger vos intérêts.", "4. Impuestos y gastos de la compra": "4. Impôts et frais de l'achat", "Debes prever el Impuesto de Transmisiones Patrimoniales (o IVA si es obra nueva), el Impuesto de Actos Jurídicos Documentados en algunos casos, notaría, registro de la propiedad y gestoría. En conjunto, calcula entre un 10% y un 13% adicional sobre el precio de compra.": "Il faut prévoir l'Impôt sur les Transmissions Patrimoniales (ou la TVA pour du neuf), les Droits d'Enregistrement dans certains cas, le notaire, le registre foncier et les frais de gestion. Au total, prévoyez entre 10 % et 13 % supplémentaires sur le prix d'achat.", "5. Firma ante notario e inscripción": "5. Signature chez le notaire et inscription", "La compra se formaliza con la firma de la escritura pública ante notario. Después, se inscribe en el Registro de la Propiedad, momento en el que la vivienda queda legalmente a tu nombre. Nosotros te acompañamos en cada cita, traduciendo y resolviendo dudas en tu idioma.": "L'achat est formalisé par la signature de l'acte public chez le notaire. Il est ensuite inscrit au Registre Foncier, moment où le bien devient légalement le vôtre. Nous vous accompagnons à chaque rendez-vous, en traduisant et en répondant à vos questions dans votre langue.", "¿Quieres que te acompañemos en tu compra?": "Souhaitez-vous que nous vous accompagnions dans votre achat ?", "Te guiamos en cada paso, desde el NIE hasta la firma, en tu idioma.": "Nous vous guidons à chaque étape, du NIE jusqu'à la signature, dans votre langue.", "Hablar con Ocean Immo": "Parler avec Ocean Immo", "Todo lo que necesitas saber sobre el NIE y la fiscalidad de comprar una propiedad en España desde el extranjero.": "Tout ce que vous devez savoir sur le NIE et la fiscalité de l'achat d'un bien en Espagne depuis l'étranger.", "¿Qué es el NIE y para qué sirve?": "Qu'est-ce que le NIE et à quoi sert-il ?", "El NIE (Número de Identidad de Extranjero) es el identificador fiscal que necesita cualquier persona extranjera para operaciones legales en España: comprar una vivienda, abrir una cuenta bancaria, contratar suministros o pagar impuestos. Es obligatorio, no opcional.": "Le NIE (Numéro d'Identité d'Étranger) est l'identifiant fiscal dont a besoin toute personne étrangère pour des opérations légales en Espagne : acheter un bien, ouvrir un compte bancaire, souscrire des fournitures ou payer des impôts. Il est obligatoire, pas optionnel.", "Cómo solicitar el NIE": "Comment demander le NIE", "Tienes dos vías:": "Vous avez deux options :", "En el consulado español de tu país de residencia, antes de viajar": "Au consulat espagnol de votre pays de résidence, avant de voyager", "En España, en una comisaría de policía con cita previa, o mediante representante autorizado con poder notarial": "En Espagne, dans un commissariat de police sur rendez-vous, ou via un représentant autorisé muni d'une procuration notariée", "Documentación necesaria para el NIE": "Documents nécessaires pour le NIE", "Pasaporte en vigor": "Passeport en cours de validité", "Formulario oficial (EX-15) cumplimentado": "Formulaire officiel (EX-15) rempli", "Justificación del motivo de la solicitud (ej. compra de vivienda)": "Justification du motif de la demande (ex. achat d'un bien immobilier)", "Tasa administrativa abonada": "Taxe administrative acquittée", "Impuestos al comprar una vivienda": "Impôts lors de l'achat d'un bien", "Los principales impuestos que debes prever son:": "Les principaux impôts à prévoir sont :", "ITP (Impuesto de Transmisiones Patrimoniales) en segunda mano, variable según Cataluña": "ITP (Impôt sur les Transmissions Patrimoniales) pour l'ancien, variable selon la Catalogne", "IVA + AJD si es vivienda de obra nueva": "TVA + droits d'enregistrement pour du neuf", "Plusvalía municipal, normalmente a cargo del vendedor": "Plus-value municipale, généralement à la charge du vendeur", "IBI (Impuesto de Bienes Inmuebles), anual, desde el momento de la compra": "Taxe foncière (IBI), annuelle, dès le moment de l'achat", "Si eres no residente fiscal": "Si vous n'êtes pas résident fiscal", "Si no resides en España, deberás presentar anualmente el Modelo 210 del IRNR (Impuesto sobre la Renta de No Residentes), incluso si no alquilas la vivienda. Te podemos poner en contacto con gestorías especializadas en no residentes.": "Si vous ne résidez pas en Espagne, vous devrez déposer chaque année le formulaire Modelo 210 de l'IRNR (impôt sur le revenu des non-résidents), même si vous ne louez pas le bien. Nous pouvons vous mettre en relation avec des cabinets spécialisés dans les non-résidents.", "¿Dudas sobre tu caso concreto?": "Des questions sur votre cas particulier ?", "Cada situación fiscal es distinta. Cuéntanos la tuya y te orientamos sin compromiso.": "Chaque situation fiscale est différente. Parlez-nous de la vôtre, nous vous orienterons sans engagement.", "Documentación del comprador": "Documents de l'acheteur", "NIE (Número de Identidad de Extranjero)": "NIE (Numéro d'Identité d'Étranger)", "Pasaporte o DNI en vigor": "Passeport ou carte d'identité en cours de validité", "Justificante del origen de los fondos (para prevención de blanqueo)": "Justificatif de l'origine des fonds (pour la prévention du blanchiment)", "Cuenta bancaria española activa": "Compte bancaire espagnol actif", "Documentación de la propiedad": "Documents du bien", "Nota simple actualizada del Registro de la Propiedad": "Note simplifiée à jour du Registre Foncier", "Cédula de habitabilidad vigente": "Certificat d'habitabilité en cours de validité", "Certificado de eficiencia energética": "Certificat de performance énergétique", "Último recibo del IBI pagado": "Dernière quittance de taxe foncière payée", "Certificado de estar al corriente de pago de la comunidad de propietarios": "Certificat d'absence de dettes vis-à-vis de la copropriété", "Documentación adicional según el caso": "Documents supplémentaires selon le cas", "Poder notarial, si no puedes firmar en persona": "Procuration notariée, si vous ne pouvez pas signer en personne", "Certificado de no residente fiscal, si aplica": "Certificat de non-résidence fiscale, le cas échéant", "Traducción jurada de documentos extranjeros, si el notario la requiere": "Traduction assermentée de documents étrangers, si le notaire l'exige", "Checklist final antes de firmar": "Liste de vérification finale avant de signer", "Antes de la firma ante notario, en Ocean Immo revisamos contigo que toda esta documentación esté en regla, para que la firma sea un trámite tranquilo y sin sobresaltos de última hora.": "Avant la signature chez le notaire, chez Ocean Immo nous vérifions avec vous que tous ces documents sont en règle, pour que la signature se déroule sereinement, sans imprévu de dernière minute.", "¿Quieres que revisemos tu documentación?": "Souhaitez-vous que nous vérifiions vos documents ?", "Te ayudamos a reunir y comprobar todo lo necesario antes de firmar.": "Nous vous aidons à réunir et vérifier tout le nécessaire avant de signer.", "Propiedades similares": "Biens similaires", "Ver todas las propiedades en": "Voir tous les biens à", "Ver todas las propiedades en venta": "Voir tous les biens à vendre", "Otras propiedades que también te pueden interesar.": "D'autres biens qui pourraient également vous intéresser.", "Gracias Alba y Dani por acompañarnos durante la compra de nuestro piso. Habéis sido superatentos y profesionales. Muchas gracias por todo.": "Merci Alba et Dani de nous avoir accompagnés pendant l'achat de notre appartement. Vous avez été super attentionnés et professionnels. Merci pour tout.", "Compra de vivienda · Google": "Achat immobilier · Google", "Primera vivienda · Google": "Premier bien · Google", "Compra en Roses · Google": "Achat à Roses · Google", "Compra de terreno · Google": "Achat de terrain · Google", "Alquiler vacacional · Google": "Location de vacances · Google", "Alba y su equipo nos facilitaron la entrada al piso. Además nos atendieron en una emergencia. Super flexibles": "Alba et son équipe nous ont facilité l'accès à l'appartement. De plus, ils nous ont aidés lors d'une urgence. Très flexibles", "Alquiler · Google": "Location · Google", "Certificación energética": "Certificat énergétique", "Consumo energético": "Consommation énergétique", "Emisiones CO₂": "Émissions CO₂", "Vendido": "Vendu", "Reservado": "Réservé", "Esta propiedad ya no está disponible": "Ce bien n'est plus disponible", "Se ha vendido recientemente. Echa un vistazo a las propiedades similares más abajo, o contáctanos para encontrar algo parecido.": "Il a été vendu récemment. Jetez un œil aux biens similaires ci-dessous, ou contactez-nous pour trouver quelque chose de semblable.", "Población": "Commune", "Todas las poblaciones": "Toutes les communes", "Fundadora": "Fondatrice", "Cofundadora de Ocean Immo": "Cofondatrice d'Ocean Immo", "Fundador": "Fondateur", "Cofundador de Ocean Immo": "Cofondateur d'Ocean Immo", "Agente Inmobiliario": "Agent immobilier", "Buscar por referencia": "Rechercher par référence", "No hemos encontrado ninguna propiedad con esa referencia.": "Nous n'avons trouvé aucun bien avec cette référence.", "PH::Ej. RP0022": "Ex. RP0022", "¡Gracias! Solicitud enviada.": "Merci ! Demande envoyée.", "Te contactaremos en menos de 24h con la valoración de tu propiedad.": "Nous vous contacterons sous 24h avec l'estimation de votre bien.", "¡Gracias! Mensaje enviado.": "Merci ! Message envoyé.", "Te responderemos lo antes posible, en tu idioma.": "Nous vous répondrons au plus vite, dans votre langue.", "No se pudo enviar. Prueba de nuevo o escríbenos por WhatsApp.": "L'envoi a échoué. Réessayez ou écrivez-nous sur WhatsApp.", "Nos pondremos en contacto contigo lo antes posible.": "Nous vous contacterons dans les meilleurs délais.", "Amarre": "Amarrage", "Otros": "Autres", "Ático": "Attique", "Dúplex": "Duplex", "Garaje / Parking": "Garage / Parking", "Compra tu casa en la Costa Brava": "Achetez votre maison sur la Costa Brava", "Te acompañamos en todo el proceso de compra de tu vivienda en Roses y alrededores, con acompañamiento completo de principio a fin.": "Nous vous accompagnons tout au long du processus d'achat de votre bien à Roses et ses environs, du début à la fin.", "Encuentra lo que buscas en la Costa Brava": "Trouvez ce que vous cherchez sur la Costa Brava", "Viviendas listas para entrar a vivir, o terrenos para construir el proyecto que imaginas. Te acompañamos en todo el proceso.": "Des logements prêts à emménager, ou des terrains pour construire le projet dont vous rêvez. Nous vous accompagnons tout au long du processus.", "Terrenos y parcelas": "Terrains et parcelles", "Ver terrenos": "Voir les terrains", "Solares urbanos y fincas rústicas en Roses y alrededores. Cada terreno tiene su propia normativa: te asesoramos sobre las posibilidades reales de cada parcela.": "Terrains urbains et propriétés rustiques à Roses et ses environs. Chaque terrain a sa propre réglementation : nous vous conseillons sur les possibilités réelles de chaque parcelle.", "Terrenos en la Costa Brava": "Terrains sur la Costa Brava", "Certificado energético en Roses y la Costa Brava": "Certificat énergétique à Roses et sur la Costa Brava", "Gestionamos por ti el certificado de eficiencia energética, obligatorio para vender o alquilar cualquier vivienda en España.": "Nous obtenons pour vous le certificat de performance énergétique, obligatoire pour vendre ou louer tout logement en Espagne.", "¿Qué es el certificado energético?": "Qu'est-ce que le certificat énergétique ?", "Es un informe oficial que evalúa el consumo de energía de tu inmueble y le asigna una calificación (de la A a la G). Es obligatorio desde 2013 y debe estar disponible antes de anunciar la vivienda o de firmar un contrato de compraventa o alquiler.": "C'est un rapport officiel qui évalue la consommation d'énergie de votre bien et lui attribue une note (de A à G). Il est obligatoire depuis 2013 et doit être disponible avant d'annoncer le bien ou de signer un contrat de vente ou de location.", "¿Por qué necesitas este certificado?": "Pourquoi avez-vous besoin de ce certificat ?", "Es obligatorio": "Il est obligatoire", "para vender o alquilar cualquier propiedad": "pour vendre ou louer tout bien", "Evita sanciones": "Il évite des sanctions", "y garantiza que tu vivienda cumple con la normativa vigente": "et garantit que votre logement respecte la réglementation en vigueur", "Transparencia:": "Transparence :", "informa al comprador o inquilino sobre el consumo energético del inmueble": "informe l'acheteur ou le locataire sur la consommation énergétique du bien", "¿Necesitas el certificado energético de tu vivienda?": "Besoin du certificat énergétique de votre logement ?", "Te lo gestionamos de principio a fin, sin que tengas que hacer nada más que abrirle la puerta al técnico.": "Nous nous en occupons de A à Z, vous n'avez rien d'autre à faire qu'ouvrir la porte au technicien.", "Solicitar certificado": "Demander le certificat", "Gestión del NIE en Roses y la Costa Brava": "Gestion du NIE à Roses et sur la Costa Brava", "Te acompañamos en todo el trámite del Número de Identidad de Extranjero, el primer paso imprescindible para comprar, trabajar o instalarte en España.": "Nous vous accompagnons dans toute la démarche du Numéro d'Identité d'Étranger, la première étape indispensable pour acheter, travailler ou vous installer en Espagne.", "¿Qué es el NIE?": "Qu'est-ce que le NIE ?", "El NIE (Número de Identidad de Extranjero) es el identificador fiscal que necesita cualquier persona extranjera para realizar operaciones legales en España: comprar una vivienda, abrir una cuenta bancaria, firmar ante notario o pagar impuestos. Es obligatorio, no un trámite opcional.": "Le NIE (Numéro d'Identité d'Étranger) est l'identifiant fiscal dont a besoin toute personne étrangère pour réaliser des opérations légales en Espagne : acheter un logement, ouvrir un compte bancaire, signer chez le notaire ou payer des impôts. Il est obligatoire, pas facultatif.", "Cómo te ayudamos en Ocean Immo": "Comment nous vous aidons chez Ocean Immo", "Te acompañamos en todo el proceso, de principio a fin, sin dejarte solo en ningún paso:": "Nous vous accompagnons tout au long du processus, du début à la fin, sans vous laisser seul à aucune étape :", "Te decimos exactamente qué vía te conviene según tu situación (consulado en tu país, o representante autorizado en España)": "Nous vous indiquons exactement quelle voie vous convient selon votre situation (consulat dans votre pays, ou représentant autorisé en Espagne)", "Preparamos contigo toda la documentación y el formulario oficial": "Nous préparons avec vous tous les documents et le formulaire officiel", "Si lo necesitas, gestionamos el trámite mediante representante autorizado, sin que tengas que desplazarte": "Si besoin, nous gérons la démarche via un représentant autorisé, sans que vous ayez à vous déplacer", "En definitiva: te acompañamos en absolutamente todo el proceso, para que no tengas que preocuparte por nada.": "En résumé : nous vous accompagnons dans absolument tout le processus, pour que vous n'ayez à vous soucier de rien.", "Plazos habituales": "Délais habituels", "El plazo puede variar según la comisaría o consulado, pero en Roses y la comarca del Alt Empordà suele resolverse en unas semanas. Te recomendamos iniciarlo en cuanto decidas seguir adelante con la compra, para que no te frene en ningún momento del proceso.": "Le délai peut varier selon le commissariat ou le consulat, mais à Roses et dans la région de l'Alt Empordà, il se résout généralement en quelques semaines. Nous vous recommandons de le lancer dès que vous décidez de poursuivre l'achat, pour qu'il ne vous ralentisse à aucun moment du processus.", "¿Necesitas tramitar tu NIE?": "Besoin de faire votre NIE ?", "Te acompañamos en cada paso, en tu idioma, para que sea rápido y sin complicaciones.": "Nous vous accompagnons à chaque étape, dans votre langue, pour que ce soit rapide et sans complications.", "Cédula de habitabilidad en Roses y la Costa Brava": "Certificat d'habitabilité à Roses et sur la Costa Brava", "¿Qué es la cédula de habitabilidad?": "Qu'est-ce que le certificat d'habitabilité ?", "Es un documento oficial que acredita que una vivienda cumple los requisitos mínimos de habitabilidad: superficie útil, ventilación, instalaciones básicas, seguridad y salubridad. Es obligatoria para vender, alquilar o dar de alta los suministros de luz, agua y gas.": "C'est un document officiel qui atteste qu'un logement remplit les conditions minimales d'habitabilité : surface utile, ventilation, installations de base, sécurité et salubrité. Il est obligatoire pour vendre, louer ou souscrire les fournitures d'électricité, d'eau et de gaz.", "¿Por qué es importante?": "Pourquoi est-ce important ?", "Obligatoria por ley": "Obligatoire par la loi", "para vender o transmitir una vivienda": "pour vendre ou céder un logement", "y problemas legales durante la venta o alquiler": "et des problèmes juridiques lors de la vente ou de la location", "Facilita los trámites": "Il facilite les démarches", "con las compañías de luz, agua y gas": "auprès des compagnies d'électricité, d'eau et de gaz", "¿Necesitas la cédula de tu vivienda?": "Besoin du certificat de votre logement ?", "Te decimos si sigue vigente y, si no, nos encargamos de tramitarla de nuevo.": "Nous vous disons s'il est toujours valide et, sinon, nous nous chargeons de le refaire.", "Valoración gratuita de tu vivienda en Roses y la Costa Brava": "Estimation gratuite de votre bien à Roses et sur la Costa Brava", "¿Por qué una valoración gratuita?": "Pourquoi une estimation gratuite ?", "Antes de vender, es normal tener dudas sobre el precio real de tu vivienda. Una valoración ajustada al mercado local evita dos errores habituales: pedir de más (la propiedad se queda meses sin moverse) o pedir de menos (dejar dinero sobre la mesa).": "Avant de vendre, il est normal d'avoir des doutes sur le prix réel de votre bien. Une estimation ajustée au marché local évite deux erreurs courantes : demander trop (le bien reste des mois sans bouger) ou demander trop peu (laisser de l'argent sur la table).", "Qué tenemos en cuenta": "Ce que nous prenons en compte", "Ventas reales recientes de propiedades comparables en tu zona (no solo precios de anuncio)": "Des ventes réelles récentes de biens comparables dans votre secteur (pas seulement des prix d'annonce)", "Estado de conservación, orientación, vistas y características propias de la vivienda": "L'état de conservation, l'orientation, la vue et les caractéristiques propres au logement", "Demanda actual en tu barrio o población concreta": "La demande actuelle dans votre quartier ou votre commune", "Y muchos más factores — cada vivienda es distinta, así que afinamos la valoración con todo lo que hace única a la tuya.": "Et bien d'autres facteurs — chaque logement est différent, nous affinons donc l'estimation avec tout ce qui rend le vôtre unique.", "Cómo funciona": "Comment ça marche", "Nos escribes con la dirección de tu propiedad, si puede ser con algunos datos básicos (m², habitaciones, estado). En menos de 24h te contactamos para concretar una visita o, si lo prefieres, te damos una primera estimación por teléfono o WhatsApp. Sin compromiso de venta por tu parte en ningún momento.": "Vous nous écrivez avec l'adresse de votre bien, si possible avec quelques informations de base (m², chambres, état). Sous 24h, nous vous contactons pour convenir d'une visite ou, si vous préférez, nous vous donnons une première estimation par téléphone ou WhatsApp. Sans aucun engagement de vente de votre part.", "¿Quieres saber cuánto vale tu propiedad?": "Vous voulez savoir combien vaut votre bien ?", "Pide tu valoración gratuita, sin ningún compromiso.": "Demandez votre estimation gratuite, sans aucun engagement.", "Seguros en Roses y la Costa Brava": "Assurances à Roses et sur la Costa Brava", "Te ayudamos a contratar cualquier tipo de seguro para tu propiedad y tu día a día, con las mejores condiciones del mercado.": "Nous vous aidons à souscrire tout type d'assurance pour votre bien et votre quotidien, aux meilleures conditions du marché.", "Todo tipo de seguros, en un mismo sitio": "Tous les types d'assurances, au même endroit", "Da igual lo que necesites asegurar — te lo gestionamos con la mejor compañía para tu caso.": "Peu importe ce que vous devez assurer — nous nous en occupons avec la meilleure compagnie pour votre cas.", "Hogar": "Habitation", "Vida": "Vie", "Coche": "Auto", "Moto": "Moto", "Salud": "Santé", "Decesos": "Obsèques", "Viaje": "Voyage", "Embarcaciones": "Bateau", "Dental": "Dentaire", "Mascotas": "Animaux", "Responsabilidad civil": "Responsabilité civile", "Ahorro e inversión": "Épargne et investissement", "No solo seguros de hogar": "Pas seulement l'assurance habitation", "Aunque lo más habitual es que nos preguntes por el seguro de tu vivienda, en Ocean Immo te ayudamos a contratar cualquier tipo de seguro, no solo el del hogar:": "Même si vous nous consultez le plus souvent pour l'assurance de votre logement, chez Ocean Immo nous vous aidons à souscrire tout type d'assurance, pas seulement celle du foyer :", "Hogar (vivienda habitual, segunda residencia o alquiler)": "Habitation (résidence principale, secondaire ou location)", "Comunidad de propietarios": "Copropriété", "Coche y moto": "Auto et moto", "Y muchos más — si necesitas asegurar algo que no ves en la lista, pregúntanos igualmente.": "Et bien d'autres encore — si vous devez assurer quelque chose qui ne figure pas dans la liste, demandez-nous quand même.", "Te ponemos en contacto con corredurías de seguros de confianza que trabajan habitualmente con propietarios de la zona, para cualquier tipo de póliza que necesites, y comparas condiciones reales sin tener que buscar tú mismo entre decenas de opciones.": "Nous vous mettons en relation avec des courtiers en assurances de confiance qui travaillent habituellement avec des propriétaires de la région, pour tout type de police dont vous avez besoin, et vous comparez de vraies conditions sans avoir à chercher vous-même parmi des dizaines d'options.", "¿Quieres asegurar tu vivienda en Roses?": "Vous voulez assurer votre logement à Roses ?", "Te ayudamos a comparar y contratar el seguro que mejor encaja contigo, con un estudio totalmente gratuito y sin compromiso.": "Nous vous aidons à comparer et souscrire l'assurance qui vous convient le mieux, avec une étude entièrement gratuite et sans engagement.", "Hipotecas en Roses y la Costa Brava": "Prêts hypothécaires à Roses et sur la Costa Brava", "Comparamos con toda la banca para ti": "Nous comparons tout le marché bancaire pour vous", "Trabajamos con brokers que negocian tu hipoteca con las principales entidades del mercado español.": "Nous travaillons avec des courtiers qui négocient votre prêt avec les principaux établissements du marché espagnol.", "¿Por qué buscar tu hipoteca con nosotros?": "Pourquoi chercher votre prêt avec nous ?", "Ir banco por banco tú solo tiene un coste real: cada entidad te da sus propias condiciones, y sin comparar de verdad es fácil quedarte con la primera oferta sin saber si es la mejor que podrías conseguir. Trabajando con nosotros:": "Faire le tour des banques vous-même a un vrai coût : chaque établissement propose ses propres conditions, et sans vraiment comparer, il est facile de se contenter de la première offre sans savoir si c'est la meilleure possible. En travaillant avec nous :", "Comparamos varias entidades a la vez, no solo una": "Nous comparons plusieurs établissements à la fois, pas un seul", "Negociamos en tu nombre con brokers que tratan con estos bancos habitualmente": "Nous négocions en votre nom avec des courtiers qui traitent habituellement avec ces banques", "Te ahorramos tiempo y visitas innecesarias a sucursales": "Nous vous évitons du temps perdu et des visites inutiles en agence", "Asesoramiento sin coste — decides tú, con toda la información encima de la mesa": "Conseil gratuit — c'est vous qui décidez, avec toutes les informations en main", "Hipoteca joven: te ayudamos a llegar al 100%": "Prêt jeunes : nous vous aidons à atteindre 100 %", "Si eres joven y compras tu primera vivienda habitual, existen ayudas públicas (en Cataluña y a nivel estatal) que, bien combinadas, pueden permitirte acceder a una hipoteca al 100% sin tener que aportar la entrada de tu bolsillo. El problema es que no son automáticas: hay requisitos de edad, ingresos, precio de la vivienda y documentación que hay que cumplir y tramitar bien para que la operación no se caiga por el camino. Ahí es donde entramos nosotros:": "Si vous êtes jeune et achetez votre première résidence principale, il existe des aides publiques (en Catalogne et au niveau national) qui, bien combinées, peuvent vous permettre d'obtenir un prêt à 100 % sans apport personnel. Le problème, c'est qu'elles ne sont pas automatiques : il y a des conditions d'âge, de revenus, de prix du bien et des démarches à respecter pour que l'opération ne tombe pas à l'eau. C'est là que nous intervenons :", "Te decimos si tu perfil encaja con estas ayudas antes de que pierdas tiempo": "Nous vous disons si votre profil correspond à ces aides avant que vous ne perdiez du temps", "Te acompañamos en toda la tramitación, junto con el resto de gestiones": "Nous vous accompagnons dans toutes les démarches, avec le reste des formalités", "Coordinamos con el banco y con la administración para que todas las piezas encajen a tiempo": "Nous coordonnons avec la banque et l'administration pour que tout s'aligne à temps", "Tipo fijo, variable o mixto": "Taux fixe, variable ou mixte", "No hay una opción mejor para todo el mundo — depende de tu situación y de lo que busques:": "Il n'y a pas de meilleure option pour tout le monde — cela dépend de votre situation et de ce que vous recherchez :", "Fijo:": "Fixe :", "la cuota no cambia en toda la vida del préstamo, pase lo que pase con los tipos de interés": "la mensualité ne change pas pendant toute la durée du prêt, quoi qu'il arrive aux taux d'intérêt", "Variable:": "Variable :", "la cuota se revisa periódicamente según el euríbor, puede subir o bajar": "la mensualité est révisée périodiquement selon l'euribor, elle peut monter ou baisser", "Mixto:": "Mixte :", "un primer tramo a tipo fijo y, después, el resto a variable": "une première période à taux fixe puis, ensuite, le reste à taux variable", "Te explicamos las ventajas de cada una para tu caso concreto, sin que tengas que decidir a ciegas.": "Nous vous expliquons les avantages de chacun pour votre cas précis, sans que vous ayez à décider à l'aveugle.", "¿Necesitas financiación para tu compra?": "Besoin d'un financement pour votre achat ?", "Te ayudamos a encontrar la hipoteca que mejor encaja con tu situación.": "Nous vous aidons à trouver le prêt hypothécaire le mieux adapté à votre situation.", "Simulador de hipoteca": "Simulateur de prêt immobilier", "Calcula una estimación orientativa de la cuota mensual para esta propiedad.": "Calculez une estimation indicative de la mensualité pour ce bien.", "Precio de la vivienda": "Prix du bien", "Entrada": "Apport", "Interés anual (%)": "Taux d'intérêt annuel (%)", "Plazo (años)": "Durée (années)", "Cuota mensual estimada": "Mensualité estimée", "Importe a financiar": "Montant à financer", "Entrada necesaria": "Apport nécessaire", "Total a pagar (intereses incl.)": "Total à payer (intérêts inclus)", "Estimación orientativa sin validez contractual. La cuota real depende del banco, tu perfil financiero y las condiciones del momento.": "Estimation indicative sans valeur contractuelle. La mensualité réelle dépend de la banque, de votre profil financier et des conditions du moment.", "Habla con nuestro asesor hipotecario": "Parlez à notre conseiller en prêts immobiliers", "Introducción de datos": "Saisie des données", "Resultado": "Résultat", "Importe del inmueble": "Prix du bien", "Importe de entrada": "Montant de l'apport", "(si procede)": "(le cas échéant)", "Valor de su vivienda a cambio": "Valeur de votre bien en échange", "Interés anual": "Taux d'intérêt annuel", "Plazo de amortización": "Durée d'amortissement", "Cuota mensual": "Mensualité", "Número de recibos": "Nombre de mensualités", "Total a pagar": "Total à payer", "Calcular": "Calculer", "10 años": "10 ans", "15 años": "15 ans", "20 años": "20 ans", "25 años": "25 ans", "30 años": "30 ans", "35 años": "35 ans", "40 años": "40 ans", "1 año": "1 an", "2 años": "2 ans", "3 años": "3 ans", "4 años": "4 ans", "5 años": "5 ans", "6 años": "6 ans", "7 años": "7 ans", "8 años": "8 ans", "9 años": "9 ans", "11 años": "11 ans", "12 años": "12 ans", "13 años": "13 ans", "14 años": "14 ans", "16 años": "16 ans", "17 años": "17 ans", "18 años": "18 ans", "19 años": "19 ans", "21 años": "21 ans", "22 años": "22 ans", "23 años": "23 ans", "24 años": "24 ans", "26 años": "26 ans", "27 años": "27 ans", "28 años": "28 ans", "29 años": "29 ans", "31 años": "31 ans", "32 años": "32 ans", "33 años": "33 ans", "34 años": "34 ans", "36 años": "36 ans", "37 años": "37 ans", "38 años": "38 ans", "39 años": "39 ans", "41 años": "41 ans", "42 años": "42 ans", "43 años": "43 ans", "44 años": "44 ans", "45 años": "45 ans", "46 años": "46 ans", "47 años": "47 ans", "48 años": "48 ans", "49 años": "49 ans", "50 años": "50 ans", "* Campo opcional": "* Champ facultatif", "Compartir": "Partager", "Enlace copiado": "Lien copié", "Compraventa en Roses con trato cercano y atención en cuatro idiomas. Conocemos cada rincón porque llevamos aquí toda la vida.": "Achat et vente à Roses avec un accompagnement de proximité et un service en quatre langues. Nous connaissons chaque recoin car nous vivons ici depuis toujours.", "✓ ¡Gracias! Ya estás suscrito/a.": "✓ Merci ! Vous êtes bien inscrit(e).", "Avisos legales": "Mentions légales", "Según lo dispuesto en el artículo 9 de la Ley 34/2002 de 11 de Julio de Servicios de la Sociedad de la Información y Comercio Electrónico, se hace constar que el presente sitio web es propiedad de Ocean Immo y con domicilio social en Carrer de Bernat Desclot, 17, 17480 Roses (Girona).": "Conformément à l'article 9 de la loi espagnole 34/2002 du 11 juillet sur les services de la société de l'information et le commerce électronique, il est précisé que ce site web est la propriété d'Ocean Immo, dont le siège social est situé Carrer de Bernat Desclot, 17, 17480 Roses (Gérone).", "1. Protección de datos": "1. Protection des données", "En el marco del cumplimiento de la legislación vigente, recogida en el Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo de 27 de abril de 2016, relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales y a la libre circulación de estos datos y por el que se deroga la Directiva 95/46/CE, en adelante conocido como Reglamento general de protección de datos o RGPD; Ocean Immo informa a los usuarios de que los datos introducidos en los formularios de contacto, y de contratar se almacenarán en tratamientos propiedad de Ocean Immo. Asimismo Ocean Immo se compromete a cumplir con lo dispuesto por la normativa sobre protección de datos anteriormente mencionada, así como a hacer cumplir las medidas de seguridad técnicas y organizativas implantadas al personal a su servicio que trate datos de carácter personal, evitando de esta forma la pérdida, alteración y acceso no autorizado a los mismos. Dicho personal se halla sujeto al deber de secreto y confidencialidad respecto a los datos que trata en los mismos términos que Ocean Immo.": "Dans le cadre du respect de la législation en vigueur, à savoir le règlement (UE) 2016/679 du Parlement européen et du Conseil du 27 avril 2016 relatif à la protection des personnes physiques à l'égard du traitement des données à caractère personnel et à la libre circulation de ces données, abrogeant la directive 95/46/CE (ci-après le règlement général sur la protection des données ou RGPD), Ocean Immo informe les utilisateurs que les données saisies dans les formulaires de contact et de contractualisation seront conservées dans des traitements dont Ocean Immo est propriétaire. Ocean Immo s'engage également à respecter la réglementation précitée sur la protection des données et à faire respecter les mesures de sécurité techniques et organisationnelles mises en place par le personnel à son service qui traite des données à caractère personnel, afin d'éviter leur perte, leur altération et tout accès non autorisé. Ce personnel est soumis à une obligation de secret et de confidentialité à l'égard des données qu'il traite, dans les mêmes termes qu'Ocean Immo.", "2. Derecho de acceso, rectificación, supresión u olvido, limitación, oposición, portabilidad y a retirar el consentimiento prestado": "2. Droit d'accès, de rectification, d'effacement ou à l'oubli, de limitation, d'opposition, de portabilité et de retrait du consentement", "El titular de los datos tiene el derecho de acceso, rectificación, supresión u olvido, limitación, oposición, portabilidad y a retirar el consentimiento prestado con respecto a los datos personales ofrecidos. Para ejercitar estos derechos, los titulares de los datos pueden dirigir una petición escrita por correo postal a la dirección postal Carrer de Bernat Desclot, 17, 17480 Roses (Girona), al email de contacto oceanimmocosta@gmail.com, o bien pueden contactar a través del teléfono +34 632 25 14 70.": "Le titulaire des données dispose d'un droit d'accès, de rectification, d'effacement ou à l'oubli, de limitation, d'opposition, de portabilité et de retrait du consentement donné à l'égard des données personnelles fournies. Pour exercer ces droits, les titulaires des données peuvent adresser une demande écrite par courrier postal à l'adresse Carrer de Bernat Desclot, 17, 17480 Roses (Gérone), par e-mail à oceanimmocosta@gmail.com, ou nous contacter par téléphone au +34 632 25 14 70.", "3. Divulgación de la información a terceras partes": "3. Divulgation des informations à des tiers", "Ocean Immo se compromete a no vender o transferir la información personal recabada en sus sitios web a otras entidades para su utilización sin su aprobación expresa y ofreciéndole la oportunidad de ejercer sus derechos mencionados anteriormente.": "Ocean Immo s'engage à ne pas vendre ni transférer les informations personnelles recueillies sur ses sites web à d'autres entités pour leur utilisation sans votre accord exprès et sans vous offrir la possibilité d'exercer les droits mentionnés ci-dessus.", "4. Enlaces externos": "4. Liens externes", "Si el usuario opta a abandonar este sitio web a través de enlaces a páginas web no pertenecientes a nuestra empresa, Ocean Immo no se hará responsable de las políticas de privacidad de dichos sitios web ni de las cookies que estos puedan almacenar en el ordenador del usuario.": "Si l'utilisateur choisit de quitter ce site web via des liens vers des sites n'appartenant pas à notre entreprise, Ocean Immo n'est pas responsable des politiques de confidentialité de ces sites ni des cookies qu'ils pourraient enregistrer sur l'ordinateur de l'utilisateur.", "5. Cuestiones legales": "5. Questions juridiques", "Este es un sitio web que está sujeto a la Ley española. Ocean Immo podrá disponer de la información personal proporcionada por el usuario sin su consentimiento cuando le sea exigido legalmente, o bien actuando de buena fe siempre y cuando dicha acción sea necesaria para investigar o proteger a los invitados, visitantes o asociados de Ocean Immo o a bienes de su propiedad (incluyendo este sitio web).": "Ce site web est soumis à la loi espagnole. Ocean Immo pourra disposer des informations personnelles fournies par l'utilisateur sans son consentement lorsque la loi l'exige, ou en agissant de bonne foi lorsque cette action est nécessaire pour enquêter sur ou protéger les invités, visiteurs ou associés d'Ocean Immo ou des biens lui appartenant (y compris ce site web).", "6. Cambios en la Política de Privacidad de este sitio web": "6. Modifications de la politique de confidentialité de ce site web", "Ocean Immo podrá incluir cambios en la Política de Privacidad de este sitio web. Todos los cambios serán puestos a su disposición en esta web, para mantener informado al usuario.": "Ocean Immo pourra apporter des modifications à la politique de confidentialité de ce site web. Toutes les modifications seront mises à votre disposition sur ce site, afin de tenir l'utilisateur informé.", "Política de Cookies": "Politique de cookies", "En cumplimiento del artículo 22.2 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), Ocean Immo informa a los usuarios de este sitio web sobre el uso de cookies que se realiza en él.": "Conformément à l'article 22.2 de la loi espagnole 34/2002 du 11 juillet sur les services de la société de l'information et le commerce électronique (LSSI-CE), Ocean Immo informe les utilisateurs de ce site web de l'utilisation de cookies qui y est faite.", "1. ¿Qué son las cookies?": "1. Que sont les cookies ?", "Las cookies son pequeños archivos de texto que los sitios web almacenan en el dispositivo del usuario al navegar por ellos. Permiten, entre otras cosas, recordar preferencias, reconocer al visitante en sucesivas visitas y elaborar estadísticas de uso del sitio. Las cookies se asocian únicamente a un usuario anónimo y su dispositivo, y no proporcionan por sí mismas datos que permitan identificarle personalmente.": "Les cookies sont de petits fichiers texte que les sites web enregistrent sur l'appareil de l'utilisateur lors de la navigation. Elles permettent, entre autres, de mémoriser des préférences, de reconnaître le visiteur lors de visites ultérieures et d'établir des statistiques d'utilisation du site. Les cookies sont associées uniquement à un utilisateur anonyme et à son appareil, et ne fournissent pas à elles seules de données permettant de l'identifier personnellement.", "2. Cookies utilizadas en esta web": "2. Cookies utilisées sur ce site", "Esta web utiliza principalmente cookies técnicas necesarias para su funcionamiento correcto. Además, algunas páginas incluyen mapas de Google Maps para mostrar la ubicación de las propiedades y de nuestra oficina; al cargarse, Google puede instalar sus propias cookies conforme a su política de privacidad, ajena a Ocean Immo.": "Ce site utilise principalement des cookies techniques nécessaires à son bon fonctionnement. Par ailleurs, certaines pages intègrent des cartes Google Maps pour indiquer l'emplacement des biens et de notre agence ; lors de leur chargement, Google peut installer ses propres cookies conformément à sa politique de confidentialité, indépendante d'Ocean Immo.", "Actualmente esta web no utiliza cookies propias de análisis, publicidad, remarketing, ni comparte datos con redes sociales.": "Actuellement, ce site n'utilise pas de cookies propres d'analyse, de publicité ou de remarketing, et ne partage pas de données avec les réseaux sociaux.", "3. Tipología y finalidad de las cookies": "3. Typologie et finalité des cookies", "Según su permanencia, las cookies pueden ser de": "Selon leur durée de conservation, les cookies peuvent être des cookies de", "sesión": "session", "(se eliminan al cerrar el navegador) o": "(supprimées à la fermeture du navigateur) ou", "persistentes": "persistantes", "(permanecen durante un tiempo determinado o hasta que se borran manualmente). En esta web se utilizan:": "(conservées pendant une durée déterminée ou jusqu'à leur suppression manuelle). Sur ce site, sont utilisées :", "Cookies técnicas:": "Cookies techniques :", "necesarias para el funcionamiento básico de la web, como cargar correctamente los mapas de ubicación.": "nécessaires au fonctionnement de base du site, comme le chargement correct des cartes de localisation.", "4. Cómo deshabilitar las cookies en los principales navegadores": "4. Comment désactiver les cookies dans les principaux navigateurs", "El usuario puede permitir, bloquear o eliminar en cualquier momento las cookies instaladas en su equipo mediante la configuración del navegador:": "L'utilisateur peut à tout moment autoriser, bloquer ou supprimer les cookies installées sur son appareil via les paramètres du navigateur :", "Configuración → Privacidad y seguridad → Cookies y otros datos de sitios.": "Paramètres → Confidentialité et sécurité → Cookies et autres données de sites.", "Opciones → Privacidad y seguridad → Cookies y datos del sitio.": "Options → Vie privée et sécurité → Cookies et données de sites.", "Preferencias → Privacidad.": "Préférences → Confidentialité.", "Configuración → Cookies y permisos del sitio.": "Paramètres → Cookies et autorisations de site.", "5. Qué ocurre si se deshabilitan las cookies": "5. Que se passe-t-il si les cookies sont désactivées", "Deshabilitar las cookies no impide el acceso a los contenidos de esta web, aunque puede afectar a la correcta visualización de los mapas de ubicación de las propiedades.": "La désactivation des cookies n'empêche pas l'accès aux contenus de ce site, mais peut affecter l'affichage correct des cartes de localisation des biens.", "6. Cambios en la Política de Cookies": "6. Modifications de la politique de cookies", "Ocean Immo podrá modificar esta Política de Cookies en función de exigencias legislativas o con el fin de adaptarla a las instrucciones dictadas por la Agencia Española de Protección de Datos. Cualquier cambio será publicado en esta misma página.": "Ocean Immo pourra modifier cette politique de cookies en fonction des exigences législatives ou pour l'adapter aux instructions émises par l'Agence espagnole de protection des données. Toute modification sera publiée sur cette même page.", "Política de Privacidad": "Politique de confidentialité", "En Ocean Immo nos tomamos en serio la privacidad de nuestros usuarios y clientes. Esta política explica qué datos personales recogemos a través de esta web, con qué finalidad, y qué derechos tienes al respecto, en cumplimiento del Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos y Garantía de los Derechos Digitales (LOPDGDD).": "Chez Ocean Immo, nous prenons très au sérieux la confidentialité de nos utilisateurs et clients. Cette politique explique quelles données personnelles nous recueillons via ce site, dans quel but, et quels sont vos droits à cet égard, conformément au règlement (UE) 2016/679 (RGPD) et à la loi organique espagnole 3/2018 relative à la protection des données personnelles et à la garantie des droits numériques (LOPDGDD).", "1. Responsable del tratamiento": "1. Responsable du traitement", "Teléfono: +34 632 25 14 70": "Téléphone : +34 632 25 14 70", "2. Qué datos recogemos y con qué finalidad": "2. Quelles données nous recueillons et dans quel but", "Esta web recoge datos personales únicamente a través de los formularios que el usuario rellena voluntariamente:": "Ce site ne recueille des données personnelles que par le biais des formulaires que l'utilisateur remplit volontairement :", "Formulario de contacto": "Formulaire de contact", "(nombre, email y/o teléfono, mensaje): para responder a tu consulta.": "(nom, e-mail et/ou téléphone, message) : pour répondre à votre demande.", "Formulario de valoración": "Formulaire d'estimation", "(dirección de la propiedad, tipo de vivienda, email o teléfono): para elaborar y enviarte una valoración gratuita de tu propiedad.": "(adresse du bien, type de logement, e-mail ou téléphone) : pour établir et vous envoyer une estimation gratuite de votre bien.", "Formulario de interés en una propiedad": "Formulaire d'intérêt pour un bien", "(nombre, email y/o teléfono, mensaje y, si lo solicitas, fecha y hora preferida): para gestionar tu consulta sobre esa propiedad y, en su caso, coordinar una visita.": "(nom, e-mail et/ou téléphone, message et, si vous le demandez, date et heure souhaitées) : pour traiter votre demande concernant ce bien et, le cas échéant, organiser une visite.", "Suscripción al boletín": "Abonnement à la newsletter", "(email): para enviarte información sobre nuevas propiedades disponibles.": "(e-mail) : pour vous envoyer des informations sur les nouveaux biens disponibles.", "No recogemos datos personales a través de cookies propias, ni realizamos perfilado ni toma de decisiones automatizada.": "Nous ne recueillons pas de données personnelles via des cookies propres, et nous n'effectuons ni profilage ni prise de décision automatisée.", "3. Legitimación": "3. Base juridique", "La base legal para el tratamiento de tus datos es el": "La base juridique du traitement de vos données est le", "consentimiento": "consentement", "que nos proporcionas voluntariamente al rellenar y enviar cualquiera de los formularios de esta web.": "que vous nous donnez volontairement en remplissant et en envoyant l'un des formulaires de ce site.", "4. Destinatarios y encargados del tratamiento": "4. Destinataires et sous-traitants", "Los formularios de esta web se gestionan a través de": "Les formulaires de ce site sont gérés via", ", un servicio externo que actúa como encargado del tratamiento para hacernos llegar los mensajes por email, sin utilizar los datos para ningún otro fin. Ocean Immo no vende ni cede tus datos personales a terceros para uso comercial.": ", un service externe qui agit en tant que sous-traitant pour nous transmettre les messages par e-mail, sans utiliser les données à aucune autre fin. Ocean Immo ne vend ni ne cède vos données personnelles à des tiers à des fins commerciales.", "5. Conservación de los datos": "5. Conservation des données", "Tus datos se conservarán durante el tiempo necesario para atender tu consulta o gestión, y posteriormente durante los plazos legalmente exigibles, salvo que solicites su supresión con anterioridad.": "Vos données seront conservées pendant le temps nécessaire pour traiter votre demande, puis pendant les délais légalement requis, sauf si vous demandez leur suppression auparavant.", "6. Derechos del usuario": "6. Droits de l'utilisateur", "Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión, limitación, oposición y portabilidad, así como retirar el consentimiento prestado, escribiendo a": "Vous pouvez exercer à tout moment vos droits d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité, ainsi que retirer le consentement donné, en écrivant à", ", por correo postal a la dirección indicada arriba, o llamando al": ", par courrier postal à l'adresse indiquée ci-dessus, ou en appelant le", ". Asimismo, tienes derecho a presentar una reclamación ante la": ". Vous avez également le droit d'introduire une réclamation auprès de l'", "Agencia Española de Protección de Datos (AEPD)": "Agence espagnole de protection des données (AEPD)", "si consideras que no hemos atendido correctamente tu solicitud.": "si vous estimez que nous n'avons pas traité correctement votre demande.", "7. Medidas de seguridad": "7. Mesures de sécurité", "Ocean Immo aplica las medidas técnicas y organizativas necesarias para garantizar la seguridad de los datos personales y evitar su alteración, pérdida, tratamiento o acceso no autorizado.": "Ocean Immo applique les mesures techniques et organisationnelles nécessaires pour garantir la sécurité des données personnelles et empêcher leur altération, leur perte, ainsi que tout traitement ou accès non autorisé.", "8. Cambios en esta política": "8. Modifications de cette politique", "Ocean Immo podrá actualizar esta Política de Privacidad para adaptarla a novedades legislativas o cambios en el funcionamiento de la web. Cualquier modificación será publicada en esta misma página.": "Ocean Immo pourra mettre à jour cette politique de confidentialité pour l'adapter aux évolutions législatives ou aux changements dans le fonctionnement du site. Toute modification sera publiée sur cette même page."}, "en": {"Comprar": "Buy", "Alquilar": "Rent", "Vender tu casa": "Sell your home", "Nosotros": "About us", "Contacto": "Contact", "Llamar · 632 25 14 70": "Call · 632 25 14 70", "La nueva generación de agencias inmobiliarias": "The new generation of real estate agencies", "Tu hogar junto al": "Your home by the", "mar": "sea", "en la Costa Brava": "on the Costa Brava", "Compraventa y alquiler en Roses con trato cercano y atención en cuatro idiomas. Conocemos cada rincón porque llevamos aquí toda la vida.": "Sales and rentals in Roses with a personal touch and service in four languages. We know every corner because we've lived here all our lives.", "Ver propiedades en venta": "View properties for sale", "Ver alquileres": "View rentals", "Encuentra tu propiedad": "Find your property", "Busca entre nuestras viviendas en venta y alquiler en Roses y alrededores.": "Search our homes for sale and rent in Roses and the surrounding area.", "Tipo": "Type", "Cualquiera": "Any", "Piso": "Apartment", "Casa": "House", "Estudio": "Studio", "Terreno": "Land", "Local": "Commercial unit", "Habitaciones": "Bedrooms", "Precio máximo": "Max price", "Sin límite": "No limit", "Hasta 150.000 €": "Up to €150,000", "Hasta 250.000 €": "Up to €250,000", "Hasta 400.000 €": "Up to €400,000", "Hasta 600.000 €": "Up to €600,000", "Más de 600.000 €": "Over €600,000", "Buscar": "Search", "de conocimiento local en Roses": "of local knowledge in Roses", "propiedades gestionadas": "properties managed", "valoración media de clientes": "average client rating", "¿Qué necesitas?": "What do you need?", "Dos formas de vivir la Costa Brava": "Two ways to enjoy the Costa Brava", "Tanto si buscas comprar tu hogar frente al mar como si necesitas alquilar —de vacaciones, todo el año o un local—, te acompañamos en cada paso.": "Whether you want to buy your home by the sea or need to rent —for holidays, year-round or a commercial unit— we guide you every step of the way.", "Comprar y vender": "Buy and sell", "Compra tu casa junto al mar": "Buy your home by the sea", "Viviendas seleccionadas en Roses y alrededores, con acompañamiento completo en la compra: del NIE a las llaves.": "Selected homes in Roses and around, with full support throughout the purchase: from the NIE to the keys.", "Ver propiedades": "View properties", "Alquiler para cada necesidad": "A rental for every need", "Vacacional, de larga temporada (todo el año) y locales comerciales. Sea cual sea tu caso, encontramos la opción que encaja contigo.": "Holiday, long-term (year-round) and commercial units. Whatever your case, we'll find the option that fits you.", "Selección Ocean Immo": "Ocean Immo selection", "Propiedades destacadas": "Featured properties", "Una muestra de lo que tenemos disponible. Y como trabajamos con casi todo el mercado de la zona, si no ves lo que buscas, lo encontramos por ti.": "A sample of what we have available. And since we work with almost the entire local market, if you don't see what you're looking for, we'll find it for you.", "Venta": "Sale", "Alquiler": "Rent", "Ver detalles": "View details", "← Desliza para ver más propiedades →": "← Swipe to see more properties →", "Casa con vistas al mar y piscina": "House with sea views and pool", "Piso junto a los canales con terraza": "Apartment by the canals with terrace", "Apartamento a 2 min de la playa": "Apartment 2 min from the beach", "Villa moderna con jardín y garaje": "Modern villa with garden and garage", "Estudio en primera línea de canal": "Studio on the canal front", "Casa de pueblo rehabilitada con encanto": "Charming renovated village house", "Ático con terraza y vistas despejadas": "Penthouse with terrace and open views", "Parcela con proyecto y licencia": "Plot with project and permit", "Piso amplio para todo el año": "Spacious apartment, year-round", "Casa con jardín, larga temporada": "House with garden, long-term", "Local comercial a pie de calle": "Street-level commercial unit", "Local / oficina en zona comercial": "Unit / office in commercial area", "/ semana": "/ week", "/ mes": "/ month", "4 hab": "4 bed", "3 hab": "3 bed", "2 hab": "2 bed", "1 hab": "1 bed", "5 hab": "5 bed", "3 baños": "3 bath", "2 baños": "2 bath", "1 baño": "1 bath", "2 aseos": "2 WC", "1 aseo": "1 WC", "¿Quieres": "Do you want to", "vender": "sell", "tu propiedad?": "your property?", "Te damos una valoración gratuita y sin compromiso, basada en el conocimiento real del mercado de Roses. Sin sorpresas y con total transparencia.": "We give you a free, no-obligation valuation based on real knowledge of the Roses market. No surprises, full transparency.", "Valoración gratuita y sin compromiso": "Free valuation, no obligation", "Precio ajustado al mercado local real": "Price aligned with the real local market", "Difusión internacional en 4 idiomas": "International listing in 4 languages", "Te acompañamos hasta la firma": "We support you through to signing", "Solicita tu valoración": "Request your valuation", "Rellena estos datos y te contactamos en menos de 24h.": "Fill in these details and we'll contact you within 24h.", "Dirección de la propiedad": "Property address", "Tipo de vivienda": "Property type", "Selecciona…": "Select…", "Email o teléfono": "Email or phone", "Solicitar valoración gratuita": "Request free valuation", "Por qué Ocean Immo": "Why Ocean Immo", "Cercanía de barrio, mentalidad nueva": "Neighborhood closeness, fresh mindset", "En Ocean Immo apostamos por una atención personalizada, una comunicación clara y una forma de trabajar actual. Nos implicamos en cada propiedad y acompañamos a cada cliente durante todo el proceso.": "At Ocean Immo, we focus on personalised attention, clear communication and a modern way of working. We get involved in every property and support each client throughout the whole process.", "Trato cercano y personalizado": "Personal, close attention", "No eres un número. Te escuchamos y adaptamos cada gestión a lo que necesitas de verdad.": "You're not a number. We listen and tailor everything to what you really need.", "Atención en tu idioma": "Service in your language", "Español, catalán, francés e inglés. Te entendemos y te acompañamos sin barreras.": "Spanish, Catalan, French and English. We understand you and guide you with no barriers.", "Conocimiento local de Roses": "Local knowledge of Roses", "Más de 26 años viviendo aquí. Conocemos cada calle, cada barrio y cada oportunidad de la Costa Brava.": "Over 26 years living here. We know every street, every neighborhood and every opportunity on the Costa Brava.", "Te acompañamos en todo": "We guide you all the way", "Del NIE a los impuestos y la firma ante notario: te guiamos en todo el proceso de compra en España.": "From the NIE to taxes and signing before a notary: we guide you through the whole buying process in Spain.", "Tenemos acceso a la mayoría de propiedades del mercado en la zona": "We have access to most of the properties on the local market", "Alba & Daniel, al frente de Ocean Immo en Roses": "Alba & Daniel, leading Ocean Immo in Roses", "Foto del equipo próximamente": "Team photo coming soon", "Una agencia hecha en Roses": "An agency made in Roses", "Ocean Immo nace con una idea clara: ser": "Ocean Immo was born with one clear idea: to be", "la nueva generación de agencias inmobiliarias": "the new generation of real estate agencies", "de la Costa Brava. Una forma de trabajar que combina la cercanía de siempre con una mentalidad fresca, digital y multilingüe.": "of the Costa Brava. A way of working that combines lifelong closeness with a fresh, digital and multilingual mindset.", "Detrás de Ocean Immo estamos": "Behind Ocean Immo are", "Alba y Daniel": "Alba and Daniel", ", con más de 26 años de experiencia viviendo en Roses y un profundo conocimiento de nuestro entorno. Conocemos lo que hace especial a esta zona y entendemos lo que busca cada persona que confía en nosotros. Por eso cuidamos cada propiedad y cada proceso de principio a fin, ofreciendo un servicio cercano, personalizado y profesional.": ", with over 26 years of experience living in Roses and a deep knowledge of our surroundings. We know what makes this area special and understand what each person who trusts us is looking for. That's why we take care of every property and every step of the process, from start to finish, offering a close, personalised and professional service.", "Lo que dicen de nosotros": "What they say about us", "Clientes que ya tienen su hogar": "Clients who already have their home", "Valoración en Google": "Google rating", "Nos ayudaron a comprar nuestro apartamento desde Francia y todo fue impecable. Nos atendieron en francés y resolvieron cada duda con paciencia.": "They helped us buy our apartment from France and everything was flawless. They assisted us in French and answered every question patiently.", "Compra en Santa Margarida": "Purchase in Santa Margarida", "Gestión del alquiler de nuestra casa perfecta. Profesionales, cercanos y siempre disponibles. Los recomiendo totalmente.": "Management of our home rental was perfect. Professional, friendly and always available. I fully recommend them.", "Alquiler en Empuriabrava": "Rental in Empuriabrava", "Vendimos nuestro piso en tiempo récord y al precio que nos dijeron. Conocen el mercado de Roses de verdad. Un trato de diez.": "We sold our flat in record time and at the price they quoted. They really know the Roses market. Top-notch service.", "Venta en Roses Centro": "Sale in Roses Centro", "Guía del comprador internacional": "International buyer's guide", "Comprar en España, paso a paso": "Buying in Spain, step by step", "Resolvemos las dudas más habituales de quienes compran una vivienda en la Costa Brava desde el extranjero.": "We answer the most common questions from those buying a home on the Costa Brava from abroad.", "Cómo comprar una vivienda siendo extranjero": "How to buy a home as a foreigner", "Todo lo que necesitas saber antes de dar el paso: requisitos, plazos y a qué prestar atención.": "Everything you need to know before taking the step: requirements, timelines and what to watch out for.", "Leer más": "Read more", "El NIE y los impuestos, paso a paso": "The NIE and taxes, step by step", "Qué es el NIE, cómo obtenerlo y qué impuestos debes prever al comprar en España.": "What the NIE is, how to get it and which taxes to expect when buying in Spain.", "Documentación necesaria": "Required documents", "La lista completa de documentos para que tu compra vaya sobre ruedas, sin sorpresas de última hora.": "The full list of documents so your purchase goes smoothly, with no last-minute surprises.", "Sé el primero en ver las nuevas propiedades": "Be the first to see new properties", "Suscríbete y recibe en primicia las viviendas que entran en nuestra cartera, antes que nadie.": "Subscribe and be the first to see the homes entering our portfolio, before anyone else.", "Suscribirme": "Subscribe", "Hablemos de tu proyecto": "Let's talk about your project", "Cuéntanos qué buscas y te respondemos lo antes posible, en tu idioma.": "Tell us what you're looking for and we'll reply as soon as possible, in your language.", "Nombre": "Name", "Email": "Email", "Teléfono": "Phone", "Mensaje": "Message", "Enviar mensaje": "Send message", "Oficina": "Office", "Horario": "Hours", "Lunes a domingo": "Monday to Sunday", "Escríbenos por WhatsApp": "Message us on WhatsApp", "Volver al inicio": "Back to home", "Propiedades en venta": "Properties for sale", "Viviendas seleccionadas en Roses y alrededores. Y como trabajamos con casi todo el mercado de la zona, si no ves lo que buscas, lo encontramos por ti.": "Selected homes in Roses and around. And since we work with almost the entire local market, if you don't see what you're looking for, we'll find it for you.", "Precio": "Price", "Hasta 300.000 €": "Up to €300,000", "Hasta 500.000 €": "Up to €500,000", "Más de 500.000 €": "Over €500,000", "Mostrando 6 propiedades en venta": "Showing 6 properties for sale", "Alquileres": "Rentals", "Alquiler vacacional, de larga temporada (todo el año) y locales comerciales. Sea cual sea tu caso, encontramos la opción que encaja contigo.": "Holiday, long-term (year-round) and commercial rentals. Whatever your case, we'll find the option that fits you.", "Modalidad": "Rental type", "Todas": "All", "Vacacional": "Holiday", "Todo el año": "Year-round", "Local comercial": "Commercial unit", "Mostrando 6 alquileres disponibles": "Showing 6 available rentals", "Volver": "Back", "Descripción": "Description", "Características": "Features", "Ubicación": "Location", "¿Te interesa esta propiedad?": "Interested in this property?", "Solicita más información sin compromiso.": "Request more information, no obligation.", "Solicitar información": "Request information", "Tu agencia inmobiliaria en Roses. Compraventa y alquiler en la Costa Brava, con atención en cuatro idiomas.": "Your real estate agency in Roses. Sales and rentals on the Costa Brava, with service in four languages.", "Explora": "Explore", "Propiedades": "Properties", "Idioma": "Language", "Datos de la agencia": "Agency details", "© 2025 Ocean Immo. Todos los derechos reservados.": "© 2025 Ocean Immo. All rights reserved.", "Aviso legal": "Legal notice", "Privacidad": "Privacy", "Cookies": "Cookies", "PH::Calle, número, zona": "Street, number, area", "PH::Para poder contactarte": "So we can contact you", "PH::Tu correo electrónico": "Your email address", "PH::Tu nombre": "Your name", "PH::¿En qué podemos ayudarte?": "How can we help you?", "Servicios": "Services", "Nuestros servicios": "Our services", "Además de comprar, vender y alquilar, te ayudamos con las gestiones que más dudas generan al instalarte o invertir en España.": "Beyond buying, selling and renting, we help with the paperwork that raises the most questions when settling in or investing in Spain.", "Valoraciones gratuitas y sin compromiso": "Free, no-obligation valuations", "Te decimos el valor real de tu propiedad en el mercado de Roses, sin coste y sin ningún compromiso por tu parte.": "We tell you the real value of your property on the Roses market, at no cost and with no obligation on your part.", "Solicitar valoración": "Request a valuation", "¿Necesitas obtener tu NIE en España?": "Do you need to get your NIE in Spain?", "Te acompañamos en todo el trámite del Número de Identidad de Extranjero, paso imprescindible para comprar, trabajar o instalarte aquí.": "We guide you through the entire process of getting your Foreigner ID Number, an essential step to buy, work or settle here.", "Más información": "More information", "Cédula de habitabilidad": "Habitability certificate", "Valoración gratuita": "Free valuation", "Gestión del NIE": "NIE processing", "Gestionamos la cédula de habitabilidad de tu vivienda, un documento clave para vender, alquilar o dar de alta los suministros.": "We handle your property's habitability certificate, a key document for selling, renting or setting up utilities.", "Certificado energético": "Energy performance certificate", "Tramitamos el certificado de eficiencia energética, obligatorio para vender o alquilar cualquier propiedad en España.": "We arrange the energy efficiency certificate, mandatory to sell or rent any property in Spain.", "Seguros": "Insurance", "Te ayudamos a contratar el seguro de hogar, vida o comunidad que mejor se adapta a tu propiedad, con las mejores condiciones.": "We help you take out the home, life or community insurance that best suits your property, on the best terms.", "Hipotecas": "Mortgages", "Te ayudamos a encontrar y tramitar la hipoteca más ventajosa para tu compra, acompañándote en todo el proceso.": "We help you find and arrange the best mortgage for your purchase, guiding you through the whole process.", "años": "years", "idiomas": "languages", "Quiero reservar una visita a esta propiedad": "I'd like to book a visit to this property", "Fecha preferida": "Preferred date", "Solicitar visita": "Request a visit", "Te confirmaremos la visita por WhatsApp o email lo antes posible.": "We'll confirm the visit via WhatsApp or email as soon as possible.", "Hora preferida": "Preferred time", "Indica al menos un email o un teléfono de contacto.": "Please provide at least an email or a phone number.", "Una guía clara con los pasos reales que sigue un comprador internacional en la Costa Brava, de principio a fin.": "A clear guide with the real steps an international buyer follows on the Costa Brava, from start to finish.", "Comprar una vivienda en España siendo extranjero es un proceso perfectamente accesible, con o sin residencia. No necesitas ser residente para comprar: cada año cientos de personas de Francia, Alemania, Reino Unido y otros países compran en Roses y la Costa Brava. Estos son los pasos reales que seguirás.": "Buying a home in Spain as a foreigner is a perfectly accessible process, with or without residency. You don't need to be a resident to buy: every year hundreds of people from France, Germany, the UK and other countries buy in Roses and the Costa Brava. These are the real steps you'll follow.", "1. Obtén tu NIE": "1. Get your NIE", "El NIE (Número de Identidad de Extranjero) es el primer paso y es obligatorio para cualquier compra. Sin él no puedes firmar ni ante notario ni pagar impuestos. Se puede tramitar en un consulado español en tu país o ya en España, en comisaría o a través de un representante autorizado.": "The NIE (Foreigner ID Number) is the first step and is mandatory for any purchase. Without it you can't sign before a notary or pay taxes. It can be arranged at a Spanish consulate in your country, or already in Spain at a police station or through an authorised representative.", "2. Abre una cuenta bancaria en España": "2. Open a Spanish bank account", "La necesitarás para pagar la compra, los impuestos y los suministros de la vivienda. La mayoría de bancos la abren con tu NIE, pasaporte y un justificante de ingresos. Nosotros podemos orientarte hacia bancos habituados a trabajar con clientes internacionales.": "You'll need it to pay for the purchase, taxes and utilities. Most banks open one with your NIE, passport and proof of income. We can point you toward banks used to working with international clients.", "3. Firma el contrato de arras": "3. Sign the deposit contract (arras)", "Antes de la escritura final, es habitual firmar un contrato de arras: reserva la propiedad a tu nombre a cambio de una señal (normalmente el 10% del precio), con las condiciones ya pactadas. Te acompañamos en la redacción para proteger tus intereses.": "Before the final deed, it's common to sign a deposit contract (arras): it reserves the property in your name in exchange for a deposit (usually 10% of the price), with terms already agreed. We help draft it to protect your interests.", "4. Impuestos y gastos de la compra": "4. Taxes and costs of the purchase", "Debes prever el Impuesto de Transmisiones Patrimoniales (o IVA si es obra nueva), el Impuesto de Actos Jurídicos Documentados en algunos casos, notaría, registro de la propiedad y gestoría. En conjunto, calcula entre un 10% y un 13% adicional sobre el precio de compra.": "You should budget for the Property Transfer Tax (or VAT for new builds), Stamp Duty in some cases, notary, land registry and administrative fees. Overall, expect an extra 10% to 13% on top of the purchase price.", "5. Firma ante notario e inscripción": "5. Signing before a notary and registration", "La compra se formaliza con la firma de la escritura pública ante notario. Después, se inscribe en el Registro de la Propiedad, momento en el que la vivienda queda legalmente a tu nombre. Nosotros te acompañamos en cada cita, traduciendo y resolviendo dudas en tu idioma.": "The purchase is formalised by signing the public deed before a notary. It's then registered at the Land Registry, at which point the property is legally yours. We accompany you to every appointment, translating and answering questions in your language.", "¿Quieres que te acompañemos en tu compra?": "Would you like us to guide you through your purchase?", "Te guiamos en cada paso, desde el NIE hasta la firma, en tu idioma.": "We guide you every step of the way, from the NIE to signing, in your language.", "Hablar con Ocean Immo": "Talk to Ocean Immo", "Todo lo que necesitas saber sobre el NIE y la fiscalidad de comprar una propiedad en España desde el extranjero.": "Everything you need to know about the NIE and the tax side of buying a property in Spain from abroad.", "¿Qué es el NIE y para qué sirve?": "What is the NIE and what is it for?", "El NIE (Número de Identidad de Extranjero) es el identificador fiscal que necesita cualquier persona extranjera para operaciones legales en España: comprar una vivienda, abrir una cuenta bancaria, contratar suministros o pagar impuestos. Es obligatorio, no opcional.": "The NIE (Foreigner ID Number) is the tax identifier any foreign national needs for legal transactions in Spain: buying a home, opening a bank account, setting up utilities or paying taxes. It's mandatory, not optional.", "Cómo solicitar el NIE": "How to apply for the NIE", "Tienes dos vías:": "You have two options:", "En el consulado español de tu país de residencia, antes de viajar": "At the Spanish consulate in your country of residence, before travelling", "En España, en una comisaría de policía con cita previa, o mediante representante autorizado con poder notarial": "In Spain, at a police station by appointment, or through an authorised representative with a notarial power of attorney", "Documentación necesaria para el NIE": "Documents required for the NIE", "Pasaporte en vigor": "Valid passport", "Formulario oficial (EX-15) cumplimentado": "Completed official form (EX-15)", "Justificación del motivo de la solicitud (ej. compra de vivienda)": "Justification for the request (e.g. property purchase)", "Tasa administrativa abonada": "Administrative fee paid", "Impuestos al comprar una vivienda": "Taxes when buying a home", "Los principales impuestos que debes prever son:": "The main taxes to expect are:", "ITP (Impuesto de Transmisiones Patrimoniales) en segunda mano, variable según Cataluña": "Property Transfer Tax (ITP) for resale homes, which varies in Catalonia", "IVA + AJD si es vivienda de obra nueva": "VAT + Stamp Duty for new-build homes", "Plusvalía municipal, normalmente a cargo del vendedor": "Municipal capital gains tax, usually paid by the seller", "IBI (Impuesto de Bienes Inmuebles), anual, desde el momento de la compra": "Property Tax (IBI), annual, from the moment of purchase", "Si eres no residente fiscal": "If you are a non-tax-resident", "Si no resides en España, deberás presentar anualmente el Modelo 210 del IRNR (Impuesto sobre la Renta de No Residentes), incluso si no alquilas la vivienda. Te podemos poner en contacto con gestorías especializadas en no residentes.": "If you don't live in Spain, you'll need to file the Modelo 210 non-resident income tax return every year, even if you don't rent out the property. We can put you in touch with advisors specialised in non-residents.", "¿Dudas sobre tu caso concreto?": "Questions about your specific case?", "Cada situación fiscal es distinta. Cuéntanos la tuya y te orientamos sin compromiso.": "Every tax situation is different. Tell us about yours and we'll advise you with no obligation.", "Documentación del comprador": "Buyer's documentation", "NIE (Número de Identidad de Extranjero)": "NIE (Foreigner ID Number)", "Pasaporte o DNI en vigor": "Valid passport or ID card", "Justificante del origen de los fondos (para prevención de blanqueo)": "Proof of the source of funds (for anti-money-laundering checks)", "Cuenta bancaria española activa": "Active Spanish bank account", "Documentación de la propiedad": "Property documentation", "Nota simple actualizada del Registro de la Propiedad": "Up-to-date land registry extract (nota simple)", "Cédula de habitabilidad vigente": "Valid habitability certificate", "Certificado de eficiencia energética": "Energy performance certificate", "Último recibo del IBI pagado": "Last paid property tax (IBI) receipt", "Certificado de estar al corriente de pago de la comunidad de propietarios": "Certificate of no outstanding debts with the homeowners' association", "Documentación adicional según el caso": "Additional documents depending on the case", "Poder notarial, si no puedes firmar en persona": "Power of attorney, if you can't sign in person", "Certificado de no residente fiscal, si aplica": "Non-tax-residency certificate, if applicable", "Traducción jurada de documentos extranjeros, si el notario la requiere": "Sworn translation of foreign documents, if required by the notary", "Checklist final antes de firmar": "Final checklist before signing", "Antes de la firma ante notario, en Ocean Immo revisamos contigo que toda esta documentación esté en regla, para que la firma sea un trámite tranquilo y sin sobresaltos de última hora.": "Before signing at the notary, at Ocean Immo we check with you that all this documentation is in order, so the signing is a calm process with no last-minute surprises.", "¿Quieres que revisemos tu documentación?": "Would you like us to review your documents?", "Te ayudamos a reunir y comprobar todo lo necesario antes de firmar.": "We help you gather and check everything you need before signing.", "Propiedades similares": "Similar properties", "Ver todas las propiedades en": "See all properties in", "Ver todas las propiedades en venta": "See all properties for sale", "Otras propiedades que también te pueden interesar.": "Other properties you might also be interested in.", "Gracias Alba y Dani por acompañarnos durante la compra de nuestro piso. Habéis sido superatentos y profesionales. Muchas gracias por todo.": "Thank you Alba and Dani for guiding us through the purchase of our flat. You were extremely attentive and professional. Thank you so much for everything.", "Compra de vivienda · Google": "Home purchase · Google", "Primera vivienda · Google": "First home · Google", "Compra en Roses · Google": "Purchase in Roses · Google", "Compra de terreno · Google": "Land purchase · Google", "Alquiler vacacional · Google": "Holiday rental · Google", "Alba y su equipo nos facilitaron la entrada al piso. Además nos atendieron en una emergencia. Super flexibles": "Alba and her team made it easy for us to get into the flat. They also helped us with an emergency. Super flexible", "Alquiler · Google": "Rental · Google", "Certificación energética": "Energy certificate", "Consumo energético": "Energy consumption", "Emisiones CO₂": "CO₂ emissions", "Vendido": "Sold", "Reservado": "Reserved", "Esta propiedad ya no está disponible": "This property is no longer available", "Se ha vendido recientemente. Echa un vistazo a las propiedades similares más abajo, o contáctanos para encontrar algo parecido.": "It was recently sold. Take a look at similar properties below, or contact us to find something similar.", "Población": "Town", "Todas las poblaciones": "All towns", "Fundadora": "Founder", "Cofundadora de Ocean Immo": "Co-founder of Ocean Immo", "Fundador": "Founder", "Cofundador de Ocean Immo": "Co-founder of Ocean Immo", "Agente Inmobiliario": "Real estate agent", "Buscar por referencia": "Search by reference", "No hemos encontrado ninguna propiedad con esa referencia.": "We couldn't find any property with that reference.", "PH::Ej. RP0022": "E.g. RP0022", "¡Gracias! Solicitud enviada.": "Thank you! Request sent.", "Te contactaremos en menos de 24h con la valoración de tu propiedad.": "We'll contact you within 24h with your property's valuation.", "¡Gracias! Mensaje enviado.": "Thank you! Message sent.", "Te responderemos lo antes posible, en tu idioma.": "We'll get back to you as soon as possible, in your language.", "No se pudo enviar. Prueba de nuevo o escríbenos por WhatsApp.": "Couldn't send it. Try again or message us on WhatsApp.", "Nos pondremos en contacto contigo lo antes posible.": "We'll get in touch with you as soon as possible.", "Amarre": "Mooring", "Otros": "Other", "Ático": "Penthouse", "Dúplex": "Duplex", "Garaje / Parking": "Garage / Parking", "Compra tu casa en la Costa Brava": "Buy your home on the Costa Brava", "Te acompañamos en todo el proceso de compra de tu vivienda en Roses y alrededores, con acompañamiento completo de principio a fin.": "We'll guide you through the entire process of buying your home in Roses and the surrounding area, from start to finish.", "Encuentra lo que buscas en la Costa Brava": "Find what you're looking for on the Costa Brava", "Viviendas listas para entrar a vivir, o terrenos para construir el proyecto que imaginas. Te acompañamos en todo el proceso.": "Move-in ready homes, or plots of land to build the project you have in mind. We'll guide you through the whole process.", "Terrenos y parcelas": "Land and plots", "Ver terrenos": "View land", "Solares urbanos y fincas rústicas en Roses y alrededores. Cada terreno tiene su propia normativa: te asesoramos sobre las posibilidades reales de cada parcela.": "Urban plots and rural estates in Roses and around. Each plot has its own regulations: we'll advise you on the real possibilities for each one.", "Terrenos en la Costa Brava": "Land on the Costa Brava", "Certificado energético en Roses y la Costa Brava": "Energy performance certificate in Roses and the Costa Brava", "Gestionamos por ti el certificado de eficiencia energética, obligatorio para vender o alquilar cualquier vivienda en España.": "We arrange your energy performance certificate, mandatory to sell or rent any property in Spain.", "¿Qué es el certificado energético?": "What is the energy performance certificate?", "Es un informe oficial que evalúa el consumo de energía de tu inmueble y le asigna una calificación (de la A a la G). Es obligatorio desde 2013 y debe estar disponible antes de anunciar la vivienda o de firmar un contrato de compraventa o alquiler.": "It's an official report that assesses your property's energy consumption and gives it a rating (from A to G). It's been mandatory since 2013 and must be available before advertising the property or signing a sale or rental contract.", "¿Por qué necesitas este certificado?": "Why do you need this certificate?", "Es obligatorio": "It's mandatory", "para vender o alquilar cualquier propiedad": "to sell or rent any property", "Evita sanciones": "It avoids fines", "y garantiza que tu vivienda cumple con la normativa vigente": "and ensures your property meets current regulations", "Transparencia:": "Transparency:", "informa al comprador o inquilino sobre el consumo energético del inmueble": "it informs the buyer or tenant about the property's energy consumption", "¿Necesitas el certificado energético de tu vivienda?": "Need your property's energy certificate?", "Te lo gestionamos de principio a fin, sin que tengas que hacer nada más que abrirle la puerta al técnico.": "We handle it from start to finish — all you need to do is let the technician in.", "Solicitar certificado": "Request certificate", "Gestión del NIE en Roses y la Costa Brava": "NIE processing in Roses and the Costa Brava", "Te acompañamos en todo el trámite del Número de Identidad de Extranjero, el primer paso imprescindible para comprar, trabajar o instalarte en España.": "We guide you through the entire process of getting your Foreigner ID Number, the essential first step to buy, work or settle in Spain.", "¿Qué es el NIE?": "What is the NIE?", "El NIE (Número de Identidad de Extranjero) es el identificador fiscal que necesita cualquier persona extranjera para realizar operaciones legales en España: comprar una vivienda, abrir una cuenta bancaria, firmar ante notario o pagar impuestos. Es obligatorio, no un trámite opcional.": "The NIE (Foreigner ID Number) is the tax identifier any foreign national needs to carry out legal transactions in Spain: buying a property, opening a bank account, signing before a notary or paying taxes. It's mandatory, not optional.", "Cómo te ayudamos en Ocean Immo": "How we help at Ocean Immo", "Te acompañamos en todo el proceso, de principio a fin, sin dejarte solo en ningún paso:": "We're with you throughout the whole process, from start to finish, never leaving you on your own:", "Te decimos exactamente qué vía te conviene según tu situación (consulado en tu país, o representante autorizado en España)": "We tell you exactly which route suits your situation (a consulate in your country, or an authorised representative in Spain)", "Preparamos contigo toda la documentación y el formulario oficial": "We prepare all the paperwork and the official form together with you", "Si lo necesitas, gestionamos el trámite mediante representante autorizado, sin que tengas que desplazarte": "If needed, we handle the process through an authorised representative, so you don't have to travel", "En definitiva: te acompañamos en absolutamente todo el proceso, para que no tengas que preocuparte por nada.": "In short: we're with you through absolutely the whole process, so you don't have to worry about a thing.", "Plazos habituales": "Typical timeframes", "El plazo puede variar según la comisaría o consulado, pero en Roses y la comarca del Alt Empordà suele resolverse en unas semanas. Te recomendamos iniciarlo en cuanto decidas seguir adelante con la compra, para que no te frene en ningún momento del proceso.": "Timeframes can vary by police station or consulate, but in Roses and the Alt Empordà area it's usually sorted out within a few weeks. We recommend starting it as soon as you decide to go ahead with the purchase, so it never holds up the process.", "¿Necesitas tramitar tu NIE?": "Need to get your NIE sorted?", "Te acompañamos en cada paso, en tu idioma, para que sea rápido y sin complicaciones.": "We're with you every step of the way, in your language, so it's quick and hassle-free.", "Cédula de habitabilidad en Roses y la Costa Brava": "Habitability certificate in Roses and the Costa Brava", "¿Qué es la cédula de habitabilidad?": "What is the habitability certificate?", "Es un documento oficial que acredita que una vivienda cumple los requisitos mínimos de habitabilidad: superficie útil, ventilación, instalaciones básicas, seguridad y salubridad. Es obligatoria para vender, alquilar o dar de alta los suministros de luz, agua y gas.": "It's an official document that certifies a property meets the minimum habitability requirements: usable floor space, ventilation, basic facilities, safety and hygiene. It's mandatory to sell, rent or set up electricity, water and gas.", "¿Por qué es importante?": "Why does it matter?", "Obligatoria por ley": "Legally required", "para vender o transmitir una vivienda": "to sell or transfer a property", "y problemas legales durante la venta o alquiler": "and legal issues during a sale or rental", "Facilita los trámites": "It makes things easier", "con las compañías de luz, agua y gas": "with the electricity, water and gas companies", "¿Necesitas la cédula de tu vivienda?": "Need your property's certificate?", "Te decimos si sigue vigente y, si no, nos encargamos de tramitarla de nuevo.": "We'll tell you if it's still valid and, if not, we'll arrange a new one for you.", "Valoración gratuita de tu vivienda en Roses y la Costa Brava": "Free valuation of your property in Roses and the Costa Brava", "¿Por qué una valoración gratuita?": "Why a free valuation?", "Antes de vender, es normal tener dudas sobre el precio real de tu vivienda. Una valoración ajustada al mercado local evita dos errores habituales: pedir de más (la propiedad se queda meses sin moverse) o pedir de menos (dejar dinero sobre la mesa).": "Before selling, it's normal to have doubts about your property's real price. A valuation matched to the local market avoids two common mistakes: asking too much (the property sits unsold for months) or too little (leaving money on the table).", "Qué tenemos en cuenta": "What we take into account", "Ventas reales recientes de propiedades comparables en tu zona (no solo precios de anuncio)": "Recent actual sales of comparable properties in your area (not just asking prices)", "Estado de conservación, orientación, vistas y características propias de la vivienda": "Condition, orientation, views and features specific to your property", "Demanda actual en tu barrio o población concreta": "Current demand in your specific neighbourhood or town", "Y muchos más factores — cada vivienda es distinta, así que afinamos la valoración con todo lo que hace única a la tuya.": "And many more factors — every property is different, so we fine-tune the valuation with everything that makes yours unique.", "Cómo funciona": "How it works", "Nos escribes con la dirección de tu propiedad, si puede ser con algunos datos básicos (m², habitaciones, estado). En menos de 24h te contactamos para concretar una visita o, si lo prefieres, te damos una primera estimación por teléfono o WhatsApp. Sin compromiso de venta por tu parte en ningún momento.": "You get in touch with your property's address and, if possible, a few basics (m², bedrooms, condition). We'll contact you within 24h to arrange a visit or, if you prefer, give you a first estimate over the phone or WhatsApp. No obligation to sell at any point.", "¿Quieres saber cuánto vale tu propiedad?": "Want to know what your property is worth?", "Pide tu valoración gratuita, sin ningún compromiso.": "Request your free valuation, with no obligation.", "Seguros en Roses y la Costa Brava": "Insurance in Roses and the Costa Brava", "Te ayudamos a contratar cualquier tipo de seguro para tu propiedad y tu día a día, con las mejores condiciones del mercado.": "We help you take out any type of insurance for your property and everyday life, on the best terms available.", "Todo tipo de seguros, en un mismo sitio": "Every type of insurance, in one place", "Da igual lo que necesites asegurar — te lo gestionamos con la mejor compañía para tu caso.": "Whatever you need to insure, we'll arrange it with the best provider for your case.", "Hogar": "Home", "Vida": "Life", "Coche": "Car", "Moto": "Motorbike", "Salud": "Health", "Decesos": "Funeral", "Viaje": "Travel", "Embarcaciones": "Boat", "Dental": "Dental", "Mascotas": "Pet", "Responsabilidad civil": "Liability", "Ahorro e inversión": "Savings & investment", "No solo seguros de hogar": "Not just home insurance", "Aunque lo más habitual es que nos preguntes por el seguro de tu vivienda, en Ocean Immo te ayudamos a contratar cualquier tipo de seguro, no solo el del hogar:": "While you'll most often ask us about home insurance, at Ocean Immo we help you take out any type of insurance, not just for your home:", "Hogar (vivienda habitual, segunda residencia o alquiler)": "Home (primary residence, second home or rental)", "Comunidad de propietarios": "Homeowners' association", "Coche y moto": "Car and motorbike", "Y muchos más — si necesitas asegurar algo que no ves en la lista, pregúntanos igualmente.": "And many more — if you need to insure something not on the list, ask us anyway.", "Te ponemos en contacto con corredurías de seguros de confianza que trabajan habitualmente con propietarios de la zona, para cualquier tipo de póliza que necesites, y comparas condiciones reales sin tener que buscar tú mismo entre decenas de opciones.": "We put you in touch with trusted insurance brokers who regularly work with local property owners, for any policy you need, and you compare real terms without having to search through dozens of options yourself.", "¿Quieres asegurar tu vivienda en Roses?": "Want to insure your property in Roses?", "Te ayudamos a comparar y contratar el seguro que mejor encaja contigo, con un estudio totalmente gratuito y sin compromiso.": "We help you compare and take out the policy that fits you best, with a completely free, no-obligation review.", "Hipotecas en Roses y la Costa Brava": "Mortgages in Roses and the Costa Brava", "Comparamos con toda la banca para ti": "We compare the whole banking market for you", "Trabajamos con brokers que negocian tu hipoteca con las principales entidades del mercado español.": "We work with brokers who negotiate your mortgage with the leading lenders in the Spanish market.", "¿Por qué buscar tu hipoteca con nosotros?": "Why look for your mortgage with us?", "Ir banco por banco tú solo tiene un coste real: cada entidad te da sus propias condiciones, y sin comparar de verdad es fácil quedarte con la primera oferta sin saber si es la mejor que podrías conseguir. Trabajando con nosotros:": "Going bank to bank on your own has a real cost: each lender gives you its own terms, and without properly comparing, it's easy to settle for the first offer without knowing whether it's the best you could get. Working with us:", "Comparamos varias entidades a la vez, no solo una": "We compare several lenders at once, not just one", "Negociamos en tu nombre con brokers que tratan con estos bancos habitualmente": "We negotiate on your behalf with brokers who regularly deal with these banks", "Te ahorramos tiempo y visitas innecesarias a sucursales": "We save you time and unnecessary branch visits", "Asesoramiento sin coste — decides tú, con toda la información encima de la mesa": "Free advice — you decide, with all the information on the table", "Hipoteca joven: te ayudamos a llegar al 100%": "Young buyer mortgage: we help you reach 100%", "Si eres joven y compras tu primera vivienda habitual, existen ayudas públicas (en Cataluña y a nivel estatal) que, bien combinadas, pueden permitirte acceder a una hipoteca al 100% sin tener que aportar la entrada de tu bolsillo. El problema es que no son automáticas: hay requisitos de edad, ingresos, precio de la vivienda y documentación que hay que cumplir y tramitar bien para que la operación no se caiga por el camino. Ahí es donde entramos nosotros:": "If you're young and buying your first primary home, public schemes exist (in Catalonia and nationally) that, combined, can get you a 100% mortgage with no deposit of your own. The catch is they're not automatic: there are age, income, property price and paperwork requirements that need to be met and handled properly so the deal doesn't fall through. That's where we come in:", "Te decimos si tu perfil encaja con estas ayudas antes de que pierdas tiempo": "We tell you if your profile fits these schemes before you waste any time", "Te acompañamos en toda la tramitación, junto con el resto de gestiones": "We support you through the whole process, alongside all the other paperwork", "Coordinamos con el banco y con la administración para que todas las piezas encajen a tiempo": "We coordinate with the bank and the authorities so everything falls into place on time", "Tipo fijo, variable o mixto": "Fixed, variable or mixed rate", "No hay una opción mejor para todo el mundo — depende de tu situación y de lo que busques:": "There's no single best option for everyone — it depends on your situation and what you're after:", "Fijo:": "Fixed:", "la cuota no cambia en toda la vida del préstamo, pase lo que pase con los tipos de interés": "the payment stays the same for the whole life of the loan, whatever happens to interest rates", "Variable:": "Variable:", "la cuota se revisa periódicamente según el euríbor, puede subir o bajar": "the payment is reviewed periodically based on the Euribor, and can go up or down", "Mixto:": "Mixed:", "un primer tramo a tipo fijo y, después, el resto a variable": "an initial fixed-rate period, followed by the rest at a variable rate", "Te explicamos las ventajas de cada una para tu caso concreto, sin que tengas que decidir a ciegas.": "We explain the pros of each for your specific case, so you're never deciding blind.", "¿Necesitas financiación para tu compra?": "Need financing for your purchase?", "Te ayudamos a encontrar la hipoteca que mejor encaja con tu situación.": "We help you find the mortgage that best fits your situation.", "Simulador de hipoteca": "Mortgage calculator", "Calcula una estimación orientativa de la cuota mensual para esta propiedad.": "Get a rough estimate of the monthly payment for this property.", "Precio de la vivienda": "Property price", "Entrada": "Down payment", "Interés anual (%)": "Annual interest rate (%)", "Plazo (años)": "Term (years)", "Cuota mensual estimada": "Estimated monthly payment", "Importe a financiar": "Amount to finance", "Entrada necesaria": "Down payment required", "Total a pagar (intereses incl.)": "Total to pay (interest included)", "Estimación orientativa sin validez contractual. La cuota real depende del banco, tu perfil financiero y las condiciones del momento.": "Rough estimate with no contractual value. The actual payment depends on the bank, your financial profile and current conditions.", "Habla con nuestro asesor hipotecario": "Talk to our mortgage advisor", "Introducción de datos": "Enter your details", "Resultado": "Result", "Importe del inmueble": "Property price", "Importe de entrada": "Down payment amount", "(si procede)": "(if applicable)", "Valor de su vivienda a cambio": "Value of your property in part-exchange", "Interés anual": "Annual interest rate", "Plazo de amortización": "Repayment term", "Cuota mensual": "Monthly payment", "Número de recibos": "Number of payments", "Total a pagar": "Total to pay", "Calcular": "Calculate", "10 años": "10 years", "15 años": "15 years", "20 años": "20 years", "25 años": "25 years", "30 años": "30 years", "35 años": "35 years", "40 años": "40 years", "1 año": "1 year", "2 años": "2 years", "3 años": "3 years", "4 años": "4 years", "5 años": "5 years", "6 años": "6 years", "7 años": "7 years", "8 años": "8 years", "9 años": "9 years", "11 años": "11 years", "12 años": "12 years", "13 años": "13 years", "14 años": "14 years", "16 años": "16 years", "17 años": "17 years", "18 años": "18 years", "19 años": "19 years", "21 años": "21 years", "22 años": "22 years", "23 años": "23 years", "24 años": "24 years", "26 años": "26 years", "27 años": "27 years", "28 años": "28 years", "29 años": "29 years", "31 años": "31 years", "32 años": "32 years", "33 años": "33 years", "34 años": "34 years", "36 años": "36 years", "37 años": "37 years", "38 años": "38 years", "39 años": "39 years", "41 años": "41 years", "42 años": "42 years", "43 años": "43 years", "44 años": "44 years", "45 años": "45 years", "46 años": "46 years", "47 años": "47 years", "48 años": "48 years", "49 años": "49 years", "50 años": "50 years", "* Campo opcional": "* Optional field", "Compartir": "Share", "Enlace copiado": "Link copied", "Compraventa en Roses con trato cercano y atención en cuatro idiomas. Conocemos cada rincón porque llevamos aquí toda la vida.": "Property sales in Roses with a personal touch and service in four languages. We know every corner because we've lived here all our lives.", "✓ ¡Gracias! Ya estás suscrito/a.": "✓ Thank you! You're now subscribed.", "Avisos legales": "Legal notice", "Según lo dispuesto en el artículo 9 de la Ley 34/2002 de 11 de Julio de Servicios de la Sociedad de la Información y Comercio Electrónico, se hace constar que el presente sitio web es propiedad de Ocean Immo y con domicilio social en Carrer de Bernat Desclot, 17, 17480 Roses (Girona).": "In accordance with Article 9 of Spanish Law 34/2002 of 11 July on Information Society Services and Electronic Commerce, it is hereby stated that this website is owned by Ocean Immo, with registered office at Carrer de Bernat Desclot, 17, 17480 Roses (Girona).", "1. Protección de datos": "1. Data protection", "En el marco del cumplimiento de la legislación vigente, recogida en el Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo de 27 de abril de 2016, relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales y a la libre circulación de estos datos y por el que se deroga la Directiva 95/46/CE, en adelante conocido como Reglamento general de protección de datos o RGPD; Ocean Immo informa a los usuarios de que los datos introducidos en los formularios de contacto, y de contratar se almacenarán en tratamientos propiedad de Ocean Immo. Asimismo Ocean Immo se compromete a cumplir con lo dispuesto por la normativa sobre protección de datos anteriormente mencionada, así como a hacer cumplir las medidas de seguridad técnicas y organizativas implantadas al personal a su servicio que trate datos de carácter personal, evitando de esta forma la pérdida, alteración y acceso no autorizado a los mismos. Dicho personal se halla sujeto al deber de secreto y confidencialidad respecto a los datos que trata en los mismos términos que Ocean Immo.": "In compliance with current legislation, namely Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016 on the protection of natural persons with regard to the processing of personal data and on the free movement of such data, repealing Directive 95/46/EC (hereinafter the General Data Protection Regulation or GDPR), Ocean Immo informs users that the data entered in the contact and contracting forms will be stored in processing activities owned by Ocean Immo. Ocean Immo also undertakes to comply with the data protection rules mentioned above and to ensure that the technical and organisational security measures in place are observed by the staff in its service who process personal data, thereby preventing their loss, alteration and unauthorised access. Such staff are bound by a duty of secrecy and confidentiality regarding the data they process, on the same terms as Ocean Immo.", "2. Derecho de acceso, rectificación, supresión u olvido, limitación, oposición, portabilidad y a retirar el consentimiento prestado": "2. Right of access, rectification, erasure or to be forgotten, restriction, objection, portability and to withdraw consent", "El titular de los datos tiene el derecho de acceso, rectificación, supresión u olvido, limitación, oposición, portabilidad y a retirar el consentimiento prestado con respecto a los datos personales ofrecidos. Para ejercitar estos derechos, los titulares de los datos pueden dirigir una petición escrita por correo postal a la dirección postal Carrer de Bernat Desclot, 17, 17480 Roses (Girona), al email de contacto oceanimmocosta@gmail.com, o bien pueden contactar a través del teléfono +34 632 25 14 70.": "Data subjects have the right of access, rectification, erasure or to be forgotten, restriction, objection, portability and to withdraw the consent given with regard to the personal data provided. To exercise these rights, data subjects may send a written request by post to Carrer de Bernat Desclot, 17, 17480 Roses (Girona), by email to oceanimmocosta@gmail.com, or contact us by phone on +34 632 25 14 70.", "3. Divulgación de la información a terceras partes": "3. Disclosure of information to third parties", "Ocean Immo se compromete a no vender o transferir la información personal recabada en sus sitios web a otras entidades para su utilización sin su aprobación expresa y ofreciéndole la oportunidad de ejercer sus derechos mencionados anteriormente.": "Ocean Immo undertakes not to sell or transfer the personal information collected on its websites to other entities for their use without your express approval and without offering you the opportunity to exercise the rights mentioned above.", "4. Enlaces externos": "4. External links", "Si el usuario opta a abandonar este sitio web a través de enlaces a páginas web no pertenecientes a nuestra empresa, Ocean Immo no se hará responsable de las políticas de privacidad de dichos sitios web ni de las cookies que estos puedan almacenar en el ordenador del usuario.": "If the user chooses to leave this website through links to websites not belonging to our company, Ocean Immo is not responsible for the privacy policies of those websites or for the cookies they may store on the user's computer.", "5. Cuestiones legales": "5. Legal matters", "Este es un sitio web que está sujeto a la Ley española. Ocean Immo podrá disponer de la información personal proporcionada por el usuario sin su consentimiento cuando le sea exigido legalmente, o bien actuando de buena fe siempre y cuando dicha acción sea necesaria para investigar o proteger a los invitados, visitantes o asociados de Ocean Immo o a bienes de su propiedad (incluyendo este sitio web).": "This website is subject to Spanish law. Ocean Immo may use the personal information provided by the user without their consent when legally required to do so, or acting in good faith where such action is necessary to investigate or protect the guests, visitors or associates of Ocean Immo or property belonging to it (including this website).", "6. Cambios en la Política de Privacidad de este sitio web": "6. Changes to the Privacy Policy of this website", "Ocean Immo podrá incluir cambios en la Política de Privacidad de este sitio web. Todos los cambios serán puestos a su disposición en esta web, para mantener informado al usuario.": "Ocean Immo may make changes to the Privacy Policy of this website. All changes will be made available to you on this website, in order to keep the user informed.", "Política de Cookies": "Cookie policy", "En cumplimiento del artículo 22.2 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), Ocean Immo informa a los usuarios de este sitio web sobre el uso de cookies que se realiza en él.": "In compliance with Article 22.2 of Spanish Law 34/2002 of 11 July on Information Society Services and Electronic Commerce (LSSI-CE), Ocean Immo informs users of this website about the use of cookies on it.", "1. ¿Qué son las cookies?": "1. What are cookies?", "Las cookies son pequeños archivos de texto que los sitios web almacenan en el dispositivo del usuario al navegar por ellos. Permiten, entre otras cosas, recordar preferencias, reconocer al visitante en sucesivas visitas y elaborar estadísticas de uso del sitio. Las cookies se asocian únicamente a un usuario anónimo y su dispositivo, y no proporcionan por sí mismas datos que permitan identificarle personalmente.": "Cookies are small text files that websites store on the user's device while browsing them. Among other things, they make it possible to remember preferences, recognise the visitor on subsequent visits and compile usage statistics for the site. Cookies are associated only with an anonymous user and their device, and do not by themselves provide data that would allow the user to be personally identified.", "2. Cookies utilizadas en esta web": "2. Cookies used on this website", "Esta web utiliza principalmente cookies técnicas necesarias para su funcionamiento correcto. Además, algunas páginas incluyen mapas de Google Maps para mostrar la ubicación de las propiedades y de nuestra oficina; al cargarse, Google puede instalar sus propias cookies conforme a su política de privacidad, ajena a Ocean Immo.": "This website mainly uses technical cookies necessary for it to work properly. In addition, some pages include Google Maps maps to show the location of the properties and of our office; when they load, Google may install its own cookies in accordance with its privacy policy, which is independent of Ocean Immo.", "Actualmente esta web no utiliza cookies propias de análisis, publicidad, remarketing, ni comparte datos con redes sociales.": "This website currently does not use its own analytics, advertising or remarketing cookies, nor does it share data with social networks.", "3. Tipología y finalidad de las cookies": "3. Types and purpose of cookies", "Según su permanencia, las cookies pueden ser de": "Depending on how long they remain, cookies can be", "sesión": "session", "(se eliminan al cerrar el navegador) o": "(deleted when the browser is closed) or", "persistentes": "persistent", "(permanecen durante un tiempo determinado o hasta que se borran manualmente). En esta web se utilizan:": "(they remain for a set period or until they are deleted manually). The following are used on this website:", "Cookies técnicas:": "Technical cookies:", "necesarias para el funcionamiento básico de la web, como cargar correctamente los mapas de ubicación.": "necessary for the basic operation of the website, such as loading the location maps correctly.", "4. Cómo deshabilitar las cookies en los principales navegadores": "4. How to disable cookies in the main browsers", "El usuario puede permitir, bloquear o eliminar en cualquier momento las cookies instaladas en su equipo mediante la configuración del navegador:": "The user can allow, block or delete the cookies installed on their device at any time through the browser settings:", "Configuración → Privacidad y seguridad → Cookies y otros datos de sitios.": "Settings → Privacy and security → Cookies and other site data.", "Opciones → Privacidad y seguridad → Cookies y datos del sitio.": "Options → Privacy & Security → Cookies and Site Data.", "Preferencias → Privacidad.": "Preferences → Privacy.", "Configuración → Cookies y permisos del sitio.": "Settings → Cookies and site permissions.", "5. Qué ocurre si se deshabilitan las cookies": "5. What happens if cookies are disabled", "Deshabilitar las cookies no impide el acceso a los contenidos de esta web, aunque puede afectar a la correcta visualización de los mapas de ubicación de las propiedades.": "Disabling cookies does not prevent access to the content of this website, although it may affect the correct display of the property location maps.", "6. Cambios en la Política de Cookies": "6. Changes to the Cookie Policy", "Ocean Immo podrá modificar esta Política de Cookies en función de exigencias legislativas o con el fin de adaptarla a las instrucciones dictadas por la Agencia Española de Protección de Datos. Cualquier cambio será publicado en esta misma página.": "Ocean Immo may modify this Cookie Policy in line with legislative requirements or to adapt it to the instructions issued by the Spanish Data Protection Agency. Any change will be published on this same page.", "Política de Privacidad": "Privacy policy", "En Ocean Immo nos tomamos en serio la privacidad de nuestros usuarios y clientes. Esta política explica qué datos personales recogemos a través de esta web, con qué finalidad, y qué derechos tienes al respecto, en cumplimiento del Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos y Garantía de los Derechos Digitales (LOPDGDD).": "At Ocean Immo we take the privacy of our users and clients seriously. This policy explains what personal data we collect through this website, for what purpose, and what rights you have in this regard, in compliance with Regulation (EU) 2016/679 (GDPR) and Spanish Organic Law 3/2018 on Personal Data Protection and the Guarantee of Digital Rights (LOPDGDD).", "1. Responsable del tratamiento": "1. Data controller", "Teléfono: +34 632 25 14 70": "Telephone: +34 632 25 14 70", "2. Qué datos recogemos y con qué finalidad": "2. What data we collect and why", "Esta web recoge datos personales únicamente a través de los formularios que el usuario rellena voluntariamente:": "This website collects personal data only through the forms that the user fills in voluntarily:", "Formulario de contacto": "Contact form", "(nombre, email y/o teléfono, mensaje): para responder a tu consulta.": "(name, email and/or phone, message): to reply to your enquiry.", "Formulario de valoración": "Valuation form", "(dirección de la propiedad, tipo de vivienda, email o teléfono): para elaborar y enviarte una valoración gratuita de tu propiedad.": "(property address, type of home, email or phone): to prepare and send you a free valuation of your property.", "Formulario de interés en una propiedad": "Property enquiry form", "(nombre, email y/o teléfono, mensaje y, si lo solicitas, fecha y hora preferida): para gestionar tu consulta sobre esa propiedad y, en su caso, coordinar una visita.": "(name, email and/or phone, message and, if you request it, preferred date and time): to handle your enquiry about that property and, where applicable, arrange a viewing.", "Suscripción al boletín": "Newsletter subscription", "(email): para enviarte información sobre nuevas propiedades disponibles.": "(email): to send you information about new properties available.", "No recogemos datos personales a través de cookies propias, ni realizamos perfilado ni toma de decisiones automatizada.": "We do not collect personal data through our own cookies, nor do we carry out profiling or automated decision-making.", "3. Legitimación": "3. Legal basis", "La base legal para el tratamiento de tus datos es el": "The legal basis for processing your data is the", "consentimiento": "consent", "que nos proporcionas voluntariamente al rellenar y enviar cualquiera de los formularios de esta web.": "that you give us voluntarily by filling in and submitting any of the forms on this website.", "4. Destinatarios y encargados del tratamiento": "4. Recipients and data processors", "Los formularios de esta web se gestionan a través de": "The forms on this website are managed through", ", un servicio externo que actúa como encargado del tratamiento para hacernos llegar los mensajes por email, sin utilizar los datos para ningún otro fin. Ocean Immo no vende ni cede tus datos personales a terceros para uso comercial.": ", an external service that acts as data processor to deliver the messages to us by email, without using the data for any other purpose. Ocean Immo does not sell or transfer your personal data to third parties for commercial use.", "5. Conservación de los datos": "5. Data retention", "Tus datos se conservarán durante el tiempo necesario para atender tu consulta o gestión, y posteriormente durante los plazos legalmente exigibles, salvo que solicites su supresión con anterioridad.": "Your data will be kept for the time necessary to deal with your enquiry or request, and afterwards for the periods required by law, unless you request their deletion earlier.", "6. Derechos del usuario": "6. User rights", "Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión, limitación, oposición y portabilidad, así como retirar el consentimiento prestado, escribiendo a": "You can exercise your rights of access, rectification, erasure, restriction, objection and portability at any time, as well as withdraw the consent given, by writing to", ", por correo postal a la dirección indicada arriba, o llamando al": ", by post to the address given above, or by calling", ". Asimismo, tienes derecho a presentar una reclamación ante la": ". You also have the right to lodge a complaint with the", "Agencia Española de Protección de Datos (AEPD)": "Spanish Data Protection Agency (AEPD)", "si consideras que no hemos atendido correctamente tu solicitud.": "if you consider that we have not dealt with your request properly.", "7. Medidas de seguridad": "7. Security measures", "Ocean Immo aplica las medidas técnicas y organizativas necesarias para garantizar la seguridad de los datos personales y evitar su alteración, pérdida, tratamiento o acceso no autorizado.": "Ocean Immo applies the technical and organisational measures necessary to guarantee the security of personal data and to prevent its alteration, loss, unauthorised processing or access.", "8. Cambios en esta política": "8. Changes to this policy", "Ocean Immo podrá actualizar esta Política de Privacidad para adaptarla a novedades legislativas o cambios en el funcionamiento de la web. Cualquier modificación será publicada en esta misma página.": "Ocean Immo may update this Privacy Policy to adapt it to legislative developments or changes in how the website works. Any modification will be published on this same page."}};
  // Enlaces de los correos de aviso: ?lang=ca|en|fr abre la ficha en ese idioma.
  try{ var _lm=location.search.match(/[?&]lang=(ca|en|fr)(?:&|$)/); if(_lm && (!window.__LANG || window.__LANG==='es')) window.__LANG=_lm[1]; }catch(e){}
  let currentLang=window.__LANG||'es', lastCard=null;
  var updateCardSpecsForLang = function(){}; // se define más abajo, dentro del bloque de propiedades
  const CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M20 6 9 17l-5-5"/></svg>';
  const _oES=new WeakMap();
  function _tr(n){var p=n.parentNode;if(!p)return false;var t=p.nodeName;return !(t==='SCRIPT'||t==='STYLE'||t==='NOSCRIPT');}
  function buildDesc(t,z){
    t = escHtml(t); z = escHtml(z);
    var D={
      es:"<p>"+t+" situada en "+z+", una de las zonas más apreciadas de Roses y su entorno. Una propiedad luminosa y bien comunicada, a pocos minutos de la playa, los comercios y todos los servicios.</p><p>Se encuentra en muy buen estado y lista para disfrutarla desde el primer día. Una excelente oportunidad tanto para vivienda como para inversión en la Costa Brava.</p>",
      ca:"<p>"+t+" situada a "+z+", una de les zones més apreciades de Roses i el seu entorn. Una propietat lluminosa i ben comunicada, a pocs minuts de la platja, els comerços i tots els serveis.</p><p>Es troba en molt bon estat i llesta per gaudir-la des del primer dia. Una excel·lent oportunitat tant per a habitatge com per a inversió a la Costa Brava.</p>",
      fr:"<p>"+t+" située à "+z+", l'un des secteurs les plus prisés de Roses et ses environs. Un bien lumineux et bien desservi, à quelques minutes de la plage, des commerces et de tous les services.</p><p>En très bon état et prêt à être habité dès le premier jour. Une excellente opportunité aussi bien pour y vivre que pour investir sur la Costa Brava.</p>",
      en:"<p>"+t+" located in "+z+", one of the most sought-after areas of Roses and its surroundings. A bright, well-connected property, just minutes from the beach, shops and all amenities.</p><p>In excellent condition and ready to move into from day one. A great opportunity both to live in and as an investment on the Costa Brava.</p>"
    };
    return D[currentLang]||D.es;
  }
  // Escapa texto antes de insertarlo como HTML, para evitar inyección de código (XSS)
  // desde datos externos (Inmoweb, Airtable, etc.) que se copian de un atributo a otro.
  function escHtml(s){ var d=document.createElement('div'); d.textContent=(s==null?'':String(s)); return d.innerHTML; }
  // --- Slider de precio (sustituye al desplegable "hasta X€") ---
  function formatPriceEUR(n){
    return n.toLocaleString('es-ES') + ' €';
  }
  var PRICE_SLIDER_I18N = {
    es:{unlimited:'Sin límite', upto:'Hasta '},
    ca:{unlimited:'Sense límit', upto:'Fins a '},
    fr:{unlimited:'Sans limite', upto:"Jusqu'à "},
    en:{unlimited:'No limit', upto:'Up to '}
  };
  function initPriceSliders(){
    var sliders=[].slice.call(document.querySelectorAll('.price-slider'));
    sliders.forEach(function(wrap){
      var range=wrap.querySelector('[data-role="range"]');
      var valueEl=wrap.querySelector('[data-role="value"]');
      var hidden=wrap.querySelector('input[type="hidden"]');
      if(!range || !hidden) return;
      var max=parseInt(wrap.getAttribute('data-max')||range.max, 10);
      var min=parseInt(range.min, 10);
      range.value = range.min;
      function update(){
        var v=parseInt(range.value, 10);
        var rmax=parseInt(range.max, 10);
        var pct=((v - range.min) / (rmax - range.min)) * 100;
        range.style.setProperty('--pct', pct + '%');
        var t = PRICE_SLIDER_I18N[currentLang] || PRICE_SLIDER_I18N.es;
        if(v <= min || v >= rmax){
          hidden.value='';
          if(valueEl) valueEl.textContent=t.unlimited;
        } else {
          hidden.value = '0-' + v;
          if(valueEl) valueEl.textContent = t.upto + formatPriceEUR(v);
        }
      }
      range.addEventListener('input', update);
      update();
      wrap.__syncFromHidden = function(){
        var hv = hidden.value || '';
        if(!hv){ range.value = range.min; }
        else {
          var m = hv.split('-')[1];
          if(m) range.value = m;
        }
        update();
      };
    });
  }
  // Decodifica entidades HTML (&#13; &amp; &nbsp;...) que a veces llegan desde el feed
  // de Inmoweb/Idealista dentro de los campos de texto, para no mostrarlas literalmente.
  function decodeEntities(s){
    if(s==null || s==='') return '';
    var ta=document.createElement('textarea');
    ta.innerHTML=String(s);
    return ta.value;
  }

  // Traduce frases de características generadas por el script de sincronización
  // (siempre en español) a los otros 3 idiomas. Si una frase no está contemplada,
  // se deja tal cual en español antes que dejar el hueco en blanco.
  var FEATURE_WORD_DICT = {
    // valores variables (orientaciones, vistas, calefacción, mobiliario...)
    'norte':{ca:'nord',fr:'nord',en:'north'}, 'sur':{ca:'sud',fr:'sud',en:'south'},
    'este':{ca:'est',fr:'est',en:'east'}, 'oeste':{ca:'oest',fr:'ouest',en:'west'},
    'noreste':{ca:'nord-est',fr:'nord-est',en:'northeast'}, 'noroeste':{ca:'nord-oest',fr:'nord-ouest',en:'northwest'},
    'sureste':{ca:'sud-est',fr:'sud-est',en:'southeast'}, 'suroeste':{ca:'sud-oest',fr:'sud-ouest',en:'southwest'},
    'mar':{ca:'mar',fr:'mer',en:'the sea'}, 'montana':{ca:'muntanya',fr:'montagne',en:'the mountains'},
    'canal':{ca:'canal',fr:'canal',en:'the canal'}, 'despejadas':{ca:'obertes',fr:'dégagées',en:'open views'},
    'panoramicas':{ca:'panoràmiques',fr:'panoramiques',en:'panoramic views'}, 'jardin':{ca:'jardí',fr:'jardin',en:'the garden'},
    'piscina':{ca:'piscina',fr:'piscine',en:'the pool'},
    'individual':{ca:'individual',fr:'individuel',en:'individual'}, 'central':{ca:'central',fr:'central',en:'central'},
    'privada':{ca:'privada',fr:'privée',en:'private'}, 'comunitaria':{ca:'comunitària',fr:'collective',en:'communal'},
    'privado':{ca:'privat',fr:'privé',en:'private'}, 'comunitario':{ca:'comunitari',fr:'collectif',en:'communal'},
    'acristalada':{ca:'acristallada',fr:'vitrée',en:'glazed'}, 'no acristalada':{ca:'no acristallada',fr:'non vitrée',en:'not glazed'},
  };
  var FEATURE_PATTERNS = [
    {re:/^Piscina (privada|comunitaria)$/i, tpl:{ca:'Piscina {1}',fr:'Piscine {1}',en:'{1} pool'}},
    {re:/^Jardín (privado|comunitario)$/i, tpl:{ca:'Jardí {1}',fr:'Jardin {1}',en:'{1} garden'}},
    {re:/^Vistas a (.+)$/i, tpl:{ca:'Vistes a {1}',fr:'Vue sur {1}',en:'Views of {1}'}},
    {re:/^Orientación (.+)$/i, tpl:{ca:'Orientació {1}',fr:'Orientation {1}',en:'{1}-facing'}},
    {re:/^Calefacción (.+)$/i, tpl:{ca:'Calefacció {1}',fr:'Chauffage {1}',en:'{1} heating'}},
    {re:/^Terraza \((.+)\)$/i, tpl:{ca:'Terrassa ({1})',fr:'Terrasse ({1})',en:'Terrace ({1})'}},
    {re:/^Garaje numerado$/i, tpl:{ca:'Garatge numerat',fr:'Garage numéroté',en:'Numbered garage'}},
    {re:/^Parking numerado$/i, tpl:{ca:'Pàrquing numerat',fr:'Parking numéroté',en:'Numbered parking'}},
  ];
  var FEATURE_FIXED_DICT = {
    'Garaje':{ca:'Garatge',fr:'Garage',en:'Garage'},
    'Parking':{ca:'Pàrquing',fr:'Parking',en:'Parking'},
    'Ascensor':{ca:'Ascensor',fr:'Ascenseur',en:'Lift'},
    'Chimenea':{ca:'Xemeneia',fr:'Cheminée',en:'Fireplace'},
    'Trastero':{ca:'Traster',fr:'Débarras',en:'Storage room'},
    'Aire acondicionado':{ca:'Aire condicionat',fr:'Climatisation',en:'Air conditioning'},
    'Armarios empotrados':{ca:'Armaris encastats',fr:'Placards intégrés',en:'Built-in wardrobes'},
    'Puerta blindada':{ca:'Porta blindada',fr:'Porte blindée',en:'Reinforced door'},
    'Primera línea de mar':{ca:'Primera línia de mar',fr:'Première ligne de mer',en:'Beachfront'},
    'Solárium':{ca:'Solàrium',fr:'Solarium',en:'Solarium'},
    'Amueblado':{ca:'Moblat',fr:'Meublé',en:'Furnished'},
    'Semi amueblado':{ca:'Semi moblat',fr:'Semi meublé',en:'Partly furnished'},
    'Doble acristalamiento':{ca:'Doble vidre',fr:'Double vitrage',en:'Double glazing'},
    'Piscina Privada':{ca:'Piscina Privada',fr:'Piscine privée',en:'Private pool'},
    'Piscina Comunitaria':{ca:'Piscina Comunitària',fr:'Piscine collective',en:'Communal pool'},
    'Jardín privado':{ca:'Jardí privat',fr:'Jardin privé',en:'Private garden'},
    'Jardín comunitario':{ca:'Jardí comunitari',fr:'Jardin collectif',en:'Communal garden'},
  };
  function translateFeature(phrase, lang){
    if(lang==='es' || !phrase) return phrase;
    if(FEATURE_FIXED_DICT[phrase] && FEATURE_FIXED_DICT[phrase][lang]) return FEATURE_FIXED_DICT[phrase][lang];
    for(var i=0;i<FEATURE_PATTERNS.length;i++){
      var pat=FEATURE_PATTERNS[i];
      var m=phrase.match(pat.re);
      if(m && pat.tpl[lang]){
        var val=(m[1]||'').trim();
        var valLower=val.toLowerCase();
        var valTranslated=(FEATURE_WORD_DICT[valLower] && FEATURE_WORD_DICT[valLower][lang]) || val;
        var result=pat.tpl[lang].replace('{1}', valTranslated);
        return result.charAt(0).toUpperCase()+result.slice(1);
      }
    }
    return phrase; // sin traducción contemplada: se muestra en español antes que en blanco
  }
  function buildFeats(z,v,year,custom,isTerreno){
    // Solo se muestran características reales, tal como llegan del feed de Inmoweb.
    // Nunca se rellena con una lista genérica inventada: mostrar algo que la
    // propiedad no tiene de verdad (p.ej. "cocina equipada" en un garaje) sería engañoso.
    var Y={es:"Año de construcción: ",ca:"Any de construcció: ",fr:"Année de construction : ",en:"Year built: "};
    var hasCustom = custom && custom.length;
    var a = hasCustom ? custom.slice() : [];
    if(year){ a.unshift((Y[currentLang]||Y.es)+year); }
    return a;
  }
  function buildMsg(r){
    var M={es:"Hola, me interesa la propiedad "+r+".",ca:"Hola, m'interessa la propietat "+r+".",fr:"Bonjour, le bien "+r+" m'intéresse.",en:"Hello, I'm interested in property "+r+"."};
    return M[currentLang]||M.es;
  }
  function applyLang(lang){
    currentLang=lang;
    var dict=I18N[lang]||null;
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){return (_tr(n)&&n.nodeValue.trim())?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});
    var nodes=[],c; while(c=w.nextNode()) nodes.push(c);
    nodes.forEach(function(n){
      var es=_oES.get(n); var trimmed=n.nodeValue.trim();
      if(es===undefined){ es=trimmed; _oES.set(n,es); }
      var target=(dict&&dict[es]!==undefined)?dict[es]:es;
      if(trimmed!==target){ n.nodeValue=n.nodeValue.replace(trimmed,target); }
    });
    document.querySelectorAll('[placeholder]').forEach(function(el){
      var es=el.getAttribute('data-ph-es');
      if(es===null){ es=el.getAttribute('placeholder'); el.setAttribute('data-ph-es',es); }
      var target=(dict&&dict['PH::'+es]!==undefined)?dict['PH::'+es]:es;
      el.setAttribute('placeholder',target);
    });
    document.documentElement.lang=lang;
    document.querySelectorAll('.price-slider').forEach(function(wrap){
      if(wrap.__syncFromHidden) wrap.__syncFromHidden();
    });
    document.querySelectorAll('.lang button, .foot-lang button, .ml-dropdown button').forEach(function(b){
      b.classList.toggle('active', b.textContent.trim().toLowerCase()===lang);
    });
    var mlFlagUse=document.querySelector('#mlFlag use'), mlCode=document.getElementById('mlCode');
    if(mlFlagUse) mlFlagUse.setAttribute('href','#fl-'+lang);
    if(mlCode) mlCode.textContent=lang.toUpperCase();
    document.querySelectorAll('.prop[data-title-es]').forEach(function(card){
      var t = card.getAttribute('data-title-'+lang) || card.getAttribute('data-title-es') || '';
      var titleEl = card.querySelector('.prop-title');
      if(titleEl && t) titleEl.textContent = t;
    });
    updateCardSpecsForLang(lang);
    if(window.__refreshCounts) window.__refreshCounts();
    if(activeView==='detalle' && lastCard) fillFromCard(lastCard);
    var vchk2=document.getElementById('d-visit-check'), vbtn2=document.getElementById('d-cta-btn');
    if(vchk2 && vbtn2){
      var vLBL2={es:{ask:'Solicitar información',visit:'Solicitar visita'},ca:{ask:'Sol·licitar informació',visit:'Sol·licitar visita'},fr:{ask:'Demander des informations',visit:'Demander une visite'},en:{ask:'Request information',visit:'Request a visit'}};
      var l2=vLBL2[lang]||vLBL2.es;
      vbtn2.textContent = vchk2.checked ? l2.visit : l2.ask;
    }
  }
  document.querySelectorAll('.lang button, .foot-lang button, .ml-dropdown button').forEach(function(b){
    b.addEventListener('click',function(){
      var code=this.textContent.trim().toLowerCase();
      if(['es','ca','fr','en'].indexOf(code)>=0){
        // En la portada y en Comprar hay una dirección propia por idioma (/en/, /fr/, /ca/):
        // allí cambiamos de dirección. En el resto de páginas se traduce sobre la marcha.
        var pm = location.pathname.match(/^(.*?\/)(?:(?:en|fr|ca)\/)?(?:propiedades|properties|biens|propietats)\/([^\/]+\.html)$/);
        if(pm && location.protocol!=='file:'){
          var pdest = pm[1] + (code==='es' ? '' : code+'/') + ({es:'propiedades',ca:'propietats',en:'properties',fr:'biens'})[code] + '/' + pm[2];
          if(pdest !== location.pathname){ location.href = pdest + location.search; return; }
        }
        var sm = location.pathname.match(/^(.*?\/)(?:(?:en|fr|ca)\/)?(servicios\.html|servicios\/[^\/]+\.html|aviso-legal\.html|privacidad\.html|cookies\.html)$/);
        if(sm && location.protocol!=='file:'){
          var sdest = sm[1] + (code==='es' ? '' : code+'/') + sm[2];
          if(sdest !== location.pathname){ location.href = sdest + location.search; return; }
        }
        var zm = location.pathname.match(/^(.*?\/)(?:(?:en|fr|ca)\/)?(zonas\/[^\/]+\.html)$/);
        if(zm && location.protocol!=='file:'){
          var zdest = zm[1] + (code==='es' ? '' : code+'/') + zm[2];
          if(zdest !== location.pathname){ location.href = zdest + location.search; return; }
        }
        var lm = location.pathname.match(/^(.*?\/)(?:(?:en|fr|ca)\/)?(index\.html|comprar\.html)?$/);
        if(lm && location.protocol!=='file:'){
          var page = (lm[2]==='comprar.html') ? 'comprar.html' : '';
          var dest = lm[1] + (code==='es' ? '' : code+'/') + page;
          if(dest !== location.pathname){ location.href = dest + location.search; return; }
        }
        applyLang(code); document.dispatchEvent(new CustomEvent('oi-lang-changed'));
      }
    });
  });

  // ===== Selector de idioma compacto (móvil) =====
  (function(){
    var toggle=document.getElementById('mlToggle'), dropdown=document.getElementById('mlDropdown');
    if(!toggle||!dropdown) return;
    function closeMl(){ dropdown.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); }
    function openMl(){ dropdown.classList.add('open'); toggle.setAttribute('aria-expanded','true'); }
    toggle.addEventListener('click',function(e){
      e.stopPropagation();
      dropdown.classList.contains('open') ? closeMl() : openMl();
    });
    dropdown.querySelectorAll('button').forEach(function(b){ b.addEventListener('click', closeMl); });
    document.addEventListener('click', function(e){
      if(!dropdown.contains(e.target) && e.target!==toggle) closeMl();
    });
  })();

  // ===== Page router (Comprar / Alquilar / Detalle) =====
  const homeEl=document.getElementById('home');
  const subpages=document.querySelectorAll('.subpage');
  let activeView='home', previousView='home';
  function closeMenu(){ mm.classList.remove('open'); if(typeof mmBackdrop!=='undefined' && mmBackdrop) mmBackdrop.classList.remove('open'); if(typeof burger!=='undefined' && burger) burger.classList.remove('is-open'); document.body.classList.remove('mm-open'); }
  var syncingFromPopstate = false;
  var TIPO_SLUGS = {
    'Piso': 'piso',
    'Ático': 'atico',
    'Dúplex': 'duplex',
    'Estudio': 'estudio',
    'Casa / Chalet,Casa adosada': 'casa',
    'Finca rústica,Solar Urbano': 'terreno',
    'Garaje / Parking': 'garaje',
    'Local Comercial': 'local'
  };
  var SLUG_TIPOS = {};
  Object.keys(TIPO_SLUGS).forEach(function(k){ SLUG_TIPOS[TIPO_SLUGS[k]] = k; });
  function siteRootPath(){
    var m = location.pathname.match(/^(.*\/)(propiedades\/|properties\/|biens\/|propietats\/|comprar\/|comprar\.html|servicios\/|servicios\.html|zonas\/|aviso-legal\.html|privacidad\.html|cookies\.html)/);
    var r = m ? m[1] : location.pathname.replace(/index\.html$/, '');
    // Las propiedades, tipos y servicios no tienen versión por idioma: se enlazan siempre desde la raíz.
    return r.replace(/(^|\/)(?:en|fr|ca)\/$/, '$1');
  }
  // Cada ficha tiene su dirección en cada idioma: /propiedades/, /ca/propietats/, /en/properties/, /fr/biens/
  var PROP_SEG={es:'propiedades',ca:'propietats',en:'properties',fr:'biens'};
  function propUrl(ref, lang){
    var L=lang||currentLang||'es';
    return siteRootPath()+(L==='es'?'':L+'/')+(PROP_SEG[L]||PROP_SEG.es)+'/'+encodeURIComponent(ref)+'.html';
  }
  function resetPropertyUrlIfNeeded(){
    if(syncingFromPopstate) return;
    var m = location.pathname.match(/^(.*\/)(propiedades\/|properties\/|biens\/|propietats\/|comprar\/|comprar\.html|servicios\/|servicios\.html|zonas\/|aviso-legal\.html|privacidad\.html|cookies\.html)/);
    if(m){
      history.pushState(null, '', m[1] || '/');
    }
    window.__cameFromPropertyLink = false;
  }
  // Mismos títulos que se usan al generar cada página estática (servicios.html,
  // comprar.html, servicios/<slug>.html...), para poder ponerlos también al navegar
  // dentro de la propia web (sin recargar), donde si no la pestaña se quedaba con
  // el título de la página anterior.
  var PAGE_TITLES={
    'comprar':'Propiedades en venta en Roses y Costa Brava · Ocean Immo',
    'servicios':'Servicios inmobiliarios en Roses: NIE y cédula · Ocean Immo',
    'servicio-certificado-energetico':'Certificado energético en Roses y Costa Brava · Ocean Immo',
    'servicio-nie':'Gestión del NIE en Roses y Costa Brava · Ocean Immo',
    'servicio-cedula-habitabilidad':'Cédula de habitabilidad en Roses y Costa Brava · Ocean Immo',
    'servicio-valoracion-gratuita':'Valoración gratuita de tu vivienda en Roses · Ocean Immo',
    'servicio-seguros-hogar':'Seguros en Roses: hogar, vida, coche y más · Ocean Immo',
    'servicio-hipotecas':'Hipotecas en Roses y Costa Brava, hasta el 100% · Ocean Immo',
    'legal':'Aviso legal · Ocean Immo',
    'privacidad':'Política de privacidad · Ocean Immo',
    'cookies':'Política de cookies · Ocean Immo'
  };
  // Páginas legales: página interna -> dirección propia
  var LEGAL_URLS={'legal':'aviso-legal.html','privacidad':'privacidad.html','cookies':'cookies.html'};
  // Las páginas por idioma (/en/, /fr/, /ca/) traen sus propios títulos ya traducidos.
  if(window.__PAGE_TITLES){ for(var _k in window.__PAGE_TITLES) PAGE_TITLES[_k]=window.__PAGE_TITLES[_k]; }
  function showPage(name){
    if(homeEl) homeEl.style.display='none';
    subpages.forEach(s=>s.style.display='none');
    const p=document.getElementById('page-'+name);
    if(p) p.style.display='block';
    activeView=name;
    header.classList.remove('header-hidden');
    window.scrollTo({top:0,left:0,behavior:'instant'});
    closeMenu();
    if(PAGE_TITLES[name]) document.title=PAGE_TITLES[name];
    if(name!=='detalle' && name!=='comprar' && name!=='servicios' && name!=='zona' && !LEGAL_URLS[name] && name.indexOf('servicio-')!==0) resetPropertyUrlIfNeeded();
  }
  // Cada URL lleva solo su propio contenido. Si la vista pedida no está en esta página,
  // se deja que el navegador siga el enlace real (o se navega por código).
  function viewPresent(name){ return name==='home' ? !!homeEl : !!document.getElementById('page-'+name); }
  // Mantiene el idioma elegido al pasar a otra dirección (ca/en/fr): portada, Comprar y Zonas tienen carpeta
  // propia por idioma; el resto de páginas llevan ?lang=
  function langHref(u){
    var L=currentLang;
    if(!L||L==='es'||!u||u.charAt(0)!=='/'||/^\/(en|fr|ca)\//.test(u)) return u;
    var h='', i=u.indexOf('#'); if(i>=0){ h=u.slice(i); u=u.slice(0,i); }
    var q='', k=u.indexOf('?'); if(k>=0){ q=u.slice(k); u=u.slice(0,k); }
    if(/[?&]lang=/.test(q)) return u+q+h;
    if(u==='/'||u==='/index.html') return '/'+L+'/'+q+h;
    if(u==='/comprar.html') return '/'+L+'/comprar.html'+q+h;
    if(/^\/zonas\//.test(u)) return '/'+L+u+q+h;
    // Servicios y páginas legales también tienen carpeta propia por idioma (/en/servicios.html, /en/aviso-legal.html...)
    if(/^\/(servicios|aviso-legal|privacidad|cookies)/.test(u)) return '/'+L+u+q+h;
    if(/^\/(comprar\/|propiedades\/)/.test(u)) return u+(q?q+'&lang='+L:'?lang='+L)+h;
    return u+q+h;
  }
  document.addEventListener('click', function(e){
    if(currentLang==='es') return;
    var a=e.target.closest && e.target.closest('a[href]');
    if(!a || a.hasAttribute('data-zona') || a.target==='_blank') return;
    var hr=a.getAttribute('href');
    if(hr && hr.charAt(0)==='/'){ var n=langHref(hr); if(n!==hr) a.setAttribute('href',n); }
  }, true);
  function homeUrl(){ return langHref('/'); }
  // URL real de una vista (para botones que no son enlaces cuando la vista no está en esta página)
  function pageUrl(name){
    var m=location.pathname.match(/^\/(en|fr|ca)\//), pre='/'+(m?m[1]+'/':'');
    if(name==='comprar') return pre+'comprar.html';
    if(name==='servicios') return pre+'servicios.html';
    if(name.indexOf('servicio-')===0) return pre+'servicios/'+name.slice(9)+'.html';
    if(name==='legal') return pre+'aviso-legal.html';
    if(name==='privacidad'||name==='cookies') return pre+name+'.html';
    return null;
  }
  function esEnlace(t){ return t.tagName==='A' && t.getAttribute('href') && t.getAttribute('href').charAt(0)!=='#'; }
  function showHome(scrollId){
    if(!homeEl){ location.href=homeUrl()+(scrollId?'#'+scrollId:''); return; }
    subpages.forEach(s=>s.style.display='none');
    if(homeEl) homeEl.style.display='';
    activeView='home';
    header.classList.remove('header-hidden');
    // En páginas generadas (comprar.html, propiedades/REF.html...) el <title> de la
    // pestaña viene sobrescrito para esa página en concreto; al volver a inicio hay
    // que restaurar el título real de la portada, si no se queda con el anterior.
    document.title=window.__HOME_TITLE||'Inmobiliaria en Roses, Costa Brava · Ocean Immo';
    if(typeof window.resetTrustStats==='function'){ window.resetTrustStats(); }
    if(scrollId){
      const el=document.getElementById(scrollId);
      if(el){ window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - 68, behavior:'instant'}); }
      else { window.scrollTo({top:0,left:0,behavior:'instant'}); }
    } else { window.scrollTo({top:0,left:0,behavior:'instant'}); }
    closeMenu();
    resetPropertyUrlIfNeeded();
  }

  // Fill the detail page from a card (used on open and on language change)
  // ===== Property photo gallery (carousel) =====
  var galImages=[], galIndex=0, galAlt='';
  // Precarga de las fotos vecinas: mientras miras una, el navegador ya descarga las dos
  // siguientes y la anterior, para que al pasar de foto aparezcan al instante.
  var galPrecargadas = {};
  function precargarFoto(u){
    if(!u || galPrecargadas[u]) return;
    var im = new Image();
    im.decoding = 'async';
    im.src = u;
    galPrecargadas[u] = im;
  }
  function precargarVecinas(){
    var n = galImages.length;
    if(n < 2) return;
    var conn = navigator.connection;
    if(conn && conn.saveData) return; // respeta el ahorro de datos del móvil
    [1, 2, -1].forEach(function(d){
      precargarFoto(galImages[(galIndex + d + n) % n]);
    });
  }
  function renderGallery(){
    var img=document.getElementById('d-img');
    if(img && galImages.length) img.src=galImages[galIndex];
    if(img && galAlt) img.alt = galAlt + (galImages.length>1 ? ' – foto '+(galIndex+1)+' de '+galImages.length : '');
    precargarVecinas();
    var dotsWrap=document.getElementById('d-gal-dots');
    if(dotsWrap){
      dotsWrap.innerHTML = galImages.length>1 ? galImages.map(function(_,i){
        return '<button type="button" class="'+(i===galIndex?'active':'')+'" data-gal-dot="'+i+'" aria-label="Foto '+(i+1)+'"></button>';
      }).join('') : '';
    }
    var prev=document.getElementById('d-gal-prev'), next=document.getElementById('d-gal-next');
    var show = galImages.length>1 ? 'flex' : 'none';
    if(prev) prev.style.display=show; if(next) next.style.display=show;
    var lbImg=document.getElementById('d-lightbox-img');
    if(lbImg && galImages.length && document.getElementById('d-lightbox').classList.contains('open')){
      lbImg.src=galImages[galIndex];
      lbImg.alt=(galAlt||'')+(galImages.length>1?' – foto '+(galIndex+1)+' de '+galImages.length:'');
    }
  }
  function initGallery(images, altBase){
    galImages = (images && images.length) ? images : [''];
    galIndex = 0;
    galAlt = altBase || '';
    renderGallery();
  }
  (function(){
    var prev=document.getElementById('d-gal-prev'), next=document.getElementById('d-gal-next'), dots=document.getElementById('d-gal-dots');
    if(prev) prev.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); if(!galImages.length) return; galIndex=(galIndex-1+galImages.length)%galImages.length; renderGallery(); });
    if(next) next.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); if(!galImages.length) return; galIndex=(galIndex+1)%galImages.length; renderGallery(); });
    if(dots) dots.addEventListener('click', function(e){
      var b=e.target.closest('[data-gal-dot]'); if(!b) return;
      e.preventDefault(); e.stopPropagation();
      galIndex=parseInt(b.getAttribute('data-gal-dot'),10)||0; renderGallery();
    });
  })();

  // ===== Lightbox (full-size photo viewer) =====
  (function(){
    var lb=document.getElementById('d-lightbox');
    var expandBtn=document.getElementById('d-gal-expand');
    var closeBtn=document.getElementById('d-lightbox-close');
    var prevBtn=document.getElementById('d-lightbox-prev');
    var nextBtn=document.getElementById('d-lightbox-next');
    if(!lb) return;
    function openLightbox(e){
      if(e){ e.preventDefault(); e.stopPropagation(); }
      if(!galImages.length) return;
      document.getElementById('d-lightbox-img').src = galImages[galIndex];
      document.getElementById('d-lightbox-img').alt = (galAlt||'')+(galImages.length>1?' – foto '+(galIndex+1)+' de '+galImages.length:'');
      lb.classList.add('open');
    }
    function closeLightbox(){ lb.classList.remove('open'); }
    if(expandBtn) expandBtn.addEventListener('click', openLightbox);
    if(closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if(prevBtn) prevBtn.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); if(!galImages.length) return; galIndex=(galIndex-1+galImages.length)%galImages.length; renderGallery(); });
    if(nextBtn) nextBtn.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); if(!galImages.length) return; galIndex=(galIndex+1)%galImages.length; renderGallery(); });
    lb.addEventListener('click', function(e){ if(e.target===lb) closeLightbox(); });
    document.addEventListener('keydown', function(e){
      if(!lb.classList.contains('open')) return;
      if(e.key==='Escape') closeLightbox();
      if(e.key==='ArrowLeft' && prevBtn) prevBtn.click();
      if(e.key==='ArrowRight' && nextBtn) nextBtn.click();
    });
  })();

  // ---- "Datos principales" de la ficha: texto visible con superficie, parcela, habitaciones, baños, año y certificado.
  // (El mismo bloque lo escribe ya en el HTML scripts/generate-property-pages.mjs, en castellano.)
  var FACTS_L={
    es:{h:'Datos principales',area:'Superficie construida',surf:'Superficie',parcela:'Parcela',hab:'Habitaciones',banos:'Baños',year:'Año de construcción',cert:'Certificado energético',cons:'Consumo',emi:'Emisiones'},
    ca:{h:'Dades principals',area:'Superfície construïda',surf:'Superfície',parcela:'Parcel·la',hab:'Habitacions',banos:'Banys',year:'Any de construcció',cert:'Certificat energètic',cons:'Consum',emi:'Emissions'},
    fr:{h:'Informations principales',area:'Surface construite',surf:'Surface',parcela:'Terrain',hab:'Chambres',banos:'Salles de bain',year:'Année de construction',cert:'Certificat énergétique',cons:'Consommation',emi:'Émissions'},
    en:{h:'Key facts',area:'Built area',surf:'Area',parcela:'Plot',hab:'Bedrooms',banos:'Bathrooms',year:'Year built',cert:'Energy certificate',cons:'Consumption',emi:'Emissions'}
  };
  function fmtMiles(n){ return String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
  function fillFacts(card){
    var dl=document.getElementById('d-facts'), h2=document.getElementById('d-facts-h2');
    if(!dl||!h2) return;
    var L=FACTS_L[currentLang]||FACTS_L.es;
    var tipo=(card.getAttribute('data-tipo')||'').trim().toLowerCase();
    var esSuelo = /solar|finca|garaje|parking|terreno/.test(tipo);
    var m2=Number(card.getAttribute('data-m2')||0), parc=Number(card.getAttribute('data-parcela')||0);
    var hab=Number(card.getAttribute('data-hab')||0), ban=Number(card.getAttribute('data-banos')||0);
    var year=(card.getAttribute('data-year')||'').trim();
    var cl=(card.getAttribute('data-e-consl')||'').toUpperCase(), el=(card.getAttribute('data-e-emil')||'').toUpperCase();
    var re=/^[A-G]$/;
    var rows=[];
    if(m2>0) rows.push([esSuelo?L.surf:L.area, fmtMiles(m2)+' m²']);
    if(parc>0) rows.push([L.parcela, fmtMiles(parc)+' m²']);
    if(hab>0) rows.push([L.hab, String(hab)]);
    if(ban>0) rows.push([L.banos, String(ban)]);
    if(/^\d{4}$/.test(year)) rows.push([L.year, year]);
    if(re.test(cl)||re.test(el)) rows.push([L.cert, (re.test(cl)?L.cons+' '+cl:'')+(re.test(cl)&&re.test(el)?' · ':'')+(re.test(el)?L.emi+' '+el:'')]);
    dl.innerHTML=rows.map(function(r){return '<div><dt>'+escHtml(r[0])+'</dt><dd>'+escHtml(r[1])+'</dd></div>';}).join('');
    h2.textContent=L.h;
    h2.style.display=rows.length?'':'none';
  }
  function fillEnergyCert(card){
    var wrap=document.getElementById('d-energy-wrap'), grid=document.getElementById('d-energy');
    if(!wrap||!grid) return;
    var rawConsL=card.getAttribute('data-e-consl')||'';
    var rawEmiL=card.getAttribute('data-e-emil')||'';
    // La letra solo puede ser A-G; cualquier otro valor se descarta (evita inyección vía atributo class).
    var letterRe=/^[A-G]$/i;
    var consL = letterRe.test(rawConsL) ? rawConsL.toUpperCase() : '';
    var emiL = letterRe.test(rawEmiL) ? rawEmiL.toUpperCase() : '';
    var consV=escHtml(card.getAttribute('data-e-consv')||'');
    var emiV=escHtml(card.getAttribute('data-e-emiv')||'');
    if(!consL && !emiL){ wrap.style.display='none'; grid.innerHTML=''; return; }
    var lang=(typeof currentLang!=='undefined')?currentLang:'es';
    var L={
      es:{cons:'Consumo energético',emi:'Emisiones CO₂'},
      ca:{cons:'Consum energètic',emi:'Emissions CO₂'},
      fr:{cons:'Consommation énergétique',emi:'Émissions CO₂'},
      en:{cons:'Energy consumption',emi:'CO₂ emissions'}
    };
    var l=L[lang]||L.es;
    var html='';
    if(consL){
      html+='<div class="energy-card"><span class="energy-letter '+consL+'">'+consL+'</span>' +
        '<div class="energy-info"><span class="energy-label">'+l.cons+'</span>' +
        '<span class="energy-value">'+(consV?consV+' kWh/m² año':'')+'</span></div></div>';
    }
    if(emiL){
      html+='<div class="energy-card"><span class="energy-letter '+emiL+'">'+emiL+'</span>' +
        '<div class="energy-info"><span class="energy-label">'+l.emi+'</span>' +
        '<span class="energy-value">'+(emiV?emiV+' kg CO₂/m² año':'')+'</span></div></div>';
    }
    grid.innerHTML=html;
    wrap.style.display='';
  }
  function fillFromCard(card){
    if(typeof closeMortgageModal==='function') closeMortgageModal();
    if(typeof closeSharePopover==='function') closeSharePopover();
    var imgWrap=card.querySelector('.prop-img');
    var imgEl=card.querySelector('.prop-img img');
    var zone=(card.querySelector('.prop-zone')||{}).textContent||'';
    var poblacion=card.getAttribute('data-poblacion')||'';
    var title=(card.querySelector('.prop-title')||{}).textContent||'';
    var priceHtml=(card.querySelector('.prop-price')||{}).innerHTML||'';
    var specsHtml=(card.querySelector('.prop-specs')||{}).innerHTML||'';
    var ops=[].slice.call(card.querySelectorAll('.prop-op'));
    var refTxt=((card.querySelector('.prop-ref')||{}).textContent||'').trim();
    document.getElementById('d-ref').textContent=refTxt;
    var galAttr = imgWrap ? (imgWrap.getAttribute('data-gallery-full') || imgWrap.getAttribute('data-gallery')) : null;
    var gallery = galAttr ? galAttr.split('|') : (imgEl ? [imgEl.getAttribute('src')] : []);
    initGallery(gallery, title);
    document.getElementById('d-zone').textContent=zone;
    document.getElementById('d-title').textContent=title;
    document.getElementById('d-price').innerHTML=priceHtml;
    document.getElementById('d-specs').innerHTML=specsHtml;
    fillFacts(card);
    var badges=document.getElementById('d-badges'); badges.innerHTML='';
    var trB=function(k){var d=I18N[currentLang];return (currentLang!=='es'&&d&&d[k])||k;};
    ops.forEach(function(o){ var s=document.createElement('span'); s.className=o.className; s.textContent=trB(o.textContent); badges.appendChild(s); });
    var isVenta = ops.length && /(^|\s)venta(\s|$)/.test(ops[0].className);
    var vendido = card.getAttribute('data-vendido')==='true';
    if(vendido){
      var soldSpan=document.createElement('span');
      soldSpan.className='sold-ribbon';
      soldSpan.textContent=trB('Vendido');
      badges.appendChild(soldSpan);
    }
    if(!vendido && card.getAttribute('data-reservado')==='true'){
      var resSpan=document.createElement('span');
      resSpan.className='reserved-ribbon';
      resSpan.textContent='Reservado';
      badges.appendChild(resSpan);
    }
    var soldNotice=document.getElementById('d-sold-notice');
    var ctaFormWrap=document.getElementById('d-cta-form-wrap');
    if(soldNotice) soldNotice.style.display = vendido ? '' : 'none';
    if(ctaFormWrap) ctaFormWrap.style.display = vendido ? 'none' : '';
    var yearBuilt=card.getAttribute('data-year')||'';
    var featsAttr=card.getAttribute('data-feats')||'';
    var customFeats=featsAttr ? featsAttr.split('|').filter(Boolean).map(decodeEntities) : [];
    var tipoAttr=(card.getAttribute('data-tipo')||'').trim().toLowerCase();
    var isTerreno = tipoAttr==='solar urbano' || tipoAttr==='finca rústica' || tipoAttr==='finca rustica' || tipoAttr==='garaje / parking';
    var customDescRaw = '';
    if(currentLang==='ca') customDescRaw = card.getAttribute('data-desc-ca')||'';
    else if(currentLang==='fr') customDescRaw = card.getAttribute('data-desc-fr')||'';
    else if(currentLang==='en') customDescRaw = card.getAttribute('data-desc-en')||'';
    if(!customDescRaw) customDescRaw = card.getAttribute('data-desc')||'';
    var customDesc=decodeEntities(customDescRaw).replace(/\[iw\]/gi,'').trim();
    var descHtml = customDesc ? customDesc.split(/\r\n|\r|\n/).map(function(s){return s.trim();}).filter(Boolean).map(function(p){return '<p>'+escHtml(p)+'</p>';}).join('') : (isTerreno ? '' : buildDesc(title,zone));
    document.getElementById('d-desc').innerHTML=descHtml;
    var descH2=document.getElementById('d-desc-h2');
    if(descH2) descH2.style.display = descHtml ? '' : 'none';
    var feats = buildFeats(zone,isVenta,yearBuilt,customFeats,isTerreno);
    document.getElementById('d-features').innerHTML=feats.map(function(f){return '<li>'+CHK+'<span>'+escHtml(translateFeature(f,currentLang))+'</span></li>';}).join('');
    var featsH2=document.getElementById('d-features-h2');
    if(featsH2) featsH2.style.display = feats.length ? '' : 'none';
    var mapPoblacion = poblacion || 'Roses';
    var mapQuery = (zone && zone.trim().toLowerCase()!==mapPoblacion.trim().toLowerCase()) ? (zone+', '+mapPoblacion) : mapPoblacion;
    document.getElementById('d-map').src='https://maps.google.com/maps?q='+encodeURIComponent(mapQuery+', Girona')+'&hl=es&z=15&output=embed';
    fillEnergyCert(card);
    var msg=document.getElementById('d-cta-msg'); if(msg) msg.value=buildMsg(refTxt||title);
    var propField=document.getElementById('d-cta-prop'); if(propField) propField.value=title+(refTxt?' – '+refTxt:'')+(zone?' ('+zone+')':'');
    var subj=document.getElementById('d-cta-subject'); if(subj) subj.value='Solicitud web'+(refTxt?' · '+refTxt:'')+' - '+title;
    fillSimilarProperties(isVenta, refTxt);
    var mortgageTriggerEl=document.getElementById('d-mortgage-trigger');
    if(mortgageTriggerEl) mortgageTriggerEl.style.display = (isVenta && !vendido) ? '' : 'none';
    initMortgageSim(priceHtml);
    initShareTrigger(title, refTxt);
  }
  function parsePriceNumber(html){
    var txt=String(html||'').replace(/<[^>]*>/g,'');
    var digits=txt.replace(/[^\d]/g,'');
    return digits ? parseInt(digits,10) : 0;
  }
  function fmtEUR(n){
    return Math.round(n).toLocaleString('es-ES')+' €';
  }
  function calcMortgage(){
    var priceInput=document.getElementById('m-price');
    var price=parsePriceNumber(priceInput ? priceInput.value : 0);
    var downAmount=parsePriceNumber((document.getElementById('m-down')||{}).value);
    var tradeIn=parsePriceNumber((document.getElementById('m-trade-in')||{}).value);
    var rate=parseFloat((document.getElementById('m-rate')||{}).value)||0;
    var years=parseFloat((document.getElementById('m-years')||{}).value)||0;
    var loanAmount=price-downAmount-tradeIn;
    var n=years*12;
    var r=rate/100/12;
    var monthly = n>0 ? (r>0 ? loanAmount*r/(1-Math.pow(1+r,-n)) : loanAmount/n) : 0;
    var total = monthly*n;
    var setVal=function(id,val){ var el=document.getElementById(id); if(el) el.value=val; };
    setVal('m-loan', price ? fmtEUR(loanAmount) : '—');
    setVal('m-monthly', price ? fmtEUR(monthly) : '—');
    setVal('m-payments', price ? n : '—');
    setVal('m-total', price ? fmtEUR(total) : '—');
  }
  var mortgageSimBound=false;
  function initMortgageSim(priceHtml){
    var priceInput=document.getElementById('m-price');
    if(priceInput) priceInput.value=parsePriceNumber(priceHtml);
    var downInput=document.getElementById('m-down'); if(downInput) downInput.value='';
    var tradeInInput=document.getElementById('m-trade-in'); if(tradeInInput) tradeInInput.value='';
    var rate=document.getElementById('m-rate'); if(rate) rate.value='2.5';
    var years=document.getElementById('m-years'); if(years) years.value='25';
    calcMortgage();
    if(!mortgageSimBound){
      mortgageSimBound=true;
      ['m-price','m-down','m-trade-in','m-rate','m-years'].forEach(function(id){
        var el=document.getElementById(id);
        if(el) el.addEventListener('input', calcMortgage);
        if(el) el.addEventListener('change', calcMortgage);
      });
      var calcBtn=document.getElementById('m-calc-btn');
      if(calcBtn) calcBtn.addEventListener('click', calcMortgage);
      var asesorLink=document.getElementById('m-asesor-link');
      if(asesorLink){
        asesorLink.addEventListener('click', function(e){
          e.preventDefault();
          e.stopPropagation();
          closeMortgageModal();
          showHome('contacto');
        });
      }
      var trigger=document.getElementById('d-mortgage-trigger');
      if(trigger) trigger.addEventListener('click', openMortgageModal);
      var closeBtn=document.getElementById('d-mortgage-close');
      if(closeBtn) closeBtn.addEventListener('click', closeMortgageModal);
      var overlay=document.getElementById('d-mortgage-modal');
      if(overlay){
        overlay.addEventListener('click', function(e){
          if(e.target===overlay) closeMortgageModal();
        });
      }
      document.addEventListener('keydown', function(e){
        if(e.key==='Escape') closeMortgageModal();
      });
    }
  }
  function openMortgageModal(){
    var overlay=document.getElementById('d-mortgage-modal');
    if(overlay) overlay.classList.add('open');
  }
  function closeMortgageModal(){
    var overlay=document.getElementById('d-mortgage-modal');
    if(overlay) overlay.classList.remove('open');
  }
  var shareTriggerBound=false, shareCopiedTimer=null;
  function showShareCopied(){
    var tip=document.getElementById('d-share-copied');
    if(!tip) return;
    tip.classList.add('show');
    if(shareCopiedTimer) clearTimeout(shareCopiedTimer);
    shareCopiedTimer=setTimeout(function(){ tip.classList.remove('show'); }, 2200);
  }
  function positionSharePopover(){
    var pop=document.getElementById('d-share-popover');
    if(!pop) return;
    pop.style.left='0';
    pop.style.right='auto';
    var rect=pop.getBoundingClientRect();
    var margin=10, vw=window.innerWidth;
    if(rect.right>vw-margin){
      var overflow=rect.right-(vw-margin);
      pop.style.left=(-overflow)+'px';
    }
    rect=pop.getBoundingClientRect();
    if(rect.left<margin){
      pop.style.left=(parseFloat(pop.style.left||'0')+(margin-rect.left))+'px';
    }
  }
  function toggleSharePopover(force){
    var pop=document.getElementById('d-share-popover');
    if(!pop) return;
    var willOpen = typeof force==='boolean' ? force : !pop.classList.contains('open');
    if(willOpen) positionSharePopover();
    pop.classList.toggle('open', willOpen);
  }
  function closeSharePopover(){ toggleSharePopover(false); }
  function setShareLinks(title, refTxt){
    // La dirección de la ficha se calcula a partir de la propiedad abierta: al abrir una
    // ficha desde la web, la URL del navegador todavía no se ha actualizado en este punto
    // (se cambia justo después), y se compartía la portada en lugar de la propiedad.
    var url=window.location.href;
    try{
      var pu = lastCard ? propertyUrlFor(lastCard) : null;
      if(pu) url = window.location.origin + pu;
    }catch(_e){}
    var shareTitle=title || 'Propiedad';
    var shareText=title + (refTxt ? ' – '+refTxt : '') + ' | Ocean Immo';
    var links={
      'd-share-whatsapp':'https://api.whatsapp.com/send?text='+encodeURIComponent(url),
      'd-share-messenger':'fb-messenger://share/?link='+encodeURIComponent(url),
      'd-share-facebook':'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url),
      'd-share-x':'https://twitter.com/intent/tweet?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(shareText),
      'd-share-email':'mailto:?subject='+encodeURIComponent(shareTitle)+'&body='+encodeURIComponent(shareText+'\n\n'+url)
    };
    Object.keys(links).forEach(function(id){
      var el=document.getElementById(id);
      if(el) el.setAttribute('href', links[id]);
    });
    var copyBtn=document.getElementById('d-share-copy-btn');
    if(copyBtn) copyBtn.__url=url;
  }
  function initShareTrigger(title, refTxt){
    setShareLinks(title, refTxt);
    if(!shareTriggerBound){
      shareTriggerBound=true;
      var btn=document.getElementById('d-share-trigger');
      if(btn) btn.addEventListener('click', function(e){ e.stopPropagation(); toggleSharePopover(); });
      var copyBtn=document.getElementById('d-share-copy-btn');
      if(copyBtn) copyBtn.addEventListener('click', function(){
        var url=copyBtn.__url || window.location.href;
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(url).then(showShareCopied).catch(function(){ window.prompt('Copia el enlace:', url); });
        } else {
          window.prompt('Copia el enlace:', url);
        }
      });
      var popover=document.getElementById('d-share-popover');
      if(popover) popover.addEventListener('click', function(e){ e.stopPropagation(); });
      document.addEventListener('click', function(e){
        var wrap=document.getElementById('d-share-wrap');
        if(wrap && !wrap.contains(e.target)) closeSharePopover();
      });
      document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeSharePopover(); });
    }
  }
  // ---- Propiedades similares: criterios compartidos con scripts/static-cards.mjs
  function normTxt(x){ return String(x==null?'':x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/margarita/g,'margarida'); }
  function tipoExacto(p){ var t=normTxt(p.tipo); return /casa|chalet|adosad/.test(t) ? 'casa' : /piso|atico|duplex|estudio/.test(t) ? 'piso' : t; }
  function zonaClave(p){ var z=normTxt(p.zona); return (z==='centro'||!z) ? normTxt(p.poblacion) : z; }
  function tipoGrupo(p){
    var t=normTxt(p.tipo);
    if(/piso|atico|duplex|estudio|casa|chalet|adosad/.test(t)) return 'vivienda';
    if(/finca|solar|rustica|urbano|terreno/.test(t)) return 'terreno';
    if(/garaje|parking/.test(t)) return 'garaje';
    return t||'otro';
  }
  var SIMILAR_ZONAS={'santa-margarida':'Santa Margarida','empuriabrava':'Empuriabrava','roses':'Roses'};
  function zonaSlugDe(p){
    var z=normTxt(p.zona), pob=normTxt(p.poblacion);
    if(z.indexOf('margarida')>-1||pob.indexOf('margarida')>-1) return 'santa-margarida';
    if(z.indexOf('empuriabrava')>-1||pob.indexOf('empuriabrava')>-1) return 'empuriabrava';
    if(pob==='roses'||z==='roses') return 'roses';
    return null;
  }
  // Enlace "Ver todas las propiedades en <zona>" (o a todas las de venta si la zona no tiene página)
  function fillSimilarMore(current){
    var box=document.getElementById('d-similar-more'), link=document.getElementById('d-similar-more-link');
    var pre=link&&link.firstElementChild, nm=document.getElementById('d-similar-more-name');
    if(!box||!link||!pre||!nm) return;
    var slug=current?zonaSlugDe(current):null;
    function tr(k){ var d=I18N[currentLang]; return (currentLang!=='es' && d && d[k]) || k; }
    function porDefecto(){ link.href='/comprar.html'; pre.textContent=tr('Ver todas las propiedades en venta'); nm.textContent=''; box.style.display=''; }
    if(!slug){ porDefecto(); return; }
    var url='/zonas/'+slug+'.html';
    fetch(url,{method:'HEAD'}).then(function(r){
      if(!r.ok) return porDefecto();
      link.href=(typeof langHref==='function'?langHref(url):url); pre.textContent=tr('Ver todas las propiedades en'); nm.textContent=' '+SIMILAR_ZONAS[slug]; box.style.display='';
    }).catch(porDefecto);
  }
  function fillSimilarProperties(isVenta, currentRef){
    var wrap=document.getElementById('d-similar'), grid=document.getElementById('d-similar-grid');
    if(!wrap||!grid) return;

    if(window.__propertyData){
      var pd=window.__propertyData;
      var list = isVenta ? pd.ventas : pd.alquileres;
      var refClean = (currentRef||'').replace(/^ref\.?\s*/i,'').trim();
      function priceOf(p){
        var n = typeof p.precio === 'string' ? parseFloat(p.precio.replace(/[^\d.,-]/g,'').replace(',', '.')) : p.precio;
        return isNaN(n) ? null : n;
      }
      var current = list.find(function(p){ return (p.referencia||'').trim()===refClean; });
      var currentPrice = current ? priceOf(current) : null;
      var candidates = list.filter(function(p){
        return (p.referencia||'').trim()!==refClean && !p.vendido;
      });
      // Orden: misma zona, luego mismo tipo de inmueble, luego precio más parecido (igual que en el HTML estático)
      if(current){
        var zc = zonaClave(current), tg = tipoGrupo(current), te = tipoExacto(current);
        candidates.forEach(function(p){
          var d = priceOf(p); d = (d==null || currentPrice==null) ? 1e12 : Math.abs(d-currentPrice);
          p.__sc = (zonaClave(p)===zc ? 0 : 8) + (tipoGrupo(p)===tg ? 0 : 4) + (tipoExacto(p)===te ? 0 : 1);
          p.__pd = d;
        });
        candidates.sort(function(a,b){ return (a.__sc-b.__sc) || (a.__pd-b.__pd); });
      }
      var picks = candidates.slice(0,6);
      grid.innerHTML = picks.map(pd.buildCard).join('');
      fillSimilarMore(current);
      initMiniGalleries(grid);
      wrap.style.display = picks.length ? '' : 'none';
      return;
    }

    // Sin datos en directo cargados (p.ej. fallo de red): usamos las tarjetas de ejemplo visibles como respaldo.
    var sourcePage = isVenta ? '#page-comprar' : '#page-alquilar';
    var all = [].slice.call(document.querySelectorAll(sourcePage+' .prop'));
    var others = all.filter(function(c){
      var r=(c.querySelector('.prop-ref')||{}).textContent||'';
      var esVendida = c.getAttribute('data-vendido')==='true';
      return r.trim() !== (currentRef||'').trim() && !esVendida;
    });
    var picks2 = others.slice(0,3);
    grid.innerHTML='';
    picks2.forEach(function(c){ grid.appendChild(c.cloneNode(true)); });
    initMiniGalleries(grid);
    wrap.style.display = picks2.length ? '' : 'none';
  }
  function resetVisitToggle(){
    var vchk=document.getElementById('d-visit-check'); var vfields=document.getElementById('d-visit-fields'); var vbtn=document.getElementById('d-cta-btn');
    if(vchk){ vchk.checked=false; }
    if(vfields){ vfields.classList.remove('open'); }
    var vdate=document.getElementById('d-visit-date');
    if(vdate){
      var today=new Date();
      var yyyy=today.getFullYear();
      var mm=String(today.getMonth()+1).padStart(2,'0');
      var dd=String(today.getDate()).padStart(2,'0');
      vdate.value=yyyy+'-'+mm+'-'+dd;
      vdate.min=yyyy+'-'+mm+'-'+dd;
    }
    if(vbtn){
      var vlang=(typeof currentLang!=='undefined')?currentLang:'es';
      var vLBL={es:'Solicitar información',ca:'Sol·licitar informació',fr:'Demander des informations',en:'Request information'};
      vbtn.textContent = vLBL[vlang]||vLBL.es;
    }
    var ctaForm=document.getElementById('d-cta-form');
    var ctaSuccess=document.getElementById('d-cta-form-success');
    if(ctaForm){
      ctaForm.style.display='';
      ctaForm.classList.remove('submitting');
      var ctaFormErr=ctaForm.querySelector('[data-form-error]');
      if(ctaFormErr) ctaFormErr.classList.remove('show');
    }
    if(ctaSuccess){ ctaSuccess.style.display='none'; }
  }
  function openProperty(card){
    lastCard=card; fillFromCard(card); resetVisitToggle(); showPage('detalle');
    var t=(document.getElementById('d-title')||{}).textContent||'';
    var pr=(document.getElementById('d-price')||{}).textContent||'';
    var refCard=((card.querySelector('.prop-ref')||{}).textContent||'').replace(/^Ref\.\s*/i,'').trim();
    if(window.__OPEN_PROPERTY_TITLE && refCard===String(window.__OPEN_PROPERTY_REF||'')) document.title=window.__OPEN_PROPERTY_TITLE;
    else if(t) document.title=(pr ? t+' · '+pr+' · Ocean Immo' : t+' · Ocean Immo');
  }
  function propertyUrlFor(card){
    var refTxt=((card.querySelector('.prop-ref')||{}).textContent||'').trim();
    var ref=refTxt.replace(/^Ref\.\s*/i,'').trim();
    if(!ref) return null;
    return propUrl(ref);
  }

  // ===== Mini photo gallery on property cards (grid thumbnails) =====
  function initMiniGalleries(root){
    (root||document).querySelectorAll('.prop-img[data-gallery]').forEach(function(wrap){
      var gallery=(wrap.getAttribute('data-gallery')||'').split('|').filter(Boolean);
      wrap.setAttribute('data-idx','0');
      var dotsWrap=wrap.querySelector('.mini-gal-dots');
      var arrows=wrap.querySelectorAll('.mini-gal-arrow');
      if(gallery.length<2){
        arrows.forEach(function(a){ a.style.display='none'; });
        if(dotsWrap) dotsWrap.innerHTML='';
        return;
      }
      arrows.forEach(function(a){ a.style.display=''; });
      if(dotsWrap) dotsWrap.innerHTML=gallery.map(function(_,i){return '<span class="'+(i===0?'active':'')+'"></span>';}).join('');
    });
  }
  initMiniGalleries();

  // ===== Live properties from Inmoweb (via nightly-synced properties.json) =====
  (function(){
    var ICONS = {
      m2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V8l9-5 9 5v13"/></svg>',
      hab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3M2 11h20v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/></svg>',
      bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 4 0"/></svg>'
    };
    var SPEC_UNIT_LABELS = {
      hab:{es:'hab',ca:'hab',fr:'ch',en:'bed'},
      banos:{es:{s:'baño',p:'baños'},ca:{s:'bany',p:'banys'},fr:{s:'sdb',p:'sdb'},en:{s:'bath',p:'bath'}}
    };
    function specsHtmlFor(m2,hab,banos,lang){
      var habLbl = SPEC_UNIT_LABELS.hab[lang]||SPEC_UNIT_LABELS.hab.es;
      var banosDict = SPEC_UNIT_LABELS.banos[lang]||SPEC_UNIT_LABELS.banos.es;
      var banosLbl = (Number(banos)===1) ? banosDict.s : banosDict.p;
      return (m2 ? '<span class="spec">'+ICONS.m2+esc(m2)+' m²</span>' : '') +
        (hab ? '<span class="spec">'+ICONS.hab+esc(hab)+' '+habLbl+'</span>' : '') +
        (banos ? '<span class="spec">'+ICONS.bath+esc(banos)+' '+banosLbl+'</span>' : '');
    }
    updateCardSpecsForLang = function(lang){
      document.querySelectorAll('.prop[data-m2],.prop[data-hab],.prop[data-banos]').forEach(function(card){
        var specsEl = card.querySelector('.prop-specs');
        if(!specsEl) return;
        var m2 = card.getAttribute('data-m2')||'';
        var hab = card.getAttribute('data-hab')||'';
        var banos = card.getAttribute('data-banos')||'';
        specsEl.innerHTML = specsHtmlFor(m2,hab,banos,lang);
      });
    };
    var MINI_ARROWS =
      '<button type="button" class="mini-gal-arrow mini-gal-prev" aria-label="Foto anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 18-6-6 6-6"/></svg></button>' +
      '<button type="button" class="mini-gal-arrow mini-gal-next" aria-label="Foto siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m9 18 6-6-6-6"/></svg></button>' +
      '<div class="mini-gal-dots"></div>';

    function esc(s){ var d=document.createElement('div'); d.textContent=s==null?'':String(s); return d.innerHTML; }

    // Antes servíamos las fotos a través de un proxy externo gratuito (images.weserv.nl)
    // que las redimensionaba y comprimía. Se ha desactivado porque ese servicio bloquea
    // el rastreo de Google (su propio robots.txt impide que Googlebot descargue las
    // imágenes), lo cual le impedía indexarlas. De momento servimos la foto tal cual
    // viene de Inmoweb; la optimización de peso se abordará aparte con una solución
    // propia (por ejemplo, redimensionando en el propio proceso de sincronización).
    function imgProxy(url, width){
      return url;
    }

    function fmtPrice(n){
      if(n==null || n==='') return '';
      var num = typeof n === 'string' ? parseFloat(n.replace(/[^\d.,-]/g,'').replace(',', '.')) : n;
      if(isNaN(num)) return String(n);
      return Math.round(num).toLocaleString('es-ES') + ' €';
    }

    function buildCard(p){
      var isVenta = (p.operacion||'').toLowerCase() === 'venta';
      var photos = (p.fotos||[]).length ? p.fotos : ['/assets/img/sin-foto.webp'];
      var galleryThumbs = photos.map(function(u){ return imgProxy(u, 700); });
      var galleryFull = photos.map(function(u){ return imgProxy(u, 1600); });
      var gallery = galleryThumbs.join('|');
      var galleryFullAttr = galleryFull.join('|');
      var opClass = isVenta ? 'venta' : 'alquiler';
      var opText = isVenta ? 'Venta' : 'Alquiler';
      var modalidad = p.modalidad || '';
      var modBadge = (!isVenta && modalidad) ? '<span class="prop-op '+(modalidad==='Local'?'local':opClass)+'" style="right:auto;left:14px;top:auto;bottom:14px">'+esc(modalidad)+'</span>' : '';
      var priceSuffix = !isVenta ? (modalidad==='Local' ? ' <small>/ mes</small>' : ' <small>/ mes</small>') : ' <small></small>';
      var title = p.titulo || '';
      var titleCa = p.tituloCa || '';
      var titleFr = p.tituloFr || '';
      var titleEn = p.tituloEn || '';
      var titleShown = (currentLang==='ca' && titleCa) || (currentLang==='fr' && titleFr) || (currentLang==='en' && titleEn) || title;
      var zone = p.zona || '';
      var ref = p.referencia || '';
      var price = fmtPrice(p.precio);
      var m2 = p.m2, hab = p.habitaciones, banos = p.banos;
      var year = p.anioConstruccion || '';
      var featsAttr = (p.caracteristicas||[]).join('|');
      var descVal = p.descripcion || '';
      var descCaVal = p.descripcionCa || '';
      var descFrVal = p.descripcionFr || '';
      var descEnVal = p.descripcionEn || '';
      var eConsL = p.certConsumoLetra || p.certEnergetica || '';
      var eConsV = p.certConsumoValor || '';
      var eEmiL = p.certEmisionesLetra || '';
      var eEmiV = p.certEmisionesValor || '';
      var vendido = !!p.vendido;
      var soldBadge = vendido ? '<span class="corner-ribbon sold"><span>Vendido</span></span>' : '';
      var reservado = !!p.reservado && !vendido;
      if(reservado) soldBadge = '<span class="corner-ribbon reserved"><span>Reservado</span></span>';
      var poblacion = p.poblacion || '';
      if(zone.trim().toLowerCase()==='centro') zone = poblacion || 'Roses';
      var tipoVal = p.tipo || '';

      return '' +
      '<article class="prop'+(vendido?' is-sold':'')+((vendido||reservado)?' has-ribbon':'')+'" data-vendido="'+(vendido?'true':'false')+'" data-reservado="'+(reservado?'true':'false')+'" data-poblacion="'+esc(poblacion)+'" data-tipo="'+esc(tipoVal)+'" data-year="'+esc(year)+'" data-feats="'+esc(featsAttr)+'" data-title-es="'+esc(title)+'" data-title-ca="'+esc(titleCa)+'" data-title-fr="'+esc(titleFr)+'" data-title-en="'+esc(titleEn)+'" data-desc="'+esc(descVal)+'" data-desc-ca="'+esc(descCaVal)+'" data-desc-fr="'+esc(descFrVal)+'" data-desc-en="'+esc(descEnVal)+'" data-m2="'+esc(m2||'')+'" data-hab="'+esc(hab||'')+'" data-banos="'+esc(banos||'')+'" data-parcela="'+esc(p.m2Parcela||'')+'" data-e-consl="'+esc(eConsL)+'" data-e-consv="'+esc(eConsV)+'" data-e-emil="'+esc(eEmiL)+'" data-e-emiv="'+esc(eEmiV)+'">' +
        '<div class="prop-img" data-gallery="'+esc(gallery)+'" data-gallery-full="'+esc(galleryFullAttr)+'">' +
          '<img src="'+esc(galleryThumbs[0])+'" alt="'+esc(titleShown)+'" width="400" height="220" loading="lazy" decoding="async">' +
          MINI_ARROWS +
          '<span class="prop-op '+opClass+'">'+opText+'</span>'+modBadge+soldBadge +
        '</div>' +
        '<div class="prop-body">' +
          '<div class="prop-price">'+esc(price)+priceSuffix+'</div>' +
          '<div class="prop-title">'+esc(titleShown)+'</div>' +
          '<div class="prop-zone">'+esc(zone)+'</div>' +
          '<div class="prop-ref">Ref. '+esc(ref)+'</div>' +
          '<div class="prop-specs">' + specsHtmlFor(m2,hab,banos,currentLang) + '</div>' +
          '<a href="'+esc(ref ? propUrl(ref) : '#')+'" data-detalle class="btn btn-ghost">Ver detalles</a>' +
        '</div>' +
      '</article>';
    }

    var PER_PAGE = 12;

    function buildPaginationHTML(page, totalPages){
      if(totalPages<=1) return '';
      var html='';
      html+='<button data-pg="prev" '+(page===1?'disabled':'')+' aria-label="Página anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg></button>';
      var pages=[]; var maxShown=7;
      if(totalPages<=maxShown){
        for(var i=1;i<=totalPages;i++) pages.push(i);
      } else {
        pages.push(1);
        if(page>3) pages.push('...');
        var s=Math.max(2,page-1), e=Math.min(totalPages-1,page+1);
        for(var i=s;i<=e;i++) pages.push(i);
        if(page<totalPages-2) pages.push('...');
        pages.push(totalPages);
      }
      pages.forEach(function(p){
        if(p==='...') html+='<span class="pg-dots">…</span>';
        else html+='<a href="?pagina='+p+'" data-pg="'+p+'" class="'+(p===page?'active':'')+'">'+p+'</a>';
      });
      html+='<button data-pg="next" '+(page===totalPages?'disabled':'')+' aria-label="Página siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg></button>';
      return html;
    }

    function renderPaginated(list, gridEl, paginationEl, page){
      if(!gridEl) return;
      var totalPages=Math.max(1, Math.ceil(list.length / PER_PAGE));
      page=Math.min(Math.max(1,page), totalPages);
      var start=(page-1)*PER_PAGE;
      gridEl.innerHTML = list.slice(start, start+PER_PAGE).map(buildCard).join('');
      initMiniGalleries(gridEl);
      if(currentLang!=='es' && typeof applyLang==='function') applyLang(currentLang);
      if(paginationEl){
        paginationEl.innerHTML = buildPaginationHTML(page, totalPages);
        paginationEl.onclick = function(e){
          var btn=e.target.closest('[data-pg]');
          if(!btn || btn.disabled) return;
          e.preventDefault();
          var v=btn.getAttribute('data-pg');
          var newPage = v==='prev' ? page-1 : v==='next' ? page+1 : parseInt(v,10);
          renderPaginated(list, gridEl, paginationEl, newPage);
          gridEl.scrollIntoView({behavior:'smooth', block:'start'});
        };
      }
    }

    function parsePriceOption(value){
      if(!value) return null;
      var parts = value.split('-');
      var min = parts[0] ? parseFloat(parts[0]) : null;
      var max = parts[1] ? parseFloat(parts[1]) : null;
      return (min || max) ? {min: min || null, max: max || null} : null;
    }
    function parsePropertyPrice(p){
      var n = typeof p.precio === 'string' ? parseFloat(p.precio.replace(/[^\d.,-]/g,'').replace(',', '.')) : p.precio;
      return isNaN(n) ? null : n;
    }
    function applyFilters(list, poblacion, priceValue, tipo, habMin){
      var threshold = parsePriceOption(priceValue);
      var habMinNum = habMin ? parseInt(habMin,10) : null;
      return list.filter(function(p){
        if(poblacion && (p.poblacion||'') !== poblacion) return false;
        if(tipo){
          var tipoOpts = tipo.split(',').map(function(s){ return s.trim().toLowerCase(); });
          if(tipoOpts.indexOf((p.tipo||'').trim().toLowerCase()) === -1) return false;
        }
        if(habMinNum!=null){
          var hab = parseInt(p.habitaciones,10);
          if(isNaN(hab)) hab = 0; // Inmoweb suele dejar este campo vacío en los estudios, en vez de "0"
          if(habMinNum===0){
            if(hab!==0) return false;
            var tipoExcluido = ['garaje / parking','solar urbano','finca rústica','local comercial'];
            if(tipoExcluido.indexOf((p.tipo||'').trim().toLowerCase())>=0) return false;
          }
          else if(hab < habMinNum) return false;
        }
        if(threshold){
          var price = parsePropertyPrice(p);
          if(price!=null){
            if(threshold.max!=null && price > threshold.max) return false;
            if(threshold.min!=null && price < threshold.min) return false;
          }
        }
        return true;
      });
    }
    function wireFilterSearch(buttonId, poblacionId, precioId, masterList, gridEl, paginationEl, tipoId, habId, urlBase){
      var btn=document.getElementById(buttonId);
      var poblacionSel=document.getElementById(poblacionId);
      var precioSel=document.getElementById(precioId);
      var tipoSel=tipoId?document.getElementById(tipoId):null;
      var habSel=habId?document.getElementById(habId):null;
      if(!btn) return;
      btn.addEventListener('click', function(e){
        e.preventDefault();
        var poblacionVal=poblacionSel?poblacionSel.value:'';
        var precioVal=precioSel?precioSel.value:'';
        var tipoVal=tipoSel?tipoSel.value:'';
        var habVal=habSel?habSel.value:'';
        var filtered = applyFilters(masterList, poblacionVal, precioVal, tipoVal, habVal);
        renderPaginated(filtered, gridEl, paginationEl, 1);
        gridEl.scrollIntoView({behavior:'smooth', block:'start'});
        if(urlBase){
          // Solo hay página propia para "un tipo sin más filtros". Si se combina con
          // población/precio/habitaciones, no existe esa URL exacta, así que nos
          // quedamos en la genérica (evita páginas "fantasma" sin contenido real detrás).
          var onlyTipo = tipoVal && !poblacionVal && !precioVal && !habVal;
          var slug = onlyTipo ? (TIPO_SLUGS[tipoVal]||null) : null;
          var url = slug ? urlBase+'/'+slug+'.html' : urlBase+'.html';
          history.pushState({ocListing:true}, '', langHref(siteRootPath()+url));
        }
      });
    }

    // Si esta página se generó para abrir directamente un listado/servicio o una
    // propiedad concreta, cambiamos de vista YA (antes de esperar a properties.json),
    // para que no se llegue a ver la portada ni un instante al recargar la página.
    (function(){
      if(window.__OPEN_PROPERTY_REF){
        showPage('detalle');
      } else if(window.__OPEN_PAGE){
        showPage(window.__OPEN_PAGE);
      }
      // Esa vista ya está decidida: quitamos la regla CSS que ocultaba la portada
      // (metida en <head> solo para el primer pintado) para que a partir de ahora
      // mandar de nuevo a inicio (p.ej. al hacer clic en el logo) vuelva a funcionar.
      var preloadStyle=document.getElementById('oc-preload');
      if(preloadStyle) preloadStyle.remove();
    })();

    fetch('/properties.json', { cache: 'no-store' })
      .then(function(r){ if(!r.ok) throw new Error('properties.json error ' + r.status); return r.json(); })
      .then(function(data){
        var records = (data && data.propiedades) || [];
        if(!records.length) return; // sin propiedades: las rejillas se quedan vacías

        var ventas = records.filter(function(p){ return (p.operacion||'').toLowerCase()==='venta'; });
        var alquileres = records.filter(function(p){ return (p.operacion||'').toLowerCase()==='alquiler'; });

        var homeGrid = document.getElementById('propGrid');
        var comprarGrid = document.getElementById('comprar-grid');
        var alquilarGrid = document.getElementById('alquilar-grid');
        var comprarCount = document.getElementById('comprar-count');
        var alquilarCount = document.getElementById('alquilar-count');
        var comprarPag = document.getElementById('comprar-pagination');
        var alquilarPag = document.getElementById('alquilar-pagination');

        renderPaginated(ventas, comprarGrid, comprarPag, 1);
        renderPaginated(alquileres, alquilarGrid, alquilarPag, 1);
        window.__refreshCounts = function(){
          var L=currentLang, n=ventas.length, a=alquileres.length;
          var T={
            es:{v:'Mostrando '+n+' propiedad'+(n===1?'':'es')+' en venta', r:'Mostrando '+a+' alquiler'+(a===1?'':'es')+' disponible'+(a===1?'':'s')},
            ca:{v:'Mostrant '+n+' propietat'+(n===1?'':'s')+' en venda', r:'Mostrant '+a+' lloguer'+(a===1?'':'s')+' disponible'+(a===1?'':'s')},
            fr:{v:n+' bien'+(n===1?'':'s')+' à vendre', r:a+' location'+(a===1?'':'s')+' disponible'+(a===1?'':'s')},
            en:{v:'Showing '+n+' propert'+(n===1?'y':'ies')+' for sale', r:'Showing '+a+' rental'+(a===1?'':'s')+' available'}
          }[L]||null;
          if(!T) return;
          if(comprarCount) comprarCount.textContent=T.v;
          if(alquilarCount) alquilarCount.textContent=T.r;
        };
        window.__refreshCounts();
        if(homeGrid){
          var featured = records.filter(function(p){ return !p.vendido; }).slice(0,6);
          homeGrid.innerHTML = featured.map(buildCard).join('');
          initMiniGalleries(homeGrid);
          if(currentLang!=='es' && typeof applyLang==='function') applyLang(currentLang);
          if(window.ocRevealCards) window.ocRevealCards(homeGrid);
        }

        wireFilterSearch('comprar-f-buscar', 'comprar-f-poblacion', 'comprar-f-precio', ventas, comprarGrid, comprarPag, 'comprar-f-tipo', 'comprar-f-hab', 'comprar');
        wireFilterSearch('alquilar-f-buscar', 'alquilar-f-poblacion', 'alquilar-f-precio', alquileres, alquilarGrid, alquilarPag, 'alquilar-f-tipo', 'alquilar-f-hab');

        // Expuesto para que el buscador de la portada también pueda filtrar
        window.__propertyData = {
          ventas: ventas, alquileres: alquileres,
          comprarGrid: comprarGrid, alquilarGrid: alquilarGrid,
          comprarPag: comprarPag, alquilarPag: alquilarPag,
          applyFilters: applyFilters, renderPaginated: renderPaginated,
          buildCard: buildCard
        };
        document.dispatchEvent(new Event('oc:props'));

        // Si esta página se ha generado/enlazado para abrir directamente una propiedad
        // concreta (páginas individuales /propiedades/REF.html, o ?ref=REF), la abrimos
        // automáticamente en la ficha de detalle en cuanto los datos están listos.
        (function(){
          var params = new URLSearchParams(location.search);
          var targetRef = window.__OPEN_PROPERTY_REF || params.get('ref');
          if(!targetRef) return;
          var match = records.find(function(p){ return p.referencia === targetRef; });
          if(!match) return;
          var tmp = document.createElement('div');
          tmp.style.display = 'none';
          tmp.innerHTML = buildCard(match);
          document.body.appendChild(tmp);
          openProperty(tmp.firstElementChild);
          if(params.get('ref') && !/\/(propiedades|properties|biens|propietats)\//.test(location.pathname)){
            history.replaceState({ocProperty:true}, '', propUrl(targetRef));
          }
        })();

        // Si esta página se ha generado para abrir directamente el listado de
        // "Comprar" (opcionalmente filtrado por tipo: /comprar.html, /comprar/piso.html...),
        // lo hacemos en cuanto los datos están listos.
        (function(){
          var targetPage = window.__OPEN_PAGE;
          if(!targetPage) return;
          showPage(targetPage);
          var filterTipo = window.__OPEN_TIPO_FILTER;
          if(filterTipo && window.__propertyData){
            var pd = window.__propertyData;
            var list = targetPage==='alquilar' ? pd.alquileres : pd.ventas;
            var grid = targetPage==='alquilar' ? pd.alquilarGrid : pd.comprarGrid;
            var pag = targetPage==='alquilar' ? pd.alquilarPag : pd.comprarPag;
            if(list && grid){
              var filtered = pd.applyFilters(list, '', '', filterTipo, '');
              pd.renderPaginated(filtered, grid, pag, 1);
              var pageTipo=document.getElementById(targetPage+'-f-tipo');
              if(pageTipo) pageTipo.value=filterTipo;
            }
          }
          // ?pagina=N (enlaces reales de la paginación)
          var pn=parseInt(new URLSearchParams(location.search).get('pagina'),10);
          if(pn>1 && window.__propertyData){
            var pd2=window.__propertyData;
            var list2=targetPage==='alquilar' ? pd2.alquileres : pd2.ventas;
            var grid2=targetPage==='alquilar' ? pd2.alquilarGrid : pd2.comprarGrid;
            var pag2=targetPage==='alquilar' ? pd2.alquilarPag : pd2.comprarPag;
            if(filterTipo) list2=pd2.applyFilters(list2,'','',filterTipo,'');
            if(list2 && grid2) pd2.renderPaginated(list2, grid2, pag2, pn);
          }
        })();
      })
      .catch(function(err){
        console.warn('No se pudo cargar properties.json.', err);
      });
  })();
  document.addEventListener('click', function(e){
    var arrowBtn=e.target.closest('.mini-gal-prev,.mini-gal-next');
    if(!arrowBtn) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var wrap=arrowBtn.closest('.prop-img'); if(!wrap) return;
    var gallery=(wrap.getAttribute('data-gallery')||'').split('|').filter(Boolean);
    if(gallery.length<2) return;
    var idx=parseInt(wrap.getAttribute('data-idx')||'0',10);
    idx = arrowBtn.classList.contains('mini-gal-prev') ? (idx-1+gallery.length)%gallery.length : (idx+1)%gallery.length;
    wrap.setAttribute('data-idx', idx);
    var img=wrap.querySelector('img'); if(img) img.src=gallery[idx];
    var dotsWrap=wrap.querySelector('.mini-gal-dots');
    if(dotsWrap){ [].forEach.call(dotsWrap.children, function(d,i){ d.classList.toggle('active', i===idx); }); }
  }, true);

  window.addEventListener('popstate', function(){
    var pn=location.pathname, need=null, mm0;
    if(/\/servicios\.html$/.test(pn)) need='servicios';
    else if((mm0=pn.match(/\/servicios\/([^/]+)\.html$/))) need='servicio-'+mm0[1];
    else if((mm0=pn.match(/\/(aviso-legal|privacidad|cookies)\.html$/))) need=mm0[1]==='aviso-legal'?'legal':mm0[1];
    else if(/\/(propiedades|properties|biens|propietats)\/[^/]+\.html$/.test(pn)) need='detalle';
    else if(/^\/((en|fr|ca)\/)?(index\.html)?$/.test(pn)) need='home';
    if(need && !viewPresent(need)){ location.reload(); return; }
    syncingFromPopstate = true;
    var m = location.pathname.match(/\/(?:propiedades|properties|biens|propietats)\/([^/]+)\.html$/);
    if(m && window.__propertyData){
      var ref = decodeURIComponent(m[1]);
      var pd = window.__propertyData;
      var all = (pd.ventas||[]).concat(pd.alquileres||[]);
      var found = all.find(function(p){ return p.referencia === ref; });
      if(found){
        var tmp=document.createElement('div');
        tmp.innerHTML = pd.buildCard(found);
        openProperty(tmp.firstElementChild);
        syncingFromPopstate = false;
        return;
      }
    }
    var mz = location.pathname.match(/\/zonas\/([^/]+)\.html$/);
    if(mz && window.__openZona){ window.__openZona(decodeURIComponent(mz[1]), false); syncingFromPopstate = false; return; }
    var mc = location.pathname.match(/\/comprar\/([^/]+)\.html$/);
    if(mc && window.__propertyData){
      var slug = decodeURIComponent(mc[1]);
      var tipoFilter = SLUG_TIPOS[slug];
      showPage('comprar');
      if(tipoFilter){
        var pd2 = window.__propertyData;
        var filtered2 = pd2.applyFilters(pd2.ventas, '', '', tipoFilter, '');
        pd2.renderPaginated(filtered2, pd2.comprarGrid, pd2.comprarPag, 1);
        var tipoSel2=document.getElementById('comprar-f-tipo');
        if(tipoSel2) tipoSel2.value=tipoFilter;
      }
      syncingFromPopstate = false;
      return;
    }
    if(/\/comprar\.html$/.test(location.pathname)){
      showPage('comprar');
      syncingFromPopstate = false;
      return;
    }
    if(/\/servicios\.html$/.test(location.pathname)){
      showPage('servicios');
      syncingFromPopstate = false;
      return;
    }
    var ml = location.pathname.match(/\/(aviso-legal|privacidad|cookies)\.html$/);
    if(ml){
      showPage(ml[1]==='aviso-legal' ? 'legal' : ml[1]);
      syncingFromPopstate = false;
      return;
    }
    var ms = location.pathname.match(/\/servicios\/([^/]+)\.html$/);
    if(ms){
      showPage('servicio-'+ms[1]);
      syncingFromPopstate = false;
      return;
    }
    if(previousView==='comprar'||previousView==='alquilar') showPage(previousView); else showHome();
    syncingFromPopstate = false;
  });

  document.addEventListener('click', function(e){
    const waCta=e.target.closest('[data-wa-cta]');
    if(waCta){
      e.preventDefault();
      var msg = waCta.getAttribute('data-wa-'+currentLang) || waCta.getAttribute('data-wa-es') || '';
      var base = waCta.getAttribute('href') || 'https://wa.me/34632251470';
      window.open(base+(msg ? '?text='+encodeURIComponent(msg) : ''), '_blank', 'noopener');
      return;
    }
    const propTrigger=e.target.closest('[data-detalle],.prop-img,.prop-title');
    if(propTrigger){
      const card=propTrigger.closest('.prop');
      if(card && !document.getElementById('page-detalle')){
        var purl0=propertyUrlFor(card);
        if(purl0){ e.preventDefault(); location.href=langHref(purl0); return; }
      }
      if(card){
        e.preventDefault(); previousView=activeView; openProperty(card);
        var purl=propertyUrlFor(card);
        if(purl){ history.pushState({ocProperty:true}, '', langHref(purl)); window.__cameFromPropertyLink=true; }
        return;
      }
    }
    const t=e.target.closest('[data-page],[data-home],[data-back],a');
    if(!t) return;
    if(t.hasAttribute('data-zona') && window.__openZona){ e.preventDefault(); previousView=activeView; window.__openZona(t.getAttribute('data-zona'), true); return; }
    if(t.id==='searchBtn'){
      e.preventDefault();
      var refInput=document.getElementById('hero-f-referencia');
      var refVal=refInput ? refInput.value.trim() : '';
      var refError=document.getElementById('hero-f-ref-error');
      if(refError) refError.classList.remove('show');

      if(refVal && window.__propertyData){
        var pd0=window.__propertyData;
        var all=(pd0.ventas||[]).concat(pd0.alquileres||[]);
        var refNorm=refVal.toLowerCase();
        var found=all.find(function(p){ return (p.referencia||'').toLowerCase()===refNorm; });
        if(found){
          // Si esta página no lleva la ficha dentro (portada y listados), vamos a la URL de la ficha
          if(!document.getElementById('d-ref')){ location.href=propUrl(found.referencia); return; }
          var tmp=document.createElement('div');
          tmp.innerHTML=pd0.buildCard(found);
          var cardEl=tmp.firstElementChild;
          previousView='home';
          openProperty(cardEl);
          var purl2=propertyUrlFor(cardEl);
          if(purl2){ history.pushState({ocProperty:true}, '', langHref(purl2)); window.__cameFromPropertyLink=true; }
          return;
        } else {
          if(refError) refError.classList.add('show');
          return;
        }
      }

      var tabs=[].slice.call(document.querySelectorAll('.search-tabs button'));
      var idx=tabs.findIndex(function(b){return b.classList.contains('active');});
      var target = idx===1 ? 'alquilar' : 'comprar';
      showPage(target);
      if(window.__propertyData){
        var pd=window.__propertyData;
        var poblacion=(document.getElementById('hero-f-poblacion')||{}).value || '';
        var precio=(document.getElementById('hero-f-precio')||{}).value || '';
        var tipo=(document.getElementById('hero-f-tipo')||{}).value || '';
        var hab=(document.getElementById('hero-f-hab')||{}).value || '';
        var list = target==='alquilar' ? pd.alquileres : pd.ventas;
        var grid = target==='alquilar' ? pd.alquilarGrid : pd.comprarGrid;
        var pag = target==='alquilar' ? pd.alquilarPag : pd.comprarPag;
        if(list && grid){
          var filtered = pd.applyFilters(list, poblacion, precio, tipo, hab);
          pd.renderPaginated(filtered, grid, pag, 1);
          var pageSel=document.getElementById(target+'-f-poblacion');
          var pagePrecio=document.getElementById(target+'-f-precio');
          var pageTipo=document.getElementById(target+'-f-tipo');
          var pageHab=document.getElementById(target+'-f-hab');
          if(pageSel) pageSel.value=poblacion;
          if(pagePrecio) pagePrecio.value=precio;
          var pagePrecioWrap = pagePrecio ? pagePrecio.closest('.price-slider') : null;
          if(pagePrecioWrap && pagePrecioWrap.__syncFromHidden) pagePrecioWrap.__syncFromHidden();
          if(pageTipo) pageTipo.value=tipo;
          if(pageHab) pageHab.value=hab;
        }
      }
      if(target==='comprar'){
        var heroOnlyTipo = tipo && !poblacion && !precio && !hab;
        var heroSlug = heroOnlyTipo ? (TIPO_SLUGS[tipo]||null) : null;
        var heroUrl = heroSlug ? 'comprar/'+heroSlug+'.html' : 'comprar.html';
        history.pushState({ocListing:true}, '', langHref(siteRootPath()+heroUrl));
      }
      return;
    }
    if(t.hasAttribute('data-back')){
      e.preventDefault();
      if(previousView==='zona' && window.__ZONA_CUR && window.__openZona){
        window.__openZona(window.__ZONA_CUR, true);
      } else if(previousView==='comprar'||previousView==='alquilar'){
        showPage(previousView);
        if(previousView==='comprar') history.pushState({ocListing:true}, '', langHref(siteRootPath()+'comprar.html'));
      } else {
        showHome();
      }
      return;
    }
    const page=t.getAttribute('data-page');
    if(page && !viewPresent(page)){ if(!esEnlace(t)){ var pu=pageUrl(page); if(pu){ e.preventDefault(); location.href=langHref(pu); } } return; }
    if(page){
      e.preventDefault();
      previousView=activeView;
      showPage(page);
      const filterTipo=t.getAttribute('data-filter-tipo');
      if(window.__propertyData && (page==='comprar'||page==='alquilar')){
        var pd=window.__propertyData;
        var list = page==='alquilar' ? pd.alquileres : pd.ventas;
        var grid = page==='alquilar' ? pd.alquilarGrid : pd.comprarGrid;
        var pag = page==='alquilar' ? pd.alquilarPag : pd.comprarPag;
        if(list && grid){
          // Siempre re-aplicamos el filtro (aunque sea vacío), para no dejar
          // "pegado" un tipo/población/precio de una visita anterior a esta página.
          var filtered = pd.applyFilters(list, '', '', filterTipo||'', '');
          pd.renderPaginated(filtered, grid, pag, 1);
          var pageTipo=document.getElementById(page+'-f-tipo');
          if(pageTipo) pageTipo.value=filterTipo||'';
          var pagePob=document.getElementById(page+'-f-poblacion');
          if(pagePob) pagePob.value='';
          var pageHab=document.getElementById(page+'-f-hab');
          if(pageHab) pageHab.value='';
          var pagePrecio=document.getElementById(page+'-f-precio');
          if(pagePrecio){
            pagePrecio.value='';
            var pw=pagePrecio.closest('.price-slider');
            if(pw && pw.__syncFromHidden) pw.__syncFromHidden();
          }
        }
      }
      if(page==='comprar'){
        var listingSlug = filterTipo ? (TIPO_SLUGS[filterTipo]||null) : null;
        var listingUrl = listingSlug ? 'comprar/'+listingSlug+'.html' : 'comprar.html';
        history.pushState({ocListing:true}, '', langHref(siteRootPath()+listingUrl));
      }
      if(page==='servicios'){
        history.pushState({ocListing:true}, '', langHref(siteRootPath()+'servicios.html'));
      }
      if(LEGAL_URLS[page]){
        history.pushState({ocListing:true}, '', langHref(siteRootPath()+LEGAL_URLS[page]));
      }
      if(page.indexOf('servicio-')===0){
        var servicioSlug = page.replace('servicio-','');
        history.pushState({ocListing:true}, '', langHref(siteRootPath()+'servicios/'+servicioSlug+'.html'));
      }
      return;
    }
    if(t.hasAttribute('data-home') && !homeEl){ if(!esEnlace(t)){ e.preventDefault(); location.href=homeUrl(); } return; }
    if(t.hasAttribute('data-home')){
      e.preventDefault();
      if(activeView.indexOf('servicio-')===0 && previousView==='servicios'){
        showPage('servicios');
        history.pushState({ocListing:true}, '', langHref(siteRootPath()+'servicios.html'));
      } else {
        showHome();
      }
      return;
    }
    const href=t.getAttribute('href');
    if(href && href.charAt(0)==='#'){
      const id=href.slice(1);
      if(id===''){ e.preventDefault(); showHome(); return; }
      if(document.getElementById(id)){ e.preventDefault(); showHome(id); return; }
    }
  });

  // Enter en el buscador por referencia = pulsar "Buscar"
  document.addEventListener('keydown', function(e){
    if(e.key==='Enter' && e.target && e.target.id==='hero-f-referencia'){ e.preventDefault(); var b=document.getElementById('searchBtn'); if(b) b.click(); }
  });
  // (searchBtn handled inside the delegated click router above)
  initPriceSliders();
  if(window.__LANG && window.__LANG!=='es'){ applyLang(window.__LANG); }

