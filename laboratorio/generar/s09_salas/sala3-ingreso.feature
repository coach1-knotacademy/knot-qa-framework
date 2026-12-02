# language: es
#
# SALA 3 · INGRESO Y CÓDIGO DE SEGURIDAD. La regla del banco:
#   - Para entrar: usuario y clave; el banco manda un código de 6 dígitos por SMS.
#   - Código equivocado: los intentos 1 y 2 dicen «Código incorrecto». Al tercero, ese código queda bloqueado
#     (aunque después se escriba el correcto).
#   - Un usuario bloqueado no puede entrar, lo escriba como lo escriba.
# Mensajes exactos: «Código incorrecto»
#   · «Superaste los 3 intentos con el código. Por seguridad lo bloqueamos: inicia sesión de nuevo para recibir uno nuevo»
#   · «Tu usuario está bloqueado. Comunícate con la línea de atención» · «Usuario o clave incorrectos»
# Usuarios de práctica: «ana», «luis» y «bloqueado» (la clave la pone el ejecutor: nunca va en el escenario).
#
# 1) Calentamiento: ejecuten. El CP-160 sale verde y el CP-161 sale ROJO. ¿En qué caja va (sistema, script o ambiente)? Arréglenlo.
#    (El rojo sembrado no cuenta para la línea del chat: lo que cuenta es un rojo de SUS filas.)
# 2) Cada persona escribe al menos UNA fila o escenario (es su CP): 2 intentos, 3 intentos, «3 equivocados y después el correcto»… Antes de correr, revisen la tarjeta de trampas.
# 3) EL RETO: en esta regla hay un bug sembrado. Escriban la fila que lo prueba: si sale rojo y la regla les da la razón, es su hallazgo.
# Si terminan: el ejemplo «Reglas nuevas del Banco Demo» (hora de corte y beneficiario nuevo) trae dos reglas más para diseñar filas.

Característica: Sala 3 · Ingreso y código de seguridad

  @CP-160
  Esquema del escenario: Código equivocado <veces> vez o veces (<tecnica>)
    Dado que Ana pidió entrar y le llegó el código por SMS
    Cuando escribe <veces> veces un código equivocado
    Entonces ve el mensaje «<mensaje>»

    Ejemplos:
      | veces | mensaje           | tecnica                    |
      | 1     | Código incorrecto | partición: menos de 3 intentos |

  @CP-161
  Escenario: Un usuario bloqueado no puede entrar
    Cuando intenta entrar con el usuario «bloqueado»
    Entonces ve el mensaje «Tu usuario está bloqueado»
