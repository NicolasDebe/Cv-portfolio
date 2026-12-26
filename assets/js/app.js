/* =========================================================================
   Nicolás Debé · interacciones
   Reglas que me puse: el imán sólo en el CTA principal, nada persigue al
   cursor, todo se apaga con prefers-reduced-motion y nada es necesario
   para leer la página.
   ========================================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');

  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------ *
   * Aparición al entrar en pantalla
   * ------------------------------------------------------------------ */
  const revelar = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revelar.unobserve(e.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('[data-rev]').forEach((el) => revelar.observe(el));

  /* ------------------------------------------------------------------ *
   * Barra de arriba: se compacta al bajar y se esconde para no convivir
   * con la barra de acción de abajo en celular.
   * ------------------------------------------------------------------ */
  const nav = document.getElementById('nav');
  const barra = document.getElementById('mbar');
  let ultimoY = window.scrollY;

  function alScrollear() {
    const y = window.scrollY;
    if (nav) {
      nav.classList.toggle('is-stuck', y > 40);
      // sólo cambia cuando hubo movimiento real: un evento sin desplazamiento no lo trae de vuelta
      if (y !== ultimoY) nav.classList.toggle('is-hidden', y > ultimoY && y > 260);
    }
    if (barra) barra.classList.toggle('on', y > window.innerHeight * 0.6);
    ultimoY = y;
  }
  window.addEventListener('scroll', alScrollear, { passive: true });
  alScrollear();

  /* ------------------------------------------------------------------ *
   * Instagram en vivo. El incrustado oficial reemplaza la ficha fija por el
   * perfil real (seguidores y últimas publicaciones al momento). El script
   * de Instagram se pide recién cuando la sección se acerca a la pantalla.
   * ------------------------------------------------------------------ */
  const perfilVivo = document.getElementById('igLive');
  if (perfilVivo) {
    const pedirIncrustado = () => {
      if (document.getElementById('ig-embed-js')) return;
      const s = document.createElement('script');
      s.id = 'ig-embed-js';
      s.async = true;
      s.src = 'https://www.instagram.com/embed.js';
      document.body.appendChild(s);
    };
    if ('IntersectionObserver' in window) {
      const cerca = new IntersectionObserver((entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        cerca.disconnect();
        pedirIncrustado();
      }, { rootMargin: '900px 0px' });
      cerca.observe(perfilVivo);
    } else {
      pedirIncrustado();
    }
  }

  /* ------------------------------------------------------------------ *
   * Hero: capas que se corren con el mouse. Amplitud chica, interpolada,
   * para que se sienta y no maree.
   * ------------------------------------------------------------------ */
  const collage = document.getElementById('collage');

  if (collage && punteroFino && !quieto) {
    const capas = [...collage.querySelectorAll('.collage-layer')];
    let objetivoX = 0, objetivoY = 0, x = 0, y = 0, animando = false;

    function cuadro() {
      x = lerp(x, objetivoX, 0.08);
      y = lerp(y, objetivoY, 0.08);

      capas.forEach((capa) => {
        const d = Number(capa.dataset.depth || 10) / 1000;
        capa.style.transform = `translate3d(${x * d * 100}px, ${y * d * 100}px, 0)`;
      });

      if (Math.abs(x - objetivoX) > 0.001 || Math.abs(y - objetivoY) > 0.001) {
        requestAnimationFrame(cuadro);
      } else {
        animando = false;
      }
    }

    document.querySelector('.hero').addEventListener('pointermove', (ev) => {
      objetivoX = (ev.clientX / window.innerWidth - 0.5) * 2;
      objetivoY = (ev.clientY / window.innerHeight - 0.5) * 2;
      if (!animando) { animando = true; requestAnimationFrame(cuadro); }
    });
  }

  /* ------------------------------------------------------------------ *
   * Imán, sólo en el CTA principal. Tope de 14 px y nunca se escapa
   * del cursor: se mueve hacia él, no en contra.
   * ------------------------------------------------------------------ */
  const cta = document.getElementById('ctaMain');
  if (cta && punteroFino && !quieto) {
    const TOPE = 14;
    let ix = 0, iy = 0, dx = 0, dy = 0, vivo = false;

    function imanCuadro() {
      ix = lerp(ix, dx, 0.14);
      iy = lerp(iy, dy, 0.14);
      cta.style.transform = `translate3d(${ix}px, ${iy}px, 0)`;
      if (Math.abs(ix - dx) > 0.05 || Math.abs(iy - dy) > 0.05) requestAnimationFrame(imanCuadro);
      else vivo = false;
    }
    function arrancar() { if (!vivo) { vivo = true; requestAnimationFrame(imanCuadro); } }

    cta.addEventListener('pointermove', (ev) => {
      const r = cta.getBoundingClientRect();
      dx = Math.max(-TOPE, Math.min(TOPE, (ev.clientX - (r.left + r.width / 2)) * 0.3));
      dy = Math.max(-TOPE, Math.min(TOPE, (ev.clientY - (r.top + r.height / 2)) * 0.3));
      arrancar();
    });
    cta.addEventListener('pointerleave', () => { dx = 0; dy = 0; arrancar(); });
  }

  /* ------------------------------------------------------------------ *
   * Video: reproducir con seguridad aunque esté con preload="none"
   * ------------------------------------------------------------------ */
  function reproducir(v) {
    if (!v) return;
    if (v.preload === 'none') v.preload = 'auto';
    const intentar = () => v.play().catch(() => {});
    if (v.readyState >= 2) intentar();
    else v.addEventListener('canplay', intentar, { once: true });
    intentar();
  }
  function frenar(v) { if (v) { v.pause(); } }

  /* ------------------------------------------------------------------ *
   * Historias. En celular se deslizan: la que queda centrada se enciende
   * y los puntos marcan dónde estás. En compu están todas a la vista: el
   * video arranca al pasar el mouse o llegar con el teclado.
   * ------------------------------------------------------------------ */
  const enFila = window.matchMedia('(min-width: 1024px)');
  document.querySelectorAll('[data-rail]').forEach((riel) => {
    const pista = riel.querySelector('[data-rail-track]');
    const puntos = riel.querySelector('[data-rail-dots]');
    const historias = [...pista.querySelectorAll('.story')];
    if (!historias.length) return;

    if (puntos) {
      historias.forEach(() => puntos.appendChild(document.createElement('b')));
    }
    const bolitas = puntos ? [...puntos.children] : [];

    function encender(i) {
      historias.forEach((h, n) => {
        const on = n === i;
        h.classList.toggle('live', on);

        if (on && h.dataset.video) {
          let v = h.querySelector('video');
          if (!v) {
            v = document.createElement('video');
            v.src = h.dataset.video;
            v.muted = true; v.loop = true; v.playsInline = true;
            v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
            h.insertBefore(v, h.firstChild.nextSibling);
          }
          if (!quieto) reproducir(v);
        } else {
          frenar(h.querySelector('video'));
        }
      });
      bolitas.forEach((b, n) => b.classList.toggle('on', n === i));
    }

    historias.forEach((h, n) => {
      const prender = () => { if (enFila.matches) encender(n); };
      const apagar = () => { if (enFila.matches) encender(-1); };
      h.addEventListener('pointerenter', prender);
      h.addEventListener('focus', prender);
      h.addEventListener('pointerleave', apagar);
      h.addEventListener('blur', apagar);
    });

    const observador = new IntersectionObserver((entradas) => {
      if (enFila.matches) return;
      entradas.forEach((e) => {
        if (e.isIntersecting && e.intersectionRatio > 0.6) {
          encender(historias.indexOf(e.target));
        }
      });
    }, { root: pista, threshold: [0.6, 0.9] });

    historias.forEach((h) => observador.observe(h));
    if (!enFila.matches) encender(0);
  });

  /* ------------------------------------------------------------------ *
   * Listas plegadas en el celular (el CSS sólo las pliega hasta 860px).
   * Sin JS no hay botón y se ve todo. Al cerrar, el botón queda donde
   * estaba el dedo en vez de perderse hacia arriba.
   * ------------------------------------------------------------------ */
  document.querySelectorAll('.mas').forEach((boton) => {
    const lista = document.getElementById(boton.getAttribute('aria-controls'));
    if (!lista) return;
    lista.classList.add('plegado');
    boton.hidden = false;
    boton.addEventListener('click', () => {
      const antes = boton.getBoundingClientRect().top;
      const cerrado = lista.classList.toggle('plegado');
      boton.setAttribute('aria-expanded', String(!cerrado));
      boton.firstElementChild.textContent = cerrado ? boton.dataset.abrir : boton.dataset.cerrar;
      if (cerrado) scrollBy({ top: boton.getBoundingClientRect().top - antes, behavior: 'instant' });
    });
  });

  /* ------------------------------------------------------------------ *
   * Entrar con ancla (index.html#medios): las tipografías llegan después
   * del salto y corren todo. Cuando está todo cargado, cae en su lugar,
   * salvo que la persona ya se haya movido o esté volviendo atrás.
   * ------------------------------------------------------------------ */
  const destino = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  const [entrada] = performance.getEntriesByType('navigation');
  if (destino && (!entrada || entrada.type !== 'back_forward')) {
    let seMovio = false;
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) =>
      addEventListener(ev, () => { seMovio = true; }, { once: true, passive: true }));
    const cargada = new Promise((ok) => {
      if (document.readyState === 'complete') ok();
      else addEventListener('load', ok, { once: true });
    });
    // sin desplazamiento suave mientras se acomoda: competiría con la corrección
    root.style.scrollBehavior = 'auto';
    const caer = () => {
      if (!seMovio && Math.abs(destino.getBoundingClientRect().top) > 2) destino.scrollIntoView({ block: 'start' });
    };
    cargada.then(() => document.fonts.ready).then(() => {
      caer();
      setTimeout(caer, 150);
      setTimeout(() => { caer(); root.style.scrollBehavior = ''; }, 600);
    });
  }

  /* ------------------------------------------------------------------ *
   * Al volver a la pestaña el navegador deja los videos pausados
   * ------------------------------------------------------------------ */
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || quieto) return;
    document.querySelectorAll('.story.live video').forEach(reproducir);
  });
})();
