# Proyecto · Recargas a celular y transferencias

Los casos del Equipo 7 (Gherkin) corriendo de punta a punta: pruebas, un video de la ejecución y un reporte para
negocio. Lo que prueba es el **Banco Demo** del curso, **por su pantalla**, con los datos de prueba de Ana. Es el único
proyecto que no trae páginas propias: usa **el framework del curso** (`src/` de la raíz), el mismo de la S3.

## Correrlo

```bash
npm.cmd run proyecto:recargas          # pruebas + video + reporte (en Windows; en Mac/Linux: npm run …)
npm.cmd run proyecto:recargas:ver      # las mismas pruebas, viendo el navegador
```

El Banco Demo se inicia solo, en su propio puerto (4340): no choca con el del curso (4000) si está abierto.

Queda en `entrega/`:

| Archivo | Para quién |
|---|---|
| `reporte-negocio.html` y `.pdf` | Negocio: resultado por caso, hallazgos con su impacto, evidencia y qué cambió frente a lo recibido |
| `video-pruebas.mp4` y `video-capitulos.txt` | La presentación: todos los casos en orden, con la línea del Gherkin en pantalla y el dato comprobado resaltado; los capítulos dicen en qué minuto empieza cada caso (necesita ffmpeg) |
| `recibido-v1.feature` y `recargas-celular.feature` | El antes y el después de los casos |
| `capturas/` | La pantalla final de cada caso |

Más rápido (sin pausas para el video): `RECARGAS_LENTO=0 RECARGAS_PAUSA=0`.

## Las capas (las del curso, reutilizadas)

| Capa | Aquí | De dónde sale |
|---|---|---|
| Configuración | `src/config/entorno.ts` (puerto y velocidad del video) | Propia (Singleton) |
| Datos | `usuarios` y `operadores` | `src/datos/` del curso (Factory) |
| Páginas | `PaginaInicio`, `PaginaRecargas` y `PaginaTransferir` | `src/paginas/` del curso (Page Object) |
| API | `ClienteBanco` (sesión, buzón de SMS, recargas de preparación) | `src/api/` del curso |
| Flujos | `src/flujos/preparacion.ts`: el «Dado» por API (sesión abierta, «hoy ya recargó») | Usa `abrirConSesion` del curso |
| Pasos | `src/pasos/catalogo.ts`: cada frase del Gherkin y lo que hace en la pantalla. Son las frases del catálogo del taller; una frase sin definición falla y dice cuál falta | BDD |
| Soporte | `src/soporte/fixtures.ts` (cada prueba recibe sus pantallas, el cliente de la API y el narrador) | Inyección de dependencias |
| Pruebas | `tests/recargas.spec.ts`: un caso por escenario y por fila; cada `narrador.paso` es una línea del Gherkin, con el mismo texto | BDD |

La precondición va por API (rápida y estable) y lo que se prueba va por la pantalla, como lo haría el cliente. El
saldo se lee siempre en «Mis cuentas», recién cargada: la pantalla de recargas repinta su saldo un instante después del
mensaje, y leerla ahí podría dar el saldo de antes (y un verde que no es).

## Lo recibido y lo que corre

- `recibido-v1.feature`: los casos tal como los mandó el equipo. Ya se podían ejecutar: todas las frases están en el
  catálogo del taller y cada Entonces tiene un dato exacto.
- `recargas-celular.feature`: la versión que corre. Cambia un dato (el saldo esperado del CP-658, que no salía de la
  regla del 4x1000) y algunas tildes. El detalle está en `proyecto.json` («cambios»).

Los Entonces comprueban con `expect.soft`: si un dato no cuadra, el caso sigue y se ven también los otros Entonces (en el
CP-658 se ve que no salió el comprobante **y** que el saldo no se movió). Un caso en rojo es un **hallazgo** (está en
`proyecto.json` con su impacto): el esperado sale de las reglas del banco. Los mismos rojos salen en el taller, que
corre el mismo `.feature` por API.

## Llevarlo a otro ambiente

Los escenarios y los pasos no cambian: cambian la configuración (la dirección del banco) y, si la pantalla es otra, las
páginas del framework. Es lo que se practicó en la S6 con los ambientes y el rediseño de Recargas.
