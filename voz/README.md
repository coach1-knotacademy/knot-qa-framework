# Kit de voz · Revisar las transcripciones de un agente de voz

Un agente de voz con IA llama a cobrar. Para saber si lo hizo bien no se mira una pantalla: se lee la **transcripción**
de la llamada y se compara con la **política de cobranza**.

Lo que se revisa en cada llamada:

- dijo lo obligatorio: se identifica, dice el motivo y avisa que la llamada se graba;
- no dijo nada prohibido, como amenazas o insultos;
- ofreció un acuerdo de pago solo cuando correspondía;
- entendió al cliente: su intención, el monto y la fecha;
- si hay un guion de referencia, la transcripción no se aleja de él más del umbral de WER.

```bash
npm.cmd run voz                       # las llamadas de clase (CP-301 a CP-306), sin navegador ni servidor
npm.cmd run voz -- -g "CP-301"        # una sola
npx.cmd playwright show-report        # el reporte: cada línea del Gherkin es un paso, con su evidencia
```

## Las capas del curso, aquí

Es el mismo framework por capas de la S3, solo que el sistema bajo prueba es una **conversación**, no una pantalla.

| Capa (patrón) | En el kit de voz | Qué hace |
|---|---|---|
| Configuración | Las variables `VOZ_DATOS` y `VOZ_MOTOR`, leídas en un solo lugar: `src/voz/guiones.ts` y `UsarElAgenteDeVoz.segunElEntorno()` | De dónde salen las llamadas y con qué se transcriben. Se cambia el ambiente, nunca la prueba |
| Datos (DDT, S8) | `voz/guiones.json`, leído por `src/voz/guiones.ts` | La política y lo **esperado** de cada llamada. Una llamada es una fila de datos: agregar un caso es agregar una llamada, no escribir otra prueba |
| Fábrica (Factory) | `UsarElAgenteDeVoz.segunElEntorno()` en `src/screenplay/voz/UsarElAgenteDeVoz.ts` | Arma el **Transcriptor** que toca según el ambiente (ver abajo) |
| La «puerta» al sistema (el lugar del Page Object) | La interfaz `Transcriptor` y sus tres formas: `TranscriptorDeArchivo`, `TranscriptorDeCarpeta` y `TranscriptorElevenLabs` | En el Banco Demo, la página sabe hablar con la pantalla; aquí, el Transcriptor sabe convertir una llamada en texto. Es la D de SOLID: la prueba depende de la interfaz, no de una herramienta |
| Screenplay (S5) | Actor *Lucía*. Habilidad `UsarElAgenteDeVoz`. Tarea `EscucharLaLlamada`. Preguntas `CumplimientoDelGuion` e `IntencionDelCliente` | La prueba se lee como un caso manual: Lucía escucha la llamada y se pregunta si cumple |
| Oráculo | `src/voz/oraculo.ts` | Las reglas que deciden si algo cumple: normalizar el texto («ciento ochenta y cinco mil» = 185000), WER, frases, prohibidas, intención y datos. Son funciones puras, sin Playwright, y tienen sus propias pruebas de unidad |
| BDD (S7) | `especificaciones/cobranza-voz.feature`, un Esquema del escenario | Los cinco pasos se escriben una vez. En `tests/voz/cobranza.spec.ts`, cada línea es un `test.step` con el mismo texto. Las filas que corren salen de `guiones.json` |
| Soporte | `src/soporte/hallazgos.ts` y las anotaciones del reporte | El WER de cada llamada y los hallazgos quedan en el reporte |

### ¿Cómo funciona el Factory aquí?

En el Banco Demo, `src/datos/fabricaDeRecargas.ts` es un solo lugar que sabe armar una recarga válida. La prueba la
pide por su nombre de negocio y no se entera de los detalles.

Aquí, lo que hay que armar es **cómo escuchar las llamadas**. Ese único lugar es
`UsarElAgenteDeVoz.segunElEntorno()`:

```
¿Hay VOZ_DATOS (tu carpeta)?  → sí → TranscriptorDeCarpeta  (tus .txt)   ← tu ambiente real
                              → no → ¿VOZ_MOTOR=elevenlabs y clave? → sí → TranscriptorElevenLabs  (el motor real)
                                                                    → no → TranscriptorDeArchivo   (clase, sin red)
```

La prueba siempre escribe lo mismo:

```ts
const lucia = Actor.llamado('Lucía, QA del canal de voz').puede(UsarElAgenteDeVoz.segunElEntorno());
```

No sabe de dónde viene el texto. Por eso se puede pasar de los ejemplos de clase a tus llamadas reales sin tocar
una línea de la prueba. Si tu empresa tiene su propia herramienta de transcripción, se escribe otro `Transcriptor`
y se agrega en la fábrica.

## Con tus llamadas reales

1. **Copia la plantilla fuera del repo.** La carpeta `voz/mi-ambiente-ejemplo/` va, por ejemplo, a
   `C:\Users\<tú>\dev\mis-llamadas`. Así tus datos nunca entran a git.
2. **Pon tu política** en `guiones.json`:
   - **`frases`:** lo que tu agente *tiene* que decir. Cada una con sus formas aceptadas, sin tildes ni mayúsculas;
     por ejemplo, el nombre de tu empresa en `identificacion`.
   - **`prohibidas`:** lo que nunca puede decir.
3. **Una transcripción por llamada** en `transcripciones/`, con el id como nombre del archivo (`LL-001.txt`).
   - Cada línea empieza con quién habla: `Agente:` o `Cliente:`. También se aceptan `Asistente:`, `Bot:` y `Usuario:`.
   - Una línea sin etiqueta sigue el turno anterior.
   - Sirve lo que exporta tu plataforma o lo que copias de ella.
4. **Lo esperado de cada llamada**, en `llamadas` de `guiones.json`:

   | Campo | Qué va |
   |---|---|
   | `intencion` | La intención del cliente |
   | `monto` y `fecha` | Los datos, o `null` si en la llamada no se dicen |
   | `frases` | Las frases de la política que esa llamada debe tener |
   | `ofrece_acuerdo` | Si el agente debía ofrecer un acuerdo de pago |

5. **Corre**, en la ventana de PowerShell que deja `preparar.cmd`:

   ```powershell
   $env:VOZ_DATOS = "$HOME\dev\mis-llamadas"
   npm.cmd run voz
   npx.cmd playwright show-report
   ```

   La variable vale solo para esa ventana. En una ventana nueva se vuelve a escribir la primera línea.

**Al leer un rojo:** un rojo en una llamada real puede ser un **hallazgo del agente** (no dijo el aviso de grabación)
o una **regla del oráculo** que no reconoce cómo lo dijo. Las formas de cada frase están en tu `guiones.json`. Las
reglas de intención y de datos están en `src/voz/oraculo.ts` (`REGLAS` y `extraerDatos`) y se armaron con las
llamadas de clase. Si tus clientes lo dicen de otra manera, se agrega esa forma. Decidir cuál de las dos es el
trabajo de QA.

**Sobre el WER:** una llamada real no tiene un texto «correcto» palabra por palabra, así que sin guion el WER no
aplica y el reporte lo dice. Aplica cuando hay una referencia, por ejemplo la transcripción revisada por una persona
para medir qué tan bien transcribe tu plataforma: esa referencia va en `turnos`, como en `voz/guiones.json`.

**Tus datos:** las transcripciones reales son datos personales (Ley 1581).

- **Anonimizadas:** sin nombres, documentos ni teléfonos (`[CLIENTE]`).
- **Solo en tu carpeta:** nunca en el repo, en la rama del taller ni en un correo.
- **Sin servicios externos:** con `VOZ_DATOS` el kit se niega a usar `VOZ_MOTOR=elevenlabs`, para que ningún audio
  real salga a un servicio externo.

## De dónde salen los datos de clase

Los guiones de `guiones.json` son ficticios. Los audios de `audios/` se sintetizaron con TTS y se transcribieron con
STT (`npm run voz:generar`, que necesita clave y gasta créditos), y el resultado quedó en `transcripciones.json`.
Así la clase corre sin red y siempre igual.
