/* juego_test.js — prueba el motor del juego (js/juego.js + los eventos del Motor): racha, meta diaria, logros, paleta de color,
   retos, lecciones y persistencia. Trabaja sobre una copia: al terminar restaura el progreso que había en el navegador. */
(function () {
  'use strict';
  const out = document.getElementById('out');
  const log = s => { out.textContent += s + '\n'; };

  async function pruebaJuego() {
    const M = ET.Motor, J = ET.Juego, fallos = []; let n = 0;
    const ok = (cond, msg) => { n++; if (!cond) fallos.push(msg); };
    const copia = M.exportar();
    const dia = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return M.fechaLocal(d); };
    const q = id => ET.Banco.instanciar(id || 'n1-comp', 777);
    const res = { score: 1, ok: true, items: [] };
    try {
      /* ---------- sin monedas, vidas ni tienda ---------- */
      M.reiniciar(); J.estado();
      ['monedas', 'dar', 'gastar', 'vidas', 'perderVida', 'recargarVidas', 'comprar', 'escudos', 'ARTICULOS', 'PREMIOS'].forEach(k => ok(J[k] === undefined, 'ET.Juego ya no expone «' + k + '»'));
      ok(!J.LOGROS.some(l => l.id === 'tienda_1'), 'el logro «Primera compra» ya no existe');

      /* ---------- racha (sin escudos) ---------- */
      M.reiniciar(); J.estado();
      const resolver = (id) => M.registrarPractica(q(id), res, { pistas: 0, fallosPrevios: 0, resuelta: true, verSolucion: false, ms: 1000 });
      ok(M.rachaVigente().dias === 0 && !M.rachaVigente().hoyHecha, 'sin práctica: racha 0');
      resolver(); ok(M.rachaVigente().dias === 1 && M.rachaVigente().hoyHecha, 'la primera práctica enciende la racha');
      M.estado().racha = { dias: 5, ultimo: dia(-1) }; ok(M.rachaVigente().dias === 5 && M.rachaVigente().enRiesgo, 'ayer practicó: la racha sigue pero hoy está en riesgo');
      resolver(); ok(M.rachaVigente().dias === 6, 'practicar hoy sube la racha a 6');
      M.estado().racha = { dias: 5, ultimo: dia(-3) }; ok(M.rachaVigente().dias === 0, 'tres días sin practicar: la racha mostrada es 0 (no la cifra vieja)');
      resolver(); ok(M.rachaVigente().dias === 1, 'al volver tras perderla, la racha empieza en 1');
      M.estado().racha = { dias: 5, ultimo: dia(-2) }; J.estado().escudos = 3; ok(M.rachaVigente().dias === 0, 'un día perdido rompe la racha aunque un progreso viejo tenga escudos');
      ok(J.estado().mejorRacha >= 6, 'se recuerda la mejor racha (' + J.estado().mejorRacha + ')');
      ok(M.fechaLocal(new Date(2026, 10, 2, 23, 30)) === '2026-11-02', 'la fecha es LOCAL: las 11:30 p. m. siguen siendo el mismo día');

      /* ---------- práctica y logros ---------- */
      M.reiniciar(); J.estado(); M.reiniciar();
      const r1 = resolver(); ok(r1.xp > 0, 'resolver da XP');
      ok(J.xpHoy() === r1.xp, 'la meta diaria cuenta el XP de hoy');
      ok(J.estado().logros.primer_acierto > 0, 'se desbloqueó «Primer acierto»');
      ok(J.estado().monedas === undefined, 'resolver no crea monedas');
      ok(J.tomarNuevos().length === 1 && J.tomarNuevos().length === 0, 'los logros nuevos se entregan una sola vez a la interfaz');

      /* ---------- logros: progreso ---------- */
      const est = J.logrosEstado(); ok(est.length === J.LOGROS.length && est.every(x => x.meta > 0 && x.valor >= 0 && x.valor <= x.meta), 'cada logro tiene meta y progreso coherentes');
      ok(new Set(J.LOGROS.map(l => l.id)).size === J.LOGROS.length, 'los ids de los logros son únicos');
      ok(est.find(x => x.def.id === 'racha_3').ok === false, '«Tres días seguidos» no se cumple con 1 día');
      M.estado().stats.resp = 60; J.revisarLogros(); ok(!!J.estado().logros.resp_50, '«50 ejercicios» se desbloquea al llegar a 50');

      /* ---------- paleta de color (libre) ---------- */
      M.reiniciar(); J.estado();
      ok(J.paletaActiva() === 'indigo', 'la paleta inicial es la clásica');
      J.PALETAS.forEach(pa => ok(J.activarPaleta(pa.id) === true && J.paletaActiva() === pa.id && document.documentElement.dataset.paleta === pa.id, 'la paleta «' + pa.nombre + '» se puede elegir sin pagar'));
      ok(J.activarPaleta('inexistente') === false && J.paletaActiva() === J.PALETAS[J.PALETAS.length - 1].id, 'una paleta desconocida se rechaza');
      J.activarPaleta('indigo');

      /* ---------- lecciones y retos ---------- */
      M.reiniciar(); J.estado();
      J.cerrarLeccion({ total: 10, ok1: 10 }); ok(J.estado().lecciones.perfectas === 1 && J.estado().lecciones.n === 1, 'lección perfecta: se cuenta como perfecta');
      J.cerrarLeccion({ total: 10, ok1: 8 }); ok(J.estado().lecciones.perfectas === 1 && J.estado().lecciones.n === 2, 'lección con errores: cuenta, pero no como perfecta');
      ok(J.retoDisponible(1) === false, 'el reto está bloqueado sin completar la etapa A');
      M.setConfig('desbloqueoLibre', true); ok(J.retoDisponible(1) === true && J.retoDisponible(99) === false, 'con el desbloqueo libre el reto se abre; un nivel inexistente no');
      M.setConfig('desbloqueoLibre', false);
      let xp0 = M.estado().xp; let cr = J.cerrarReto({ nivel: 3, ok1: 8, total: 10 });
      ok(cr.ok && cr.primera && cr.xp === J.RETO.xpBonus && M.estado().xp === xp0 + J.RETO.xpBonus && cr.monedas === undefined, 'primer reto superado: bonus de XP (sin monedas)');
      xp0 = M.estado().xp; cr = J.cerrarReto({ nivel: 3, ok1: 9, total: 10 }); ok(cr.ok && !cr.primera && cr.xp === 0 && M.estado().xp === xp0, 'repetir un reto ya superado no da bonus');
      cr = J.cerrarReto({ nivel: 4, ok1: 6, total: 10 }); ok(!cr.ok && !J.retoSuperado(4), 'con menos aciertos de los necesarios no se supera');
      cr = J.cerrarReto({ nivel: 5, ok1: J.RETO.aciertosMin, total: 10 }); ok(cr.ok && J.retoSuperado(5), 'con exactamente ' + J.RETO.aciertosMin + ' aciertos se supera (ya no hay vidas que lo impidan)');
      ok(J.retoSuperado(3), 'el reto superado queda registrado');

      /* ---------- examen ---------- */
      M.reiniciar(); J.estado(); const entry = { id: 'x', t: Date.now(), cfg: {}, puntaje: 80, nota5: 4, resp: [], n: 1, items: [], aciertos: 1, scores: [1], oks: [true] };
      M.registrarExamen(entry, [q()], [res]);
      ok(!!J.estado().logros.examen_1 && !!J.estado().logros.examen_4, 'los logros de examen se desbloquean');

      /* ---------- semana ---------- */
      M.reiniciar(); J.estado(); resolver();
      const sem = J.semana(); ok(sem.length === 7 && sem[6].hoy && sem[6].activo && sem.filter(x => x.hoy).length === 1, 'la semana tiene 7 días, el último es hoy y hoy aparece activo tras practicar');

      /* ---------- persistencia ---------- */
      M.reiniciar(); J.estado(); J.activarPaleta('brasa'); J.estado().metaDiaria = 50;
      const txt = M.exportar(); M.reiniciar(); M.importar(txt);
      ok(J.paletaActiva() === 'brasa' && J.metaDiaria() === 50, 'exportar e importar conserva la paleta y la meta');
      const viejo = JSON.parse(M.exportar()); delete viejo.juego; M.reiniciar(); M.importar(JSON.stringify(viejo));
      ok(J.metaDiaria() === 30 && J.paletaActiva() === 'indigo', 'un progreso guardado antes de existir el juego se completa con valores por defecto');
      const conTienda = JSON.parse(M.exportar()); Object.assign(conTienda.juego, { monedas: 120, movs: [{ n: 5 }], vidas: { n: 2, t: 0 }, escudos: 2, escudosUsados: [], paletas: ['indigo', 'uva'], compras: 3, paleta: 'uva' }); conTienda.juego.logros.tienda_1 = 1;
      M.reiniciar(); M.importar(JSON.stringify(conTienda)); const jv = J.estado();
      ok(['monedas', 'movs', 'vidas', 'escudos', 'escudosUsados', 'paletas', 'compras'].every(k => jv[k] === undefined) && !jv.logros.tienda_1 && J.paletaActiva() === 'uva', 'un progreso con monedas, vidas y tienda se carga: se limpian esos datos y se conserva el color');
    } catch (e) { fallos.push('excepción: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
    finally { M.importar(copia); J.iniciar(); }
    return { comprobaciones: n, fallos };
  }
  window.pruebaJuego = pruebaJuego;
  const btn = document.getElementById('btn-juego');
  if (btn) btn.onclick = async () => {
    out.textContent = 'Probando el motor del juego…\n';
    const r = await pruebaJuego();
    log('Comprobaciones: ' + r.comprobaciones + ' | fallos: ' + r.fallos.length);
    r.fallos.forEach(f => log(' ✗ ' + f));
  };
})();
