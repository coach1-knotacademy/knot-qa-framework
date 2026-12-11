# Proyecto · Ingreso, consulta de saldo y notas crédito/débito en el core

Los casos del equipo Core (Gherkin) corriendo de punta a punta: pruebas, un video de la ejecución y un reporte para negocio.
Es un framework aparte con **las mismas capas del curso**. Lo que prueba es el **core de práctica del taller**
(`laboratorio/gemelo-core.js`, el mismo de `especificaciones/core-gemelo.feature`) con una pantalla de operadora encima
(`app/`). La pantalla solo muestra el core: no agrega ni quita reglas.

## Correrlo

```bash
npm.cmd run proyecto:core          # pruebas + video + reporte (en Windows; en Mac/Linux: npm run …)
npm.cmd run proyecto:core:ver      # las mismas pruebas, viendo el navegador
```

Queda en `entrega/`:

| Archivo | Para quién |
|---|---|
| `reporte-negocio.html` y `.pdf` | Negocio: resultado por caso, evidencia, preguntas abiertas y qué cambió frente a lo recibido |
| `video-pruebas.mp4` y `video-capitulos.txt` | La presentación: todos los casos en orden, con la línea del Gherkin en pantalla y el dato comprobado resaltado; los capítulos dicen en qué minuto empieza cada caso (necesita ffmpeg) |
| `recibido-v1.feature` y `core-bancario.feature` | El antes y el después de los casos |
| `capturas/` | La pantalla final de cada caso |

## Las capas (las del curso)

| Capa | Aquí | Patrón (S5) |
|---|---|---|
| Configuración | `src/config/entorno.ts` (dirección, clave del ambiente y velocidad del video) | Singleton |
| Datos | `src/datos/core.ts` (usuarios de práctica, los datos de ingreso leídos de la línea del Gherkin, el formato de los saldos) | Factory |
| Páginas | `src/paginas/` (ingreso, consulta de cuentas, nota crédito/débito) | Page Object |
| Flujos | `src/flujos/sesion.ts` (ingresar al core con la clave del ambiente) | Screenplay |
| Soporte | `src/soporte/fixtures.ts` (cada prueba recibe sus pantallas y el narrador) | Inyección de dependencias |
| Pruebas | `tests/core.spec.ts`: cada `narrador.paso` es una línea del Gherkin, con el mismo texto (también la de Antecedentes) | BDD |

Las filas de los Esquemas, la filial, la oficina y el rol salen del `.feature`: si el equipo cambia una fila o una línea, cambia la prueba.

## Lo que se cambió frente a lo recibido: solo los datos

Los pasos del equipo ya eran declarativos y se dejaron tal cual. Cada Esquema tiene **dos bloques de Ejemplos**:

- `@pregunta-negocio` **Datos tal como llegaron**: los saldos y las causas del equipo, que no coinciden con el ambiente de pruebas.
- **Datos del core de práctica**: los saldos que el ambiente tiene y los nombres de causa de su catálogo.

En la nota (CP-753), el «saldo disponible inicial» se comprueba con `expect.soft`: si no cuadra, el caso sigue y en la
misma corrida aparece también la causa con otro nombre. Así sale todo lo que no coincide de una vez.

## Llevarlo al core real

Los escenarios y los pasos no cambian: cambian las páginas (`src/paginas/`) para que apunten a las pantallas reales,
`CORE_URL` y la clave (desde un secreto, nunca del repo). Lo que no se lleva es `app/`.
