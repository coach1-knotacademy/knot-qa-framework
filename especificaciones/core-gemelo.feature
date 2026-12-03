# language: es
#
# Proyecto final · El core bancario GEMELO (de práctica): el flujo de un equipo de depósitos.
#
#   - Ingreso con usuario, filial, oficina y rol (la clave sale del ambiente: nunca va en el escenario).
#   - Consulta de cuentas: tipo, estado, moneda, saldo contable, retenido y disponible (disponible = contable − retenido).
#   - Notas crédito y débito con causa, monto y, si la causa lo exige, concepto.
#     Más de 50000.00 espera autorización y no mueve el saldo. Un débito nunca deja el disponible negativo.
#   - Apertura de cuenta para persona natural mayor de edad: una sola cuenta de Ahorros por moneda.
#
# Todo es de práctica: usuarios, oficinas, cédulas (99…) y cuentas (91…) son inventados. No es un sistema real
# ni lo imita: es un gemelo neutro del flujo, para escribir y ejecutar Gherkin sin código.
#
# Se ejecutan con el catálogo de pasos del core gemelo (laboratorio/catalogo-gemelo-core.js), un core nuevo por escenario.
# Revisar los escenarios:  npm.cmd run revisar-escenarios -- especificaciones/core-gemelo.feature

Característica: El core de depósitos de práctica
  Como líder de calidad del equipo de depósitos
  quiero probar el ingreso, la consulta, las notas y la apertura con el lenguaje del negocio
  para que negocio firme el esperado con saldos exactos antes de salir a producción

  # ───────────── Ingreso ─────────────

  @CP-701
  Esquema del escenario: Ingreso con filial, oficina y rol asignados: <usuario> en <oficina> como <rol>
    Dado que <usuario> tiene usuario en el core de pruebas
    Cuando <usuario> ingresa al core con la filial «<filial>», la oficina «<oficina>» y el rol «<rol>»
    Entonces ve el mensaje «Ingreso correcto»
    Y ve el indicador de ambiente «pruebas»

    Ejemplos:
      | usuario | filial        | oficina           | rol                                |
      | Marta   | Filial Centro | Oficina Principal | ADMINISTRADOR DEPOSITOS A LA VISTA |
      | Marta   | Filial Centro | Oficina Norte     | CONSULTA                           |
      | Andrés  | Filial Sur    | Oficina Sur       | CONSULTA                           |

  @CP-702
  Esquema del escenario: El ingreso se rechaza sin el acceso o el rol asignado: <usuario> en <filial> · <oficina> · <rol>
    Dado que <usuario> tiene usuario en el core de pruebas
    Cuando <usuario> intenta ingresar al core con la filial «<filial>», la oficina «<oficina>» y el rol «<rol>»
    Entonces ve el mensaje «<mensaje>»

    Ejemplos:
      | usuario | filial        | oficina           | rol                                | mensaje                                             |
      | Marta   | Filial Sur    | Oficina Sur       | CONSULTA                           | El usuario no pertenece a la filial seleccionada    |
      | Marta   | Filial Centro | Oficina Sur       | CONSULTA                           | La oficina no pertenece a la filial seleccionada    |
      | Andrés  | Filial Centro | Oficina Norte     | CONSULTA                           | El usuario no tiene acceso a la oficina seleccionada |
      | Andrés  | Filial Centro | Oficina Principal | ADMINISTRADOR DEPOSITOS A LA VISTA | El usuario no tiene asignado el rol seleccionado    |

  # ───────────── Consulta de cuentas ─────────────

  @CP-703
  Esquema del escenario: Consulta de la cuenta <cuenta>: <producto> en estado <estado>
    Dado que Marta es operadora de depósitos
    Cuando consulta la cuenta <cuenta>
    Entonces ve la cuenta de <producto> en <moneda> en estado «<estado>»
    Y el saldo disponible es <disponible>

    Ejemplos:
      | cuenta     | producto  | moneda  | estado    | disponible |
      | 9100000001 | Ahorros   | PESOS   | Activa    | 1500000.00 |
      | 9100000002 | Corriente | PESOS   | Activa    | 35000.00   |
      | 9100000003 | Ahorros   | DOLARES | Activa    | 8000.00    |
      | 9100000005 | Ahorros   | PESOS   | Inactiva  | 45000.00   |
      | 9100000006 | Corriente | PESOS   | Bloqueada | 12000.00   |
      | 9100000007 | Ahorros   | DOLARES | Cancelada | 0.00       |

  @CP-704
  Escenario: Con retención, el disponible es el contable menos lo retenido
    Dado que Marta es operadora de depósitos
    Cuando consulta la cuenta 9100000004
    Entonces el saldo contable es 30000.00
    Y el saldo retenido es 10000.00
    Y el saldo disponible es 20000.00

  @CP-705
  Escenario: Una cuenta que no existe
    Dado que Andrés solo tiene el rol de consulta
    Cuando consulta la cuenta 9100009999
    Entonces ve el mensaje «Cuenta no encontrada»

  # ───────────── Notas crédito y débito ─────────────

  @CP-706
  Escenario: Una nota crédito con decimales sube el disponible
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000001 tiene disponible 1500000.00
    Cuando registra una nota de crédito por 25000.50 con la causa «101 - Depósito en efectivo»
    Entonces la nota queda «Aplicada»
    Y el saldo disponible queda en 1525000.50

  @CP-707
  Escenario: Una nota débito baja el disponible
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000002 tiene disponible 35000.00
    Cuando registra una nota de débito por 12500.25 con la causa «201 - Retiro en ventanilla»
    Entonces la nota queda «Aplicada»
    Y el saldo disponible queda en 22499.75

  @CP-708
  Esquema del escenario: Umbral de autorización de 50000.00: nota crédito por <monto>
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000001 tiene disponible 1500000.00
    Cuando registra una nota de crédito por <monto> con la causa «101 - Depósito en efectivo»
    Entonces la nota queda «<estado>»
    Y el saldo disponible queda en <disponible>

    Ejemplos:
      | monto     | estado                    | disponible |
      | 50000.00  | Aplicada                  | 1550000.00 |
      | 50000.01  | Pendiente de autorización | 1500000.00 |
      | 120000.00 | Pendiente de autorización | 1500000.00 |

  @CP-709
  Esquema del escenario: Débito en el borde del disponible: <monto> con 35000.00 disponibles
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000002 tiene disponible 35000.00
    Cuando registra una nota de débito por <monto> con la causa «201 - Retiro en ventanilla»
    Entonces ve el mensaje «<mensaje>»
    Y el saldo disponible queda en <disponible>

    Ejemplos:
      | monto    | mensaje                                                   | disponible |
      | 34999.99 | Nota registrada correctamente                             | 0.01       |
      | 35000.00 | Nota registrada correctamente                             | 0.00       |
      | 35000.01 | Fondos insuficientes: el saldo disponible no cubre la nota | 35000.00   |

  @CP-710
  Esquema del escenario: Débito en una cuenta con retención: <monto> con 20000.00 disponibles
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000004 tiene saldo contable 30000.00, retenido 10000.00 y disponible 20000.00
    Cuando registra una nota de débito por <monto> con la causa «201 - Retiro en ventanilla»
    Entonces ve el mensaje «<mensaje>»
    Y el saldo disponible queda en <disponible>

    Ejemplos:
      | monto    | mensaje                                                   | disponible |
      | 20000.00 | Nota registrada correctamente                             | 0.00       |
      | 25000.00 | Fondos insuficientes: el saldo disponible no cubre la nota | 20000.00   |

  @CP-711
  Esquema del escenario: El estado de la cuenta manda: nota <tipo> en la cuenta <estado>
    Dado que Marta es operadora de depósitos
    Cuando registra una nota de <tipo> a la cuenta <cuenta> por 100.00 con la causa «<causa>»
    Entonces ve el mensaje «<mensaje>»
    Y el saldo disponible queda en <disponible>

    Ejemplos:
      | estado    | cuenta     | tipo    | causa                     | mensaje                                           | disponible |
      | Bloqueada | 9100000006 | débito  | 201 - Retiro en ventanilla | La cuenta está bloqueada y no admite notas débito | 12000.00   |
      | Bloqueada | 9100000006 | crédito | 101 - Depósito en efectivo | Nota registrada correctamente                     | 12100.00   |
      | Inactiva  | 9100000005 | débito  | 201 - Retiro en ventanilla | La cuenta está inactiva y no admite notas débito  | 45000.00   |
      | Cancelada | 9100000007 | crédito | 101 - Depósito en efectivo | La cuenta está cancelada y no admite notas        | 0.00       |

  @CP-712
  Esquema del escenario: La causa tiene que servir para el tipo de nota: <causa> en una nota <tipo>
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000001 tiene disponible 1500000.00
    Cuando registra una nota de <tipo> por 100.00 con la causa «<causa>» y el concepto «Prueba de causa»
    Entonces ve el mensaje «<mensaje>»
    Y el saldo disponible sigue en 1500000.00

    Ejemplos:
      | tipo    | causa                                     | mensaje                                  |
      | débito  | 101 - Depósito en efectivo                | La causa 101 no aplica para notas débito  |
      | crédito | 201 - Retiro en ventanilla                | La causa 201 no aplica para notas crédito |
      | crédito | 402 - Transferencia enviada al exterior   | La causa 402 no aplica para notas crédito |
      | débito  | 416 - Transferencia recibida del exterior | La causa 416 no aplica para notas débito  |

  @CP-713
  Esquema del escenario: La causa <causa> exige concepto
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000001 tiene disponible 1500000.00
    Cuando registra una nota de <tipo> por 3000.00 con la causa «<causa>»
    Entonces ve el mensaje «La causa <codigo> exige concepto»
    Y el saldo disponible sigue en 1500000.00

    Ejemplos:
      | tipo    | causa                                     | codigo |
      | crédito | 416 - Transferencia recibida del exterior | 416    |
      | débito  | 402 - Transferencia enviada al exterior   | 402    |
      | débito  | 210 - Ajuste en contra del cliente        | 210    |

  @CP-714
  Escenario: Transferencia recibida del exterior con su concepto
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000003 tiene disponible 8000.00
    Cuando registra una nota de crédito por 1250.40 con la causa «416 - Transferencia recibida del exterior» y el concepto «Giro familiar de práctica»
    Entonces la nota queda «Aplicada»
    Y el saldo disponible queda en 9250.40

  @CP-715
  Esquema del escenario: Monto que no vale: <monto>
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000002 tiene disponible 35000.00
    Cuando registra una nota de crédito por <monto> con la causa «101 - Depósito en efectivo»
    Entonces ve el mensaje «<mensaje>»
    Y el saldo disponible sigue en 35000.00

    Ejemplos:
      | monto   | mensaje                            |
      | 0.00    | El monto debe ser mayor que cero   |
      | -50.00  | El monto debe ser mayor que cero   |
      | 100.555 | El monto admite máximo 2 decimales |

  @CP-716
  Escenario: El rol de consulta no registra notas
    Dado que Andrés solo tiene el rol de consulta
    Y que la cuenta 9100000001 tiene disponible 1500000.00
    Cuando registra una nota de crédito por 100.00 con la causa «101 - Depósito en efectivo»
    Entonces ve el mensaje «El rol de la sesión no tiene permiso para registrar notas»
    Y el saldo disponible sigue en 1500000.00

  @CP-717
  Escenario: Una nota crédito en una cuenta con retención sube el disponible
    Dado que Marta es operadora de depósitos
    Y que la cuenta 9100000004 tiene saldo contable 30000.00, retenido 10000.00 y disponible 20000.00
    Cuando registra una nota de crédito por 5000.00 con la causa «101 - Depósito en efectivo»
    Entonces el saldo contable queda en 35000.00
    Y el saldo disponible queda en 25000.00

  # ───────────── Apertura de cuentas ─────────────

  @CP-718
  Escenario: Apertura de una cuenta de Ahorros para un cliente sin cuentas
    Dado que Marta es operadora de depósitos
    Y que el cliente con cédula 9900000005 no tiene cuentas
    Cuando abre una cuenta de Ahorros en PESOS para la cédula 9900000005 con el oficial «Oficial Demo 1»
    Entonces ve el mensaje «Cuenta creada correctamente»
    Y la cuenta nueva aparece en la consulta como Ahorros en PESOS en estado «Activa»

  @CP-719
  Esquema del escenario: La cuenta abierta aparece en la consulta: <producto> en <moneda>, categoría <categoria>
    Dado que Marta es operadora de depósitos
    Y que el cliente con cédula 9900000005 no tiene cuentas
    Cuando abre una cuenta de <producto> en <moneda> para la cédula 9900000005 con el oficial «Oficial Demo 2» y la categoría «<categoria>»
    Entonces ve el mensaje «Cuenta creada correctamente»
    Y la cuenta nueva aparece en la consulta como <producto> en <moneda> en estado «Activa»

    Ejemplos:
      | producto  | moneda  | categoria    |
      | Ahorros   | DOLARES | Nómina       |
      | Ahorros   | PESOS   | Preferencial |
      | Corriente | PESOS   | Estándar     |
      | Corriente | DOLARES | Nómina       |
      | Corriente | PESOS   | Preferencial |

  @CP-720
  Esquema del escenario: Cliente que no puede abrir cuenta: <cedula> <condicion>
    Dado que Marta es operadora de depósitos
    Y que el cliente con cédula <cedula> <condicion>
    Cuando abre una cuenta de Ahorros en PESOS para la cédula <cedula> con el oficial «Oficial Demo 1»
    Entonces ve el mensaje «<mensaje>»

    Ejemplos:
      | cedula     | condicion                  | mensaje                                                 |
      | 9900000003 | es menor de edad           | El cliente debe ser mayor de edad para abrir la cuenta  |
      | 9900000004 | está en lista restrictiva  | Cliente en lista restrictiva: no se puede abrir la cuenta |
      | 9900000007 | es persona jurídica        | Solo se abren cuentas a persona natural                 |

  @CP-721
  Escenario: Quien cumple 18 años hoy ya puede abrir su cuenta
    Dado que Marta es operadora de depósitos
    Y que el cliente con cédula 9900000006 cumple 18 años hoy
    Cuando abre una cuenta de Ahorros en PESOS para la cédula 9900000006 con el oficial «Oficial Demo 1»
    Entonces ve el mensaje «Cuenta creada correctamente»
    Y la cuenta nueva aparece en la consulta como Ahorros en PESOS en estado «Activa»

  @CP-722
  Esquema del escenario: Una sola cuenta de Ahorros por moneda, la abra el oficial que la abra: <oficial>
    Dado que Marta es operadora de depósitos
    Y que el cliente con cédula 9900000002 ya tiene una cuenta de Ahorros en DOLARES
    Cuando abre una cuenta de Ahorros en DOLARES para la cédula 9900000002 con el oficial «<oficial>»
    Entonces ve el mensaje «El cliente ya tiene una cuenta de Ahorros en DOLARES»
    Y el cliente con cédula 9900000002 sigue con 1 cuenta de Ahorros en DOLARES

    Ejemplos:
      | oficial        |
      | Oficial Demo 1 |
      | Oficial Demo 2 |

  @CP-723
  Esquema del escenario: El oficial tiene que ser de la oficina de la sesión: <oficial> desde la <oficina>
    Dado que Marta es operadora de depósitos en la «<oficina>»
    Cuando abre una cuenta de Ahorros en PESOS para la cédula 9900000005 con el oficial «<oficial>»
    Entonces ve el mensaje «<mensaje>»

    Ejemplos:
      | oficina           | oficial        | mensaje                                           |
      | Oficina Principal | Oficial Demo 3 | El oficial no pertenece a la oficina de la sesión |
      | Oficina Norte     | Oficial Demo 3 | Cuenta creada correctamente                       |
      | Oficina Norte     | Oficial Demo 1 | El oficial no pertenece a la oficina de la sesión |

  @CP-724
  Escenario: El rol de consulta no abre cuentas
    Dado que Andrés solo tiene el rol de consulta
    Y que el cliente con cédula 9900000005 no tiene cuentas
    Cuando abre una cuenta de Ahorros en PESOS para la cédula 9900000005 con el oficial «Oficial Demo 1»
    Entonces ve el mensaje «El rol de la sesión no tiene permiso para abrir cuentas»
    Y el cliente con cédula 9900000005 tiene 0 cuentas de Ahorros en PESOS
