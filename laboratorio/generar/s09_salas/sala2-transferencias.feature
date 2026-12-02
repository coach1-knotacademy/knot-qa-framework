# language: es
#
# SALA 2 · TRANSFERENCIAS Y SALDO. La regla del banco:
#   - Ana empieza con Ahorros $1.500.000 y Corriente $250.000.
#   - Monto: mínimo $1.000 y máximo $2.000.000 por transferencia. Cuenta destino de 10 dígitos.
#   - Toda transferencia cobra el 4x1000 (GMF): transferir $100.000 descuenta $100.400, desde Ahorros o desde Corriente.
#   - Si el monto más el 4x1000 no alcanza: «Saldo insuficiente».
#   - Tope diario de transferencias: $1.500.000 (es «más de»).
# Mensajes exactos: «El monto mínimo es $1.000» · «El monto máximo por transferencia es $2.000.000» · «Saldo insuficiente»
#   · «Superaste el tope diario de transferencias ($1.500.000)» · «La cuenta destino debe tener 10 dígitos»
#
# 1) Calentamiento: ejecuten. El CP-150 sale verde y el CP-151 sale ROJO. ¿En qué caja va (sistema, script o ambiente)? Arréglenlo.
#    (El rojo sembrado no cuenta para la línea del chat: lo que cuenta es un rojo de SUS filas.)
# 2) Cada persona escribe al menos UNA fila (es su CP), con su técnica (límite − 1, límite, límite + 1, partición inválida). Antes de correr, revisen la tarjeta de trampas.
# 3) EL RETO: en esta regla hay bugs sembrados. Escriban las filas que los prueban: si salen rojas y la regla les da la razón, son su hallazgo.
# Si les sobra tiempo: el CP-152 es «el juego del saldo» (bajar el saldo con «Y hoy ya transfirió» y probar el borde).

Característica: Sala 2 · Transferencias y saldo

  @CP-150
  Esquema del escenario: Transferencia exitosa de <monto> desde <producto> (<tecnica>)
    Dado que Ana tiene la sesión abierta
    Cuando transfiere <monto> desde <producto> a la cuenta 2000000001
    Entonces ve el comprobante «Transferencia exitosa» con «Total debitado: <total>»
    Y su saldo de <producto> queda en <saldo>

    Ejemplos:
      | monto    | producto | total    | saldo      | tecnica                  |
      | $100.000 | Ahorros  | $100.400 | $1.399.600 | partición válida, Ahorros |

  @CP-151
  Escenario: Transferir $500.000 deja Ahorros en $998.000
    Dado que Ana tiene la sesión abierta
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Entonces ve el mensaje «Transferencia exitosa»
    Y su saldo de Ahorros queda en $998.000

  @CP-152
  Esquema del escenario: El juego del saldo: transfirió <transferido> y recarga <monto>
    Dado que Ana tiene la sesión abierta
    Y hoy ya transfirió <transferido>
    Cuando recarga <monto> a un celular Claro 3001234567
    Entonces ve el mensaje «<mensaje>»
    Y su saldo de Ahorros sigue en <saldo>

    Ejemplos:
      | transferido | monto   | mensaje            | saldo   |
      | $1.450.000  | $50.000 | Saldo insuficiente | $44.200 |
