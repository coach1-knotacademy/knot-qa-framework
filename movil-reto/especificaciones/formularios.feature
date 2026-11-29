# language: es
#
# Reto móvil · EXTRA: los controles de la pantalla «Form components» (pestaña Forms).
# Solo si terminaste los 6 hitos de RETO.md. Mismas reglas que ingreso.feature: cada escenario es
# un it() de tests/reto.spec.ts con el MISMO título y cada línea un paso() con el MISMO texto.
# Correr solo un caso:  npm.cmd test -- --mochaOpts.grep "CP-417"

Característica: Los controles de la pantalla de formularios
  Como persona que llena un formulario en el celular
  quiero que cada control me muestre lo que elegí
  para saber que la app me entendió

  @CP-416
  Escenario: Lo que se escribe en el campo se repite debajo
    Dado que la persona abre la pestaña «Forms»
    Cuando escribe «Hola QA» en el campo de texto
    Entonces debajo de «You have typed:» ve «Hola QA»

  @CP-417
  Escenario: El interruptor cambia su leyenda al encenderse
    Dado que la persona abre la pestaña «Forms» con el interruptor apagado
    Cuando toca el interruptor
    Entonces el interruptor queda encendido
    Y la leyenda dice «Click to turn the switch OFF»

  @CP-418
  Escenario: La lista desplegable muestra la opción elegida
    Dado que la persona abre la pestaña «Forms»
    Cuando elige «Appium is awesome» en la lista desplegable
    Entonces la lista muestra «Appium is awesome»
