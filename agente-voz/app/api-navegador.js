// AGENTE DE VOZ · La API dentro del navegador (versión sin servidor, para Pages o doble clic).
// Es EL MISMO manejador de nucleo/api.js, con las conversaciones guardadas en este navegador (localStorage).
// Solo modo guion: el modo IA necesita un servidor que guarde la clave. Ningún dato sale de tu equipo.
(function () {
  var LLAVE = 'agente-voz:v1';
  var persistencia = {
    leer: function () { try { return JSON.parse(window.localStorage.getItem(LLAVE) || 'null'); } catch (e) { return null; } },
    escribir: function (datos) { try { window.localStorage.setItem(LLAVE, JSON.stringify(datos)); } catch (e) { /* sin almacenamiento: queda en memoria */ } },
  };
  var almacen = window.AlmacenMemoriaVoz.crearAlmacenMemoria(persistencia);
  var api = window.ApiVoz.crearApi({
    almacen: almacen,
    config: {
      servidor: 'navegador',
      limitePorMinuto: 300,
      ia: { habilitada: false, motivo: 'La versión sin servidor solo tiene el modo guion: el modo IA necesita el servidor del demo.', modelo: null },
    },
  });
  window.ApiNavegador = {
    pedir: function (metodo, ruta, cuerpo, cabeceras) {
      var url = new URL(ruta, 'http://navegador.local');
      return api.manejar({ metodo: metodo, ruta: url.pathname, consulta: url.searchParams, cuerpo: cuerpo, cabeceras: cabeceras || {}, ip: 'navegador' });
    },
    borrarTodo: function () { return almacen.borrarTodo(); },
  };
})();
