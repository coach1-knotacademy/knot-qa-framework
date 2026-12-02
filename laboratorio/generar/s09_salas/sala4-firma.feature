# language: es
#
# SALA 4 · FIRMA CON TARJETA DE COORDENADAS. La regla del banco:
#   - Quien firma con tarjeta de coordenadas: toda transferencia de MÁS de $200.000 pide una coordenada (A1 a H8).
#   - La coordenada la ELIGE EL BANCO en cada transferencia: no la elige el tester ni va en la tabla.
#   - El valor tiene 3 dígitos. Un valor con otro formato no cuenta como intento.
#   - Al tercer valor equivocado la tarjeta queda bloqueada: ni el valor correcto la desbloquea.
#   - Hasta firmar, el saldo no se mueve. Las reglas de siempre (saldo, tope diario) van antes que la firma.
# Mensajes exactos: «Coordenada incorrecta» · «El valor de la coordenada tiene 3 dígitos»
#   · «Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención»
# Los pasos de la firma están en la pestaña «Catálogo de pasos», grupo «Firma con tarjeta de coordenadas».
#
# 1) Calentamiento: ejecuten. El CP-170 sale verde y el CP-171 sale ROJO. ¿En qué caja va (sistema, script o ambiente)? Arréglenlo.
#    (El rojo sembrado no cuenta para la línea del chat: lo que cuenta es un rojo de SUS filas.)
# 2) Cada persona escribe al menos UNA fila o escenario (es su CP): otra coordenada, formato, tercer intento, el umbral ($200.000 / $200.001)…
# 3) EL RETO: con la tarjeta bloqueada, ¿debería pasar una transferencia de $100.000? ¿Es regla o es bug? Escriban el caso.

Característica: Sala 4 · Firma con tarjeta de coordenadas

  @CP-170
  Esquema del escenario: Firma rechazada: <caso>
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma <firma>
    Entonces ve el mensaje «<mensaje>»
    Y su saldo de Ahorros sigue en $1.500.000

    Ejemplos:
      | caso             | firma                   | mensaje               |
      | valor equivocado | con un valor equivocado | Coordenada incorrecta |

  @CP-171
  Escenario: Transferencia exitosa con firma por coordenada (primer borrador)
    Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
    Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001
    Y firma con la coordenada A4 que le pidió el banco
    Entonces ve el comprobante «Transferencia exitosa»
