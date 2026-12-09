# language: es
#
# Proyecto final · Equipo Firma por coordenadas · ruta crítica de transferencias en el canal web.
# Rango del equipo: CP-861 a CP-879. Del CP-861 al CP-864 son los ejemplos trabajados; del CP-865 en adelante, sus casos.
#
# El MISMO archivo corre de dos formas:
#   - por API, con el catálogo de pasos: npm run gherkin (y en el taller, como Equipo 6);
#   - por la PANTALLA, con Playwright: npm run firma-web (tests/firma-web/ruta-critica.spec.ts).
# Reglas del Banco Demo (regla e): firma desde $200.001 (es «más de») · la coordenada la elige el banco · valor de 3 dígitos ·
# al tercer valor equivocado la tarjeta se bloquea. La firma se activa en «Pruebas», donde también está la tarjeta de práctica.
Característica: Ruta crítica de transferencias con firma por coordenadas en el canal web
  Como cliente que firma sus transferencias altas con tarjeta de coordenadas
  Quiero transferir desde la banca web y firmar con la coordenada que me pide el banco
  Para que nadie pueda mover mi plata solo con mi usuario y mi clave

  @CP-861 @ruta-critica
  Escenario: Ruta crítica: transfiere $500.000, firma con la coordenada que pidió el banco y recibe el comprobante
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma con la coordenada que le pidió el banco
    Entonces ve el comprobante «Transferencia exitosa» con «Total debitado: $502.000»
    Y su saldo de Ahorros queda en $998.000

  @CP-862
  Esquema del escenario: Firma rechazada sin mover la plata: <caso>
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma <firma>
    Entonces ve el mensaje «<mensaje>»
    Y su saldo de Ahorros sigue en $1.500.000

    Ejemplos:
      | caso               | firma                   | mensaje                                   |
      | valor equivocado   | con un valor equivocado | Coordenada incorrecta                     |
      | valor de 2 dígitos | con el valor «12»       | El valor de la coordenada tiene 3 dígitos |

  @CP-863
  Escenario: Al tercer valor equivocado la tarjeta se bloquea y ni el valor correcto la desbloquea
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma 3 veces con un valor equivocado
    Y firma con la coordenada que le pidió el banco
    Entonces ve el mensaje «Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención»
    Y su saldo de Ahorros sigue en $1.500.000

  @CP-864
  Escenario: $200.000 justos no piden coordenada
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $200.000 desde Ahorros a la cuenta 2000000001
    Entonces el banco no le pide la coordenada
    Y ve el comprobante «Transferencia exitosa» con «Total debitado: $200.800»
