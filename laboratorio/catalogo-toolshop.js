/*
 * TALLER (dic.) · EL CATÁLOGO DE PASOS DE LA TOOLSHOP (practicesoftwaretesting.com, una tienda pública para practicar).
 *
 * Mismo formato que laboratorio/catalogo-pasos.js (el del Banco Demo): cada paso tiene su patrón, su descripción,
 * su ejemplo y su implementación. Lo arma crearCatalogo() de ese archivo, así se lee y se busca igual.
 *
 * Diferencia importante: la ToolShop es un sitio real en internet y su menú, sus títulos y su mensaje de «sin productos»
 * son textos de la PANTALLA. Por eso estos pasos se EJECUTAN con Playwright, en el pipeline real (GitHub Actions o
 * la máquina del instructor), con un adaptador de tienda hecho sobre los Page Objects de src/sitios/toolshop/.
 * En el navegador (el taller), el pipeline llega hasta «match de pasos»: dice qué pasos existen y cuáles no.
 *
 * La interfaz de tienda que reciben los pasos (m.tienda):
 *   abrir(idioma) · elegirCategoria(nombre) · buscar(texto) · abrirProducto(nombre)
 *   titulo() → texto · productos() → [nombres] · mensaje() → el aviso que se ve (por ejemplo, el de «sin productos»)
 */
(function (raiz) {
  const enNode = typeof module !== 'undefined' && module.exports;

  // Los parámetros propios de la tienda (se suman a los de siempre: texto, numero, usuario…).
  const TIPOS = {
    idioma: { re: 'español|espanol|inglés|ingles', a: (t) => (/^e/i.test(t) ? 'es' : 'en'), ayuda: 'español o inglés (la tienda cambia sus textos con el idioma)', ej: 'español' },
  };

  function fallar(mensaje, esperado, obtenido) {
    const e = new Error(mensaje);
    e.esperado = esperado;
    e.obtenido = obtenido;
    throw e;
  }

  /** Lo que comparten los pasos de un escenario: la tienda (el adaptador) y lo último que se vio. */
  const nuevoMundo = (tienda) => ({ tienda, usuario: null, idioma: 'en' });

  const PASOS = [
    // ── Dado ──
    {
      id: 'ts-inicio', tipo: 'dado', grupo: 'La tienda',
      patrones: ['que {usuario} está en la página de inicio de la tienda en {idioma}', 'que {usuario} está en la página de inicio de la tienda', 'que {usuario} está en la página de inicio de ToolShop en {idioma}', 'que {usuario} está en la página de inicio de ToolShop'],
      descripcion: 'Abre la página de inicio de la ToolShop. El idioma importa: en español el menú dice «Herramientas manuales» y el aviso de vacío «No se encontraron productos.»; en inglés, «Hand Tools» y «There are no products found.». Sin idioma, abre en inglés.',
      ejemplo: 'Dado que Ana está en la página de inicio de la tienda en español',
      ejemplos: ['Dado que Ana está en la página de inicio de la tienda'],
      async ejecutar(m, a) { m.usuario = a.usuario; m.idioma = a.idioma || 'en'; await m.tienda.abrir(m.idioma); },
    },
    // ── Cuando ──
    {
      id: 'ts-categoria', tipo: 'cuando', grupo: 'Categorías',
      patrones: ['elige la categoría {texto}', 'escoge la categoría {texto}', 'elige la categoría {texto} en el menú', 'escoge la categoría {texto} en el menú'],
      descripcion: 'Elige una categoría del menú «Categories» de arriba, con el nombre tal como se ve en el idioma de la tienda.',
      ejemplo: 'Cuando elige la categoría «Hand Tools»',
      async ejecutar(m, a) { await m.tienda.elegirCategoria(a.texto); },
    },
    {
      id: 'ts-busca', tipo: 'cuando', grupo: 'Búsqueda',
      patrones: ['busca {texto}'],
      descripcion: 'Escribe el texto en la búsqueda del catálogo y busca.',
      ejemplo: 'Cuando busca «Pliers»',
      async ejecutar(m, a) { await m.tienda.buscar(a.texto); },
    },
    {
      id: 'ts-producto', tipo: 'cuando', grupo: 'Producto',
      patrones: ['abre el producto {texto}'],
      descripcion: 'Abre el detalle de un producto del catálogo.',
      ejemplo: 'Cuando abre el producto «Combination Pliers»',
      async ejecutar(m, a) { await m.tienda.abrirProducto(a.texto); },
    },
    // ── Entonces ──
    {
      id: 'ts-titulo', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve el título {texto}'],
      descripcion: 'Compara, letra por letra, el título de la página (por ejemplo «Category: Hand Tools»).',
      ejemplo: 'Entonces ve el título «Category: Hand Tools»',
      async ejecutar(m, a) {
        const t = await m.tienda.titulo();
        if (t.trim() !== a.texto.trim()) fallar('El título no es el esperado', a.texto, t);
      },
    },
    {
      id: 'ts-al-menos', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve al menos {numero} producto', 've al menos {numero} productos'],
      descripcion: 'Cuenta los productos que se ven en la lista. Es «al menos»: la tienda es compartida y su catálogo cambia.',
      ejemplo: 'Entonces ve al menos 1 producto',
      ejemplos: ['Entonces ve al menos 3 productos'],
      async ejecutar(m, a) {
        const n = (await m.tienda.productos()).length;
        if (n < a.numero) fallar('Se ven menos productos de los esperados', `al menos ${a.numero}`, String(n));
      },
    },
    {
      id: 'ts-ninguno', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['no ve ningún producto'],
      descripcion: 'La lista de productos está vacía.',
      ejemplo: 'Entonces no ve ningún producto',
      async ejecutar(m) {
        const lista = await m.tienda.productos();
        if (lista.length) fallar('Se ven productos', 'ninguno', lista.slice(0, 3).join(', ') + (lista.length > 3 ? '…' : ''));
      },
    },
    {
      id: 'ts-mensaje', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve el mensaje {texto}'],
      descripcion: 'Compara, letra por letra, el aviso que muestra la tienda (por ejemplo el de una categoría sin productos).',
      ejemplo: 'Entonces ve el mensaje «There are no products found.»',
      ejemplos: ['Y ve el mensaje «No se encontraron productos.»'],
      async ejecutar(m, a) {
        const t = await m.tienda.mensaje();
        if ((t || '').trim() !== a.texto.trim()) fallar('El mensaje no es el esperado', a.texto, t || '(ningún mensaje)');
      },
    },
    {
      id: 'ts-todos-dicen', tipo: 'entonces', grupo: 'Búsqueda',
      patrones: ['todos los productos que ve tienen {texto} en el nombre'],
      descripcion: 'Cada producto de la lista tiene ese texto en su nombre (sin importar mayúsculas).',
      ejemplo: 'Y todos los productos que ve tienen «Pliers» en el nombre',
      async ejecutar(m, a) {
        const lista = await m.tienda.productos();
        const fuera = lista.filter((n) => !n.toLowerCase().includes(a.texto.toLowerCase()));
        if (!lista.length || fuera.length) fallar(`Hay productos sin «${a.texto}»`, `todos con «${a.texto}»`, lista.length ? fuera.join(', ') : 'ningún producto');
      },
    },
    {
      id: 'ts-ve-producto', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve el producto {texto}'],
      descripcion: 'Ese producto está en la lista que se ve.',
      ejemplo: 'Entonces ve el producto «Combination Pliers»',
      async ejecutar(m, a) {
        const lista = await m.tienda.productos();
        if (!lista.includes(a.texto)) fallar(`No se ve «${a.texto}»`, a.texto, lista.slice(0, 5).join(', ') || 'ningún producto');
      },
    },
  ];

  const api = { sistema: 'ToolShop (practicesoftwaretesting.com)', ejecutaEn: 'pipeline', TIPOS, PASOS, nuevoMundo };
  if (enNode) module.exports = api;
  else raiz.CatalogoToolShop = api;
})(typeof window !== 'undefined' ? window : globalThis);
