/* =========================================================================
   Nicolás Debé · servicios · el hub: «la mesa»
   En compu los papeles caen sobre la mesa y se mueven apenas con el mouse,
   como si la cámara estuviera arriba. En celular la mano está cerrada y se
   abre en abanico: deslizás para pasar y tocás para entrar. Más abajo, el
   sobre del diagnóstico se abre cuando llegás.
   Se cuelga de window.Areas (areas.js). Sin JS, todo es un link común.
   ========================================================================= */
(() => {
  'use strict';

  const A = window.Areas;
  if (!A) return;
  const { $, $$, quieto, punteroFino, hayGsap } = A;
  const d = document.documentElement;

  const mesa = $('#top');
  const esc = $('#mesa');
  const mano = $('#mano');
  const celu = window.matchMedia('(max-width: 860px)');

  /* ------------------------------------------------------------------ *
   * El ticket de la mesa sigue al pedido (también entre pestañas)
   * ------------------------------------------------------------------ */
  const tk = $('#mesaTk');
  const tkN = $('#mesaTkN');
  const tkU = $('#mesaTkU');
  function pintarTicket(n) {
    if (!tk) return;
    tkN.textContent = n;
    tkU.textContent = n === 1 ? 'cosa' : 'cosas';
    tk.setAttribute('aria-label', n
      ? `Tu pedido: ${n === 1 ? 'una cosa marcada' : `${n} cosas marcadas`}. Ir al pedido.`
      : 'Tu pedido a medida: todavía no marcaste nada. Ir a armarlo.');
  }
  pintarTicket(A.pedido ? A.pedido.cuantos() : 0);
  document.addEventListener('pedido:cambio', (e) => pintarTicket(e.detail.n));

  /* ------------------------------------------------------------------ *
   * Abanico (celular). Las cartas siguen en fila con scroll y snap
   * nativos; lo que cambia es cómo se dibujan: cada una se corre hacia
   * el centro y gira según cuánto le falta para llegar.
   * ------------------------------------------------------------------ */
  // la ranura queda quieta (es la que encaja con el snap); lo que se mueve es la carta
  const cartas = mano ? $$('.ranura', mano) : [];
  const pasos = $$('#manoPasos i');
  let abre = quieto || !hayGsap ? 1 : 0; // 0: mano cerrada · 1: abanico abierto
  let cuadro = 0;

  const centroDe = (c) => c.offsetLeft + c.offsetWidth / 2;
  const paso = () => (cartas.length > 1 ? cartas[1].offsetLeft - cartas[0].offsetLeft : 1);
  const distancia = (c) => (centroDe(c) - (mano.scrollLeft + mano.clientWidth / 2)) / paso();

  function pintarAbanico() {
    cuadro = 0;
    if (!mano) return;
    if (!celu.matches) {
      cartas.forEach((c) => { c.firstElementChild.style.transform = ''; c.firstElementChild.style.zIndex = ''; });
      return;
    }
    const s = paso();
    let activa = 0;
    let menor = Infinity;
    cartas.forEach((c, i) => {
      const p = distancia(c);
      const a = Math.abs(p);
      if (a < menor) { menor = a; activa = i; }
      if (quieto) return;
      const pc = Math.max(-3, Math.min(3, p));
      const tx = -p * s * (1 - 0.43 * abre);
      const ty = Math.min(a, 3) ** 2 * 7 * abre;
      const giro = pc * 8 * abre;
      const pp = c.firstElementChild;
      pp.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${giro.toFixed(2)}deg)`;
      pp.style.zIndex = String(50 - Math.round(a * 10));
    });
    pasos.forEach((el, i) => el.classList.toggle('on', i === activa));
  }
  const pedirAbanico = () => { if (!cuadro) cuadro = requestAnimationFrame(pintarAbanico); };

  function centrar(c) {
    mano.scrollTo({ left: centroDe(c) - mano.clientWidth / 2, behavior: quieto ? 'auto' : 'smooth' });
  }

  if (mano) {
    mano.addEventListener('scroll', pedirAbanico, { passive: true });
    window.addEventListener('resize', pedirAbanico);
    celu.addEventListener('change', pedirAbanico);
    // con teclado, la carta enfocada pasa al frente
    mano.addEventListener('focusin', (e) => {
      const c = e.target.closest('.ranura');
      if (c && celu.matches) centrar(c);
    });
    pintarAbanico();
  }

  /* ------------------------------------------------------------------ *
   * Toques y clics sobre los papeles
   * - en celular, una carta que no está al frente primero pasa al frente
   * - las áreas que todavía no tienen página llevan al pedido, con su
   *   grupo abierto y el foco en él
   * Va en captura para adelantarse al scroll suave de areas.js.
   * ------------------------------------------------------------------ */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const carta = mano && celu.matches && e.target.closest('#mano .ranura');
    if (carta && Math.abs(distancia(carta)) > 0.5) {
      e.preventDefault();
      e.stopPropagation();
      centrar(carta);
      return;
    }
    const a = e.target.closest('[data-abrir]');
    if (!a || !A.pedido || !A.pedido.abrir) return;
    const g = A.pedido.abrir(a.dataset.abrir);
    if (!g) return; // sin el armador, queda el salto común a #pedido
    e.preventDefault();
    e.stopPropagation();
    if (A.lenis) A.lenis.scrollTo(g, { offset: -110, duration: 1.4 });
    else g.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' });
    const h = $('.ped-g-h', g);
    if (h) setTimeout(() => h.focus({ preventScroll: true }), quieto || !A.lenis ? 50 : 1000);
  }, true);

  /* ------------------------------------------------------------------ *
   * Separadores: mientras se ve la mesa sobran (están todas las áreas)
   * ------------------------------------------------------------------ */
  const sep = $('.sep');
  if (sep && mesa) {
    sep.classList.add('is-fuera');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => sep.classList.toggle('is-fuera', en.intersectionRatio > 0.35),
        { threshold: [0, 0.2, 0.35, 0.5, 1] }).observe(mesa);
    }
  }

  /* ------------------------------------------------------------------ *
   * El teléfono está prendido: el reel corre sólo mientras se ve
   * ------------------------------------------------------------------ */
  const video = $('.tel-v');
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (video && !quieto && !ahorro && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        video.pause();
      }
    }, { threshold: 0.25 }).observe(video);
  }

  /* ------------------------------------------------------------------ *
   * Paralaje: la cámara está arriba de la mesa. Lo más alto (la birome,
   * el teléfono) se mueve más que lo que está apoyado plano.
   * ------------------------------------------------------------------ */
  let paralajeListo = false;
  function paralaje() {
    if (paralajeListo || !hayGsap || quieto || !punteroFino || !esc || !mesa) return;
    paralajeListo = true;
    const capas = $$('[data-hondo]', esc).map((el) => ({
      k: +el.dataset.hondo || 0,
      x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
    }));
    const tel = $('.tel', esc);
    const telX = tel && gsap.quickTo(tel, 'x', { duration: 1.1, ease: 'power3' });
    const telY = tel && gsap.quickTo(tel, 'y', { duration: 1.1, ease: 'power3' });
    mesa.addEventListener('pointermove', (e) => {
      if (celu.matches || e.pointerType !== 'mouse') return;
      const r = esc.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      capas.forEach((c) => { c.x(-nx * c.k * 1.5); c.y(-ny * c.k); });
      if (tel) { telX(-nx * 7); telY(-ny * 5); }
    });
    mesa.addEventListener('pointerleave', () => {
      capas.forEach((c) => { c.x(0); c.y(0); });
      if (tel) { telX(0); telY(0); }
    });
  }

  /* ------------------------------------------------------------------ *
   * Entrada: en compu los papeles caen uno por uno; en celular la mano
   * llega cerrada y se abre. Si se llegó desde un área con la transición,
   * la mesa ya está armada.
   * ------------------------------------------------------------------ */
  let entrada = null;
  function abrirYa() {
    if (entrada) entrada.progress(1);
    abre = 1;
    pintarAbanico();
    paralaje();
  }
  window.addEventListener('pagereveal', (e) => { if (e.viewTransition) abrirYa(); });

  A.alArrancar(() => {
    if (!hayGsap || quieto || d.classList.contains('vt-llegada')) { abrirYa(); return; }
    if (celu.matches) {
      const o = { v: 0 };
      entrada = gsap.timeline({ onComplete: paralaje })
        .from('.pp--titulo', { y: 26, opacity: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform,opacity' })
        .from(mano, { y: 46, opacity: 0, duration: 0.7, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.08)
        .to(o, { v: 1, duration: 1.15, ease: 'expo.out', onUpdate: () => { abre = o.v; pintarAbanico(); } }, 0.32)
        .from('.mano-pie', { opacity: 0, y: 10, duration: 0.6, ease: 'power2.out', clearProps: 'transform,opacity' }, 0.7);
      return;
    }
    abre = 1;
    const papeles = $$('.pp, .lapiz', esc);
    entrada = gsap.timeline({ onComplete: paralaje })
      .from(papeles, {
        opacity: 0, y: -42, scale: 1.1,
        rotation: (i) => (i % 2 ? 4.5 : -4.5),
        duration: 0.95, ease: 'expo.out', stagger: 0.07,
        clearProps: 'opacity,transform',
      });
  });

  /* ------------------------------------------------------------------ *
   * El sobre de abajo: llega cerrado, se abre la solapa y sale la carta
   * ------------------------------------------------------------------ */
  A.escena(() => {
    const caja = $('#cartaSobre');
    if (!caja || quieto) return;
    const solapa = $('.cs-solapa', caja);
    const hoja = $('.cs-hoja', caja);
    const frente = $('.cs-frente', caja);
    if (!solapa || !hoja || !frente) return;
    const bajar = frente.getBoundingClientRect().top - hoja.getBoundingClientRect().top + 14;
    gsap.set(solapa, { transformPerspective: 900, rotationX: 180, zIndex: 4 });
    gsap.set(hoja, { y: bajar });
    gsap.timeline({ scrollTrigger: { trigger: caja, start: 'top 72%', once: true } })
      .to(solapa, { rotationX: 0, duration: 0.6, ease: 'power2.inOut' })
      .set(solapa, { zIndex: 1 }, 0.3)
      .to(hoja, { y: 0, duration: 1.05, ease: 'expo.out' }, 0.44);
  });
})();
