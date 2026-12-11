# Proyectos de los equipos

Cada carpeta es el proyecto final de un equipo: su Gherkin, sus pruebas con las capas del curso, un video y un reporte para negocio.

| Proyecto | Comando | Qué prueba |
|---|---|---|
| `fondos-inversion/` | `npm.cmd run proyecto:fondos` | Aportes y retiros en fondos de inversión (app de práctica) |
| `core-bancario/` | `npm.cmd run proyecto:core` | Ingreso, consulta de saldo y notas crédito/débito (pantalla sobre el core de práctica del taller) |

## Lo común (`_comun/`)

- `gherkin.cjs`: lee un `.feature` (escenarios, Esquemas y sus filas, también varios bloques de Ejemplos con sus propios tags). Lo usan las pruebas (filas de Ejemplos) y el reporte (trazabilidad).
- `narrador.ts`: pone en pantalla el título del caso y la línea del Gherkin que corre; cada línea es un `test.step`. `resaltar()` señala en el video el dato que se comprueba.
- `servir.cjs`: sirve la app de práctica de un proyecto (y, si hace falta, un archivo de otra carpeta, como el core de práctica de `laboratorio/`).
- `correr.cjs` y `entregar.cjs`: corren las pruebas y arman `entrega/` (reporte HTML y PDF, video con portada y cierre, capturas).

## Sumar el proyecto de otro equipo

1. Copiar `fondos-inversion/` con el nombre del proyecto. Poner el Gherkin recibido en `especificaciones/recibido-v1.feature` tal como llegó.
2. Escribir la versión que corre (`especificaciones/<proyecto>.feature`): mismos ID e ideas, con un dato exacto en cada Entonces.
3. Ajustar las capas (`src/`) y la app de práctica (`app/`), o apuntar las páginas a un sistema que ya exista.
4. Llenar `proyecto.json`: objetivo, reglas con su origen, preguntas para negocio y qué cambió frente a lo recibido. `motivo_pregunta` es la frase del resumen para las preguntas (si falta: «el resultado esperado no se puede calcular con los datos del caso»).
5. Un script en `package.json`: `node proyectos/_comun/correr.cjs proyectos/<proyecto>`.

## Dos formas de tratar los datos que no coinciden

- **Fondos:** el caso original queda como un escenario aparte con `@pregunta-negocio`, y al lado el Esquema con los datos completos.
- **Core:** un mismo Esquema con dos bloques de Ejemplos: «Datos tal como llegaron» (`@pregunta-negocio`) y «Datos del core de práctica». Las frases del equipo no se tocan.

En los dos, una fila con `@pregunta-negocio` que no pasa sale en el reporte como **pregunta para negocio**, no como defecto.

Los resultados y la entrega no se suben al repo (`.gitignore`): se generan.
