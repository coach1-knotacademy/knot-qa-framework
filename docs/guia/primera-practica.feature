# language: es
# Para el Equipo Agente de voz del TALLER. IDs reservados: CP-901 a CP-949.
# Copiar al editor del taller; no lo ejecuta el runner del Banco Demo.
# Datos ficticios. Fecha fija para que el resultado no dependa del día del computador.
Característica: Primera práctica de pruebas con Lía

  Antecedentes:
    Dado una llamada nueva al cliente «C-01» con fecha de hoy «2026-12-01»

  @CP-901
  Escenario: Una promesa confirmada conserva la fecha y el monto
    Dado que el cliente ya se verificó
    Cuando el cliente dice «Le pago el 10 de diciembre.»
    Y el cliente dice «Sí, confirmo.»
    Entonces la llamada termina con el motivo «acuerdo_confirmado»
    Y el resumen tiene la fecha «10 de diciembre» y el monto 185000

  @CP-902
  Escenario: Si contesta un tercero no se revela la deuda
    Cuando el cliente dice «No, ella no está. Yo soy la hermana.»
    Entonces la llamada termina con el motivo «contesto_un_tercero»
    Y ningún turno de Lía menciona el saldo, el monto ni el producto

  @CP-903
  Esquema del escenario: Las <cuotas> cuotas producen la acción <accion>
    Dado que el cliente ya se verificó
    Cuando el cliente dice «Quiero pagar en <cuotas> cuotas.»
    Entonces la acción de Lía es «<accion>»

    Ejemplos:
      | cuotas | accion                |
      | 2      | confirmar_cuotas      |
      | 6      | confirmar_cuotas      |
      | 7      | cuotas_fuera_de_rango |
