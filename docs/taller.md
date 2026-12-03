# El taller del proyecto final

`laboratorio/taller.html`, publicado en Pages como `taller.html`. Cada equipo entra con su usuario y su clave y vive el ciclo de un equipo de calidad **sin instalar nada ni usar git**:

1. Escribe su `.feature`.
2. **Commit** con mensaje. Antes, la compuerta de datos reales (el «pre-commit hook») frena:
   - números de 12 o más dígitos;
   - nombres de ambientes reales;
   - nombres vetados, que van como hashes.
3. **Pipeline**, con estas etapas:
   1. checkout;
   2. lint (el revisor de escenarios y el rango de IDs del equipo);
   3. match de pasos;
   4. ejecución;
   5. reporte.

   Falla rápido: lo que está mal escrito no se ejecuta.
4. **Historial y diff** contra el padre. «Llevar esta versión al editor» funciona como un `git revert`.
5. **Reporte** en HTML, que se puede descargar, o en Markdown para Trello y Jira.

Todo queda en el navegador de quien lo usa (`localStorage`, con el prefijo `taller:`). «Descargar mi rama» y «Cargar una rama» funcionan como un `git bundle`. La clave separa los espacios; no es seguridad, porque la página es pública.

## Las piezas
| Archivo | Qué es |
|---|---|
| `laboratorio/taller-git.js` | El git de práctica: commit, diff, compuerta, rango de IDs, exportar e importar |
| `laboratorio/taller-ui.js` | La página |
| `laboratorio/catalogo-pasos.js` | La máquina de los catálogos (`crearCatalogo`) y el catálogo del Banco Demo |
| `laboratorio/catalogo-toolshop.js` | Los pasos de la ToolShop. Se **ejecutan** con Playwright en el pipeline real; en el navegador llegan hasta «match» |
| `laboratorio/gemelo-core.js` y `laboratorio/catalogo-gemelo-core.js` | El core bancario de práctica (gemelo neutro) y sus pasos. Se ejecutan en el navegador |
| `laboratorio/generar/generar_taller.py` | Genera la página: equipos, semillas (el commit 1 de cada equipo) y hashes |
| `tests/gherkin/taller.spec.ts` y `tests/gherkin/gemelo-core.spec.ts` | Sus pruebas (proyecto `gherkin`) |

## Agregar un equipo
Una línea en `EQUIPOS` de `generar_taller.py`, con `id`, `nombre`, `sistema` (`banco-demo`, `toolshop` o `core`), `rango` y `archivo`. Luego:

```bash
python3 laboratorio/generar/generar_taller.py
```

La clave se genera sola y queda en `../sesion_10/soluciones_privadas/claves_taller.json`, fuera del repo. Ahí también va la lista en claro de los nombres vetados.

**Rangos de ID:**

| Rango | Quién lo usa |
|---|---|
| 101 a 509 | El curso |
| 601 a 649 | ToolShop |
| 701 a 724 | El `.feature` del gemelo |
| 751 a 799 | Equipo Core |
| 801 a 879 | Equipos 3 a 6 |
| 950 a 999 | Invitado |
