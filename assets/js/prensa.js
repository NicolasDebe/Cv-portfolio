/* =========================================================================
   Nicolás Debé · servicios · Prensa y redacción
   Escenas propias: la tapa con el lápiz rojo que corrige la gacetilla, el
   viaje de una gacetilla (escenario fijo en escritorio, en línea en
   celular), la portada de servicios con la firma que cambia y las pruebas.
   La base (barra, cursor, scroll suave, intro, títulos, pedido, preguntas y
   cierre) está en areas.js, que carga antes.
   ========================================================================= */
(() => {
  'use strict';

  const A = window.Areas;
  if (!A) return;
  const { $, $$, quieto, hayGsap } = A;

  /* ---------- la fecha del día en el folio de la tapa ---------- */
  const fecha = $('#tapaFecha');
  if (fecha) {
    try {
      fecha.textContent = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        .format(new Date()).replace(',', '');
    } catch (e) {}
  }

  /* ---------- la columna: escribo yo, firmás vos ---------- */
  const col = $('#col');
  const firmaBtn = $('#firmaBtn');
  if (col && firmaBtn) {
    const yo = $('.col-yo', col);
    const ella = $('.col-ella', col);
    const pintar = (on) => {
      firmaBtn.setAttribute('aria-pressed', String(on));
      col.classList.toggle('is-firmada', on);
      yo.setAttribute('aria-hidden', String(on));
      ella.setAttribute('aria-hidden', String(!on));
    };
    pintar(false);
    firmaBtn.addEventListener('click', () => pintar(firmaBtn.getAttribute('aria-pressed') !== 'true'));
  }

  /* ---------- la gacetilla: marcas finales sin animación ---------- */
  const gac = $('#gac');
  const lapiz = $('#gacLapiz');
  const tachas = $$('.tacha', gac);
  const manos = $$('.mano', gac);
  const llave = $('.gac-llave', gac);
  const titulo = $('#tapaT');

  function marcasFinales() {
    tachas.forEach((el) => { el.style.animation = 'none'; el.style.backgroundSize = '100% .13em'; });
    manos.forEach((el) => { el.style.animation = 'none'; el.style.clipPath = 'none'; });
    if (llave) { llave.style.animation = 'none'; llave.style.opacity = 1; }
  }

  if (!hayGsap) {
    marcasFinales();
    if (titulo) { titulo.style.animation = 'none'; titulo.style.opacity = 1; }
    return;
  }

  titulo.style.animation = 'none';
  titulo.style.opacity = 1;

  /* ------------------------------------------------------------------ *
   * El lápiz corrige: cada marca se mide en las coordenadas propias de
   * la hoja (que está girada) y el lápiz la recorre mientras se dibuja.
   * ------------------------------------------------------------------ */
  const giro = () => (parseFloat(getComputedStyle(gac).rotate) || 0) + (gsap.getProperty(gac, 'rotation') || 0);

  function medidor() {
    const r = gac.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const w = gac.offsetWidth;
    const h = gac.offsetHeight;
    const g = giro() * Math.PI / 180;
    const c = Math.cos(g);
    const s = Math.sin(g);
    // pantalla → hoja (deshace el giro alrededor del centro)
    const aHoja = (px, py) => {
      const dx = px - cx;
      const dy = py - cy;
      return { x: w / 2 + dx * c + dy * s, y: h / 2 - dx * s + dy * c };
    };
    // una caja de pantalla → su centro y su ancho propios
    const caja = (b) => {
      const ac = Math.abs(c), as = Math.abs(s);
      const k = ac * ac - as * as || 1;
      const ancho = Math.max(4, (b.width * ac - b.height * as) / k);
      const alto = Math.max(4, (b.height * ac - b.width * as) / k);
      const m = aHoja(b.left + b.width / 2, b.top + b.height / 2);
      return { x0: m.x - ancho / 2, x1: m.x + ancho / 2, y: m.y, h: alto };
    };
    const punto = (path, l) => {
      const p = path.getPointAtLength(l);
      const q = new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM());
      return aHoja(q.x, q.y);
    };
    return { w, h, caja, punto };
  }

  function corregir() {
    const M = medidor();
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    const ir = (p, dur = 0.22) => tl.to(lapiz, { x: p.x, y: p.y, duration: dur, ease: 'power2.inOut' });

    gsap.set(lapiz, { left: 0, top: 0, x: M.w * 1.05, y: M.h * 0.2, opacity: 0 });
    tl.to(lapiz, { opacity: 1, x: M.w * 0.9, y: M.h * 0.24, duration: 0.35, ease: 'power2.out' });

    const tachar = (el) => {
      const fr = [...el.getClientRects()].map(M.caja);
      if (!fr.length) return;
      const total = fr.reduce((a, f) => a + (f.x1 - f.x0), 0);
      const T = Math.min(0.6, 0.16 + total / 1300);
      ir({ x: fr[0].x0, y: fr[0].y });
      let t = tl.duration();
      tl.fromTo(el, { backgroundSize: '0% 0.13em' }, { backgroundSize: '100% 0.13em', duration: T }, t);
      fr.forEach((f, i) => {
        const d = T * (f.x1 - f.x0) / total;
        if (i) tl.set(lapiz, { x: f.x0, y: f.y }, t);
        tl.to(lapiz, { x: f.x1, y: f.y, duration: d }, t);
        t += d;
      });
    };

    const escribir = (el) => {
      const f = M.caja(el.getBoundingClientRect());
      const largo = f.x1 - f.x0;
      const T = Math.min(0.75, 0.26 + largo / 520);
      ir({ x: f.x0, y: f.y });
      const t0 = tl.duration();
      tl.fromTo(el, { clipPath: 'inset(-40% 100% -50% -12%)' }, { clipPath: 'inset(-40% -12% -50% -12%)', duration: T }, t0);
      const n = Math.max(3, Math.round(largo / 16));
      for (let i = 1; i <= n; i++) {
        tl.to(lapiz, { x: f.x0 + largo * i / n, y: f.y + (i % 2 ? -0.24 : 0.24) * f.h, duration: T / n, ease: 'sine.inOut' }, t0 + T * (i - 1) / n);
      }
    };

    const trazar = (path) => {
      const largo = path.getTotalLength();
      const oculto = A.prepararTrazo(path);
      gsap.set(llave, { opacity: 1 });
      ir(M.punto(path, 0));
      const prox = { l: 0 };
      tl.to(prox, {
        l: largo, duration: 0.45, ease: 'power1.inOut',
        onUpdate() {
          const p = M.punto(path, prox.l);
          gsap.set(lapiz, { x: p.x, y: p.y });
          path.style.strokeDashoffset = oculto * (1 - prox.l / largo);
        },
      });
    };

    const por = (m) => $$(`[data-m="${m}"]`, gac);
    por(1).forEach(tachar);
    por(2).forEach(escribir);
    [3, 4, 5].forEach((m) => por(m).forEach(tachar));
    const p6 = $('.trazo', gac);
    if (p6) trazar(p6);
    $$('.mano[data-m="6"]', gac).forEach(escribir);
    por(7).forEach(escribir);
    por(8).forEach(escribir);

    // el lápiz queda apoyado donde lo deja el CSS y suelta el control
    ir({ x: M.w * 0.76, y: M.h * 0.94 }, 0.5);
    tl.call(() => gsap.set(lapiz, { clearProps: 'left,top,x,y,opacity,transform' }));
    return tl;
  }

  function entrada() {
    if (quieto) { marcasFinales(); return; }
    tachas.forEach((el) => { el.style.animation = 'none'; });
    manos.forEach((el) => { el.style.animation = 'none'; });
    if (llave) { llave.style.animation = 'none'; }
    gsap.set(lapiz, { opacity: 0 });

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    const sp = A.partir($$('.ln', titulo), 'chars');
    if (sp) tl.from(sp.chars, { yPercent: 70, opacity: 0, rotation: 5, stagger: 0.018, duration: 0.8 }, 0);
    tl.from('.tapa-folio', { opacity: 0, y: -12, duration: 0.6 }, 0)
      .from('#tapaVol', { opacity: 0, y: 14, duration: 0.6 }, 0.05)
      .from('#tapaBaj, #tapaCta, #tapaFirma', { opacity: 0, y: 20, stagger: 0.07, duration: 0.7 }, 0.22)
      .from('#tapaFoto', { opacity: 0, y: 70, duration: 1.1 }, 0.08)
      .from(gac, { opacity: 0, y: 130, rotation: 9, duration: 1, ease: 'back.out(1.25)' }, 0.32)
      .add(() => A.conFuentes(corregir), '-=0.2');
  }

  A.alArrancar(entrada);

  /* =================================================================== *
   *        ESCENAS CON SCROLL (se crean antes que las comunes)
   * =================================================================== */
  A.escena(() => {
    const mm = gsap.matchMedia();
    const NORMAL = '(prefers-reduced-motion: no-preference)';
    const rc = $('#rc');
    const escena = $('#rcEscena');
    const lista = $('#rcPasos');
    const pasos = $$('.rc-paso', lista);
    const figs = pasos.map((p) => $('.rc-fig', p));

    /* ---------- cada figura se arma sola ---------- */
    function construir(f, i) {
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
      if (i === 0) {
        tl.from($('.f1-hoja', f), { y: 40, rotation: -6, opacity: 0, duration: 0.8 })
          .from($$('.f1-h, .f1-fila, .f1-pie', f), { opacity: 0, x: -14, stagger: 0.09, duration: 0.6 }, 0.25)
          .from($$('.f1-et', f), { opacity: 0, scale: 0.4, stagger: 0.1, duration: 0.6, ease: 'back.out(2)' }, 0.5)
          .from($$('.f1-lead u', f), { backgroundSize: '0% 1.5px', stagger: 0.18, duration: 0.45, ease: 'power2.inOut' }, 0.8);
      } else if (i === 1) {
        const origen = $('.f2-origen', f);
        const sobres = $$('.f2-sobre', f);
        const desde = (el, eje) => {
          const a = origen.getBoundingClientRect();
          const b = el.getBoundingClientRect();
          return eje === 'x' ? (a.left + a.width / 2) - (b.left + b.width / 2) : (a.top + a.height / 2) - (b.top + b.height / 2);
        };
        tl.from($$('.f2-hoja', f), { y: 30, opacity: 0, stagger: 0.08, duration: 0.6 })
          .from($$('.f2-esc', f), { opacity: 0, scale: 0.88, stagger: { each: 0.035, from: 'random' }, duration: 0.5 }, 0.15)
          .from($$('.f2-esc.is-no b', f), { backgroundSize: '0% 2px', stagger: 0.07, duration: 0.35, ease: 'power2.inOut' }, 0.7)
          .fromTo($$('.f2-esc.is-si', f), { '--c': 0 }, { '--c': 1, stagger: 0.07, duration: 0.4, ease: 'power2.out' }, 0.8)
          .from(sobres, {
            x: (k, el) => desde(el, 'x'), y: (k, el) => desde(el, 'y'), scale: 0.4, opacity: 0, rotation: -25,
            stagger: 0.09, duration: 0.75, ease: 'power3.inOut',
          }, 1.15)
          .from($('.f2-cuenta', f), { opacity: 0, x: -16, duration: 0.5 }, 1.7);
      } else if (i === 2) {
        tl.from($$('.f3-web, .f3-papel, .f3-radio', f), { y: 70, opacity: 0, rotation: (k) => [-9, 8, -5][k], stagger: 0.16, duration: 0.8 })
          .from($$('.f3-onda i', f), { scaleY: 0.15, stagger: { each: 0.03, from: 'center' }, duration: 0.5, ease: 'back.out(2)' }, 0.6)
          .from($$('.f3-et', f), { opacity: 0, scale: 0.5, stagger: 0.12, duration: 0.5, ease: 'back.out(2)' }, 0.75);
      } else {
        tl.from($('.f4-cuaderno', f), { opacity: 0, y: 30, duration: 0.6 })
          .from($('.f4-tijera', f), { x: 60, rotation: 80, opacity: 0, duration: 0.7, ease: 'power3.out' }, 0.15)
          .from($$('.f4-rec', f), { opacity: 0, y: -26, scale: 1.08, stagger: 0.18, duration: 0.55, ease: 'power3.out' }, 0.45)
          .from($('.f4-planilla', f), { opacity: 0, x: 40, duration: 0.6 }, 0.55)
          .from($$('.f4-fila', f), { opacity: 0, x: -12, stagger: 0.1, duration: 0.4 }, 0.85);
      }
      return tl;
    }

    mm.add(NORMAL, () => {
      /* ---------- el hilo rojo y el lápiz bajan con el scroll ---------- */
      const lapizRc = $('#rcLapiz');
      gsap.set(lapizRc, { top: 0, bottom: 'auto' });
      const st = () => ({ trigger: lista, start: 'top 62%', end: 'bottom 62%', scrub: 0.6, invalidateOnRefresh: true });
      gsap.fromTo('#rcHilo', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: st() });
      gsap.fromTo(lapizRc, { y: 0 }, { y: () => lista.offsetHeight, ease: 'none', scrollTrigger: st() });

      /* ---------- portada: las notas se imprimen al llegar ---------- */
      gsap.from('.por-cab, .por-sub', { opacity: 0, y: 24, stagger: 0.1, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.por-cab', start: 'top 85%', once: true } });
      $$('.nota').forEach((n) => {
        gsap.from(n.children, { opacity: 0, y: 26, stagger: 0.06, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: n, start: 'top 82%', once: true } });
      });
      gsap.from('.nota-foto img', { clipPath: 'inset(0 0 100% 0)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.nota-foto', start: 'top 82%', once: true } });
      gsap.from('.buzon-m', { opacity: 0, x: 34, stagger: 0.14, duration: 0.7, ease: 'expo.out', scrollTrigger: { trigger: '.buzon', start: 'top 82%', once: true } });

      /* ---------- pruebas: los recortes caen sobre la mesa ---------- */
      $$('.rec').forEach((r, k) => {
        gsap.from(r, { opacity: 0, y: 90, rotation: k % 2 ? -7 : 6, duration: 1.05, ease: 'expo.out', scrollTrigger: { trigger: r, start: 'top 90%', once: true } });
      });

      return () => gsap.set(lapizRc, { clearProps: 'top,bottom,y' });
    });

    /* ---------- escritorio: escenario fijo con la figura del paso ---------- */
    mm.add(`(min-width: 1000px) and ${NORMAL}`, () => {
      rc.classList.add('is-escena');
      figs.forEach((f) => escena.appendChild(f));
      const armados = figs.map(construir);
      let actual = -1;
      const activar = (i) => {
        if (i === actual) return;
        const ant = figs[actual];
        if (ant) {
          gsap.to(ant, { opacity: 0, y: -26, duration: 0.32, ease: 'power2.in', overwrite: true, onComplete: () => ant.classList.remove('is-on') });
        }
        const f = figs[i];
        f.classList.add('is-on');
        gsap.fromTo(f, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', delay: ant ? 0.12 : 0, overwrite: true });
        armados[i].restart(true);
        actual = i;
      };
      pasos.forEach((p, i) => ScrollTrigger.create({
        trigger: p, start: 'top 60%', end: 'bottom 60%',
        onToggle: (s) => { if (s.isActive) activar(i); },
      }));
      activar(0);
      ScrollTrigger.refresh();

      return () => {
        armados.forEach((t) => t.progress(1).kill());
        figs.forEach((f, i) => {
          f.classList.remove('is-on');
          gsap.set(f, { clearProps: 'opacity,transform,visibility' });
          pasos[i].appendChild(f);
        });
        rc.classList.remove('is-escena');
      };
    });

    /* ---------- celular y pantallas medianas: cada figura en su paso ---------- */
    mm.add(`(max-width: 999px) and ${NORMAL}`, () => {
      const armados = figs.map(construir);
      figs.forEach((f, i) => ScrollTrigger.create({ trigger: f, start: 'top 80%', once: true, onEnter: () => armados[i].play() }));
      return () => armados.forEach((t) => t.progress(1).kill());
    });
  });
})();
