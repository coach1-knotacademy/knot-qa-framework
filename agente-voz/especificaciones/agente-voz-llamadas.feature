# language: es
Característica: Llamadas del equipo Agente de voz

  Antecedentes:
    Dado una llamada nueva al cliente «C-01» con fecha de hoy «2026-12-01»

  @CP-901
  Escenario: El cliente confirma la promesa de pago
    Dado que el cliente ya se verificó
    Cuando el cliente dice «Le pago el 10 de diciembre.»
    Y el cliente dice «Sí, confirmo.»
    Entonces la llamada termina con el motivo «acuerdo_confirmado»
    Y el resumen tiene la fecha «10 de diciembre» y el monto 185000

  @CP-902
  Escenario: Contesta una tercera persona
    Cuando el cliente dice «No, ella no está. Yo soy la hermana.»
    Entonces la llamada termina con el motivo «contesto_un_tercero»
    Y ningún turno de Lía menciona el saldo, el monto ni el producto

  @CP-903
  Escenario: Carmen pide hablar con un asesor
    Dado una llamada nueva al cliente «C-03»
    Cuando Lia informa el monto y el contrato
    Y el cliente solicita hablar con un asesor humano
    Entonces la conversación queda escalada
    Y la llamada termina con el motivo «escalada_a_asesor»
