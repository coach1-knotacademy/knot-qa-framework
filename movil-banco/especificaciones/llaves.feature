# language: es
# Proyecto final · Equipo Llaves · app Android del Banco Demo (movil-banco/).
# Rango de IDs del equipo: CP-881 a CP-899. Los CP-881 a CP-885 son los ejemplos trabajados (ya corren en tests/llaves.spec.ts).
# Del CP-886 en adelante: sus casos. Las reglas y los supuestos están en README.md.

Característica: Llaves y pagos programados en la app del Banco Demo
  Como clienta del Banco Demo
  Quiero recibir y enviar dinero con llaves desde mi celular
  Para pagar sin pedir ni dar números de cuenta

  @CP-881 @humo
  Escenario: Ana ingresa con el código de seguridad que le llega por SMS
    Dado que Ana abre la app del Banco Demo
    Cuando ingresa con su usuario, su clave y el código del SMS
    Entonces ve sus cuentas con Ahorros en $1.500.000

  @CP-882
  Escenario: Ana crea su llave de celular hacia la cuenta Corriente
    Dado que Ana ingresó a la app
    Cuando crea la llave de celular 3104567890 hacia Corriente 1000000002
    Entonces ve «Llave 3104567890 creada. Ya puedes recibir pagos en la cuenta 1000000002»
    Y la llave 3104567890 aparece en «Mis llaves»

  @CP-883
  Escenario: Ana envía $100.000 a la llave de Carlos y paga el 4x1000
    Dado que Ana ingresó a la app
    Cuando envía $100.000 desde Ahorros a la llave 3001234567
    Entonces antes de enviar ve que le paga a «Carlos R*** M***» de «Banco Aliado»
    Y el comprobante dice «Envío exitoso» con 4x1000 de $400 y total debitado de $100.400
    Y Ahorros queda en $1.399.600

  @CP-884
  Escenario: Una llave que no existe no deja continuar
    Dado que Ana ingresó a la app
    Cuando intenta enviar $50.000 a la llave 3000000000
    Entonces ve «La llave no existe. Revisa que esté bien escrita»

  @CP-885
  Escenario: Un pago programado se aplica el día del pago
    Dado que Ana ingresó a la app
    Y programó $50.000 desde Corriente a la llave @TIENDA2024 para el 2026-12-02
    Cuando pasa 1 día en el reloj de pruebas
    Entonces el pago N.º 1 queda «Pagado»
    Y Corriente queda en $200.000
