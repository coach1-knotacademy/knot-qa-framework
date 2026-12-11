# language: es
Característica: Recargas a celular

  @CP-651
  Esquema del escenario: Una recarga de <monto> sale con comprobante
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $<monto> a un celular Claro 3001234567
    Entonces ve el comprobante «Recarga exitosa» con «Valor: $<monto>»
    Y su saldo de Ahorros queda en $<saldo_final>
    Ejemplos:
      | monto  | saldo_final |
      | 1.000  | 1.499.000   |
      | 10.000 | 1.490.000   |
      | 50.000 | 1.450.000   |

  @CP-652
  Esquema del escenario: Rechazo de recarga por monto: <monto> (<tecnica>)
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $<monto> a un celular Claro 3001234567
    Entonces ve el mensaje «<mensaje>»
    Y su saldo de Ahorros sigue en $1.500.000
    Ejemplos:
      | monto   | mensaje                       | tecnica                             |
      | 999     | La recarga mínima es $1.000   | límite − 1 del mínimo               |
      | 100.001 | La recarga máxima es $100.000 | límite + 1 del maximo               |
      | 150.000 | La recarga máxima es $100.000 | Particion de equivalencia no valida |

  @CP-653
  Escenario: Una recarga superior a $50.000 requiere código de seguridad
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $50.001 a un celular Claro 3001234567
    Entonces el banco le pide el «Código de seguridad»
    Cuando confirma con el código que le llegó por SMS
    Entonces ve el comprobante con «Valor: $50.001»
    Y su saldo de Ahorros queda en $1.449.999

  @CP-654
  Esquema del escenario: Rechazo de recarga por número de celular invalido - <caso>
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $10.000 a un celular Claro <celular>
    Entonces ve el mensaje «El celular debe tener 10 dígitos y empezar por 3»
    Y su saldo de Ahorros sigue en $1.500.000

    Ejemplos:
      | celular     | caso                         |
      | 300123      | Número menor a 10 dígitos    |
      | 30012345678 | Número mayor a 10 dígitos    |
      | 2001234567  | Número que no comienza por 3 |

  @CP-655
  Escenario: Rechazo de recarga al superar el limite diario acumulado de $200.000
    Dado que Ana tiene la sesión abierta y hoy ya recargó $200.000
    Cuando recarga $10.000 a un celular Claro 3001234567
    Entonces ve el mensaje «Superaste el límite diario de recargas ($200.000)»

  @CP-656
  Esquema del escenario: Rechazo de recarga porque el operador <operador> no responde
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $10.000 a un celular <operador> 3000000504
    Entonces ve el mensaje «El operador no responde. Intenta más tarde.»
    Y su saldo de Ahorros sigue en $1.500.000
    Ejemplos:
      | operador |
      | Claro    |
      | Movistar |
      | Tigo     |
      | WOM      |

  @CP-657
  Escenario: Rechazo de recarga por codigo de seguridad incorrecto
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $50.001 a un celular Claro 3001234567
    Entonces el banco le pide el «Código de seguridad»
    Cuando confirma con un código equivocado
    Entonces ve el mensaje «Código incorrecto»

  @CP-658
  Escenario: Transferencia exitosa
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando transfiere $1.000 a la cuenta 2000000001
    Entonces ve el comprobante «Transferencia exitosa»
    Y su saldo de Ahorros queda en $1.498.060

  @CP-659
  Escenario: Rechazo de transferencia por monto no valido
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando transfiere $999 a la cuenta 2000000001
    Entonces ve el mensaje «El monto mínimo es $1.000»
    Y su saldo de Ahorros queda en $1.500.000
