# language: es
#
# S9 · Firma con tarjeta de coordenadas (regla (e) del Banco Demo, solo agregada).
# Muchos bancos firman las transferencias altas con una tarjeta de coordenadas: una tabla fija de valores (A1 … H8).
# La coordenada la ELIGE EL BANCO en cada transferencia: por eso no va en la tabla de Ejemplos. El paso la lee
# de la respuesta del banco y busca su valor en la tarjeta de práctica (como el código del buzón de SMS).
# Reglas: firma desde $200.001 (es «más de») · valor de 3 dígitos · al tercer valor equivocado la tarjeta se bloquea.

Característica: Firma de transferencias con tarjeta de coordenadas
  Como cliente que firma sus transferencias con tarjeta de coordenadas
  quiero que el banco me pida una coordenada para las transferencias altas
  para que nadie pueda mover mi plata solo con mi clave

  @CP-130
  Esquema del escenario: Firma rechazada: <caso>
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma <firma>
    Entonces ve el mensaje «<mensaje>»
    Y su saldo de Ahorros sigue en $1.500.000

    Ejemplos:
      | caso                     | firma                                         | mensaje                                                                                                     |
      | valor equivocado         | con un valor equivocado                       | Coordenada incorrecta                                                                                       |
      | valor de otra coordenada | con el valor de otra coordenada de su tarjeta | Coordenada incorrecta                                                                                       |
      | valor de 2 dígitos       | con el valor «12»                             | El valor de la coordenada tiene 3 dígitos                                                                   |
      | tercer valor equivocado  | 3 veces con un valor equivocado               | Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención |

  @CP-131
  Escenario: Firma correcta: la transferencia sale con su 4x1000
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma con la coordenada que le pidió el banco
    Entonces ve el comprobante «Transferencia exitosa» con «Total debitado: $502.000»
    Y su saldo de Ahorros queda en $998.000

  @CP-132
  Escenario: Dos valores equivocados y después el correcto: todavía no se bloquea
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma 2 veces con un valor equivocado
    Y firma con la coordenada que le pidió el banco
    Entonces ve el comprobante «Transferencia exitosa»
    Y su saldo de Ahorros queda en $998.000

  @CP-133
  Escenario: Bloqueada, ni el valor correcto la desbloquea
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma 3 veces con un valor equivocado
    Y firma con la coordenada que le pidió el banco
    Entonces ve el mensaje «Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención»
    Y su saldo de Ahorros sigue en $1.500.000

  @CP-134
  Escenario: $200.000 justos no piden coordenada
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $200.000 desde Ahorros a la cuenta 2000000001
    Entonces el banco no le pide la coordenada
    Y ve el comprobante «Transferencia exitosa» con «Total debitado: $200.800»

  @CP-135
  Escenario: $200.001 sí piden coordenada y el saldo no se mueve hasta firmar
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $200.001 desde Ahorros a la cuenta 2000000001
    Entonces el banco le pide una coordenada de su tarjeta
    Y su saldo de Ahorros sigue en $1.500.000

  @CP-136
  Escenario: Las reglas de siempre van antes que la firma: el tope diario rechaza sin pedir coordenada
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Y hoy ya transfirió $1.300.000
    Cuando transfiere $210.000 desde Corriente a la cuenta 2000000001
    Entonces ve el mensaje «Superaste el tope diario de transferencias ($1.500.000)»
    Y el banco no le pide la coordenada
