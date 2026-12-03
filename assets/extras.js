
(function(){
  var svgNS='http://www.w3.org/2000/svg', svg, line, head, shown=false, io;
  function build(){
    svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('class','map-arrow'); svg.setAttribute('aria-hidden','true');
    line=document.createElementNS(svgNS,'path'); line.setAttribute('class','ma-line ma-draw');
    head=document.createElementNS(svgNS,'path'); head.setAttribute('class','ma-head');
    svg.appendChild(line); svg.appendChild(head); document.body.appendChild(svg);
  }
  function place(){
    var map=document.querySelector('#contacto .map-embed');
    var pin=document.querySelector('.foot-map-pin');
    if(!svg) build();
    if(window.innerWidth<=900 || !map || !pin || map.offsetParent===null || pin.getBoundingClientRect().width===0){ svg.style.display='none'; return; }
    var sx=window.pageXOffset, sy=window.pageYOffset;
    var m=map.getBoundingClientRect(), p=pin.getBoundingClientRect();
    var px=p.left+p.width/2+sx, py=p.top+p.height/2+sy-p.height/2-4;
    var mx=m.left+sx, my=m.top+sy, mw=m.width, mh=m.height;
    // destino: borde inferior del mapa, zona derecha, llegando desde abajo
    var ex=mx+mw-Math.min(70,mw*0.15), ey=my+mh+6;
    var dy=py-ey;
    var d='M'+px.toFixed(1)+','+py.toFixed(1)+
      ' C'+px.toFixed(1)+','+(py-dy*0.55).toFixed(1)+' '+ex.toFixed(1)+','+(ey+dy*0.45).toFixed(1)+' '+ex.toFixed(1)+','+ey.toFixed(1);
    // El SVG ocupa SOLO el rectángulo de la flecha (no toda la página), para no alargar el documento.
    var bx=Math.min(ex,px)-24, by=ey-16, bw=Math.abs(px-ex)+48, bh=(py-ey)+32;
    svg.style.left=bx.toFixed(1)+'px'; svg.style.top=by.toFixed(1)+'px';
    svg.setAttribute('width',bw.toFixed(1)); svg.setAttribute('height',bh.toFixed(1));
    svg.setAttribute('viewBox',bx.toFixed(1)+' '+by.toFixed(1)+' '+bw.toFixed(1)+' '+bh.toFixed(1));
    svg.style.display='block';
    line.setAttribute('d',d);
    var len=line.getTotalLength(); line.style.setProperty('--ma-len',len.toFixed(0));
    head.setAttribute('d','M'+(ex-9).toFixed(1)+','+(ey+11).toFixed(1)+' L'+ex.toFixed(1)+','+ey.toFixed(1)+' L'+(ex+9).toFixed(1)+','+(ey+11).toFixed(1));
    if(shown){ line.classList.add('ma-on'); head.classList.add('ma-on'); }
  }
  function reveal(){
    shown=true;
    place();
    line.getBoundingClientRect();
    requestAnimationFrame(function(){ line.classList.add('ma-on'); head.classList.add('ma-on'); });
  }
  function reset(){
    shown=false;
    if(line){
      line.style.transition='none'; head.style.transition='none';
      line.classList.remove('ma-on'); head.classList.remove('ma-on');
      line.getBoundingClientRect(); head.getBoundingClientRect();
      line.style.transition=''; head.style.transition='';
    }
  }
  function init(){
    place();
    var mp=document.querySelector('#contacto .map-embed');
    if('IntersectionObserver' in window && mp){
      io=new IntersectionObserver(function(es){ es.forEach(function(e){
        if(e.isIntersecting && e.intersectionRatio>=0.5){ if(!shown) reveal(); }
        else if(!e.isIntersecting){ reset(); }
      }); },{threshold:[0,0.5]});
      io.observe(mp);
    } else { reveal(); }
    var t; function again(){ clearTimeout(t); t=setTimeout(place,120); }
    window.addEventListener('resize',again);
    window.addEventListener('load',function(){ setTimeout(place,300); });
    if('ResizeObserver' in window) new ResizeObserver(again).observe(document.body);
    document.addEventListener('click',function(){ setTimeout(place,350); });
    document.addEventListener('oi-lang-changed',function(){
      reset();
      setTimeout(function(){
        place();
        var mp2=document.querySelector('#contacto .map-embed');
        if(!mp2||mp2.offsetParent===null) return;
        var r=mp2.getBoundingClientRect(), vh=window.innerHeight;
        var vis=Math.min(r.bottom,vh)-Math.max(r.top,0);
        if(vis>=r.height*0.5) reveal();
      },150);
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();

;

/* ===== Zonas: mapa de portada, menú y páginas de zona =====
   Todo sale de zonas.json (textos, fotos, coordenadas) y de properties.json (recuentos).
   Los números NO se escriben a mano: se cuentan aquí con las propiedades en venta no vendidas.
   Una zona con menos propiedades que "minimo" desaparece sola (tarjeta, punto, menú y página). */
(function(){
  var Z=null, VENTAS=null, ACTIVE=[], map=null, mapLoading=false, started=false, zlistWired=false;
  var SVG=function(p){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';};
  var ICON={
    wave:'<path d="M3 12c3-4 6-4 9 0s6 4 9 0M3 18c3-4 6-4 9 0s6 4 9 0"/>',
    pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/>',
    boat:'<path d="M12 3v12M12 5l6 9h-6M3 18c2 2 4 2 6 0s4-2 6 0 4 2 6 0"/>',
    home:'<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1H4a1 1 0 01-1-1z"/>',
    people:'<path d="M17 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M10 11a4 4 0 100-8 4 4 0 000 8zM21 20v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
    leaf:'<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19c3-5 6-8 10-10"/>',
    plane:'<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    mount:'<path d="M3 20l6-11 4 7 3-4 5 8z"/>'
  };
  var ARROW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function esc(s){var d=document.createElement('div');d.textContent=s==null?'':String(s);return d.innerHTML;}
  // Misma normalización que generate-zone-pages.mjs
  function norm(s){return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim().replace(/margarita/g,'margarida');}
  function match(p,z){var c=z.coincide||{},x=z.excluye||{};if((x.poblacion||[]).indexOf(norm(p.poblacion))>-1||(x.zona||[]).indexOf(norm(p.zona))>-1)return false;return (c.poblacion||[]).indexOf(norm(p.poblacion))>-1||(c.zona||[]).indexOf(norm(p.zona))>-1;}
  function url(path){return siteRootPath()+path;}
  function lang(){return (typeof currentLang==='undefined')?'es':currentLang;}
  // Dirección de una zona en el idioma actual: /zonas/x.html, /en/zonas/x.html ...
  function zurl(slug){var l=lang();return siteRootPath()+(l==='es'?'':l+'/')+'zonas/'+slug+'.html';}
  // Texto fijo de la sección en el idioma actual (si falta, castellano)
  function ui(k,vars){var U=(Z&&Z.ui)||{};var t=(U[lang()]&&U[lang()][k]!=null)?U[lang()][k]:((U.es&&U.es[k])||'');if(vars)for(var v in vars)t=t.replace('{'+v+'}',vars[v]);return t;}
  // La zona con sus textos traducidos al idioma actual (lo que no esté traducido sale en castellano)
  function tz(z){var t=(z.i18n&&z.i18n[lang()])||null;if(!t)return z;var o={};for(var k in z)o[k]=z[k];for(var k2 in t)o[k2]=t[k2];return o;}
  function ztodas(){var t=(Z.todas.i18n&&Z.todas.i18n[lang()])||null;return (t&&t.nombre)||Z.todas.nombre;}

  function compute(){
    ACTIVE=Z.zonas.map(function(z){return {z:z,list:VENTAS.filter(function(p){return !p.vendido && match(p,z);})};})
      .filter(function(x){return x.list.length>=(Z.minimo||3);});
  }

  /* ---------- Menú Comprar ---------- */
  function buildMenu(){
    var dd=document.querySelector('.nav-item-dropdown .nav-dropdown');
    if(!dd) return;
    [].slice.call(dd.querySelectorAll('[data-zona-menu]')).forEach(function(n){n.remove();});
    if(!ACTIVE.length) return;
    var h='<span class="nav-dd-label" data-zona-menu>'+esc(ui('menu'))+'</span>';
    ACTIVE.forEach(function(x){h+='<a href="'+zurl(x.z.slug)+'" data-zona="'+x.z.slug+'" data-zona-menu>'+esc(tz(x.z).nombre)+'</a>';});
    h+='<a href="'+url((lang()==='es'?'':lang()+'/')+'comprar.html')+'" data-page="comprar" data-zona-menu>'+esc(ui('todas'))+'</a>';
    dd.insertAdjacentHTML('beforeend',h);
  }

  /* ---------- Portada: tarjetas + mapa ---------- */
  var sec,wrapEl,zlist,zmapEl;
  function buildHome(){
    sec=document.getElementById('zonas'); if(!sec) return;
    zlist=document.getElementById('zlist'); zmapEl=document.getElementById('zmap'); wrapEl=document.getElementById('zmapWrap');
    if(!ACTIVE.length){ sec.hidden=true; return; }
    var set=function(id,k){var e=document.getElementById(id);if(e)e.textContent=ui(k);};
    set('zonas-eyebrow','eyebrow'); set('zonas-h2','h2'); set('zonas-p','p');
    if(zmapEl) zmapEl.setAttribute('aria-label',ui('mapa'));
    var h='';
    ACTIVE.forEach(function(x){
      h+='<a href="'+zurl(x.z.slug)+'" class="zrow" data-zona="'+x.z.slug+'" data-z="'+x.z.slug+'"><div class="zrow-img" style="background-image:url('+url(x.z.foto)+')"></div><div class="zrow-t"><h3>'+esc(tz(x.z).nombre)+'</h3><span>'+esc(ui('ver'))+'</span></div>'+ARROW+'</a>';
    });
    h+='<a href="'+url((lang()==='es'?'':lang()+'/')+'comprar.html')+'" data-page="comprar" class="zrow" data-z="todas"><div class="zrow-img" style="background-image:url('+url(Z.todas.foto)+')"></div><div class="zrow-t"><h3>'+esc(ztodas())+'</h3><span>'+esc(ui('ver'))+'</span></div>'+ARROW+'</a>';
    zlist.innerHTML=h;
    sec.hidden=false;
    wrapEl.classList.remove('nomap');
    if(map){ refreshMarkers(); } else { lazyMap(); }
    wireRows();
  }

  var markers=[], timer=null;
  // El efecto de acercar el mapa solo en ordenador (con ratón); en móvil el mapa se queda quieto.
  var CAN_FLY=window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  function go(v){ if(!CAN_FLY||!map||!v) return; clearTimeout(timer); map.flyTo({center:v.centro,zoom:v.zoom,speed:.9,curve:1.3,essential:true}); }
  function setOn(k,on){
    var r=zlist.querySelector('.zrow[data-z="'+k+'"]'); if(r) r.classList.toggle('on',on);
    markers.forEach(function(m){ if(m.k===k){ m.el.classList.toggle('on',on); m.pin.classList.toggle('on',on);} });
  }
  function viewOf(k){ if(k==='todas') return Z.todas.vista; var x=ACTIVE.filter(function(a){return a.z.slug===k;})[0]; return x?x.z.vista:null; }
  function wireRows(){
    [].slice.call(zlist.querySelectorAll('.zrow')).forEach(function(r){
      var k=r.getAttribute('data-z');
      r.addEventListener('mouseenter',function(){setOn(k,true);go(viewOf(k));});
      r.addEventListener('mouseleave',function(){setOn(k,false);});
    });
    if(!zlistWired){ zlistWired=true; zlist.addEventListener('mouseleave',function(){clearTimeout(timer);timer=setTimeout(function(){go({centro:Z.inicio.centro,zoom:Z.inicio.zoom});},700);}); }
  }

  function lazyMap(){
    if(mapLoading) return; mapLoading=true;
    var start=function(){
      if(!document.getElementById('oc-maplibre-css')){
        var l=document.createElement('link'); l.rel='stylesheet'; l.id='oc-maplibre-css'; l.href='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'; document.head.appendChild(l);
      }
      var s=document.createElement('script'); s.src='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';
      s.onload=initMap;
      s.onerror=function(){ wrapEl.classList.add('nomap'); };
      document.head.appendChild(s);
    };
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){ if(es.some(function(e){return e.isIntersecting;})){ io.disconnect(); start(); } },{rootMargin:'400px 0px'});
      io.observe(zmapEl);
    } else start();
  }

  function refreshMarkers(){
    markers.forEach(function(m){m.marker.remove();}); markers=[];
    ACTIVE.forEach(function(x){
      var z=x.z, zt=tz(z), el=document.createElement('div'); el.className='zmk';
      el.innerHTML='<span class="ztip"><b>'+esc(zt.nombre)+'</b><span class="zsub"><span class="zph" style="background-image:url('+url(z.foto)+')"></span><span class="zn">'+esc(ui('n',{n:x.list.length}))+'</span><span class="zd">'+SVG(ICON[z.iconoDato]||ICON.pin).replace('width="20" height="20"','width="13" height="13"').replace('stroke-width="1.8"','stroke-width="2"')+esc(zt.dato||'')+'</span></span></span><div class="zpin"></div>';
      var pin=el.querySelector('.zpin');
      el.addEventListener('mouseenter',function(){setOn(z.slug,true);});
      el.addEventListener('mouseleave',function(){setOn(z.slug,false);});
      el.addEventListener('click',function(){go(z.vista);});
      var mk=new maplibregl.Marker({element:el,anchor:'center'}).setLngLat(z.punto).addTo(map);
      markers.push({k:z.slug,el:el,pin:pin,marker:mk});
    });
  }
  function initMap(){
    try{
      map=new maplibregl.Map({container:'zmap',style:'https://tiles.openfreemap.org/styles/bright',center:Z.inicio.centro,zoom:Z.inicio.zoom,cooperativeGestures:true,attributionControl:false});
      map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');
      map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');
      var cierra=function(){var a=document.querySelector('#zmap .maplibregl-ctrl-attrib');if(a)a.classList.remove('maplibregl-compact-show');};
      map.on('load',cierra); map.once('idle',cierra); setTimeout(cierra,1500);
      map.on('error',function(){});
      refreshMarkers();
    }catch(e){ wrapEl.classList.add('nomap'); }
  }

  /* ---------- Página de zona ---------- */
  // Texto con **negrita** al principio de un párrafo (mismo formato que genera generate-zone-pages.mjs)
  function rich(t){return esc(t).replace(/^\*\*(.+?)\*\*/,'<strong>$1</strong>');}
  function extraHtml(z){
    var o={dist:'',faq:'',val:'',fue:''};
    if(z.distancias&&z.distancias.items){o.dist='<h2>'+esc(z.distancias.h2)+'</h2>'+(z.distancias.nota?'<p class="zona-note">'+esc(z.distancias.nota)+'</p>':'')+'<ul class="zona-dist">'+z.distancias.items.map(function(i){return '<li><strong>'+esc(i.t)+'</strong><span>'+esc(i.d)+'</span></li>';}).join('')+'</ul>';}
    if(z.faq&&z.faq.items){o.faq='<h2>'+esc(z.faq.h2)+'</h2><div class="zona-qs">'+z.faq.items.map(function(i){return '<div class="zona-q"><h3>'+esc(i.q)+'</h3><p>'+esc(i.a)+'</p></div>';}).join('')+'</div>';}
    if(z.valoracion){var v=z.valoracion;o.val='<div class="zona-val"><div><h3>'+esc(v.t)+'</h3><p>'+esc(v.p)+'</p></div><a class="btn btn-turquoise" href="'+url((lang()==='es'?'':lang()+'/')+v.url)+'">'+esc(v.btn)+'</a></div>';}
    if(z.fuentes&&z.fuentes.items){o.fue='<p class="zona-src"><strong>'+esc(z.fuentes.h2)+':</strong> '+z.fuentes.items.map(function(i){return '<a href="'+esc(i.u)+'" target="_blank" rel="noopener">'+esc(i.n)+'</a>';}).join(' · ')+'</p>';}
    return o;
  }
  function openZona(slug,push,keepScroll){
    var item=ACTIVE.filter(function(a){return a.z.slug===slug;})[0];
    if(!item){
      var zz=Z.zonas.filter(function(z){return z.slug===slug;})[0];
      if(!zz){ if(typeof showHome==='function') showHome(); return; }
      item={z:zz,list:VENTAS.filter(function(p){return !p.vendido&&match(p,zz);})};
    }
    var z=tz(item.z), n=item.list.length, g=function(id){return document.getElementById(id);};
    g('zona-eyebrow').textContent=ui('zonas')+' · '+z.nombre;
    g('zona-h1').textContent=z.h1; g('zona-lead').textContent=z.lead;
    g('zona-h2texto').textContent=z.h2texto;
    g('zona-texto').innerHTML=z.texto.map(function(t){return '<p>'+rich(t)+'</p>';}).join('');
    var ex=extraHtml(z); g('zona-dist').innerHTML=ex.dist; g('zona-faq').innerHTML=ex.faq; g('zona-val').innerHTML=ex.val; g('zona-fuentes').innerHTML=ex.fue; g('zona-extra').hidden=!(ex.dist||ex.faq||ex.val||ex.fue);
    g('zona-h2datos').textContent=z.h2datos;
    g('zona-hechos').innerHTML=z.hechos.map(function(f){return '<div class="zona-fact"><div class="ic">'+SVG(ICON[f.icono]||ICON.pin)+'</div><div><strong>'+esc(f.t)+'</strong><span>'+esc(f.d)+'</span></div></div>';}).join('');
    g('zona-h2props').textContent=z.h2props;
    g('zona-count').textContent=n+(n===1?ui('disp1'):ui('dispN'))+ui('ahora');
    g('zona-otras-h2').textContent=ui('otras'); g('zona-cta-p').textContent=ui('ctap'); g('zona-wa').textContent=ui('wa'); g('zona-vertodas').textContent=ui('verTodas');
    g('zona-cta-t').textContent=z.cta;
    g('zona-wa').href='https://wa.me/34632251470?text='+encodeURIComponent(ui('wamsg',{z:z.nombre}));
    var b=g('zona-banner');
    if(z.hero){ b.style.backgroundImage='url('+url(z.hero)+')'; b.classList.add('has-img'); } else { b.style.backgroundImage=''; b.classList.remove('has-img'); }
    var otras=ACTIVE.filter(function(a){return a.z.slug!==slug;});
    g('zona-otras').style.display=otras.length?'':'none';
    g('zona-chips').innerHTML=otras.map(function(a){return '<a href="'+zurl(a.z.slug)+'" data-zona="'+a.z.slug+'">'+esc(tz(a.z).nombre)+'</a>';}).join('');
    var pd=window.__propertyData;
    if(pd&&pd.renderPaginated) pd.renderPaginated(item.list,g('zona-grid'),g('zona-pagination'),1);
    window.__ZONA_CUR=slug;
    if(typeof showPage==='function') showPage('zona');
    // En el móvil el navegador a veces no sube del todo al cambiar de página: se fuerza arriba tras pintar.
    window.scrollTo(0,0); requestAnimationFrame(function(){window.scrollTo(0,0);}); setTimeout(function(){window.scrollTo(0,0);},120);
    document.title=z.titulo;
    if(push) history.pushState({ocListing:true},'',zurl(slug));
  }
  // "Volver" desde una zona: si se entró desde "Explora por zonas", se vuelve a esa misma sección y no al inicio de la portada.
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('[data-zona]');
    if(a) window.__ZONA_FROM_HOME=!!a.closest('#zonas');
    var back=e.target.closest&&e.target.closest('[data-zona-back]');
    if(back){
      e.preventDefault(); e.stopPropagation();
      var vuelve=window.__ZONA_FROM_HOME&&document.getElementById('zonas')&&!document.getElementById('zonas').hidden;
      window.__ZONA_FROM_HOME=false;
      showHome(vuelve?'zonas':undefined);
    }
  },true);
  window.__openZona=function(slug,push){
    if(!Z||!VENTAS){ return; }
    openZona(slug,push!==false);
  };

  function init(){
    if(!Z||!window.__propertyData) return;
    VENTAS=window.__propertyData.ventas||[];
    compute(); buildMenu(); buildHome();
    if(window.__ZONA_SLUG && !started){ started=true; openZona(window.__ZONA_SLUG,false); }
  }
  var zp=fetch('/zonas.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});
  zp.then(function(d){ Z=d; init(); });
  document.addEventListener('oc:props',init);
  // Si cambia el idioma, se vuelven a escribir el menú, las tarjetas y la zona abierta en el idioma nuevo.
  if(typeof applyLang==='function'){
    var _al=applyLang;
    window.applyLang=function(){ var r=_al.apply(this,arguments); try{ if(Z&&VENTAS){ buildMenu(); buildHome(); if(window.__ZONA_CUR&&document.getElementById('page-zona')&&document.getElementById('page-zona').style.display==='block') openZona(window.__ZONA_CUR,false); } }catch(e){} return r; };
  }
})();

;

(function(){
  var VID=null, loading=null, current=null;
  var LBL={es:'Vídeo',ca:'Vídeo',fr:'Vidéo',en:'Video'};
  var LBL3={es:'Ver vídeo',ca:'Veure vídeo',fr:'Voir la vidéo',en:'Watch video'};
  var LBL2={es:'Ver vídeo de la propiedad',ca:'Veure el vídeo de la propietat',fr:'Voir la vidéo du bien',en:'Watch the property video'};
  var PLAY='<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  function lang(){ return (typeof currentLang!=='undefined'&&currentLang)||document.documentElement.lang||'es'; }
  var loadedAt=0;
  // Ruta de la raíz de la web. Al abrir una propiedad desde el listado la URL cambia a /propiedades/REF.html
  // y una ruta relativa ('/videos.json') apuntaría a /propiedades/videos.json (no existe).
  function rootPath(){
    var path=location.pathname;
    var m=path.match(/^(.*?\/)(?:(?:en|fr|ca)\/)?(?:propiedades\/|comprar|servicios|zonas\/)/);
    if(m) return m[1];
    return path.replace(/[^\/]*$/,'').replace(/(?:en|fr|ca)\/$/,'');
  }
  function load(){
    // Se vuelve a leer videos.json si han pasado más de 15 s, para que un vídeo recién añadido salga sin recargar la página.
    if(loading && (Date.now()-loadedAt)<15000) return loading;
    loadedAt=Date.now();
    loading=fetch(rootPath()+'videos.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():{}}).catch(function(){return {}}).then(function(d){VID=d||{};return VID;});
    return loading;
  }
  function refNow(){ var el=document.getElementById('d-ref'); return el?(el.textContent||'').replace(/^Ref\.\s*/i,'').trim():''; }
  function ensureUI(){
    if(!document.getElementById('ocv-link')){
      var l=document.createElement('button'); l.type='button'; l.id='ocv-link'; l.className='ocv-link';
      var rf=document.getElementById('d-ref'); if(rf) rf.parentNode.insertBefore(l,rf); l.addEventListener('click',openModal);
    }
    if(!document.getElementById('ocv-modal')){
      var m=document.createElement('div'); m.id='ocv-modal'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
      m.innerHTML='<button type="button" class="ocv-x" aria-label="Cerrar">&times;</button><div class="ocv-box" id="ocv-box"></div>';
      document.body.appendChild(m);
      m.addEventListener('click',function(e){ if(e.target===m||e.target.classList.contains('ocv-x')) closeModal(); });
      document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeModal(); });
    }
  }
  function openModal(){
    if(!current) return;
    var m=document.getElementById('ocv-modal'), box=document.getElementById('ocv-box');
    box.className='ocv-box'+(current.vertical?' vert':'');
    box.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+current.id+'?autoplay=1&rel=0&playsinline=1" title="'+(LBL[lang()]||LBL.es)+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    m.classList.add('open'); document.body.style.overflow='hidden';
  }
  function closeModal(){
    var m=document.getElementById('ocv-modal'); if(!m||!m.classList.contains('open')) return;
    m.classList.remove('open'); document.getElementById('ocv-box').innerHTML=''; document.body.style.overflow='';
  }
  function render(){
    ensureUI();
    var pill=null, link=document.getElementById('ocv-link');
    current=null;
    if(pill) pill.classList.remove('on'); if(link) link.classList.remove('on');
    var ref=refNow(); if(!ref) return;
    load().then(function(v){
      if(refNow()!==ref) return;
      var e=v[ref]; if(!e) return;
      var id=typeof e==='string'?e:e.id; if(!id||!/^[\w-]{6,20}$/.test(id)) return;
      current={id:id,vertical:(typeof e==='object')&&!!e.vertical};
      var t=LBL[lang()]||LBL.es;
      
      if(link){ link.innerHTML=PLAY.replace('<svg ','<svg width="18" height="18" style="fill:currentColor" ')+'<span class="ocv-l-long">'+(LBL2[lang()]||LBL2.es)+'</span><span class="ocv-l-short">'+(LBL3[lang()]||LBL3.es)+'</span>'; link.classList.add('on'); }
    });
  }
  function init(){
    var refEl=document.getElementById('d-ref'); if(!refEl) return;
    new MutationObserver(render).observe(refEl,{childList:true,characterData:true,subtree:true});
    render();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
