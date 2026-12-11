# Proyectos de los equipos

Cada carpeta es el proyecto final de un equipo: su Gherkin, sus pruebas con las capas del curso, un video y un reporte para negocio.

| Proyecto | Comando | Qué prueba |
|---|---|---|
| `fondos-inversion/` | `npm.cmd run proyecto:fondos` | Aportes y retiros en fondos de inversión (app de práctica) |
| `core-bancario/` | `npm.cmd run proyecto:core` | Ingreso, consulta de saldo y notas crédito/débito (pantalla sobre el core de práctica del taller) |
| `voz-cobranza/` | `npm.cmd run proyecto:voz` | Llamadas de cobranza con Lía, el agente de voz de práctica (por su pantalla, en modo guion) |
| `recargas-celular/` | `npm.cmd run proyecto:recargas` | Recargas a celular y transferencias en el Banco Demo del curso (por su pantalla) |

## Lo común (`_comun/`)

- `gherkin.cjs`: lee un `.feature` (escenarios, Esquemas y sus filas, también varios bloques de Ejemplos con sus propios tags). Lo usan las pruebas (filas de Ejemplos) y el reporte (trazabilidad).
- `narrador.ts`: pone en pantalla el título del caso y la línea del Gherkin que corre; cada línea es un `test.step`. `resaltar()` señala en el video el dato que se comprueba. Si el paso cambia de pantalla, la línea vuelve a salir, y sube si taparía el dato.
- `servir.cjs`: sirve la app de práctica de un proyecto (y, si hace falta, un archivo de otra carpeta, como el core de práctica de `laboratorio/`). También sirve tal cual un sistema que ya existe en el repo (Voz sirve `agente-voz/pages/`).
- `correr.cjs` y `entregar.cjs`: corren las pruebas y arman `entrega/` (reporte HTML y PDF, video con portada y cierre, `video-capitulos.txt` con el minuto de cada caso, capturas).

## Sumar el proyecto de otro equipo

1. Copiar `fondos-inversion/` con el nombre del proyecto. Poner el Gherkin recibido en `especificaciones/recibido-v1.feature` tal como llegó.
2. Escribir la versión que corre (`especificaciones/<proyecto>.feature`): mismos ID e ideas, con un dato exacto en cada Entonces.
3. Ajustar las capas (`src/`) y la app de práctica (`app/`), o apuntar las páginas a un sistema que ya exista.
4. Llenar `proyecto.json`: objetivo, reglas con su origen, hallazgos (los casos que no cumplen, con qué pasa y su impacto), preguntas para negocio y qué cambió frente a lo recibido. Las secciones vacías no salen en el reporte. `motivo_pregunta` es la frase del resumen para las preguntas (si falta: «el resultado esperado no se puede calcular con los datos del caso»).
5. Un script en `package.json`: `node proyectos/_comun/correr.cjs proyectos/<proyecto>`.

## Dos formas de tratar los datos que no coinciden

- **Fondos:** el caso original queda como un escenario aparte con `@pregunta-negocio`, y al lado el Esquema con los datos completos.
- **Core:** un mismo Esquema con dos bloques de Ejemplos: «Datos tal como llegaron» (`@pregunta-negocio`) y «Datos del core de práctica». Las frases del equipo no se tocan.

En los dos, una fila con `@pregunta-negocio` que no pasa sale en el reporte como **pregunta para negocio**, no como defecto.

Y cuando no hay datos que discutir:

- **Voz:** el esperado sale de las reglas del propio agente, así que un rojo es un **hallazgo** (`hallazgos` en `proyecto.json`, con su impacto). Las frases se ejecutan con una biblioteca de pasos (`src/pasos/`): sirve cuando los casos son muchos y distintos entre sí.
- **Recargas:** lo mismo, sobre el Banco Demo del curso. No trae páginas propias: usa las del framework del curso (`src/` de la raíz). Es el ejemplo de un proyecto que crece sobre el framework en vez de copiarlo.

Los resultados y la entrega no se suben al repo (`.gitignore`): se generan.
