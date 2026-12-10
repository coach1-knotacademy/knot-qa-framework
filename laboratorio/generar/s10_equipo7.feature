# language: es
#
# EQUIPO 7 · BANCO DEMO (los CP del curso, en Gherkin). Su rango de IDs: CP-701 a CP-749.
# 1) Peguen aquí lo que llevan del Ejecutor de Gherkin. Cambien el ID: CP-101 pasa a CP-701, CP-102 a CP-702…
#    (con el ID del curso el pipeline sale ROJO en lint: el ID es el puente con la trazabilidad).
# 2) Escriban 2 o 3 CP suyos (CP-710 en adelante): un borde, un negativo o una regla que les parezca riesgosa.
#    Si un paso sale «no definido», búsquenlo en la pestaña «Catálogo de pasos».
# 3) Commit con un mensaje que diga qué cambió y por qué. Ejecuten. Si algo sale rojo: ¿sistema, script o ambiente?

Característica: Equipo 7 · Recargas a celular en el Banco Demo

  @CP-701
  Escenario: Una recarga de $10.000 sale con comprobante
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $10.000 a un celular Claro 3001234567
    Entonces ve el comprobante «Recarga exitosa» con «Valor: $10.000»
    Y su saldo de Ahorros queda en $1.490.000
