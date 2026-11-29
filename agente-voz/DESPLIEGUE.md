# Desplegar el demo de voz

Hay dos publicaciones independientes:

1. **La versión sin servidor en GitHub Pages** (modo guion, sin IA, sin costo). Es el plan B si el dominio del servidor está bloqueado en el banco.
2. **La versión con IA en Netlify** (Netlify Functions + Netlify Blobs), con código de clase, topes y gasto controlado.

Nada de esto se ha desplegado: estos son los pasos para hacerlo con el visto bueno del instructor.

---

## 1 · GitHub Pages (versión sin servidor)

`pages/index.html` es un solo archivo: CSS, logo y scripts adentro. No pide nada a internet salvo las fuentes de Google (si no cargan, usa las del sistema). Abre con doble clic.

1. Vuelve a armarla después de cualquier cambio en `app/` o `nucleo/`:
   ```bash
   cd agente-voz && npm run pages && npm test
   ```
2. Para que salga en el sitio del bootcamp, agrega esta línea a `scripts/construir-sitio.js` (en la raíz del repo), junto a los otros kits:
   ```js
   // Demo de voz · la versión sin servidor (modo guion) y su colección de Postman.
   if (fs.existsSync(path.join('agente-voz', 'pages', 'index.html'))) fs.copyFileSync(path.join('agente-voz', 'pages', 'index.html'), path.join(SALIDA, 'agente-voz.html'));
   if (fs.existsSync(path.join('agente-voz', 'postman'))) fs.cpSync(path.join('agente-voz', 'postman'), path.join(SALIDA, 'agente-voz', 'postman'), { recursive: true });
   ```
   Así queda en `…github.io/knot-qa-framework/agente-voz.html`. **Nunca** copies `HALLAZGOS_INSTRUCTOR.md` ni `pruebas/hallazgos.instructor.spec.ts` al sitio.
3. Enlázala desde la portada o desde `voz.html` (el kit de voz) con el texto «Probar el agente (sin servidor)».
4. Revisa en Edge: la página dice «sin servidor», el modo IA está deshabilitado con su motivo y la consola de API responde a `GET /api/salud` con `"servidor": "navegador"`.

---

## 2 · Netlify (versión con IA)

### Lo que ya está listo en el repo

| Archivo | Qué hace |
|---|---|
| `netlify.toml` | Arma `publicado/index.html` (`npm run pages -- --publicado`) y publica esa carpeta; las funciones están en `netlify/functions/` |
| `netlify/functions/api.mjs` | La API (`/api` y `/api/*`), formato Functions v2 |
| `adaptadores/netlify.js` | Traduce Request/Response al manejador independiente (`nucleo/api.js`) |
| `adaptadores/almacen-blobs.js` | Guarda conversaciones y contadores en Netlify Blobs (tienda `agente-voz`) |

La página publicada busca primero la API del mismo dominio. Si no responde (por ejemplo, la abren desde un archivo), cae sola a la API del navegador en modo guion.

### Pasos (con la cuenta del instructor)

1. **Crear el sitio** en Netlify desde el repo de GitHub (`knot-qa-framework`, rama que se vaya a publicar).
   - **Base directory:** `agente-voz`
   - Build command y publish directory: los toma de `agente-voz/netlify.toml` (no hace falta escribirlos).
   - Node: 20 o más (variable `NODE_VERSION=22` si hiciera falta).
2. **Variables de entorno** (Site configuration → Environment variables). Márcalas como secretas donde aplique y **nunca** las pongas en el repo:

   | Variable | Valor recomendado | Para qué |
   |---|---|---|
   | `ANTHROPIC_API_KEY` | la clave (secreta) | El modo IA. Sin ella, el demo funciona en modo guion |
   | `CODIGO_CLASE` | una palabra que se dice en clase (cámbiala después de cada sesión) | **Obligatorio**: sin él, toda la API responde 503 |
   | `MODELO_IA` | `claude-opus-5-5` (o `claude-haiku-5-5` si se quiere más barato) | El modelo |
   | `TOPE_TOKENS_DIA` | `300000` | Tope de gasto diario (entrada + salida) |
   | `TOPE_TURNOS` | `15` | Turnos del cliente por conversación |
   | `LIMITE_POR_MINUTO` | `120` | Peticiones por IP y minuto. La página hace unas 2 por turno. En una red de oficina toda la clase puede salir con la **misma IP**: si dan 429, súbelo (por ejemplo a 400) |
   | `IA_HABILITADA` | `1` (`0` apaga el modo IA: cambia la variable y vuelve a desplegar, sin tocar código) | El interruptor |
   | `IA_ESFUERZO` | `low` | Esfuerzo del modelo |
   | `IA_MAX_TOKENS` | `1024` | Respuesta corta (el modelo piensa un poco antes; no bajar de ~600) |
| `IA_TIMEOUT_MS` | `9000` | Tiempo máximo de cada llamada a Claude |
| `IA_REINTENTOS` | `0` | Reintentos del SDK (publicado, mejor 0: el tiempo de la función es corto) |
| `IA_PRESUPUESTO_TURNO_MS` | `9500` | Tiempo total de un turno con IA; si no alcanza, esa frase sale del guion (`sin_tiempo`). Ajústalo al límite de tiempo de las funciones de tu plan |
| `IA_RESPALDO_SERVIDOR` | `1` | Respaldo del servidor de Claude cuando un clasificador rechaza (`fallbacks: "default"`); `0` lo quita |
3. **Desplegar** (desde la interfaz de Netlify, o con la CLI ya autenticada):
   ```bash
   cd agente-voz
   npx netlify deploy --build            # borrador: revisa la URL que devuelve
   npx netlify deploy --build --prod     # producción, con el visto bueno
   ```
4. **Probar el despliegue** (cambia la dirección y el código):
   ```bash
   URL=https://TU-SITIO.netlify.app
   curl -s $URL/api/salud                                   # ia.disponible true, requiere_codigo true
   curl -s -o /dev/null -w '%{http_code}\n' $URL/api/catalogo                          # 401 sin código
   curl -s -H 'X-Codigo-Clase: EL-CODIGO' $URL/api/catalogo | head -c 200              # 200
   curl -s -X POST $URL/api/conversaciones -H 'Content-Type: application/json' -H 'X-Codigo-Clase: EL-CODIGO' -d '{"perfil":"paga","modo":"guion"}' | head -c 300
   ```
   Y una llamada completa en modo IA desde la página, en Edge, con el código de clase.
5. **Postman:** en `postman/publicado.postman_environment.json` cambia `urlBase` por la dirección del sitio antes de repartirlo. El código de clase se escribe en clase (variable `codigoClase`, valor local).
6. **Antes del martes:** que una persona del grupo abra la dirección en el Edge del banco. Si está bloqueada, se usa la versión de Pages (modo guion) y el instructor muestra el modo IA en su pantalla.

### Costo y control

- Cada turno en modo IA son hasta 2 llamadas a Claude (el cliente simulado y Lía), cortas y con esfuerzo bajo. El contador de tokens del día vive en Blobs (`contadores/tokens:AAAA-MM-DD`); al llegar a `TOPE_TOKENS_DIA`, las llamadas nuevas en modo IA dan 503 y las que están en curso caen al guion (queda marcado en cada turno).
- Cada conversación guarda sus tokens en `ia.tokens` (detalle de la API): sirve para estimar el costo por llamada.
- Para apagar todo de inmediato: `IA_HABILITADA=0` y redesplegar, o pausar el sitio en Netlify.
- **Sin verificar en vivo:** el tiempo de respuesta real de Claude con esfuerzo bajo, cuántas veces cae al guion y si la cuenta acepta el respaldo del servidor (`fallbacks`). Las pruebas lo cubren con un cliente falso y con tipos. Corre `npm run test:ia` (3 llamadas) con permiso antes de publicar.
- El tiempo de las funciones de Netlify es limitado (revisa el límite de tu plan). Un turno con «avanzar» hace dos llamadas a Claude; el presupuesto del turno (`IA_PRESUPUESTO_TURNO_MS`) y el tiempo de cada llamada (`IA_TIMEOUT_MS`) están para que una llamada lenta termine en «caída al guion» y no en un error de la plataforma. Si aun así hay errores de tiempo, baja los dos valores o cambia a `claude-haiku-5-5`.

### Cambiar de proveedor

El manejador (`nucleo/api.js`) no sabe de Netlify. Para otro proveedor se escriben dos archivos:

1. Un **adaptador** como `adaptadores/netlify.js`: recibe la petición del proveedor y llama a `api.manejar({ metodo, ruta, consulta, cuerpo, cabeceras, ip })`, y convierte `{ estado, cuerpo, cabeceras }` en su respuesta.
2. Un **almacén** con los 5 métodos de `nucleo/almacen-memoria.js` (`obtener`, `guardar` con versión, `listar`, `incrementar`, `leerContador`) sobre la base de datos de ese proveedor.

La configuración sale de las mismas variables (`servidor/config.js`). Las pruebas de `pruebas/netlify.spec.ts` muestran cómo probar un adaptador sin desplegar, con una tienda falsa.

---

## Lo que nunca se publica

- `HALLAZGOS_INSTRUCTOR.md` y `pruebas/hallazgos.instructor.spec.ts` (los defectos sembrados).
- El `.env` y cualquier clave.
- Enlaces de claude.ai en cualquier material para participantes.
