# language: es
#
# Proyecto · Las reglas nuevas del Banco Demo (solo agregadas: las de antes no cambian).
#
#   - El código de ingreso se bloquea al tercer intento fallido.
#   - Tope diario de transferencias: $1.500.000 en total (llegar justo al tope pasa: es «más de»).
#   - Beneficiario nuevo: se le puede transferir 30 minutos después de inscribirlo.
#   - Hora de corte: desde las 8:00 p. m. la transferencia se aplica el siguiente día hábil.
#
# El reloj es el RELOJ DE PRUEBAS de la sesión (arranca a las 10:00 a. m.): «son las 8:15 p. m.» y «pasan 30 minutos»
# lo mueven sin esperar de verdad. La hora del computador no cuenta, así el escenario da lo mismo de día o de noche.
#
# Se ejecutan sin escribir código, con el catálogo de pasos (laboratorio/catalogo-pasos.js):
#   en el navegador:  ejecutor-gherkin.html (pegar, «Ejecutar»)
#   en el repo:       npm.cmd run gherkin
# Revisar los escenarios:  npm.cmd run revisar-escenarios -- especificaciones/reglas-nuevas.feature

Característica: Las reglas nuevas del Banco Demo
  Como líder de calidad del banco
  quiero probar los bloqueos y los topes nuevos con el lenguaje del negocio
  para que negocio firme el esperado antes de que salgan a producción

  @CP-201
  Escenario: Al tercer código equivocado el banco bloquea el código
    Dado que Ana pidió entrar y le llegó el código por SMS
    Cuando escribe 3 veces un código equivocado
    Entonces ve el mensaje «Superaste los 3 intentos con el código. Por seguridad lo bloqueamos: inicia sesión de nuevo para recibir uno nuevo»

  @CP-202
  Escenario: Con el código bloqueado, ni el código correcto deja entrar
    Dado que Ana pidió entrar y le llegó el código por SMS
    Cuando escribe 3 veces un código equivocado
    Y escribe el código que le llegó por SMS
    Entonces ve el mensaje «Superaste los 3 intentos con el código. Por seguridad lo bloqueamos: inicia sesión de nuevo para recibir uno nuevo»

  @CP-203
  Escenario: Con dos códigos equivocados todavía puede entrar
    Dado que Ana pidió entrar y le llegó el código por SMS
    Cuando escribe 2 veces un código equivocado
    Y escribe el código que le llegó por SMS
    Entonces entra al banco y ve su nombre «Ana Pérez»

  @CP-204
  Esquema del escenario: El tope diario de transferencias: <ya_transfirio> + <monto>
    Dado que Ana tiene la sesión abierta
    Y hoy ya transfirió <ya_transfirio>
    Cuando transfiere <monto> desde Corriente a la cuenta 2000000001
    Entonces ve el mensaje «Superaste el tope diario de transferencias ($1.500.000)»
    Y su saldo de Corriente sigue en $250.000

    Ejemplos:
      | ya_transfirio | monto    |
      | $1.300.000    | $200.001 |
      | $1.400.000    | $150.000 |
      | $1.490.000    | $20.000  |

  @CP-205
  Escenario: Llegar justo al tope diario sí se puede
    Dado que Ana tiene la sesión abierta
    Y hoy ya transfirió $1.300.000
    Cuando transfiere $200.000 desde Corriente a la cuenta 2000000001
    Entonces ve el comprobante «Transferencia exitosa» con «Monto: $200.000»

  @CP-206
  Esquema del escenario: A un beneficiario nuevo no se le transfiere antes de 30 minutos: <minutos> minutos
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Y inscribió la cuenta 2000000002 como beneficiario hace <minutos> minutos
    Cuando transfiere $100.000 a la cuenta 2000000002
    Entonces ve el mensaje «Beneficiario nuevo: podrás transferirle 30 minutos después de inscribirlo»
    Y su saldo de Ahorros sigue en $1.500.000

    Ejemplos:
      | minutos |
      | 0       |
      | 29      |

  @CP-207
  Escenario: Pasados 30 minutos, el beneficiario nuevo ya recibe
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Y inscribió la cuenta 2000000002 como beneficiario
    Cuando pasan 30 minutos
    Y transfiere $100.000 a la cuenta 2000000002
    Entonces su saldo de Ahorros queda en $1.399.600

  @CP-208
  Escenario: Después de la hora de corte, la transferencia queda para el siguiente día hábil
    Dado que Ana tiene la sesión abierta
    Y son las 8:00 p. m.
    Cuando transfiere $100.000 a la cuenta 2000000001
    Entonces ve el mensaje «Pasó la hora de corte (8:00 p. m.): la transferencia se aplica el siguiente día hábil»

  @CP-209
  Escenario: Un minuto antes del corte, la transferencia se aplica hoy
    Dado que Ana tiene la sesión abierta
    Y son las 7:59 p. m.
    Cuando transfiere $100.000 a la cuenta 2000000001
    Entonces ve el comprobante «Transferencia exitosa» con «Total debitado: $100.400»
