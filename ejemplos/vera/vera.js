/* Vera Nutrición · sitio de ejemplo de Nicolás Debé. Nada de esto reserva ni manda datos. */
(() => {
  'use strict';

  const nav = document.getElementById('nav');
  if (nav) {
    const sombra = () => nav.classList.toggle('is-bajo', window.scrollY > 8);
    window.addEventListener('scroll', sombra, { passive: true });
    sombra();
  }

  // los botones de reserva avisan que es un ejemplo
  const aviso = document.getElementById('aviso');
  let reloj = 0;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ej]');
    if (!b) return;
    e.preventDefault();
    if (!aviso) return;
    aviso.innerHTML = '<b>Es un sitio de ejemplo.</b> Acá no se reserva nada: Vera Nutrición no existe. Lo hizo Nicolás Debé para mostrar cómo trabaja.';
    aviso.classList.add('on');
    clearTimeout(reloj);
    reloj = setTimeout(() => aviso.classList.remove('on'), 4600);
  });

  // menú de celular
  const hamb = document.querySelector('.hamb');
  const menu = document.querySelector('.menu');
  if (hamb && menu) {
    hamb.setAttribute('aria-expanded', 'false');
    hamb.addEventListener('click', () => {
      const on = document.body.classList.toggle('menu-on');
      hamb.setAttribute('aria-expanded', String(on));
      hamb.setAttribute('aria-label', on ? 'Cerrar el menú' : 'Abrir el menú');
    });
    menu.addEventListener('click', (e) => {
      if (!e.target.closest('a')) return;
      document.body.classList.remove('menu-on');
      hamb.setAttribute('aria-expanded', 'false');
    });
  }

  // el panel de web.html edita este sitio en vivo (misma página, mismo origen)
  const titulo = document.querySelector('[data-cms="titulo"]');
  const horario = document.querySelector('[data-cms="horario"]');
  const swoosh = titulo ? titulo.querySelector('.clave svg') : null;
  window.veraPanel = {
    titulo(txt) {
      if (!titulo) return;
      const limpio = String(txt).trim().replace(/\s+/g, ' ') || 'Tu título, acá';
      const corte = limpio.lastIndexOf(' ');
      const antes = corte > 0 ? limpio.slice(0, corte + 1) : '';
      const clave = corte > 0 ? limpio.slice(corte + 1) : limpio;
      titulo.textContent = antes;
      const s = document.createElement('span');
      s.className = 'clave';
      s.textContent = clave;
      if (swoosh) s.appendChild(swoosh.cloneNode(true));
      titulo.appendChild(s);
    },
    horario(txt) {
      if (horario) horario.textContent = String(txt).trim() || 'Horario a definir';
    },
  };
})();
