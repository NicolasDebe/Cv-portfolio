/* =========================================================================
   Nicolás Debé · servicios · base común de las áreas
   Lo comparten el hub y las cuatro áreas: barra, cursor, scroll suave, intro,
   títulos, preguntas, cierre, separadores de áreas, hoja de áreas en celular,
   transiciones entre páginas y el pedido a medida.
   Cada página suma su propio JS (redes.js, prensa.js…) colgado de
   window.Areas: registra su entrada con Areas.alArrancar() y sus escenas con
   scroll con Areas.escena(). Las escenas de la página se crean antes que las
   comunes, que están más abajo en todas las páginas.
   Todo funciona sin GSAP; con movimiento reducido no hay escenas.
   ========================================================================= */
(() => {
  'use strict';

  const d = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hayGsap = !!(window.gsap && window.ScrollTrigger);
  const AREA = document.body.dataset.area || '';
  const EASE = 'cubic-bezier(.22, .8, .24, 1)';

  const ganchos = { entrada: [], escenas: [] };
  // SplitText mide letras: lo que está más abajo se parte recién con las tipografías cargadas
  const fuentes = new Promise((r) => {
    if (!document.fonts || document.fonts.status === 'loaded') { r(); return; }
    document.fonts.ready.then(r);
    setTimeout(r, 2500);
  });
  const Areas = (window.Areas = {
    d, $, $$, quieto, punteroFino, hayGsap, area: AREA,
    lenis: null,
    alArrancar: (fn) => ganchos.entrada.push(fn),
    escena: (fn) => ganchos.escenas.push(fn),
    conFuentes: (fn) => fuentes.then(() => { try { fn(); } catch (err) { console.error(err); } }),
    partir: () => null,
    prepararTrazo: () => 0,
  });

  const guardarIntro = () => { try { sessionStorage.setItem('svc-intro', '1'); } catch (e) {} };
  if (!hayGsap) {
    d.classList.remove('intro-on');
    guardarIntro();
  }

  /* =================================================================== *
   *                               DATOS
   * =================================================================== */
  const WA = '542613464301';
  const MAIL = 'nicodebe05@gmail.com';

  // Las áreas, en el orden de la mesa. Sin «url», el área todavía no está
  // publicada: su pestaña dice «pronto» y no lleva a ningún lado.
  const AREAS = [
    { id: 'redes', n: 'Redes', c: 'Redes', url: 'redes.html', d: 'Contenido, Meta Ads, comunidad y video.' },
    { id: 'prensa', n: 'Prensa y redacción', c: 'Prensa', url: 'prensa.html', d: 'Gacetillas, coberturas, notas y newsletter.' },
    { id: 'web', n: 'Web', c: 'Web', url: 'web.html', d: 'Landing, web institucional, migración y mantenimiento.' },
    { id: 'ia', n: 'IA', c: 'IA', url: 'ia.html', d: 'Talleres, flujos a medida y acompañamiento.' },
  ];

  // Situaciones, no paquetes: el cliente marca lo que le pasa; abajo, el servicio.
  const SIT = [
    { id: 'r1', a: 'redes', t: 'Necesito contenido para mis redes', s: 'Producción de contenido' },
    { id: 'r2', a: 'redes', t: 'Quiero delegar la cuenta entera', s: 'Community management' },
    { id: 'r3', a: 'redes', t: 'Quiero hacer anuncios en Meta', s: 'Gestión de Meta Ads' },
    { id: 'r4', a: 'redes', t: 'Quiero una comunidad propia', s: 'Comunidades digitales' },
    { id: 'r5', a: 'redes', t: 'Necesito un video institucional', s: 'Guion y video institucional' },
    { id: 'p1', a: 'prensa', t: 'Tengo algo que anunciar', s: 'Gacetilla y distribución' },
    { id: 'p2', a: 'prensa', t: 'Tengo un evento', s: 'Cobertura y clipping' },
    { id: 'p3', a: 'prensa', t: 'Quiero que me lean como referente', s: 'Notas y ghostwriting' },
    { id: 'p4', a: 'prensa', t: 'Quiero un newsletter', s: 'Newsletter' },
    { id: 'w1', a: 'web', t: 'No tengo web', s: 'Web institucional o profesional' },
    { id: 'w2', a: 'web', t: 'Lanzo algo y necesito una landing', s: 'Landing page' },
    { id: 'w3', a: 'web', t: 'Mi web me da vergüenza', s: 'Migración y puesta a punto' },
    { id: 'w4', a: 'web', t: 'Mi web necesita mantenimiento', s: 'Mantenimiento mensual' },
    { id: 'i1', a: 'ia', t: 'Mi equipo usa IA a ciegas', s: 'Talleres para equipos' },
    { id: 'i2', a: 'ia', t: 'Hago lo mismo todas las semanas', s: 'Flujos a medida' },
    { id: 'i3', a: 'ia', t: 'Probé IA y quedó a medias', s: 'Acompañamiento' },
    { id: 'd1', a: 'diag', t: 'No sé por dónde empezar', s: 'Empiezo con un diagnóstico de tu comunicación' },
  ];
  const SIT_ID = Object.fromEntries(SIT.map((s) => [s.id, s]));
  const ORDEN = ['redes', 'prensa', 'web', 'ia', 'diag'];
  const NOMBRE_AREA = { redes: 'Redes', prensa: 'Prensa y redacción', web: 'Web', ia: 'IA', diag: 'Diagnóstico' };
  const QUIEN = { pyme: 'Pyme o marca', inst: 'Institución', pro: 'Profesional o marca personal', otro: 'Otro' };
  const PLAZO = { ya: 'Ya', mes: 'Este mes', calma: 'Sin apuro' };
  const LARGO = { nombre: 60, link: 200, nota: 600 };

  /* =================================================================== *
   *                  BARRA DE ARRIBA Y BARRA DE CELULAR
   * =================================================================== */
  const nav = $('#nav');
  const barra = $('#mbar');
  let hojaAbierta = false;
  let ultimoY = window.scrollY;
  function alScrollear() {
    const y = window.scrollY;
    nav.classList.toggle('is-stuck', y > 40);
    if (y !== ultimoY && !hojaAbierta) nav.classList.toggle('is-hidden', y > ultimoY && y > 260);
    if (barra) barra.classList.toggle('on', y > window.innerHeight * 0.6);
    ultimoY = y;
  }
  window.addEventListener('scroll', alScrollear, { passive: true });
  alScrollear();

  /* =================================================================== *
   *        SEPARADORES (escritorio) Y HOJA DE ÁREAS (celular)
   * =================================================================== */
  const num = (i) => String(i + 1).padStart(2, '0');
  const situacion = (a) => (a.id === AREA ? 'aca' : a.url ? 'abierta' : 'pronto');

  function pestana(a, i) {
    const e = situacion(a);
    const nota = { aca: 'Estás acá', abierta: 'Abrir →', pronto: 'Pronto' }[e];
    const tarjeta = `<span class="sep-c pz--${a.id}" aria-hidden="true"><b>${a.n}</b><span>${a.d}</span><i class="tag">${nota}</i></span>`;
    if (e === 'pronto') {
      return `<span class="sep-t pz--${a.id} is-pronto"><span class="sep-n" aria-hidden="true">${num(i)}</span><span>${a.c}<span class="sr-only">, pronto</span></span>${tarjeta}</span>`;
    }
    const rotulo = `<span class="sep-n" aria-hidden="true">${num(i)}</span><span aria-hidden="true">${a.c}</span>${tarjeta}`;
    if (e === 'aca') return `<a class="sep-t pz--${a.id}" href="#top" aria-current="page" aria-label="${a.n}, estás en esta página">${rotulo}</a>`;
    return `<a class="sep-t pz--${a.id}" href="${a.url}" data-papel aria-label="${a.n}: ${a.d}">${rotulo}</a>`;
  }

  // la mesa: el hub con todas las áreas. Desde un área, su pestaña se agranda hasta ser la mesa.
  const ES_HUB = AREA === 'hub';
  function pestanaMesa() {
    const tarjeta = `<span class="sep-c sep-c--mesa" aria-hidden="true"><b>Todas las áreas</b><span>Redes, prensa, web e IA sobre la mesa, y el diagnóstico si no sabés por dónde empezar.</span><i class="tag">${ES_HUB ? 'Estás acá' : 'Abrir →'}</i></span>`;
    const rotulo = `<i class="sep-i" aria-hidden="true"><b></b><b></b><b></b><b></b></i><span aria-hidden="true">Todas</span>${tarjeta}`;
    if (ES_HUB) return `<a class="sep-t sep-t--mesa" href="#top" aria-current="page" aria-label="Todas las áreas, estás en esta página">${rotulo}</a>`;
    return `<a class="sep-t sep-t--mesa" href="servicios.html" data-papel aria-label="Todas las áreas">${rotulo}</a>`;
  }

  function carta(a, i) {
    const e = situacion(a);
    const nota = { aca: 'Estás acá', abierta: 'Entrar →', pronto: 'Pronto' }[e];
    const dentro = `<span class="carta-n" aria-hidden="true">${num(i)}</span><b>${a.n}</b><span class="carta-d">${a.d}</span><i class="tag">${nota}</i>`;
    if (e === 'aca') return `<a class="carta pz--${a.id}" href="#top" aria-current="page">${dentro}</a>`;
    if (e === 'abierta') return `<a class="carta pz--${a.id}" href="${a.url}" data-papel>${dentro}</a>`;
    return `<span class="carta pz--${a.id} is-pronto">${dentro}</span>`;
  }

  const sep = document.createElement('nav');
  sep.className = 'sep';
  sep.setAttribute('aria-label', 'Áreas de servicio');
  sep.innerHTML = pestanaMesa() + AREAS.map(pestana).join('');
  nav.after(sep);

  const GIROS = [-1.6, 0.9, -0.7, 1.3];
  const hoja = document.createElement('dialog');
  hoja.className = 'hoja';
  hoja.id = 'hojaAreas';
  hoja.setAttribute('aria-labelledby', 'hojaT');
  hoja.innerHTML = `
    <div class="hoja-in">
      <span class="hoja-asa" aria-hidden="true"></span>
      <div class="hoja-top"><b class="tag" id="hojaT">Áreas de servicio</b><button class="hoja-x" type="button" aria-label="Cerrar">✕</button></div>
      <ul class="hoja-ls">${AREAS.map((a, i) => `<li style="--r:${GIROS[i]}deg">${carta(a, i)}</li>`).join('')}</ul>
      ${$('#pedido') ? '<a class="hoja-ped" href="#pedido"><span id="hojaPedT">Armá tu pedido</span><b id="hojaN" hidden>0</b><i aria-hidden="true">→</i></a>' : ''}
      <div class="hoja-pie">${ES_HUB ? '' : '<a class="tag" href="servicios.html">Todas las áreas →</a>'}<a class="tag" href="index.html">Ver el CV completo →</a></div>
    </div>`;
  document.body.appendChild(hoja);

  const btnAreas = $('#navAreas');
  const hojaIn = $('.hoja-in', hoja);
  let cursorAntes = false;

  function abrirHoja() {
    if (hojaAbierta) return;
    hojaAbierta = true;
    hoja.classList.remove('is-cerrando');
    hoja.showModal();
    cursorAntes = d.classList.contains('has-cur');
    d.classList.remove('has-cur');
    if (Areas.lenis) Areas.lenis.stop();
    d.style.overflow = 'hidden';
    if (btnAreas) btnAreas.setAttribute('aria-expanded', 'true');
    if (quieto) return;
    hojaIn.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 480, easing: EASE });
    $$('.hoja-ls li', hoja).forEach((li, i) => li.animate(
      [{ transform: 'translateY(70px) rotate(9deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 620, delay: 100 + i * 60, easing: EASE, fill: 'backwards' },
    ));
  }

  function cerrarHoja(luego) {
    if (!hojaAbierta) { if (luego) luego(); return; }
    const fin = () => {
      hoja.close();
      hoja.classList.remove('is-cerrando');
      hojaAbierta = false;
      d.style.overflow = '';
      if (cursorAntes) d.classList.add('has-cur');
      if (Areas.lenis) Areas.lenis.start();
      if (btnAreas) btnAreas.setAttribute('aria-expanded', 'false');
      if (luego) luego();
    };
    if (quieto) { fin(); return; }
    hoja.classList.add('is-cerrando');
    const a = hojaIn.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 300, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' });
    a.onfinish = () => { fin(); a.cancel(); };
  }

  if (btnAreas) btnAreas.addEventListener('click', abrirHoja);
  $('.hoja-x', hoja).addEventListener('click', () => cerrarHoja());
  hoja.addEventListener('cancel', (e) => { e.preventDefault(); cerrarHoja(); });
  hoja.addEventListener('click', (e) => { if (e.target === hoja) cerrarHoja(); });

  /* ------------------------------------------------------------------ *
   * Anclas: scroll suave con Lenis; desde la hoja, primero se cierra
   * ------------------------------------------------------------------ */
  function ir(destino) {
    if (Areas.lenis) Areas.lenis.scrollTo(destino, { offset: 0, duration: 1.4 });
    else destino.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href').slice(1);
    const destino = id && document.getElementById(id);
    if (!destino) return;
    if (a.closest('.hoja')) { e.preventDefault(); cerrarHoja(() => ir(destino)); return; }
    if (!Areas.lenis) return; // sin Lenis: salto nativo con el scroll suave del CSS
    e.preventDefault();
    ir(destino);
  });

  /* =================================================================== *
   *                           PEDIDO A MEDIDA
   * Se guarda en el navegador (localStorage) y sigue al visitante entre
   * las áreas. Nada sale de la página hasta que lo manda.
   * =================================================================== */
  const CLAVE = 'nd-pedido';
  const vacio = () => ({ v: 1, s: [], quien: '', plazo: '', nombre: '', link: '', nota: '' });

  function leer() {
    try {
      const o = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (o && o.v === 1 && Array.isArray(o.s)) {
        const e = { ...vacio(), ...o };
        e.s = o.s.filter((id, i, arr) => SIT_ID[id] && arr.indexOf(id) === i);
        if (!QUIEN[e.quien]) e.quien = '';
        if (!PLAZO[e.plazo]) e.plazo = '';
        ['nombre', 'link', 'nota'].forEach((k) => { e[k] = typeof e[k] === 'string' ? e[k].slice(0, LARGO[k]) : ''; });
        return e;
      }
    } catch (err) {}
    return vacio();
  }
  function guardarPedido() { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (err) {} }

  let estado = leer();
  const esVacio = () => !estado.s.length && !estado.quien && !estado.plazo && !estado.nombre && !estado.link && !estado.nota;
  const cuantas = (n) => (n === 0 ? 'El pedido está vacío' : n === 1 ? 'Una cosa en tu pedido' : `${n} cosas en tu pedido`);

  // aviso para lectores de pantalla, a nivel de página
  const vivo = document.createElement('p');
  vivo.className = 'sr-only';
  vivo.setAttribute('aria-live', 'polite');
  document.body.appendChild(vivo);
  let tVivo = 0;
  const decir = (t) => { clearTimeout(tVivo); vivo.textContent = ''; tVivo = setTimeout(() => { vivo.textContent = t; }, 80); };

  /* ------------------------------------------------------------------ *
   * El mensaje que sale (WhatsApp con negritas, mail sin)
   * ------------------------------------------------------------------ */
  function elegidas() {
    return ORDEN
      .map((a) => ({ n: NOMBRE_AREA[a], items: SIT.filter((s) => s.a === a && estado.s.includes(s.id)) }))
      .filter((g) => g.items.length);
  }
  function mensaje(wa) {
    const neg = (t) => (wa ? `*${t}*` : t);
    const nombre = estado.nombre.trim();
    const L = [nombre ? `Hola Nicolás, soy ${nombre}.` : 'Hola Nicolás.'];
    const gs = elegidas();
    if (gs.length) {
      L.push('Armé este pedido en tu web:', '');
      gs.forEach((g) => { L.push(neg(g.n)); g.items.forEach((s) => L.push(`· ${s.t}`)); L.push(''); });
    } else {
      L.push('Quiero armar un pedido a medida.', '');
    }
    const extra = [];
    if (estado.quien) extra.push(`Soy: ${QUIEN[estado.quien]}`);
    if (estado.plazo) extra.push(`Plazo: ${PLAZO[estado.plazo]}`);
    if (estado.link.trim()) extra.push(`Para mirar: ${estado.link.trim()}`);
    if (estado.nota.trim()) extra.push(`Además: ${estado.nota.trim()}`);
    if (extra.length) L.push(...extra, '');
    L.push('¿Lo charlamos?');
    return L.join('\n');
  }
  const waHref = () => `https://wa.me/${WA}?text=${encodeURIComponent(mensaje(true))}`;
  const mailHref = () => {
    const nombre = estado.nombre.trim();
    return `mailto:${MAIL}?subject=${encodeURIComponent(`Pedido a medida${nombre ? ` · ${nombre}` : ''}`)}&body=${encodeURIComponent(mensaje(false))}`;
  };

  // código de barras decorativo: sale de lo elegido, así cada pedido tiene el suyo
  const huella = () => [estado.s.slice().sort().join(','), estado.quien, estado.plazo].join('|');
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function barras(semilla) {
    let x = semilla || 0x9e3779b9;
    const sig = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 0; };
    let pos = 0;
    let r = '<rect x="0" width="2" height="38"/><rect x="4" width="1" height="38"/>';
    pos = 8;
    while (pos < 230) {
      const v = sig();
      const w = 1 + (v % 3);
      r += `<rect x="${pos}" width="${w}" height="34"/>`;
      pos += w + 1 + ((v >>> 5) % 3);
    }
    r += '<rect x="235" width="1" height="38"/><rect x="238" width="2" height="38"/>';
    return `<svg viewBox="0 0 240 38" preserveAspectRatio="none" aria-hidden="true">${r}</svg>`;
  }

  /* ------------------------------------------------------------------ *
   * Contadores: barra, hoja, grupos y botones «Sumar al pedido»
   * ------------------------------------------------------------------ */
  const navN = $('#navN');
  const navT = $('#navCtaT');
  const barraT = $('#mbarT');
  const barraS = $('#mbarS');
  const barraBtn = $('#mbarBtn');
  let enPedido = false;

  function pintarBarra() {
    if (!barraBtn) return;
    const n = estado.s.length;
    const lbl = $('span', barraBtn);
    if (enPedido) {
      // vacío, el botón sigue sirviendo para escribir directo
      barraT.textContent = n ? `Tu pedido · ${n}` : 'Armá tu pedido';
      barraS.textContent = n ? 'Sale armado por WhatsApp' : 'O escribime directo';
      lbl.textContent = n ? 'Mandar' : 'Escribime';
      barraBtn.href = waHref();
      barraBtn.target = '_blank';
      barraBtn.rel = 'noopener';
    } else {
      barraT.textContent = n ? `Tu pedido · ${n}` : 'Armá tu pedido';
      barraS.textContent = n ? 'Te falta mandarlo' : 'Sin planes: a medida';
      lbl.textContent = n ? 'Ver' : 'Armar';
      barraBtn.href = '#pedido';
      barraBtn.removeAttribute('target');
      barraBtn.removeAttribute('rel');
    }
  }

  function contar(latir) {
    const n = estado.s.length;
    if (navN) {
      navN.textContent = n;
      navN.hidden = !n;
      if (latir && n && !quieto) navN.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
    }
    if (navT) navT.textContent = n ? 'Tu pedido' : 'Armá tu pedido';
    const hn = $('#hojaN');
    if (hn) {
      hn.textContent = n;
      hn.hidden = !n;
      $('#hojaPedT').textContent = n ? 'Tu pedido' : 'Armá tu pedido';
    }
    if (form) {
      $$('.ped-g', form).forEach((g) => {
        const c = SIT.filter((s) => s.a === g.dataset.a && estado.s.includes(s.id)).length;
        $('.ped-g-c', g).textContent = c || '';
      });
    }
    $$('[data-sumar]').forEach((b) => b.setAttribute('aria-pressed', String(estado.s.includes(b.dataset.sumar))));
    pintarBarra();
    document.dispatchEvent(new CustomEvent('pedido:cambio', { detail: { n } }));
  }

  /* ------------------------------------------------------------------ *
   * El armador: situaciones por área, quién sos y para cuándo
   * ------------------------------------------------------------------ */
  const secPed = $('#pedido');
  const ped = $('#ped');
  const form = $('#pedForm');
  const tkCaja = $('#pedTk');
  const campos = { nombre: $('#pedNombre'), link: $('#pedLink'), nota: $('#pedNota') };
  let tkItems = null;
  let tkDatos = null;
  let tkWa = null;
  let tkMail = null;
  let tkVaciar = null;
  let tkListo = false;
  let ultimaSemilla = -1;

  const chipSit = (s) => `<label class="chip"><input type="checkbox" value="${s.id}" data-sit /><span class="chip-t">${s.t}</span><small class="chip-s">${s.s}</small></label>`;
  const chipR = (g, k, t) => `<label class="chip chip--r"><input type="radio" name="ped-${g}" value="${k}" /><span class="chip-t">${t}</span></label>`;
  const chipSobre = (s) => `<label class="chip chip--sobre"><input type="checkbox" value="${s.id}" data-sit />` +
    '<svg class="sobre" viewBox="0 0 34 26" aria-hidden="true"><path class="sobre-cuerpo" d="M1.5 8.5h31v16h-31z"/><path class="sobre-ok" d="M11.5 17l4 3.5 7-7.5"/><path class="sobre-tapa" d="M1.5 8.5L17 18 32.5 8.5"/></svg>' +
    `<span class="chip-t">${s.t}</span><small class="chip-s">${s.s}</small></label>`;

  function construirArmado() {
    const orden = [AREA, ...ORDEN].filter((a, i, arr) => a && a !== 'diag' && NOMBRE_AREA[a] && arr.indexOf(a) === i);
    const grupo = (a) => {
      const info = AREAS.find((x) => x.id === a);
      const items = SIT.filter((s) => s.a === a);
      const abierto = a === AREA || items.some((s) => estado.s.includes(s.id));
      return `<div class="ped-g${abierto ? ' is-open' : ''}" data-a="${a}">
          <button class="ped-g-h" type="button" aria-expanded="${abierto}" aria-controls="pg-${a}">
            <i class="pz pz--${a}" aria-hidden="true"></i>
            <span class="ped-g-n">${NOMBRE_AREA[a]}<small>${info ? info.d : ''}</small></span>
            <b class="ped-g-c" aria-hidden="true"></b>
          </button>
          <div class="ped-g-b" id="pg-${a}"><div class="ped-g-in"><fieldset class="chips"><legend class="sr-only">${NOMBRE_AREA[a]}</legend>${items.map(chipSit).join('')}</fieldset></div></div>
        </div>`;
    };
    const tmp = document.createElement('div');
    tmp.innerHTML = `
      <fieldset class="ped-paso">
        <legend class="ped-q"><b class="ped-num" aria-hidden="true">01</b> ¿Qué te pasa? <small>Marcá todo lo que aplique.</small></legend>
        <div class="ped-gs">${orden.map(grupo).join('')}</div>
        <div class="ped-sobre"><span>¿Ninguna te representa?</span>${chipSobre(SIT_ID.d1)}</div>
      </fieldset>
      <fieldset class="ped-paso">
        <legend class="ped-q"><b class="ped-num" aria-hidden="true">02</b> ¿Quién sos?</legend>
        <div class="chips">${Object.entries(QUIEN).map(([k, t]) => chipR('quien', k, t)).join('')}</div>
      </fieldset>
      <fieldset class="ped-paso">
        <legend class="ped-q"><b class="ped-num" aria-hidden="true">03</b> ¿Para cuándo?</legend>
        <div class="chips">${Object.entries(PLAZO).map(([k, t]) => chipR('plazo', k, t)).join('')}</div>
      </fieldset>`;
    $('#pedArmado').replaceWith(...tmp.children);
  }

  function construirTicket() {
    tkCaja.innerHTML = `
      <div class="tk${quieto ? '' : ' is-espera'}" id="tk">
        <div class="tk-prn" aria-hidden="true"><span class="tk-marca">Nicolás Debé · pedidos</span><span class="tk-led"></span></div>
        <div class="tk-boca">
          <div class="tk-papel" id="tkPapel">
            <div class="tk-h"><b class="tk-p">PEDIDO A MEDIDA</b><span class="tk-p">Nicolás Debé · Comunicación</span><span class="tk-p" id="tkFecha"></span></div>
            <hr class="tk-sep tk-p" />
            <div class="tk-items" id="tkItems"></div>
            <p class="tk-vacio tk-p" id="tkVacio">Marcá lo que te pasa: se imprime acá.</p>
            <hr class="tk-sep tk-p" />
            <div class="tk-datos" id="tkDatos"></div>
            <hr class="tk-sep tk-p" />
            <div class="tk-total tk-p"><span>PRECIO</span><i aria-hidden="true"></i><b>A MEDIDA<svg class="tk-circ" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path d="M15 9 C 40 1, 94 0, 112 11 C 123 18, 111 33, 78 37 C 46 40, 11 37, 5 25 C 1 15, 22 5, 60 4" /></svg></b><em class="tk-mano">lo charlamos</em></div>
            <hr class="tk-sep tk-p" />
            <div class="tk-cod tk-p" aria-hidden="true"><span id="tkBarras"></span><span id="tkNum"></span></div>
            <p class="tk-pie tk-p">Lo leo y te respondo yo</p>
          </div>
        </div>
      </div>
      <div class="tk-acc">
        <a class="btn btn--main" id="tkWa" href="https://wa.me/${WA}" target="_blank" rel="noopener" data-cur="WhatsApp">
          <span>Mandar por WhatsApp <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5l7 7-7 7v-4H4v-6h9z"/></svg></span>
        </a>
        <div class="tk-mini">
          <a id="tkMail" href="mailto:${MAIL}">Mandar por mail</a>
          <button type="button" id="tkCopiar">Copiar el texto</button>
          <button type="button" id="tkVaciar">Vaciar</button>
        </div>
        <p class="tk-deshacer" id="tkDeshacer" hidden>Vaciaste el pedido.<button type="button" id="tkDeshacerB">Deshacer</button></p>
        <p class="tk-priv tag">Se guarda sólo en este navegador. No sale nada hasta que lo mandes vos.</p>
      </div>`;
    const ahora = new Date();
    const f = ahora.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const h = ahora.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    $('#tkFecha').textContent = `Mendoza · ${f} · ${h}`;
    tkItems = $('#tkItems');
    tkDatos = $('#tkDatos');
    tkWa = $('#tkWa');
    tkMail = $('#tkMail');
    tkVaciar = $('#tkVaciar');
  }

  /* ------------------------------------------------------------------ *
   * Impresión: el renglón crece, se imprime de izquierda a derecha a
   * golpes de cabezal y la luz de la impresora titila.
   * ------------------------------------------------------------------ */
  function imprimir(el, delay = 0, dur = 340) {
    if (quieto || !el) return;
    el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: dur, delay, easing: 'steps(9, end)', fill: 'backwards' });
  }
  function crecer(el, delay = 0) {
    if (quieto || !el) return;
    const h = el.offsetHeight;
    el.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 210, delay, easing: EASE, fill: 'backwards' });
    imprimir(el, delay + 120);
  }
  let tLed = 0;
  function led(ms = 700) {
    const tk = $('#tk');
    if (!tk || quieto) return;
    tk.classList.add('is-imprimiendo');
    clearTimeout(tLed);
    tLed = setTimeout(() => tk.classList.remove('is-imprimiendo'), ms);
  }

  // tachar en rojo y recién después recoger el renglón
  function quitar(el, luego) {
    if (quieto) { el.remove(); if (luego) luego(); return; }
    el.classList.add('is-saliendo');
    el._t = setTimeout(() => {
      const a = el.animate([{ height: `${el.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.5, 0, .75, 0)' });
      el._a = a;
      a.onfinish = () => { el.remove(); if (luego) luego(); };
    }, 480);
  }
  function revivir(el) {
    clearTimeout(el._t);
    if (el._a) { el._a.onfinish = null; el._a.cancel(); el._a = null; }
    el.classList.remove('is-saliendo');
  }

  function vacioVisible() {
    const v = $('#tkVacio');
    if (!v) return;
    const hay = !!$('.tk-ln:not(.is-saliendo)', tkItems);
    if (v.hidden === hay) return;
    v.hidden = hay;
    if (!hay && tkListo) imprimir(v, 0, 300);
  }

  function sumarLinea(id, animar) {
    const s = SIT_ID[id];
    const vieja = $(`.tk-ln[data-id="${id}"]`, tkItems);
    if (vieja) {
      if (vieja.classList.contains('is-saliendo')) revivir(vieja);
      const blv = vieja.parentElement;
      if (blv.classList.contains('is-saliendo')) {
        revivir(blv);
        $$('.tk-ln.is-saliendo', blv).forEach((l) => quitar(l, vacioVisible));
      }
      vacioVisible();
      return;
    }
    let bl = $(`.tk-area[data-a="${s.a}"]`, tkItems);
    let nuevo = false;
    if (bl && bl.classList.contains('is-saliendo')) {
      revivir(bl);
      $$('.tk-ln.is-saliendo', bl).forEach((l) => quitar(l, vacioVisible));
    }
    if (!bl) {
      bl = document.createElement('div');
      bl.className = 'tk-area';
      bl.dataset.a = s.a;
      bl.innerHTML = `<b class="tk-area-n"><span class="tk-ln-in">${NOMBRE_AREA[s.a].toUpperCase()}</span></b>`;
      const sigA = ORDEN.slice(ORDEN.indexOf(s.a) + 1).map((a) => $(`.tk-area[data-a="${a}"]`, tkItems)).find(Boolean);
      tkItems.insertBefore(bl, sigA || null);
      nuevo = true;
    }
    const ln = document.createElement('div');
    ln.className = 'tk-ln';
    ln.dataset.id = id;
    ln.innerHTML = '<span class="tk-ln-in"></span>';
    ln.firstChild.textContent = s.t;
    const hermanas = SIT.filter((x) => x.a === s.a).map((x) => x.id);
    const sigL = hermanas.slice(hermanas.indexOf(id) + 1).map((x) => $(`.tk-ln[data-id="${x}"]`, bl)).find(Boolean);
    bl.insertBefore(ln, sigL || null);
    vacioVisible();
    if (animar && !quieto) {
      if (nuevo) crecer(bl.firstElementChild);
      crecer(ln, nuevo ? 150 : 0);
      led();
    }
  }

  function sacarLinea(id) {
    const ln = $(`.tk-ln[data-id="${id}"]`, tkItems);
    if (!ln || ln.classList.contains('is-saliendo')) return;
    const bl = ln.parentElement;
    const quedan = $$('.tk-ln:not(.is-saliendo)', bl).filter((l) => l !== ln).length;
    if (quedan) { quitar(ln, vacioVisible); return; }
    // era la última del área: se tacha también el nombre y se va el bloque entero
    ln.classList.add('is-saliendo');
    quitar(bl, vacioVisible);
    vacioVisible();
  }

  const FILAS = [
    { k: 'quien', et: 'SOY', fijo: true, v: () => QUIEN[estado.quien] || '' },
    { k: 'plazo', et: 'PLAZO', fijo: true, v: () => PLAZO[estado.plazo] || '' },
    { k: 'nombre', et: 'NOMBRE', v: () => estado.nombre.trim() },
    { k: 'link', et: 'PARA MIRAR', v: () => estado.link.trim() },
    { k: 'nota', et: 'NOTA', largo: true, v: () => estado.nota.trim() },
  ];
  function filaDato(k, animar) {
    const f = FILAS.find((x) => x.k === k);
    const v = f.v();
    let fila = $(`.tk-row[data-k="${k}"]`, tkDatos);
    if (!v && !f.fijo) {
      if (fila && !fila.classList.contains('is-saliendo')) { if (animar) quitar(fila); else fila.remove(); }
      return;
    }
    if (fila && fila.classList.contains('is-saliendo')) revivir(fila);
    let nueva = false;
    if (!fila) {
      fila = document.createElement('div');
      fila.className = `tk-row${f.largo ? ' tk-row--larga' : ''}`;
      fila.dataset.k = k;
      fila.innerHTML = `<span class="tk-k">${f.et}</span><i aria-hidden="true"></i><span class="tk-v"><span class="tk-ln-in"></span></span>`;
      const sig = FILAS.slice(FILAS.indexOf(f) + 1).map((x) => $(`.tk-row[data-k="${x.k}"]`, tkDatos)).find(Boolean);
      tkDatos.insertBefore(fila, sig || null);
      nueva = true;
    }
    const caja = $('.tk-v', fila);
    const txt = v || '—';
    const span = $('.tk-ln-in', fila);
    if (span.textContent === txt) return;
    span.textContent = txt;
    caja.classList.toggle('es-vacio', !v);
    if (!animar || quieto) return;
    if (nueva) crecer(fila);
    else if (f.fijo) imprimir(caja, 0, 300);
    led();
  }

  function salidas() {
    if (tkWa) {
      tkWa.href = waHref();
      tkMail.href = mailHref();
      const sem = hash(huella());
      if (sem !== ultimaSemilla) {
        ultimaSemilla = sem;
        $('#tkBarras').innerHTML = barras(sem);
        const n = estado.s.length;
        $('#tkNum').textContent = `N.º ${String(sem % 10000).padStart(4, '0')} · ${n === 0 ? 'SIN ÍTEMS' : n === 1 ? '1 ÍTEM' : `${n} ÍTEMS`}`;
      }
      tkVaciar.disabled = esVacio();
    }
    pintarBarra();
  }

  function pintarTicket() {
    if (!tkItems) return;
    tkItems.textContent = '';
    SIT.filter((s) => estado.s.includes(s.id)).forEach((s) => sumarLinea(s.id, false));
    tkDatos.textContent = '';
    FILAS.forEach((f) => filaDato(f.k, false));
    vacioVisible();
    salidas();
  }

  // la primera vez que se ve el ticket, la impresora lo imprime entero
  function imprimirTodo(rapido) {
    const tk = $('#tk');
    const papel = $('#tkPapel');
    if (!tk) return;
    tk.classList.remove('is-espera');
    tkListo = true;
    if (quieto) return;
    let t = rapido ? 0 : 140;
    $$('.tk-p, .tk-area-n, .tk-ln, .tk-row', papel).forEach((el) => {
      if (el.hidden) return;
      imprimir(el, t, rapido ? 220 : 300);
      t += el.matches('.tk-sep') ? (rapido ? 25 : 60) : (rapido ? 45 : 118);
    });
    led(t + 300);
    const circ = $('.tk-circ path', papel);
    const largo = circ.getTotalLength();
    circ.style.strokeDasharray = `${largo} ${largo + 40}`;
    circ.animate([{ strokeDashoffset: largo + 20 }, { strokeDashoffset: 0 }], { duration: 700, delay: t + 80, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'backwards' });
    $('.tk-mano', papel).animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: t + 620, easing: EASE, fill: 'backwards' });
  }

  function sincronizarForm() {
    if (!form) return;
    $$('[data-sit]', form).forEach((i) => { i.checked = estado.s.includes(i.value); });
    $$('input[name="ped-quien"]', form).forEach((i) => { i.checked = i.value === estado.quien; });
    $$('input[name="ped-plazo"]', form).forEach((i) => { i.checked = i.value === estado.plazo; });
    Object.entries(campos).forEach(([k, inp]) => { if (inp && inp.value !== estado[k]) inp.value = estado[k]; });
    $$('.ped-g', form).forEach((g) => {
      if (SIT.some((s) => s.a === g.dataset.a && estado.s.includes(s.id))) abrirGrupo(g, true);
    });
  }

  let tRefresco = 0;
  function refrescarLuego() {
    if (!hayGsap) return;
    clearTimeout(tRefresco);
    tRefresco = setTimeout(() => ScrollTrigger.refresh(), 700);
  }

  function abrirGrupo(g, on) {
    if (g.classList.contains('is-open') === on) return;
    g.classList.toggle('is-open', on);
    $('.ped-g-h', g).setAttribute('aria-expanded', String(on));
    refrescarLuego();
  }

  /* ------------------------------------------------------------------ *
   * Aviso al sumar desde un servicio (fuera del armador)
   * ------------------------------------------------------------------ */
  let aviso = null;
  let tAviso = 0;
  function avisar(id, on) {
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.className = 'aviso';
      aviso.hidden = true;
      aviso.setAttribute('aria-hidden', 'true');
      aviso.innerHTML = '<span><b class="aviso-t"></b><span class="aviso-s"></span></span><a href="#pedido" tabindex="-1">Ver pedido ↓</a>';
      document.body.appendChild(aviso);
      $('a', aviso).addEventListener('click', () => { aviso.hidden = true; });
    }
    $('.aviso-t', aviso).textContent = on ? 'SUMADO AL PEDIDO' : 'SACADO DEL PEDIDO';
    $('.aviso-s', aviso).textContent = SIT_ID[id].s;
    const estaba = !aviso.hidden;
    aviso.hidden = false;
    if (!quieto && !estaba) aviso.animate([{ transform: 'translateY(150%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE });
    clearTimeout(tAviso);
    tAviso = setTimeout(() => {
      if (quieto) { aviso.hidden = true; return; }
      const a = aviso.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(150%)', opacity: 0 }], { duration: 360, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' });
      a.onfinish = () => { aviso.hidden = true; a.cancel(); };
    }, 3600);
  }

  /* ------------------------------------------------------------------ *
   * Sumar o sacar una situación, venga de donde venga
   * ------------------------------------------------------------------ */
  function alternar(id, on, origen) {
    if (!SIT_ID[id]) return;
    const ya = estado.s.includes(id);
    if (on === undefined) on = !ya;
    if (on === ya) return;
    estado.s = on ? [...estado.s, id] : estado.s.filter((x) => x !== id);
    guardarPedido();
    if (form) {
      const inp = $(`[data-sit][value="${id}"]`, form);
      if (inp && inp.checked !== on) inp.checked = on;
      const g = inp && inp.closest('.ped-g');
      if (on && g) abrirGrupo(g, true);
    }
    if (tkItems) { if (on) sumarLinea(id, true); else sacarLinea(id); }
    contar(true);
    salidas();
    decir(`${on ? 'Sumado' : 'Sacado'}: ${SIT_ID[id].t}. ${cuantas(estado.s.length)}.`);
    if (origen === 'afuera') avisar(id, on);
    refrescarLuego();
  }

  Areas.pedido = {
    alternar: (id, on) => alternar(id, on, 'afuera'),
    tiene: (id) => estado.s.includes(id),
    cuantos: () => estado.s.length,
    abrir: (a) => {
      const g = form && $(`.ped-g[data-a="${a}"]`, form);
      if (g) abrirGrupo(g, true);
      return g || null;
    },
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sumar]');
    if (b) alternar(b.dataset.sumar, undefined, 'afuera');
  });

  /* ------------------------------------------------------------------ *
   * Vaciar (se arranca el ticket) y deshacer
   * ------------------------------------------------------------------ */
  let respaldo = null;
  let tDeshacer = 0;

  function arrancarPapel(luego) {
    const papel = $('#tkPapel');
    if (quieto || !papel) { luego(); return; }
    const copia = papel.cloneNode(true);
    copia.removeAttribute('id');
    $$('[id]', copia).forEach((el) => el.removeAttribute('id'));
    copia.classList.add('tk-papel--fuera');
    copia.setAttribute('aria-hidden', 'true');
    papel.parentElement.appendChild(copia);
    luego();
    const sale = copia.animate(
      [{ transform: 'none', opacity: 1 }, { transform: 'translate(16px, 120px) rotate(8deg)', opacity: 0 }],
      { duration: 580, easing: 'cubic-bezier(.55, 0, .7, .2)' },
    );
    sale.onfinish = () => copia.remove();
    papel.animate([{ transform: 'translateY(-101%)' }, { transform: 'none' }], { duration: 640, delay: 280, easing: EASE, fill: 'backwards' });
    led(950);
  }

  function ocultarDeshacer() {
    const caja = $('#tkDeshacer');
    if (!caja || caja.hidden) return;
    if (document.activeElement === $('#tkDeshacerB')) (tkVaciar.disabled ? tkWa : tkVaciar).focus();
    caja.hidden = true;
  }

  function vaciar() {
    if (esVacio()) return;
    respaldo = JSON.parse(JSON.stringify(estado));
    estado = vacio();
    guardarPedido();
    arrancarPapel(() => { sincronizarForm(); pintarTicket(); });
    contar(false);
    salidas();
    $('#tkDeshacer').hidden = false;
    $('#tkDeshacerB').focus();
    decir('Vaciaste el pedido. Podés deshacerlo.');
    clearTimeout(tDeshacer);
    tDeshacer = setTimeout(() => { ocultarDeshacer(); respaldo = null; }, 9000);
  }

  function deshacer() {
    if (!respaldo) return;
    estado = respaldo;
    respaldo = null;
    guardarPedido();
    sincronizarForm();
    pintarTicket();
    imprimirTodo(true);
    contar(true);
    salidas();
    clearTimeout(tDeshacer);
    $('#tkDeshacer').hidden = true;
    tkVaciar.focus();
    decir(`Recuperaste el pedido. ${cuantas(estado.s.length)}.`);
  }

  async function copiar(btn) {
    const txt = mensaje(false);
    let ok = false;
    try {
      await navigator.clipboard.writeText(txt);
      ok = true;
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
    }
    btn.textContent = ok ? 'Copiado ✓' : 'No se pudo copiar';
    decir(ok ? 'Copiaste el texto del pedido.' : 'No se pudo copiar el texto.');
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = 'Copiar el texto'; }, 2200);
  }

  /* ------------------------------------------------------------------ *
   * Arranque del armador
   * ------------------------------------------------------------------ */
  if (ped && form && tkCaja && $('#pedArmado')) {
    construirArmado();
    construirTicket();
    sincronizarForm();
    pintarTicket();
    secPed.classList.add('is-on');
    if (campos.nota) campos.nota.placeholder = 'Lo que sirva: fechas, a quién le hablás, lo que ya probaste…';

    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('click', (e) => {
      const h = e.target.closest('.ped-g-h');
      if (h) abrirGrupo(h.closest('.ped-g'), h.getAttribute('aria-expanded') !== 'true');
    });
    form.addEventListener('change', (e) => {
      const el = e.target;
      if (el.matches('[data-sit]')) {
        alternar(el.value, el.checked, 'armador');
        if (!quieto) el.closest('.chip').animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
      } else if (el.name === 'ped-quien' || el.name === 'ped-plazo') {
        const k = el.name.slice(4);
        estado[k] = el.value;
        guardarPedido();
        filaDato(k, true);
        salidas();
        decir(`Anotado: ${(k === 'quien' ? QUIEN : PLAZO)[el.value]}.`);
      }
    });
    Object.entries(campos).forEach(([k, inp]) => {
      if (!inp) return;
      inp.maxLength = LARGO[k];
      inp.addEventListener('input', () => {
        estado[k] = inp.value.slice(0, LARGO[k]);
        guardarPedido();
        filaDato(k, true);
        salidas();
      });
    });

    $('#tkCopiar').addEventListener('click', (e) => copiar(e.currentTarget));
    tkVaciar.addEventListener('click', vaciar);
    $('#tkDeshacerB').addEventListener('click', deshacer);

    if (quieto) tkListo = true;
    else {
      const io = new IntersectionObserver((ents) => {
        if (!ents.some((x) => x.isIntersecting)) return;
        io.disconnect();
        imprimirTodo(false);
      }, { threshold: 0.35 });
      io.observe($('#tk'));
    }
  }

  if (secPed && barra) {
    new IntersectionObserver(([e]) => { enPedido = e.isIntersecting; pintarBarra(); }, { rootMargin: '-30% 0px -30% 0px' }).observe(secPed);
  }
  contar(false);

  // otra pestaña cambió el pedido, o se volvió con «atrás» a esta página
  function recargar() {
    estado = leer();
    sincronizarForm();
    pintarTicket();
    contar(false);
  }
  window.addEventListener('storage', (e) => { if (e.key === CLAVE) recargar(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) recargar(); });

  /* =================================================================== *
   *                   TRANSICIONES ENTRE PÁGINAS
   * El papel que se toca (separador, carta o papel de la mesa) se vuelve
   * la cabecera de la página nueva. La nueva lo recibe en el <head>.
   * =================================================================== */
  let ultimoPapel = null;
  let tPapel = 0;
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-papel]');
    if (p) { ultimoPapel = p; tPapel = performance.now(); }
  }, true);

  window.addEventListener('pageswap', (e) => {
    if (!e.viewTransition) return;
    $$('[data-papel], [data-papel-destino]').forEach((el) => { el.style.viewTransitionName = ''; });
    const act = e.activation;
    if (!ultimoPapel || performance.now() - tPapel > 4000) return;
    if (act && act.navigationType === 'traverse') return;
    try {
      const destino = act && act.entry && act.entry.url;
      if (destino && new URL(destino).pathname !== new URL(ultimoPapel.href, location.href).pathname) return;
      sessionStorage.setItem('vt-papel', '1');
    } catch (err) { return; }
    ultimoPapel.style.viewTransitionName = 'papel';
    ultimoPapel.classList.add('is-yendo');
  });
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    $$('[data-papel]').forEach((el) => { el.style.viewTransitionName = ''; el.classList.remove('is-yendo'); });
  });

  /* =================================================================== *
   *                              CON GSAP
   * =================================================================== */
  if (hayGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    d.classList.add('gs');

    // Sin máscara: Anton tiene interlineado .86 y una máscara le cortaría la punta a cada letra.
    // Las letras van dentro de palabras para que el renglón nunca se corte a mitad de palabra.
    Areas.partir = (el, type) => (window.SplitText ? SplitText.create(el, { type: type === 'chars' ? 'words,chars' : type }) : null);

    // trazo dibujado: deja el path listo para animar su largo real
    // (el corrimiento extra evita que la punta redondeada quede como un punto suelto)
    Areas.prepararTrazo = (path) => {
      const largo = path.getTotalLength();
      const oculto = largo + 30;
      gsap.set(path, { strokeDasharray: `${largo} ${largo + 60}`, strokeDashoffset: quieto ? 0 : oculto });
      return oculto;
    };

    if (!quieto && window.Lenis) {
      Areas.lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      Areas.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => Areas.lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    /* ---------- cursor propio ---------- */
    const cur = $('#cur');
    const curT = $('#curT');
    if (cur && punteroFino && !quieto) {
      d.classList.add('has-cur');
      const xA = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
      const yA = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
      // hasta que el mouse se mueve no se sabe dónde está: el cursor no espera en la esquina
      cur.classList.add('is-gone');
      let primeraVez = true;
      window.addEventListener('pointermove', (e) => {
        if (primeraVez) { gsap.set(cur, { x: e.clientX, y: e.clientY }); primeraVez = false; }
        xA(e.clientX); yA(e.clientY); cur.classList.remove('is-gone');
      }, { passive: true });
      document.addEventListener('pointerleave', () => cur.classList.add('is-gone'));
      document.addEventListener('pointerover', (e) => {
        const conTexto = e.target.closest('[data-cur]');
        const interactivo = e.target.closest('a, button, summary, label, [data-sumar]');
        // sobre un campo de texto vuelve el cursor de texto del sistema
        cur.classList.toggle('is-off', !!e.target.closest('input[type="text"], input:not([type]), textarea'));
        cur.classList.toggle('is-label', !!conTexto);
        cur.classList.toggle('is-link', !conTexto && !!interactivo);
        curT.textContent = conTexto ? conTexto.dataset.cur : '';
      });
      document.addEventListener('pointerdown', () => gsap.to(cur, { scale: 0.8, duration: 0.15 }));
      document.addEventListener('pointerup', () => gsap.to(cur, { scale: 1, duration: 0.3, ease: 'back.out(3)' }));
    }

    /* ---------- imán en los botones principales (tope de 14 px) ---------- */
    if (punteroFino && !quieto) {
      ['#ctaMain', '#ctaEnd', '#tkWa'].forEach((sel) => {
        const btn = $(sel);
        if (!btn) return;
        const xI = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3' });
        const yI = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3' });
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          xI(gsap.utils.clamp(-14, 14, (e.clientX - r.left - r.width / 2) * 0.3));
          yI(gsap.utils.clamp(-14, 14, (e.clientY - r.top - r.height / 2) * 0.4));
        });
        btn.addEventListener('pointerleave', () => { xI(0); yI(0); });
      });
    }

    /* ---------- preguntas: se despliegan con altura animada ---------- */
    $$('.faq details').forEach((det) => {
      const sum = $('summary', det);
      const cont = $('.faq-a', det);
      sum.addEventListener('click', (e) => {
        if (quieto) return;
        e.preventDefault();
        if (det.open) {
          gsap.to(cont, { height: 0, opacity: 0, duration: 0.4, ease: 'power2.inOut', onComplete: () => { det.open = false; gsap.set(cont, { clearProps: 'height,opacity' }); refrescarLuego(); } });
        } else {
          det.open = true;
          gsap.from(cont, { height: 0, opacity: 0, duration: 0.55, ease: 'expo.out', clearProps: 'height,opacity', onComplete: refrescarLuego });
        }
      });
    });
  }

  /* ------------------------------------------------------------------ *
   * Escenas comunes, después de las de cada página (están más abajo)
   * ------------------------------------------------------------------ */
  function escenasComunes() {
    if (quieto) return;

    // títulos letra por letra al entrar
    Areas.conFuentes(() => $$('[data-chars]').forEach((h) => {
      const sp = Areas.partir(h, 'chars');
      if (!sp) return;
      gsap.from(sp.chars, {
        yPercent: 110, rotation: 4, stagger: 0.025, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: h, start: 'top 85%', once: true },
      });
    }));
    $$('.head-k, .head-s').forEach((el) => {
      if (el.closest('.s-hero')) return;
      gsap.from(el, { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // marquesina: acelera y cambia de sentido con el scroll
    const pista = $('#svcMarquee');
    if (pista) {
      const loop = gsap.to(pista, { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
      loop.totalTime(loop.duration() * 50);
      ScrollTrigger.create({
        start: 0, end: 'max',
        onUpdate(self) {
          const sentido = self.direction;
          const v = Math.min(Math.abs(self.getVelocity()) / 220, 7);
          gsap.to(loop, { timeScale: sentido * (1 + v), duration: 0.25, overwrite: true });
          gsap.to(loop, { timeScale: sentido, duration: 1.2, delay: 0.25 });
        },
      });
    }

    // pedido: los pasos se apoyan sobre la mesa y la impresora cae a su lugar
    if (ped && secPed.classList.contains('is-on')) {
      gsap.from($$('.ped-form > fieldset'), {
        y: 34, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out',
        scrollTrigger: { trigger: ped, start: 'top 80%', once: true },
      });
      gsap.from('#tk', {
        y: -70, rotation: -7, opacity: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: ped, start: 'top 78%', once: true },
      });
    }

    // preguntas
    if ($('#faq')) {
      gsap.from('.faq details', { y: 30, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '#faq', start: 'top 85%', once: true } });
    }

    // cierre: «Hablemos.» entra letra por letra y se deforma con la velocidad
    const fin = $('#endT');
    if (fin) {
      Areas.conFuentes(() => {
        const sp = Areas.partir($('.w', fin), 'chars');
        if (!sp) return;
        gsap.from(sp.chars, {
          yPercent: 120, rotation: 10, stagger: 0.04, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: fin, start: 'top 88%', once: true },
        });
      });
      const sesgo = gsap.quickTo(fin, 'skewX', { duration: 0.6, ease: 'power3' });
      const estira = gsap.quickTo(fin, 'scaleY', { duration: 0.6, ease: 'power3' });
      ScrollTrigger.create({
        trigger: '.s-end', start: 'top bottom', end: 'bottom bottom',
        onUpdate: (self) => {
          const v = self.getVelocity();
          sesgo(gsap.utils.clamp(-14, 14, v / -150));
          estira(1 + gsap.utils.clamp(0, 0.18, Math.abs(v) / 9000));
          gsap.delayedCall(0.15, () => { sesgo(0); estira(1); });
        },
      });
      gsap.from('.s-end-fig img', { y: 140, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.s-end-fig', start: 'top 85%', once: true } });
      gsap.from('.s-end-fig .stage-disc', { scale: 0, duration: 1.4, ease: 'elastic.out(1, .7)', scrollTrigger: { trigger: '.s-end-fig', start: 'top 85%', once: true } });
    }
  }

  /* ------------------------------------------------------------------ *
   * Intro: la hoja se rasga. Si se llega con una transición, no hay.
   * ------------------------------------------------------------------ */
  let tlIntro = null;
  const arrancar = () => ganchos.entrada.forEach((fn) => { try { fn(); } catch (err) { console.error(err); } });

  function intro() {
    if (!d.classList.contains('intro-on')) { arrancar(); return; }
    const L = Areas.lenis;
    if (L) L.stop();
    tlIntro = gsap.timeline({
      onComplete: () => {
        d.classList.remove('intro-on');
        guardarIntro();
        if (L) L.start();
        ScrollTrigger.refresh();
      },
    });
    // ~1,1 s en total; la página arranca mientras la hoja todavía se abre
    tlIntro.from('.intro-txt > *', { yPercent: 110, opacity: 0, stagger: 0.06, duration: 0.4, ease: 'expo.out' })
      .to('.intro-txt', { opacity: 0, scale: 0.95, duration: 0.18, ease: 'power2.in' }, '+=0.08')
      .to('.intro-top', { yPercent: -108, rotation: -4, duration: 0.65, ease: 'expo.inOut' }, '-=0.08')
      .to('.intro-bot', { yPercent: 108, rotation: 3, duration: 0.65, ease: 'expo.inOut' }, '<')
      .add(arrancar, '-=0.45');
    // tocar una tecla, la rueda o la pantalla la saltea
    const saltar = () => { if (tlIntro.progress() < 1) tlIntro.progress(1); };
    const btn = $('#introSkip');
    if (btn) btn.addEventListener('click', saltar);
    ['keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, saltar, { once: true, passive: true }));
  }
  window.addEventListener('pagereveal', (e) => {
    if (e.viewTransition && tlIntro && tlIntro.progress() < 1) tlIntro.progress(1);
  });

  /* ===================================================================== *
   *  BOTONES PARA PROBAR: los que muestran algo, no los que suman al pedido.
   *  Mientras nadie los toca, laten y llevan una nota a mano; con el primer
   *  toque se calman (y en esta visita no vuelven a insistir).
   *  En el HTML: data-probar="texto de la nota" (vacío: sólo el latido) y
   *  data-probar-lado="derecha" para ubicar la nota.
   * ===================================================================== */
  (function probar() {
    const bts = $$('[data-probar]');
    if (!bts.length) return;
    let hechos = {};
    try { hechos = JSON.parse(sessionStorage.getItem('svc-probados') || '{}'); } catch (e) { /* sin sessionStorage */ }
    const flecha = '<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M37 6 C 27 4, 15 8, 6 19" /><path d="M4 11 L 5.5 20.5 L 14.5 18.5" /></svg>';
    const vigilar = [];
    bts.forEach((b) => {
      const clave = b.id || b.className;
      if (hechos[clave]) { b.classList.add('is-probado'); return; }
      const ping = document.createElement('i');
      ping.className = 'probar-ping';
      ping.setAttribute('aria-hidden', 'true');
      b.append(ping);
      const txt = b.getAttribute('data-probar');
      if (txt) {
        const nota = document.createElement('i');
        nota.className = 'probar-nota';
        nota.setAttribute('aria-hidden', 'true');
        nota.innerHTML = flecha + '<b>' + txt + '</b>';
        b.append(nota);
      }
      b.addEventListener('click', () => {
        hechos[clave] = 1;
        try { sessionStorage.setItem('svc-probados', JSON.stringify(hechos)); } catch (e) { /* sin sessionStorage */ }
        b.classList.remove('is-invita');
        b.classList.add('is-probado');
      }, { once: true });
      vigilar.push(b);
    });
    if (!('IntersectionObserver' in window)) { vigilar.forEach((b) => b.classList.add('is-invita')); return; }
    // late sólo cuando está a la vista
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const b = e.target;
      if (b.classList.contains('is-probado')) { io.unobserve(b); return; }
      b.classList.toggle('is-invita', e.isIntersecting);
    }), { threshold: 0.5 });
    vigilar.forEach((b) => io.observe(b));
  })();

  // Los scripts con defer corren antes de DOMContentLoaded: para entonces la
  // página ya registró su entrada y sus escenas.
  function inicio() {
    if (!hayGsap) return;
    intro();
    ganchos.escenas.forEach((fn) => { try { fn(); } catch (err) { console.error(err); } });
    escenasComunes();
    // las medidas cambian cuando cargan las tipografías
    Areas.conFuentes(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
  if (document.readyState === 'complete') setTimeout(inicio, 0);
  else document.addEventListener('DOMContentLoaded', inicio, { once: true });
})();
