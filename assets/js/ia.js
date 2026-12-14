/* =========================================================================
   Nicolás Debé · servicios · IA
   Escenas propias: la hoja (la IA escribe en lápiz, una persona tacha el
   humo y corrige en rojo), la carpeta con el mapa de Claude, el celular de
   Duet que avisa primero y el humo que se tacha solo.
   La base (barra, cursor, scroll suave, intro, títulos, pedido, preguntas y
   cierre) está en areas.js, que carga antes.
   ========================================================================= */
(() => {
  'use strict';

  const A = window.Areas;
  if (!A) return;
  const { $, $$, quieto, hayGsap } = A;

  /* ---------- la fecha de la etiqueta ---------- */
  const fecha = $('#hjFecha');
  if (fecha) {
    try { fecha.textContent = 'Mendoza, ' + new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'numeric' }).format(new Date()); } catch (e) {}
  }

  const refrescar = () => { if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh()); };
  const MANO_0 = 'inset(-30% 100% -45% 0%)';
  const MANO_1 = 'inset(-30% -8% -45% 0%)';
  // palabras sueltas para escribirlas a mano; el texto sigue leyéndose entero con lector de pantalla
  const palabrasDe = (el) => (el && window.SplitText ? SplitText.create(el, { type: 'words', aria: 'none' }) : null);

  /* =================================================================== *
   *     LA HOJA: se escribe con GSAP; si no, queda terminada
   * =================================================================== */
  const titulo = $('#hjT');
  const lapizT = $('#hjLapiz');
  const hoja = $('#hj');
  const consigna = $('#hjConsigna');
  const consignaT = $('#hjConsignaT');
  const ia = $('#hjIa');
  const vos = $('#hjVos');
  const ok = $('#hjOk');
  const lapizN = $('#lapizN');
  const birome = $('#birome');
  const tachas = ia ? $$('.tacha', ia) : [];
  const notas = ia ? $$('.nota-r b', ia) : [];
  const controlados = [titulo, hoja, consigna, ia, vos, ok, lapizN, birome].filter(Boolean);
  // el JS toma el control: afuera las animaciones de respaldo del CSS
  controlados.forEach((el) => { el.style.animation = 'none'; });

  function hojaFinal() {
    controlados.forEach((el) => { el.style.opacity = 1; });
  }

  // GSAP absorbe el «rotate» del CSS: cada objeto termina en el giro que le da la hoja de estilos
  const giro = (el) => { const r = el ? parseFloat(getComputedStyle(el).rotate) : 0; return Number.isFinite(r) ? r : 0; };

  function entrada() {
    if (quieto || !hoja) { hojaFinal(); return; }
    const gHoja = giro(hoja);
    const gLapiz = giro(lapizN);
    const gBirome = giro(birome);
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    gsap.set(controlados, { opacity: 1 });

    // lo impreso: el título letra por letra; «en lápiz.» se escribe a mano
    const sp = A.partir($$('.ln:not(.ln--lapiz)', titulo), 'chars');
    if (sp) tl.from(sp.chars, { yPercent: 75, opacity: 0, rotation: 4, stagger: 0.024, duration: 0.85 }, 0);
    if (lapizT) tl.fromTo(lapizT, { clipPath: MANO_0 }, { clipPath: MANO_1, duration: 0.95, ease: 'power2.inOut' }, 0.55);
    tl.from('#hjVol', { opacity: 0, y: 12, duration: 0.6 }, 0)
      .from('#hjBaj, #hjCta, #etiq', { opacity: 0, y: 22, stagger: 0.08, duration: 0.75 }, 0.35)
      .fromTo(hoja, { opacity: 0, y: 80, rotation: gHoja + 4 }, { opacity: 1, y: 0, rotation: gHoja, duration: 1.2 }, 0.1)
      .fromTo(lapizN, { opacity: 0, x: -70, y: 50, rotation: gLapiz - 6 }, { opacity: 1, x: 0, y: 0, rotation: gLapiz, duration: 1.1 }, 0.45);

    // la consigna se tipea, como un pedido escrito en el chat
    if (consignaT) {
      const txt = consignaT.textContent;
      const o = { n: 0 };
      consignaT.textContent = '';
      tl.to(o, { n: txt.length, duration: 0.8, ease: 'none', onUpdate: () => { consignaT.textContent = txt.slice(0, Math.round(o.n)); } }, 0.8);
    }

    // la IA escribe en lápiz, palabra por palabra, renglón por medio
    notas.forEach((n) => { gsap.set(n, { opacity: 0 }); });
    const spIa = palabrasDe(ia);
    const palabras = spIa ? spIa.words.filter((w) => !w.closest('.nota-r, .hj-mg')) : [];
    const T_IA = 1.6;
    const PASO = 0.045;
    tl.from('.hj-mg--ia', { opacity: 0, duration: 0.3 }, T_IA - 0.1);
    if (palabras.length) {
      tl.fromTo(palabras, { clipPath: MANO_0 }, { clipPath: MANO_1, duration: 0.2, ease: 'none', stagger: PASO }, T_IA);
      tl.to(lapizN, { x: 22, y: -10, duration: palabras.length * PASO, ease: 'sine.inOut' }, T_IA);
    }

    // llega la birome roja y tacha el humo, frase por frase
    const T_TACHA = T_IA + palabras.length * PASO + 0.3;
    tl.fromTo(birome, { opacity: 0, x: 130, y: 70, rotation: gBirome + 16 }, { opacity: 1, x: 0, y: 0, rotation: gBirome, duration: 0.95, ease: 'power3.out' }, T_TACHA - 0.75);
    tachas.forEach((t, k) => {
      const tk = T_TACHA + k * 0.42;
      tl.fromTo(t, { backgroundSize: '0% 0.42em' }, { backgroundSize: '100% 0.42em', duration: 0.34, ease: 'power2.inOut' }, tk);
      if (notas[k]) tl.fromTo(notas[k], { opacity: 0, scale: 0.55, y: 6 }, { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(2.2)' }, tk + 0.24);
    });

    // y escribe lo que hacía falta decir
    const T_VOS = T_TACHA + tachas.length * 0.42 + 0.3;
    const spVos = palabrasDe($('ins', vos));
    const PASO_VOS = 0.05;
    tl.from('.hj-mg--vos', { opacity: 0, duration: 0.3 }, T_VOS);
    if (spVos) {
      tl.fromTo(spVos.words, { clipPath: MANO_0 }, { clipPath: MANO_1, duration: 0.2, ease: 'none', stagger: PASO_VOS }, T_VOS);
      tl.to(birome, { x: -16, y: 12, duration: spVos.words.length * PASO_VOS, ease: 'sine.inOut' }, T_VOS);
    }
    const T_OK = T_VOS + (spVos ? spVos.words.length * PASO_VOS : 0.6) + 0.25;
    tl.fromTo('#hjOk span', { clipPath: MANO_0 }, { clipPath: MANO_1, duration: 0.4, ease: 'power1.inOut' }, T_OK)
      .fromTo('#hjOk path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }, T_OK + 0.32)
      .from('.hj-pie', { opacity: 0, duration: 0.5 }, T_OK + 0.4);
  }

  if (hayGsap) A.alArrancar(entrada);
  else hojaFinal();

  /* =================================================================== *
   *     EL MAPA: la carpeta con separadores (pestañas accesibles)
   * =================================================================== */
  const cp = $('#cp');
  const tabs = $$('.cp-tab');
  const pans = $$('.cp-pan');
  if (cp && tabs.length && tabs.length === pans.length) {
    let actual = 0;
    const elegir = (i, foco, animar, dir) => {
      actual = i;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        pans[k].hidden = !on;
      });
      cp.style.setProperty('--sep-act', `var(--sep-${i + 1})`);
      // en el celular las pestañas son una tira que se desliza: la elegida queda a la vista
      const tira = tabs[i].parentElement;
      if (tira.scrollWidth > tira.clientWidth + 2) {
        const izq = tabs[i].offsetLeft - (tira.clientWidth - tabs[i].offsetWidth) / 2;
        tira.scrollTo({ left: Math.max(0, izq), behavior: quieto || !animar ? 'auto' : 'smooth' });
      }
      if (foco) tabs[i].focus();
      if (animar && hayGsap && !quieto) {
        // si vino de deslizar, entra desde el costado del que viene la hoja nueva
        const desde = dir ? { opacity: 0, x: 46 * dir, y: 0 } : { opacity: 0, x: 0, y: 12 };
        gsap.fromTo($$('.cp-h, .cp-it', pans[i]), desde, { opacity: 1, x: 0, y: 0, stagger: 0.045, duration: 0.45, ease: 'power2.out', overwrite: true });
      }
      if (animar) refrescar();
    };

    /* En el celular, la hoja se desliza con el dedo: a la izquierda, la parte
       que sigue; a la derecha, la anterior. En las puntas se resiste un poco.
       El scroll vertical queda como siempre (touch-action: pan-y). */
    const hoja = $('.cp-hoja', cp);
    if (hoja && window.PointerEvent) {
      let id = null;
      let x0 = 0;
      let y0 = 0;
      let dx = 0;
      let modo = '';
      hoja.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; modo = '';
        hoja.style.transition = 'none';
      });
      hoja.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id) return;
        const mx = e.clientX - x0;
        const my = e.clientY - y0;
        if (!modo && Math.hypot(mx, my) > 9) modo = Math.abs(mx) > Math.abs(my) * 1.15 ? 'h' : 'v';
        if (modo !== 'h') return;
        dx = mx;
        const punta = (actual === 0 && dx > 0) || (actual === tabs.length - 1 && dx < 0);
        if (!quieto) hoja.style.translate = `${(dx * (punta ? 0.12 : 0.38)).toFixed(1)}px 0`;
      });
      const soltar = (e) => {
        if (e.pointerId !== id) return;
        id = null;
        hoja.style.transition = 'translate .38s cubic-bezier(.3, .7, .2, 1)';
        hoja.style.translate = '';
        if (modo === 'h' && Math.abs(dx) > 48) {
          const j = actual + (dx < 0 ? 1 : -1);
          if (j >= 0 && j < tabs.length) { elegir(j, false, true, dx < 0 ? 1 : -1); cp.classList.add('ya-deslizo'); }
        }
        modo = '';
      };
      hoja.addEventListener('pointerup', soltar);
      hoja.addEventListener('pointercancel', soltar);

      // la primera vez que se ve en el celular, la hoja se asoma hacia el costado
      const chico = window.matchMedia('(max-width: 860px)');
      if (!quieto && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => {
          if (!es[0].isIntersecting || !chico.matches) return;
          io.disconnect();
          setTimeout(() => hoja.classList.add('is-asoma'), 650);
        }, { rootMargin: '-38% 0px -38% 0px' });
        io.observe(hoja);
        hoja.addEventListener('animationend', (e) => { if (e.target === hoja) hoja.classList.remove('is-asoma'); });
      }
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => elegir(i, false, true));
      t.addEventListener('keydown', (e) => {
        const n = tabs.length;
        let j = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j === null) return;
        e.preventDefault();
        elegir(j, true, true);
      });
    });
    elegir(0, false, false);
  }

  /* =================================================================== *
   *     DUET: el borrador se aprueba (es un ejemplo: no se manda nada)
   * =================================================================== */
  const ver = $('#duVer');
  const borr = $('#duBorr');
  const okB = $('#duOk');
  const no = $('#duNo');
  const listo = $('#duListo');
  const acc = $('#duAcc');
  if (ver && borr && okB && no && listo && acc) {
    const abrir = (on) => {
      borr.hidden = !on;
      ver.setAttribute('aria-expanded', String(on));
      ver.textContent = on ? 'Ocultar borrador' : 'Ver borrador';
    };
    ver.addEventListener('click', () => {
      abrir(borr.hidden);
      if (!borr.hidden) {
        if (hayGsap && !quieto) gsap.fromTo(borr, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
        okB.focus();
      }
    });
    no.addEventListener('click', () => { abrir(false); ver.focus(); });
    okB.addEventListener('click', () => {
      abrir(false);
      acc.hidden = true;
      listo.innerHTML = 'Lo aprobaste vos. Es un ejemplo: no se mandó nada.<br /><button class="du-b" type="button">Volver a empezar</button>';
      const otra = $('button', listo);
      otra.addEventListener('click', () => {
        listo.textContent = '';
        acc.hidden = false;
        ver.focus();
      });
      otra.focus();
    });
  }

  /* =================================================================== *
   *     EL BICHITO DE CLAUDE CODE: recorre la página de punta a punta
   *     Va abajo de todo: lo que se bajó de la página es lo que caminó.
   * =================================================================== */
  if (!quieto) {
    const bicho = document.createElement('div');
    bicho.className = 'bicho';
    bicho.setAttribute('aria-hidden', 'true');
    bicho.innerHTML = `<svg viewBox="-5 -9 28 20">
      <defs>
        <filter id="biBorde" x="-15%" y="-15%" width="130%" height="130%">
          <feMorphology in="SourceAlpha" operator="dilate" radius=".55" result="grueso" />
          <feFlood flood-color="#FBF6EA" />
          <feComposite in2="grueso" operator="in" result="borde" />
          <feMerge><feMergeNode in="borde" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <ellipse class="bi-sombra" cx="9" cy="10.3" rx="7.5" ry=".8" />
      <g class="bi-giro" filter="url(#biBorde)">
        <g class="bi-patas">
          <rect class="bi-pata bi-pata--a" x="4" y="8" width="1" height="2" />
          <rect class="bi-pata bi-pata--b" x="6" y="8" width="1" height="2" />
          <rect class="bi-pata bi-pata--a" x="11" y="8" width="1" height="2" />
          <rect class="bi-pata bi-pata--b" x="13" y="8" width="1" height="2" />
        </g>
        <g class="bi-arriba">
          <path class="bi-cuerpo" d="M3 0h12v2H3zM3 2h2v2H3zM6 2h6v2H6zM13 2h2v2h-2zM1 4h16v2H1zM3 6h12v2H3z" />
          <path class="bi-ojos" d="M5 2h1v2H5zM12 2h1v2h-1z" />
          <g class="bi-prop bi-lapiz">
            <rect x="15.5" y="3.1" width=".6" height="1.1" fill="#E9A9A0" />
            <rect x="16.1" y="3.1" width="4.2" height="1.1" fill="#2C5141" />
            <path d="M20.3 3.1l1.5.55-1.5.55z" fill="#E8C9A0" />
            <path d="M21.35 3.5l.45.15-.45.15z" fill="#3C3E40" />
          </g>
          <g class="bi-prop bi-alerta">
            <path d="M11 -8.2h5.4v5.2h-2.2l-1.3 1.6-.2-1.6H11z" fill="#F4F1EA" />
            <rect x="13.25" y="-7.4" width=".9" height="2.3" fill="#D77757" />
            <rect x="13.25" y="-4.6" width=".9" height=".9" fill="#D77757" />
          </g>
          <g class="bi-prop bi-ticket">
            <path d="M16.2 .4h3.4v5.2l-.57-.4-.57.4-.57-.4-.57.4-.57-.4-.55.4z" fill="#FFFDF8" />
            <path d="M16.8 1.6h2.2M16.8 2.6h2.2M16.8 3.6h1.4" stroke="#2B2723" stroke-width=".3" />
          </g>
        </g>
      </g>
    </svg>`;
    document.body.appendChild(bicho);
    const giroG = bicho.querySelector('.bi-giro');
    let x = -(bicho.offsetWidth + 40);
    let mira = 1;
    let andando = false;
    let corriendo = false;
    let parado = 0;
    // a la derecha, en la compu, están los separadores de las áreas
    const margenDer = () => (innerWidth > 860 ? 72 : 14);
    const meta = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      return 14 + p * (innerWidth - bicho.offsetWidth - 14 - margenDer());
    };
    const paso = () => {
      const dx = meta() - x;
      if (Math.abs(dx) > 0.5) {
        x += Math.sign(dx) * Math.min(Math.abs(dx), Math.max(1.4, Math.abs(dx) * 0.08));
        parado = 0;
        if (!andando) { andando = true; bicho.classList.add('is-andando'); }
        const lado = dx > 0 ? 1 : -1;
        if (lado !== mira) {
          mira = lado;
          if (mira < 0) giroG.setAttribute('transform', 'translate(18 0) scale(-1 1)');
          else giroG.removeAttribute('transform');
        }
      } else {
        if (andando) { andando = false; bicho.classList.remove('is-andando'); }
        parado += 1;
      }
      bicho.style.translate = `${x.toFixed(1)}px 0`;
      if (parado > 20) { corriendo = false; return; }
      requestAnimationFrame(paso);
    };
    const despertar = () => {
      if (corriendo) return;
      corriendo = true;
      parado = 0;
      requestAnimationFrame(paso);
    };
    addEventListener('scroll', despertar, { passive: true });
    addEventListener('resize', despertar);
    bicho.addEventListener('click', () => {
      bicho.classList.remove('is-salto');
      void bicho.offsetWidth;
      bicho.classList.add('is-salto');
    });
    bicho.addEventListener('animationend', (e) => { if (e.animationName === 'bi-salto') bicho.classList.remove('is-salto'); });

    // lo que lleva, según la parte de la página que está a la vista
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) bicho.dataset.zona = e.target.id; }), { rootMargin: '-50% 0px -45% 0px' });
      ['top', 'servicios', 'mapa', 'duet', 'limites', 'pedido', 'preguntas', 'contacto'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) io.observe(el);
      });
    }
    // entra caminando cuando arranca la página (después de la intro, si hay)
    if (hayGsap) A.alArrancar(despertar);
    else despertar();
  }

  /* =================================================================== *
   *     ESCENAS CON SCROLL
   * =================================================================== */
  A.escena(() => {
    if (quieto) return;
    const una = (trigger, start) => ({ trigger, start, once: true });

    // los papeles de las tres formas se apoyan sobre la mesa
    if ($('.fm-grid')) gsap.from('.fm', { opacity: 0, y: 46, rotation: (i) => [-4, 3, -2][i] || 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: una('.fm-grid', 'top 80%') });

    // el flujo, paso por paso
    if ($('#fl')) gsap.from('.fl-p', { opacity: 0, y: 24, stagger: 0.12, duration: 0.6, ease: 'power3.out', scrollTrigger: una('#fl', 'top 82%') });

    // la carpeta se abre sobre la mesa
    if (cp) gsap.from('.cp-hoja, .cp-tab', { opacity: 0, y: 36, stagger: 0.06, duration: 0.8, ease: 'power3.out', scrollTrigger: una('#cp', 'top 80%') });

    // Duet avisa: las tarjetas llegan como notificaciones
    if ($('#duFig')) {
      gsap.from('.du-tel', { opacity: 0, y: 60, rotation: 3, duration: 1, ease: 'power3.out', scrollTrigger: una('#duFig', 'top 82%') });
      gsap.from('.du-c', { opacity: 0, y: -16, scale: 0.96, stagger: 0.32, duration: 0.6, ease: 'back.out(1.6)', delay: 0.45, scrollTrigger: una('#duFig', 'top 72%') });
    }

    // el humo se tacha solo y el criterio se escribe a mano
    if ($('.lm-humo')) {
      gsap.fromTo('.lm-humo del', { backgroundSize: '0% 0.45em' }, { backgroundSize: '100% 0.45em', stagger: 0.2, duration: 0.42, ease: 'power2.inOut', scrollTrigger: una('.lm-humo', 'top 85%') });
      gsap.fromTo('.lm-r', { clipPath: MANO_0 }, { clipPath: MANO_1, stagger: 0.16, duration: 0.55, ease: 'power2.inOut', scrollTrigger: una('.lm-ls', 'top 78%') });
    }
  });
})();
