/* =========================================================================
   Nicolás Debé · servicios · Web
   Escenas propias: el plano que se dibuja (cotas, navegador y las preguntas
   de quien entra, a mano), el paso del boceto al sitio (las mismas cajas en
   cuatro estados), las pestañas de servicios con pruebas que funcionan y los
   rayos X con datos medidos en la visita.
   La base (barra, cursor, scroll suave, intro, títulos, pedido, preguntas y
   cierre) está en areas.js, que carga antes.
   ========================================================================= */
(() => {
  'use strict';

  const A = window.Areas;
  if (!A) return;
  const { $, $$, quieto, hayGsap } = A;
  const html = document.documentElement;

  /* ---------- la fecha del rótulo ---------- */
  const fecha = $('#plFecha');
  if (fecha) {
    try { fecha.textContent = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) {}
  }

  /* =================================================================== *
   *        EL PLANO: se dibuja con GSAP; si no, queda terminado
   * =================================================================== */
  const titulo = $('#plT');
  const nvTapa = $('#plNv');
  const telTapa = $('#plTel');
  const notas = $$('.pl-q');
  const cotas = $$('.pl-cotas .cota');
  const flechas = $$('.pl-flechas .flecha');
  // el JS toma el control: afuera las animaciones de respaldo del CSS
  [titulo, nvTapa, telTapa, ...notas, ...cotas, ...flechas].forEach((el) => { if (el) el.style.animation = 'none'; });

  function planoFinal() {
    if (titulo) titulo.style.opacity = 1;
    if (nvTapa) nvTapa.style.opacity = 1;
    if (telTapa) telTapa.style.opacity = 1;
    notas.forEach((n) => { n.style.clipPath = 'none'; });
    [...cotas, ...flechas].forEach((t) => { t.style.strokeDashoffset = 0; });
  }

  function entrada() {
    if (quieto) { planoFinal(); return; }
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    gsap.set(titulo, { opacity: 1 });
    const sp = A.partir($$('.ln', titulo), 'chars');
    if (sp) tl.from(sp.chars, { yPercent: 75, opacity: 0, rotation: 4, stagger: 0.022, duration: 0.85 }, 0);
    tl.from('#plVol', { opacity: 0, y: 12, duration: 0.6 }, 0)
      .from('#plBaj, #plCta, #rotulo', { opacity: 0, y: 22, stagger: 0.08, duration: 0.75 }, 0.25)
      .fromTo(nvTapa, { opacity: 0, y: 70, rotation: -2 }, { opacity: 1, y: 0, rotation: 0, duration: 1.15 }, 0.12)
      .fromTo(telTapa, { opacity: 0, y: 110, rotation: 6 }, { opacity: 1, y: 0, rotation: 0, duration: 1.2 }, 0.42);

    // la dirección se escribe
    const dom = $('#plUrl');
    if (dom) {
      const txt = dom.textContent;
      const o = { n: 0 };
      dom.textContent = '';
      tl.to(o, { n: txt.length, duration: 0.7, ease: 'none', onUpdate: () => { dom.textContent = txt.slice(0, Math.round(o.n)); } }, 0.55);
    }

    // las cotas, como las traza un plotter
    tl.fromTo(cotas, { strokeDashoffset: 1.05 }, { strokeDashoffset: 0, duration: 0.8, stagger: 0.12, ease: 'power2.inOut' }, 0.6)
      .from('.cota-t, .pl-cotas .guia', { opacity: 0, duration: 0.5, stagger: 0.1 }, 1.1);

    // lo que se pregunta quien entra: qué hace, si es de confiar, cómo le escribo
    [1, 2, 0].forEach((q, k) => {
      const t0 = 1.45 + k * 0.6;
      if (notas[q]) tl.fromTo(notas[q], { clipPath: 'inset(-30% 100% -45% -12%)' }, { clipPath: 'inset(-30% -12% -45% -12%)', duration: 0.6, ease: 'power2.inOut' }, t0);
      if (flechas[q]) tl.fromTo(flechas[q], { strokeDashoffset: 1.05 }, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }, t0 + 0.42);
    });
  }

  if (hayGsap) A.alArrancar(entrada);
  else planoFinal();

  /* =================================================================== *
   *        DEL BOCETO AL SITIO: las mismas cajas, cuatro estados
   * =================================================================== */
  const bs = $('#bs');
  const ve = $('#bsVe');
  const nvBs = $('#bsNv');
  const bsUrl = $('#bsUrl');
  const ley = $('#bsLeyenda');
  const pasos = $$('.bs-paso', bs);
  const botones = $$('#bsCtrl [data-ir]');
  const veBtn = $('#veBtn');
  const turno = $('#veTurno');
  const listo = $('#veListo');
  const dias = $$('#veDias button');
  const ESTADOS = [
    { id: 'boceto', url: 'boceto-01.jpg', ley: '01 · Boceto: lápiz y papel' },
    { id: 'plano', url: 'plano · 12 columnas', ley: '02 · Plano: grilla y medidas' },
    { id: 'diseno', url: 'diseño · marca de Vera', ley: '03 · Diseño: la marca, aplicada' },
    { id: 'sitio', url: 'veranutricion.ejemplo/plan-30', ley: '04 · Sitio: publicado y funcionando' },
  ];
  let actual = 3;
  let modo = '';

  function cerrarTurno() {
    if (turno && !turno.hidden) { turno.hidden = true; veBtn.setAttribute('aria-expanded', 'false'); }
  }
  function estado(i) {
    if (!ve || i === actual) return;
    actual = i;
    const e = ESTADOS[i];
    ve.dataset.estado = e.id;
    bsUrl.textContent = e.url;
    nvBs.classList.toggle('is-vivo', e.id === 'sitio');
    ley.textContent = e.ley;
    botones.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    pasos.forEach((p, k) => p.classList.toggle('is-on', k === i));
    veBtn.disabled = e.id !== 'sitio';
    if (e.id !== 'sitio') cerrarTurno();
  }

  // el turno responde: el Plan 30 arranca el primer lunes de cada mes (los tres que vienen, de verdad)
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const hoy = new Date();
  const proximos = [];
  for (let m = 0; proximos.length < dias.length && m < 8; m += 1) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() + m, 1);
    while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
    if (d > hoy) proximos.push(d);
  }
  dias.forEach((b, k) => {
    const d = proximos[k];
    b.textContent = `Lun ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
    b.dataset.dia = `el lunes ${d.getDate()} de ${MESES[d.getMonth()]}`;
    b.setAttribute('aria-pressed', 'false');
  });
  if (veBtn && turno) {
    veBtn.addEventListener('click', () => {
      if (veBtn.disabled) return;
      parar();
      const abrir = turno.hidden;
      turno.hidden = !abrir;
      veBtn.setAttribute('aria-expanded', String(abrir));
      if (abrir) {
        listo.textContent = '';
        dias.forEach((x) => x.setAttribute('aria-pressed', 'false'));
        if (hayGsap && !quieto) gsap.from(turno, { y: 14, opacity: 0, duration: 0.4, ease: 'expo.out' });
      }
    });
    dias.forEach((b) => b.addEventListener('click', () => {
      dias.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      listo.textContent = `Listo: arrancás ${b.dataset.dia}. Vera te escribe por WhatsApp para confirmar tu lugar. Es un ejemplo: no se manda nada.`;
    }));
    turno.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cerrarTurno(); veBtn.focus(); } });
    const veCerrar = $('#veCerrar');
    if (veCerrar) veCerrar.addEventListener('click', () => { cerrarTurno(); veBtn.focus(); });
  }

  // control: en escritorio lleva al paso; en celular cambia el estado
  let reloj = null;
  let visto = false;
  function parar() { if (reloj) { clearTimeout(reloj); reloj = null; } }
  function auto(i) {
    estado(i);
    reloj = i < 3 ? setTimeout(() => auto(i + 1), i === 0 ? 2700 : 2300) : null;
  }
  function modoControl() {
    modo = 'ctrl';
    bs.classList.remove('is-scroll');
    bs.classList.add('is-ctrl');
    actual = -1;
    estado(visto ? 3 : 0);
  }
  botones.forEach((b, k) => b.addEventListener('click', () => {
    parar();
    if (modo === 'scroll') {
      const r = pasos[k].getBoundingClientRect();
      const y = scrollY + r.top + r.height / 2 - innerHeight * 0.6;
      if (A.lenis) A.lenis.scrollTo(y, { duration: 1.1 });
      else window.scrollTo({ top: y, behavior: quieto ? 'auto' : 'smooth' });
    } else {
      estado(k);
    }
  }));

  // con el pulgar: deslizar el navegador pasa de estado
  let x0 = null;
  if (nvBs) {
    nvBs.addEventListener('pointerdown', (e) => { if (modo === 'ctrl' && e.isPrimary) x0 = e.clientX; });
    nvBs.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) { parar(); estado(Math.max(0, Math.min(3, actual + (dx < 0 ? 1 : -1)))); }
    });
    nvBs.addEventListener('pointercancel', () => { x0 = null; });
  }

  if (bs) {
    modoControl();
    // en celular, la primera vez que se ve, los cuatro estados pasan solos
    if (!quieto && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((ents) => {
        ents.forEach((en) => {
          if (en.isIntersecting && modo === 'ctrl' && !visto) { visto = true; io.disconnect(); auto(0); }
        });
      }, { threshold: 0.55 });
      io.observe(nvBs);
    }
  }

  /* =================================================================== *
   *        PESTAÑAS: los servicios, como en un navegador
   * =================================================================== */
  const tira = $('#tbTira');
  const tabs = tira ? $$('[role="tab"]', tira) : [];
  const pans = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const paneles = $('#tbPaneles');
  const tbUrl = $('#tbUrl');
  const mqTabs = window.matchMedia('(min-width: 861px)');
  const vistos = new Set();
  let sel = 0;

  function elegir(i, como) {
    const cambio = i !== sel;
    sel = i;
    tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    if (tbUrl) tbUrl.textContent = pans[i].dataset.url;
    if (mqTabs.matches) {
      pans.forEach((p, k) => { p.hidden = k !== i; });
      if (cambio && hayGsap && !quieto) {
        gsap.fromTo(pans[i].children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, stagger: 0.07, duration: 0.5, ease: 'expo.out', overwrite: true });
      }
    } else if (como !== 'scroll') {
      const p = pans[i];
      paneles.scrollTo({ left: p.offsetLeft - (paneles.clientWidth - p.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' });
    }
    if (como === 'teclado') tabs[i].focus();
    if (pans[i].id === 'pan-mig' && !vistos.has('mig')) { vistos.add('mig'); pista(); }
  }
  function aplicarTabs() {
    pans.forEach((p, k) => { p.hidden = mqTabs.matches ? k !== sel : false; });
  }
  if (tabs.length) {
    tabs.forEach((t, k) => t.addEventListener('click', () => elegir(k, 'clic')));
    tira.addEventListener('keydown', (e) => {
      const n = tabs.length;
      let i = null;
      if (e.key === 'ArrowRight') i = (sel + 1) % n;
      else if (e.key === 'ArrowLeft') i = (sel - 1 + n) % n;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = n - 1;
      if (i !== null) { e.preventDefault(); elegir(i, 'teclado'); }
    });
    if (mqTabs.addEventListener) mqTabs.addEventListener('change', aplicarTabs);
    else mqTabs.addListener(aplicarTabs);
    aplicarTabs();
    // en celular, la tarjeta que queda a la vista marca su pestaña
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((ents) => {
        if (mqTabs.matches) return;
        ents.forEach((en) => { if (en.isIntersecting) { const i = pans.indexOf(en.target); if (i !== sel) elegir(i, 'scroll'); } });
      }, { root: paneles, threshold: 0.6 });
      pans.forEach((p) => io.observe(p));
    }
  }

  /* ---------- migración: la barra del antes y el después ---------- */
  const ba = $('#ba');
  const rango = $('#baRango');
  function pintarBa() {
    ba.style.setProperty('--p', `${rango.value}%`);
    rango.setAttribute('aria-valuetext', `Se ve el ${rango.value} % de la web vieja`);
  }
  function pista() {
    if (!ba || !hayGsap || quieto) return;
    const o = { v: +rango.value };
    const mover = () => { rango.value = Math.round(o.v); pintarBa(); };
    gsap.timeline({ delay: 0.45 })
      .to(o, { v: 24, duration: 0.7, ease: 'power2.inOut', onUpdate: mover })
      .to(o, { v: 74, duration: 0.95, ease: 'power2.inOut', onUpdate: mover })
      .to(o, { v: 50, duration: 0.6, ease: 'power2.inOut', onUpdate: mover });
  }
  if (ba && rango) { rango.addEventListener('input', pintarBa); pintarBa(); }

  /* ---------- institucional: el panel edita la web (la de verdad, en un iframe) ---------- */
  const cmsTit = $('#cmsTit');
  const cmsHor = $('#cmsHor');
  const cmsOk = $('#cmsOk');
  const cmsWeb = $('.cms-web');
  const vista = $('#cmsVista');
  const marco = vista && $('iframe', vista);
  const flash = (el) => { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); };
  const panelDeVera = () => { try { return marco.contentWindow.veraPanel || null; } catch (e) { return null; } };
  const aplicar = () => {
    const p = panelDeVera();
    if (!p || !cmsTit) return;
    p.titulo(cmsTit.value);
    p.horario(cmsHor.value);
  };
  // la vista previa es la web en 1440 px, achicada al ancho que haya
  if (vista && 'ResizeObserver' in window) {
    new ResizeObserver(([e]) => { if (e.contentRect.width) vista.style.setProperty('--k', (e.contentRect.width / 1440).toFixed(4)); }).observe(vista);
  }
  if (marco) marco.addEventListener('load', aplicar);
  if (cmsTit && cmsHor) {
    [cmsTit, cmsHor].forEach((c) => c.addEventListener('input', () => { aplicar(); cmsOk.textContent = ''; }));
    $('#cmsPanel').addEventListener('submit', (e) => {
      e.preventDefault();
      aplicar();
      cmsOk.textContent = 'Guardado: ya se ve en la web.';
      if (cmsWeb) flash(cmsWeb);
    });
  }

  /* =================================================================== *
   *        RAYOS X: la página por dentro, y lo que mide tu navegador
   * =================================================================== */
  const seg = (ms) => `${(ms / 1000).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  function pantalla() { const p = $('#rxPant'); if (p) p.innerHTML = `${innerWidth}<span class="rx-por">×</span>${innerHeight}`; }
  function medir() {
    const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    const carga = nav && nav.loadEventEnd > 0 ? nav.loadEventEnd - nav.startTime : 0;
    const c = $('#rxCarga');
    if (c && c.textContent === 'Midiendo…') c.textContent = carga > 0 ? seg(carga) : 'Sin dato';
    const ar = $('#rxArch');
    if (ar) ar.textContent = String((performance.getEntriesByType ? performance.getEntriesByType('resource').length : 0) + 1);
    const el = $('#rxElem');
    if (el) el.textContent = document.getElementsByTagName('*').length.toLocaleString('es-AR');
    pantalla();
  }
  if (document.readyState === 'complete') setTimeout(medir, 0);
  else window.addEventListener('load', () => setTimeout(medir, 0), { once: true });
  window.addEventListener('resize', pantalla, { passive: true });

  const rx = $('#rx');
  const rxBtn = $('#rxBtn');
  const rxEtis = $('#rxEtis');
  const rxCols = $('#rxCols');
  const rxT = $('#rxPanelT');
  const rxApagar = $('#rxApagar');
  if (rxCols) rxCols.innerHTML = '<i></i>'.repeat(12);
  const RX_SEL = 'header.s-plano, main > section, footer, h1, h2, h3, p, .btn, .sumar, img, .nv, .tb, .tel, .ba, .rx-med, .ped-tk, .faq details';
  const TEXTO = /^(h1|h2|h3|p|a|button|summary)$/;
  let rxOn = false;
  let rxRaf = 0;

  function etiquetas() {
    rxRaf = 0;
    const vh = innerHeight;
    const vw = innerWidth;
    const frag = document.createDocumentFragment();
    let n = 0;
    for (const el of $$(RX_SEL)) {
      if (n >= 44) break;
      if (el.closest('.rx, .nav, .m-bar, .intro, .cur, [hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 12 || r.height < 10 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      const tag = el.tagName.toLowerCase();
      const sec = /^(section|header|footer)$/.test(tag);
      let t = `<${tag}${el.id ? ` #${el.id}` : ''}>`;
      if (tag === 'img') t += ` ${el.naturalWidth || el.getAttribute('width')} × ${el.naturalHeight || el.getAttribute('height')}`;
      else if (TEXTO.test(tag) || el.classList.contains('btn')) t += ` ${cs.fontFamily.split(',')[0].replace(/["']/g, '')} · ${Math.round(parseFloat(cs.fontSize))} px`;
      else t += ` ${Math.round(r.width)} × ${Math.round(r.height)} px`;
      const top = Math.max(r.top, 0);
      const d = document.createElement('span');
      d.className = sec ? 'rx-eti rx-eti--sec' : 'rx-eti';
      d.style.cssText = `left:${r.left}px;top:${top}px;width:${r.width}px;height:${Math.min(r.bottom, vh) - top}px`;
      d.dataset.t = t;
      frag.appendChild(d);
      n += 1;
    }
    rxEtis.replaceChildren(frag);
  }
  const pedirRx = () => { if (!rxRaf) rxRaf = requestAnimationFrame(etiquetas); };
  function rayos(on) {
    rxOn = on;
    rx.hidden = !on;
    html.classList.toggle('rx-on', on);
    rxBtn.setAttribute('aria-pressed', String(on));
    $('.rx-btn-t', rxBtn).textContent = on ? 'Apagar los rayos X' : 'Ver con rayos X';
    rxApagar.tabIndex = on ? 0 : -1;
    if (on) {
      const w = $('.wrap');
      const pad = w ? parseFloat(getComputedStyle(w).paddingLeft) : 0;
      rxT.textContent = `12 columnas · márgenes de ${Math.round(pad)} px`;
      medir();
      etiquetas();
      window.addEventListener('scroll', pedirRx, { passive: true });
      window.addEventListener('resize', pedirRx, { passive: true });
    } else {
      window.removeEventListener('scroll', pedirRx);
      window.removeEventListener('resize', pedirRx);
      rxEtis.replaceChildren();
    }
  }
  if (rx && rxBtn) {
    rxBtn.addEventListener('click', () => rayos(!rxOn));
    rxApagar.addEventListener('click', () => { rayos(false); rxBtn.focus(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rxOn) rayos(false); });
  }

  /* =================================================================== *
   *        ESCENAS CON SCROLL (se crean antes que las comunes)
   * =================================================================== */
  if (!hayGsap) return;
  A.escena(() => {
    const mm = gsap.matchMedia();
    const NORMAL = '(prefers-reduced-motion: no-preference)';

    // escritorio: el escenario queda fijo y el estado lo da el paso que pasa
    mm.add(`(min-width: 1000px) and ${NORMAL}`, () => {
      parar();
      modo = 'scroll';
      bs.classList.remove('is-ctrl');
      bs.classList.add('is-scroll');
      actual = -1;
      estado(0);
      const sts = pasos.map((p, i) => ScrollTrigger.create({
        trigger: p, start: 'top 60%', end: 'bottom 60%',
        onToggle: (s) => { if (s.isActive) estado(i); },
      }));
      ScrollTrigger.refresh();
      return () => { sts.forEach((s) => s.kill()); modoControl(); };
    });

    mm.add(NORMAL, () => {
      const una = (trigger) => ({ trigger, start: 'top 88%', once: true });
      gsap.from('#bsNv', { y: 70, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: una('#bsNv') });
      gsap.from('.tb', { y: 90, opacity: 0, duration: 1.15, ease: 'expo.out', scrollTrigger: una('.tb') });
      gsap.from('.rx-med', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: una('.rx-med') });
      gsap.from('.hm-ls li', { y: 60, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: una('.hm-ls') });
    });
  });
})();
