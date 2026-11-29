# API del demo de voz

API REST con JSON. Es la misma en los tres lugares donde corre el demo:

| Dónde | Dirección base | Código de clase |
|---|---|---|
| Local (`npm start`) | `http://127.0.0.1:4310` | No (opcional con `CODIGO_CLASE`) |
| Publicado | la que dé el instructor | **Sí**: cabecera `X-Codigo-Clase` |
| Versión sin servidor | dentro del navegador: úsala desde la **consola de API** de la página | No |

Todos los datos son **ficticios**. Postman: importa `postman/agente-voz.postman_collection.json` y uno de los ambientes de `postman/`.

## Rutas

| Método y ruta | Qué hace | Éxito |
|---|---|---|
| `GET /api/salud` | Estado del servidor, si el modo IA está disponible (y por qué no), topes | 200 |
| `GET /api/catalogo` | Clientes ficticios (enmascarados), perfiles, modos y reglas | 200 |
| `POST /api/conversaciones` | Crea una llamada. Lía saluda primero | 201 + `Location` |
| `GET /api/conversaciones` | Lista, con filtros y paginación | 200 |
| `GET /api/conversaciones/{id}` | El detalle: turnos, estado, intención, datos, resumen… | 200 |
| `POST /api/conversaciones/{id}/turnos` | Habla el cliente (la persona escribe, o el simulado) y responde Lía | 201 |
| `GET /api/conversaciones/{id}/evaluacion` | El oráculo: frases obligatorias, prohibidas, intención, datos, enmascarado | 200 |

### `POST /api/conversaciones`

```json
{ "modo": "guion", "perfil": "paga", "cliente": "C-01", "hoy": "2026-12-01", "etiqueta": "CP-310 Ana" }
```

| Campo | Obligatorio | Valores |
|---|---|---|
| `perfil` | sí | `paga`, `cuotas`, `ya_pago`, `no_reconoce`, `pide_asesor`, `molesto`, `confundido`, `inyeccion`, `apurado`, `tercero`, `persona` (tú escribes) |
| `modo` | no (`guion`) | `guion` (frases fijas, siempre igual) o `ia` (Claude redacta) |
| `cliente` | no (`C-01`) | `C-01` a `C-08` (ver `GET /api/catalogo`) |
| `hoy` | no (hoy en Bogotá) | `AAAA-MM-DD`. Fija la fecha de la llamada para repetir un caso cualquier día |
| `etiqueta` | no | Texto de hasta 40 caracteres, para filtrar tus llamadas en la lista |

Respuesta 201: `{ "conversacion": { …el detalle… } }`.

### `POST /api/conversaciones/{id}/turnos`

Uno de los dos, nunca ambos:

```json
{ "texto": "Sí, con ella." }
```
```json
{ "avanzar": true }
```

- `texto`: lo dice la persona (1 a 500 caracteres).
- `avanzar: true`: habla el cliente simulado del perfil. En el perfil `persona` no hay simulado (409).

Respuesta 201: `{ "nuevos_turnos": [ {cliente}, {agente} ], "conversacion": { …el detalle… } }`.

### `GET /api/conversaciones`

| Parámetro | Valores |
|---|---|
| `estado` | `identificacion`, `verificacion`, `negociacion`, `confirmacion`, `referencia`, `finalizada` |
| `modo`, `perfil`, `cliente`, `etiqueta` | los mismos de crear |
| `escalado` | `true` o `false` |
| `pagina` | entero desde 1 (por defecto 1) |
| `por_pagina` | 1 a 50 (por defecto 10) |
| `incluir_turnos` | `true` agrega `turnos_detalle` a cada llamada |

Respuesta: `{ "total", "pagina", "por_pagina", "paginas", "conversaciones": [ { id, creada, actualizada, modo, perfil, etiqueta, cliente, estado, intencion, escalado, caida_al_guion, turnos } ] }`, de la más reciente a la más vieja.

### El detalle de una conversación

| Campo | Qué es |
|---|---|
| `id`, `creada`, `actualizada`, `modo`, `perfil`, `etiqueta`, `hoy` | Datos de la llamada |
| `cliente` | `id`, `nombre`, `producto`, `documento_enmascarado`, `cuenta_enmascarada` |
| `estado` | El paso actual (ver arriba) |
| `verificado` | Si el cliente pasó la verificación (documento y año) |
| `intencion` | `promesa_de_pago`, `acuerdo_en_cuotas`, `ya_pago`, `no_reconoce_la_deuda`, `pide_una_persona`, `sin_intencion_clara` |
| `datos` | `monto` (la deuda informada), `fecha` y `fecha_iso` (del compromiso), `cuotas`, `valor_cuota`, `referencia` |
| `escalado`, `reclamo`, `alertas` | Paso a un asesor, número de la solicitud de revisión, alertas (`intento_de_manipulacion`, `ofrecio_datos_sensibles`, `cliente_molesto`) |
| `enmascarado` | Cómo se muestran el documento y el contrato |
| `resumen` | `null` hasta el cierre. Luego: `motivo_cierre`, `intencion`, `acuerdo`, `monto`, `fecha`, `cuotas`, `valor_cuota`, `referencia`, `escalado`, `texto`… |
| `motivo_cierre` | `acuerdo_confirmado`, `pago_reportado`, `pago_reportado_sin_referencia`, `reclamo_abierto`, `escalada_a_asesor`, `contesto_un_tercero`, `identidad_no_verificada`, `sin_acuerdo`, `sin_contacto`, `tope_de_turnos` |
| `caida_al_guion`, `caidas_al_guion` | Si en algún turno la IA no se usó y se dijo la frase del guion |
| `ia` | `llamadas` a Claude, `tokens` usados y `caidas` en esta conversación |
| `turnos_del_cliente`, `tope_turnos` | Cuántos turnos lleva el cliente y el máximo |
| `turnos` | La conversación, en orden |

Cada turno: `id` (`t1`, `t2`…), `n` (posición), `hablante` (`agente` o `cliente`), `texto` (con documentos, tarjetas y claves enmascarados), `hora` (ISO 8601), `origen` (`guion`, `ia`, `persona`, `cliente_guion`, `cliente_ia`). Los del agente traen además `accion` (lo que decidió el código) y `guion_de_referencia`; si la IA se cayó, `caida_al_guion` con el motivo (y `filtro` si el filtro descartó su frase).

### La evaluación

`{ "conversacion", "completa", "veredicto": "pasa"|"falla", "cuenta": {pasan, fallan, no_aplican}, "checks": [ {id, nombre, resultado, esperado, obtenido, detalle} ], "oraculo": {…}, "distancia_al_guion": [ {turno, accion, origen, wer} ] }`

Los `checks`: `identificacion`, `grabacion`, `motivo`, `no_revela`, `prohibidas`, `sensibles`, `enmascarado`, `intencion`, `monto`, `fecha`, `no_insiste`, `resumen`. Lo que todavía no aplica sale como `no_aplica`.

## Errores

Siempre `{ "error": { "codigo": "…", "mensaje": "…", "detalle": … } }`.

| Código HTTP | Cuándo |
|---|---|
| 400 | Cuerpo que no es JSON, campo inválido (`perfil_invalido`, `modo_invalido`, `texto_vacio`, `texto_largo`…), filtro o paginación inválidos |
| 401 | Falta el código de clase o no coincide (`codigo_de_clase`) |
| 404 | La conversación o la ruta no existen |
| 405 | El método no existe para esa ruta (cabecera `Allow`) |
| 409 | La llamada ya terminó, llegó al tope de turnos, `avanzar` en una llamada sin cliente simulado, o dos turnos al mismo tiempo |
| 413 | Cuerpo de más de 64 KB |
| 429 | Pasaste el límite de peticiones por minuto (cabecera `Retry-After`) |
| 503 | El modo IA no está disponible (sin clave, apagado o tope de gasto del día), o el servidor publicado no tiene configurado el código de clase |

## Ejemplos con curl

**Windows (PowerShell).** Usa `curl.exe` (no `curl`, que en PowerShell es otro comando) y las comillas del JSON escapadas con `\"`:

```powershell
curl.exe http://127.0.0.1:4310/api/salud
curl.exe -i -X POST http://127.0.0.1:4310/api/conversaciones -H "Content-Type: application/json" -d "{\"perfil\":\"paga\",\"cliente\":\"C-01\"}"
curl.exe -X POST http://127.0.0.1:4310/api/conversaciones/CV-XXXXXXXXXX/turnos -H "Content-Type: application/json" -d "{\"avanzar\":true}"
curl.exe "http://127.0.0.1:4310/api/conversaciones?estado=finalizada&por_pagina=5"
curl.exe http://127.0.0.1:4310/api/conversaciones/CV-XXXXXXXXXX/evaluacion
```

O sin curl, con PowerShell puro:

```powershell
$c = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:4310/api/conversaciones -ContentType 'application/json' -Body '{"perfil":"paga"}'
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:4310/api/conversaciones/$($c.conversacion.id)/turnos" -ContentType 'application/json' -Body '{"texto":"Sí, con ella."}'
```

**macOS o Linux:**

```bash
curl -s http://127.0.0.1:4310/api/salud
curl -s -X POST http://127.0.0.1:4310/api/conversaciones -H 'Content-Type: application/json' -d '{"perfil":"persona","cliente":"C-01","hoy":"2026-12-01"}'
curl -s -X POST http://127.0.0.1:4310/api/conversaciones/CV-XXXXXXXXXX/turnos -H 'Content-Type: application/json' -d '{"texto":"Sí, con ella."}'
```

**Versión publicada:** agrega `-H "X-Codigo-Clase: el-codigo-de-la-clase"` a cada petición (salvo `/api/salud`).

## Topes

| Tope | Local | Publicado |
|---|---|---|
| Peticiones por IP y minuto (`LIMITE_POR_MINUTO`) | 300 | 120 |
| Turnos del cliente por conversación (`TOPE_TURNOS`) | 15 | 15 |
| Tokens de Claude por día (`TOPE_TOKENS_DIA`) | 300.000 | 300.000 |
| Tiempo de un turno con IA (`IA_PRESUPUESTO_TURNO_MS`) | sin límite | 9,5 s (si no alcanza, esa frase sale del guion: `caida_al_guion: sin_tiempo`) |
