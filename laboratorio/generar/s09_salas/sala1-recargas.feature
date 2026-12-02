# language: es
#
# SALA 1 · RECARGAS. La regla del banco:
#   - Monto: mínimo $1.000 y máximo $100.000. Más de $50.000 pide el «Código de seguridad».
#   - Límite diario de recargas: $200.000 (es «más de»: llegar justo a $200.000 pasa).
#   - Celular de 10 dígitos que empieza por 3. Operadores: Claro, Movistar, Tigo o WOM.
#   - El celular de prueba 3000000504 simula un operador que no responde.
# Mensajes exactos: «La recarga mínima es $1.000» · «La recarga máxima es $100.000»
#   · «Superaste el límite diario de recargas ($200.000)» · «El celular debe tener 10 dígitos y empezar por 3» · «Saldo insuficiente»
#
# 1) Calentamiento: ejecuten. El CP-140 sale verde y el CP-141 sale ROJO. ¿En qué caja va (sistema, script o ambiente)? Arréglenlo.
#    (El rojo sembrado no cuenta para la línea del chat: lo que cuenta es un rojo de SUS filas.)
# 2) Cada persona escribe al menos UNA fila (es su CP), con su técnica (límite − 1, límite, límite + 1, partición inválida). Antes de correr, revisen la tarjeta de trampas.
# 3) EL RETO: en esta regla hay un bug sembrado. Escriban la fila que lo prueba: si sale rojo y la regla les da la razón, es su hallazgo.

Característica: Sala 1 · Recargas

  @CP-140
  Esquema del escenario: Recarga rechazada por monto: <monto> (<tecnica>)
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga <monto> a un celular Claro 3001234567
    Entonces ve el mensaje «<mensaje>»
    Y su saldo de Ahorros sigue en $1.500.000

    Ejemplos:
      | monto | mensaje                     | tecnica               |
      | $999  | La recarga mínima es $1.000 | límite − 1 del mínimo |

  @CP-141
  Escenario: El límite diario: ya recargó $190.000 y recarga $20.000
    Dado que Ana tiene la sesión abierta y hoy ya recargó $190.000
    Cuando recarga $20.000 a un celular Claro 3001234567
    Entonces ve el mensaje «Superaste el límite diario de recargas»
