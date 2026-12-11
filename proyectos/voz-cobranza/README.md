# Proyecto · Llamadas de cobranza con el agente de voz

Las llamadas del equipo Agente de voz (Gherkin) corriendo de punta a punta: pruebas, un video de la ejecución y un
reporte para negocio. Es un framework aparte con **las mismas capas del curso**. Lo que prueba es **Lía**, el agente de
cobranza de práctica (`agente-voz/`, Servicios Los Alisos, empresa ficticia), **por su pantalla**: la versión sin
servidor (`agente-voz/pages/index.html`), en modo guion. No se copia ni se cambia nada del agente.

## Correrlo

```bash
npm.cmd run proyecto:voz          # pruebas + video + reporte (en Windows; en Mac/Linux: npm run …)
npm.cmd run proyecto:voz:ver      # las mismas pruebas, viendo el navegador
```

Queda en `entrega/`:

| Archivo | Para quién |
|---|---|
| `reporte-negocio.html` y `.pdf` | Negocio: resultado por caso, hallazgos con su impacto, evidencia y qué cambió frente a lo recibido |
| `video-pruebas.mp4` y `video-capitulos.txt` | La presentación: todos los casos en orden, con la línea del Gherkin en pantalla y el dato comprobado resaltado; los capítulos dicen en qué minuto empieza cada caso (necesita ffmpeg) |
| `recibido-v1.feature` y `voz-cobranza.feature` | El antes y el después de los casos |
| `capturas/` | La pantalla final de cada caso |

Contra el agente publicado: `VOZ_URL=https://coach1-knotacademy.github.io/knot-qa-framework/agente-voz.html`.
Más rápido (sin pausas para el video): `VOZ_LENTO=0 VOZ_PAUSA=0`.

## Las capas (las del curso)

| Capa | Aquí | Patrón (S5) |
|---|---|---|
| Configuración | `src/config/entorno.ts` (dirección, fecha de las llamadas y velocidad del video) | Singleton |
| Datos | `src/datos/llamadas.ts` (los clientes de práctica y los nombres de los controles del oráculo, leídos del propio agente) | Factory |
| Páginas | `src/paginas/` (nueva llamada, la conversación, lo que registra el agente) | Page Object |
| Flujos | `src/flujos/llamada.ts` (verificarse como titular, dejar hablar al cliente simulado) | Screenplay |
| Pasos | `src/pasos/catalogo.ts`: cada frase del Gherkin y lo que hace en la pantalla. Son las frases del catálogo del taller; una frase sin definición falla y dice cuál falta | BDD |
| Soporte | `src/soporte/fixtures.ts` (cada prueba recibe sus pantallas y el narrador) | Inyección de dependencias |
| Pruebas | `tests/voz.spec.ts`: un caso por escenario y por fila; cada `narrador.paso` es una línea del Gherkin, con el mismo texto | BDD |

La prueba no tiene datos propios: los casos, las filas y las frases salen del `.feature`.

## Lo recibido y lo que corre

- `recibido-v1.feature`: la última versión del equipo en su rama del taller, tal cual. No se podía ejecutar: varios
  pasos no estaban en el catálogo y varios «Entonces» no tenían un dato que se pudiera comprobar.
- `voz-cobranza.feature`: la versión que corre, la misma que está en su rama («v2»). Las ideas del equipo se quedan;
  cambian las frases y cada Entonces tiene un dato exacto. El detalle, caso por caso, está en `proyecto.json` («cambios»).

Los Entonces comprueban con `expect.soft`: si un dato no cuadra, el caso sigue y se ven también los otros Entonces. Un
caso en rojo es un **hallazgo** (está en `proyecto.json` con su impacto), no una pregunta para negocio: el esperado sale
de las reglas del propio agente.

## Llevarlo al agente real

Los escenarios y los pasos no cambian: cambian las páginas (`src/paginas/`) para que apunten a la pantalla o a la API
del agente real, y `VOZ_URL`. Con un agente que redacta con IA, cada llamada se repite varias veces y se mide una tasa
de pase de las reglas que no pueden fallar.
