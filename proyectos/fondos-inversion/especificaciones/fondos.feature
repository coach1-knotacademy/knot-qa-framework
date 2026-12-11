# language: es
# Versión ejecutable de los casos del equipo (los recibidos están en recibido-v1.feature).
# Mismos ID y mismas ideas. Cambia el estilo (lo que hace el cliente, sin clics) y se escribe el dato que faltaba
# para que cada Entonces se pueda verificar. Lo que se supuso está marcado en el reporte para negocio.

Característica: Aportes y retiros en fondos de inversión
  Como cliente con fondos de inversión
  Quiero abrir fondos, consultar sus rendimientos y simular un retiro
  Para decidir cuándo y cuánto retirar sin sorpresas

  @CP-101
  Escenario: Un cliente sin fondo activo no puede abrir uno en línea: lo contacta un asesor
    Dado que Laura tiene la sesión abierta y no cuenta con un fondo
    Cuando intenta abrir un fondo
    Entonces ve el mensaje «Aún no cuentas con un Fondo, te contactaremos con un asesor»

  @CP-102
  Escenario: Un cliente en lista restrictiva no puede iniciar sesión
    Dado que Pedro está en una lista restrictiva
    Cuando intenta iniciar sesión con sus credenciales correctas
    Entonces ve el mensaje «No es posible iniciar sesión, por favor contactar con un asesor»

  @CP-103
  Escenario: Abrir el fondo Crecer con menos del mínimo muestra una alerta y no abre el fondo
    Dado que Camila tiene la sesión abierta y ya cuenta con un fondo activo
    Cuando intenta abrir el fondo Crecer con $2.550.000
    Entonces ve el mensaje «El monto mínimo para el fondo Crecer es de $5.000.000, por favor seleccione otro fondo o contacte un asesor, gracias»
    Y sigue con 1 fondo activo

  @CP-104
  Escenario: Tras un mes, el fondo Digital rinde el 2% sobre el importe
    Dado que Laura tiene la sesión abierta y un fondo Digital con importe inicial de $2.500.000
    Cuando consulta los rendimientos de su fondo después de 1 mes
    Entonces ve una tasa del 2% mensual y un rendimiento de $50.000
    Y el saldo del fondo queda en $2.550.000

  @CP-105
  Escenario: Tras 5 meses, el fondo Crecer rinde el 7% mensual compuesto
    Dado que Roberto tiene la sesión abierta y un fondo Crecer con importe inicial de $5.200.000
    Cuando consulta los rendimientos de su fondo después de 5 meses
    Entonces ve una tasa del 7% mensual y un rendimiento acumulado de $2.093.269
    Y el saldo del fondo queda en $7.293.269

  @CP-106 @pregunta-negocio
  Escenario: Simular un retiro antes de los 12 meses, con los datos tal como llegaron
    Dado que Roberto tiene la sesión abierta y un fondo Crecer con saldo de $7.293.269 y 5 meses de permanencia
    Cuando simula el retiro de su dinero
    Entonces el monto disponible a retirar es de $4.620.336

  @CP-106
  Esquema del escenario: Simular un retiro del fondo <fondo> con <permanencia> meses de permanencia (<regla>)
    Dado que Roberto tiene la sesión abierta y un fondo <fondo> con saldo de $7.293.269, <permanencia> meses de permanencia y un aporte mensual de $1.000.000
    Cuando simula el retiro de su dinero
    Entonces ve una retención de $729.327 y una penalización de <penalizacion>
    Y el monto disponible a retirar es de <disponible>

    Ejemplos:
      | fondo   | permanencia | penalizacion | disponible | regla                                   |
      | Digital | 5           | $200.000     | $6.363.942 | menos de 12 meses: 10% + 20% del aporte |
      | Crecer  | 5           | $500.000     | $6.063.942 | menos de 12 meses: 10% + 50% del aporte |
      | Crecer  | 11          | $500.000     | $6.063.942 | límite − 1: todavía con penalización    |
      | Crecer  | 12          | $0           | $6.563.942 | límite: 12 meses, solo la retención     |
      | Digital | 12          | $0           | $6.563.942 | 12 meses o más, cualquier fondo         |
