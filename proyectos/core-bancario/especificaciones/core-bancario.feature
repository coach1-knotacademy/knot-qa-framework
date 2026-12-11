# language: es
# Versión ejecutable de los casos del equipo (los recibidos están en recibido-v1.feature).
# Mismos ID y mismas frases: los pasos del equipo ya eran declarativos y se dejaron tal cual.
# Lo único que cambia son los DATOS. Cada Esquema tiene dos bloques de Ejemplos:
#   - «Datos tal como llegaron» (@pregunta-negocio): los del equipo, que no coinciden con el ambiente de pruebas;
#   - «Datos del core de práctica»: los saldos y las causas que el ambiente sí tiene.
@Core @Cuentas
Característica: Autenticación en el core y consulta de cuentas y saldos disponibles
  Como analista
  Quiero iniciar sesión en el core bancario y consultar las cuentas de un cliente
  Para visualizar sus cuentas asociadas y verificar el saldo disponible

  Antecedentes:
    Dado que Marta tiene un usuario activo en el core bancario

  @CP-751 @SmokeTest @LoginExitoso
  Escenario: Ingreso al core con filial, oficina y rol asignados
    Cuando Marta inicia sesión con la filial "FILIAL CENTRO", la oficina "OFICINA PRINCIPAL" y el rol "ADMINISTRADOR DEPOSITOS A LA VISTA"
    Entonces visualiza el perfil activo "ADMINISTRADOR DEPOSITOS A LA VISTA" en la sesión

  @CP-752 @ConsultaSaldo @Parametrizado
  Esquema del escenario: Consultar saldo disponible de la cuenta <numero_cuenta> en <moneda>
    Dado que Marta ingresó al core con la filial "FILIAL CENTRO", la oficina "OFICINA PRINCIPAL" y el rol "ADMINISTRADOR DEPOSITOS A LA VISTA"
    Cuando consulta la cuenta "<numero_cuenta>" de tipo "<tipo_cuenta>" en "<moneda>"
    Entonces visualiza la cuenta en estado "<estado>" con un saldo disponible de "<saldo_esperado>"

    @pregunta-negocio
    Ejemplos: Datos tal como llegaron
      | numero_cuenta | tipo_cuenta | moneda  | estado | saldo_esperado |
      | 9100000003    | Ahorros     | DOLARES | Activa | 1500.00        |
      | 9100000002    | Corriente   | PESOS   | Activa | 500000.00      |

    Ejemplos: Datos del core de práctica
      | numero_cuenta | tipo_cuenta | moneda  | estado | saldo_esperado |
      | 9100000003    | Ahorros     | DOLARES | Activa | 8000.00        |
      | 9100000002    | Corriente   | PESOS   | Activa | 35000.00       |

  @CP-753 @NotaCreditoDebito
  Esquema del escenario: Aplicar <tipo_transaccion> en la cuenta <numero_cuenta>
    Dado que Marta ingresó al core con la filial "FILIAL CENTRO", la oficina "OFICINA PRINCIPAL" y el rol "ADMINISTRADOR DEPOSITOS A LA VISTA"
    Y la cuenta "<numero_cuenta>" tiene un saldo disponible inicial de "<saldo_inicial>"
    Cuando aplica una "<tipo_transaccion>" por "<monto>" con causa "<causa>" y concepto "<concepto>"
    Entonces el nuevo saldo disponible de la cuenta es "<saldo_final>"

    @pregunta-negocio
    Ejemplos: Datos tal como llegaron
      | numero_cuenta | saldo_inicial | tipo_transaccion | causa                       | monto    | concepto | saldo_final |
      | 9100000001    | 50000.00      | NOTA DE CREDITO  | 416 - Recibido del exterior | 20000.00 | PRUEBA   | 70000.00    |
      | 9100000002    | 50000.00      | NOTA DE DEBITO   | 402 - Enviado al exterior   | 10000.00 | PRUEBA   | 40000.00    |

    Ejemplos: Datos del core de práctica
      | numero_cuenta | saldo_inicial | tipo_transaccion | causa                                     | monto    | concepto | saldo_final |
      | 9100000001    | 1500000.00    | NOTA DE CREDITO  | 416 - Transferencia recibida del exterior | 20000.00 | PRUEBA   | 1520000.00  |
      | 9100000002    | 35000.00      | NOTA DE DEBITO   | 402 - Transferencia enviada al exterior   | 10000.00 | PRUEBA   | 25000.00    |
