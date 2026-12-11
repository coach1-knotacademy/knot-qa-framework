# Proyecto · Aportes y retiros en fondos de inversión

Los casos del equipo (Gherkin) corriendo de punta a punta: pruebas, un video de la ejecución y un reporte para negocio.
Es un framework aparte con **las mismas capas del curso**, y la app que prueba es de práctica: se construyó con las reglas de los casos (los supuestos están en el reporte).

## Correrlo

```bash
npm.cmd run proyecto:fondos          # pruebas + video + reporte (en Windows; en Mac/Linux: npm run …)
npm.cmd run proyecto:fondos:ver      # las mismas pruebas, viendo el navegador
```

Queda en `entrega/`:

| Archivo | Para quién |
|---|---|
| `reporte-negocio.html` y `.pdf` | Negocio: resultado por caso, evidencia, preguntas abiertas y qué cambió frente a lo recibido |
| `video-pruebas.mp4` y `video-capitulos.txt` | La presentación: todos los casos en orden, con la línea del Gherkin en pantalla; los capítulos dicen en qué minuto empieza cada caso (necesita ffmpeg) |
| `recibido-v1.feature` y `fondos.feature` | El antes y el después de los casos |
| `capturas/` | La pantalla final de cada caso |

El reporte técnico de Playwright (pasos, errores y trazas) queda en `resultados/reporte-tecnico/` (`npx playwright show-report proyectos/fondos-inversion/resultados/reporte-tecnico`).

## Las capas (las del curso)

| Capa | Aquí | Patrón (S5) |
|---|---|---|
| Configuración | `src/config/entorno.ts` (dirección, clave de práctica y velocidad del video) | Singleton |
| Datos | `src/datos/clientes.ts` (el estado de partida de cada escenario) | Factory |
| Páginas | `src/paginas/` (ingreso, mis fondos, abrir fondo, rendimientos, simulador, pruebas) | Page Object |
| Flujos | `src/flujos/sesion.ts` (preparar el escenario e ingresar) | Screenplay |
| Soporte | `src/soporte/fixtures.ts` (cada prueba recibe sus páginas y el narrador) | Inyección de dependencias |
| Pruebas | `tests/fondos.spec.ts`: cada `narrador.paso` es una línea del Gherkin, con el mismo texto | BDD |

Las filas del Esquema del CP-106 salen del `.feature`: si cambian una fila, cambia la prueba. El reporte comprueba que cada línea del Gherkin tenga su paso ejecutado (trazabilidad).

## Tres resultados posibles por caso

- **Cumple:** la app hace lo que dice la regla.
- **No cumple:** un defecto (esperado contra obtenido, con captura y video).
- **Pregunta para negocio:** el esperado no se puede calcular con los datos del caso. No es un defecto del sistema ni de la prueba: es la especificación. El CP-106 con el dato original ($4.620.336) está aquí.

## Llevarlo al sistema real

Los escenarios, los pasos y los datos no cambian: cambian las páginas (`src/paginas/`) para que apunten a las pantallas reales, y `FONDOS_URL` en el ambiente. Lo que no se lleva es la app de práctica (`app/`).
