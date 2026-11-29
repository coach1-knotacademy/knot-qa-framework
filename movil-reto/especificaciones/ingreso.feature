# language: es
#
# Reto móvil · Los casos de la app de práctica de WebdriverIO (native-demo-app, Android), en Gherkin.
#
# Es el mismo Gherkin de la S7: Dado (la precondición), Cuando (lo que hace la persona) y Entonces
# (el resultado esperado), en el idioma del negocio, sin toques ni localizadores.
# Cada escenario es un it() de tests/reto.spec.ts con el MISMO título, y cada línea es un paso() con
# el MISMO texto: así la evidencia (capturas, pasos.txt) se lee igual que este archivo.
#
# Los CP-401 a CP-404 son del ejemplo trabajado (movil/). Este reto usa del CP-411 al CP-418.
# Los textos entre «» son los que muestra la app en inglés: se comparan tal cual.
# Correr solo un caso:  npm.cmd test -- --mochaOpts.grep "CP-412"

Característica: Entrar y registrarse en la app de práctica
  Como persona que usa la app
  quiero entrar o crear mi cuenta desde el celular
  para que la app me reconozca

  # Hito 2 · Tu primer Page Object
  @CP-411
  Escenario: La pantalla de inicio de sesión muestra su formulario
    Dado que la persona abre la pestaña «Login»
    Entonces ve el título «Login / Sign up Form»
    Y ve el botón «LOGIN»

  # Hito 3 · Un caso en verde. La clave tiene EXACTAMENTE 8 caracteres: el valor límite que sí entra.
  @CP-412
  Escenario: Una persona entra con un correo válido y una clave de 8 caracteres
    Dado que la persona abre la pestaña «Login»
    Cuando entra con «cliente@ejemplo.com» y la clave «12345678»
    Entonces ve la alerta «Success» con el mensaje «You are logged in!»
    Y al tocar «OK» la alerta se cierra

  # Hito 4 · Un caso negativo (y un segundo, que escribes tú)
  @CP-413
  Escenario: Un correo sin arroba no deja entrar
    Dado que la persona abre la pestaña «Login»
    Cuando entra con «cliente.ejemplo.com» y la clave «12345678»
    Entonces ve solo el mensaje «Please enter a valid email address»
    Y no aparece ninguna alerta

  @CP-414
  Escenario: Registrarse con dos claves distintas no crea la cuenta
    Dado que la persona abre el formulario «Sign up»
    Cuando se registra con «cliente@ejemplo.com», la clave «12345678» y la repetición «87654321»
    Entonces ve solo el mensaje «Please enter the same password»
    Y no aparece ninguna alerta

  # Hito 5 · Un caso con datos de una tabla. La misma tabla está en src/datos/validaciones.ts.
  # La fila «clave de 7 caracteres» es el valor límite de abajo; el de arriba (8) es el @CP-412.
  @CP-415
  Esquema del escenario: El login valida correo y clave antes de intentar entrar
    Dado que la persona abre la pestaña «Login»
    Cuando entra con el correo "<correo>" y la clave "<clave>"
    Entonces ve los mensajes "<mensajes>"
    Y no aparece ninguna alerta

    Ejemplos:
      | caso                   | correo              | clave    | mensajes                                                                 |
      | clave de 7 caracteres  | cliente@ejemplo.com | 1234567  | Please enter at least 8 characters                                       |
      | correo sin dominio     | cliente@ejemplo     | 12345678 | Please enter a valid email address                                       |
      | correo vacio           |                     | 12345678 | Please enter a valid email address                                       |
      | todo vacio             |                     |          | Please enter a valid email address · Please enter at least 8 characters |
