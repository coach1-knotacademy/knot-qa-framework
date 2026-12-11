# TAL COMO LLEGÓ del equipo (hoja «CASOS modelo GHERKIN»). No se ejecuta: es el punto de partida.
# La versión que corre es fondos.feature (mismos ID y mismas ideas; los cambios están en el reporte para negocio).

@CP-101
Escenario: Al intentar abrir un fondo sin tener uno activo el sistema informa contacto con asesor
Dado que Laura se ha registrado, tiene la sesión abierta y no cuenta con un Fondo
Cuando da clic en abrir fondo
Entonces el sistema indica el mensaje «Aún no cuentas con un Fondo, te contactaremos con un asesor».

@CP-102
Escenario: Al intentar Iniciar sesión y pertenecer a una lista restrictiva, el sistema informa contactarse con un asesor
Dado que Pedro ingreso a una lista restrictiva
Cuando intenta iniciar sesión con sus credenciales correctas
Entonces el sistema indica el mensaje «No es posible iniciar sesión, por favor contactar con un asesor».

@CP-103
Escenario: Al intentar abrir el fondo Crecer con un importe menor al mínimo el sistema muestra alerta
Dado que Camila tiene la sesión abierta
Cuando da clic en abrir fondo, selecciona el fondo Crecer e ingresa el importe de $2.550.000
Entonces el sistema indica el mensaje «El monto mínimo para el fondo Crecer es de $5.000.000, por favor seleccione otro fondo o contacte un asesor, gracias».

@CP-104
Escenario: Al consultar los rendimientos del fondo tras un mes el saldo refleja el 2% de ganancia
Dado que Laura tiene la sesión abierta y cuenta con un fondo con importe inicial de $2.500.000
Cuando consulta los rendimientos de su fondo tras haber transcurrido un mes
Entonces el sistema valida que los rendimientos para el fondo Digital es del 2% sobre el importe.
Y El saldo del fondo queda en $2.550.000.

@CP-105
Escenario: Al consultar los rendimientos de un fondo tras 5 meses el saldo refleja el 7% mensual compuesto
Dado que Roberto tiene la sesión abierta y cuenta con un fondo con importe inicial de $5.200.000
Cuando consulta los rendimientos de su fondo tras haber transcurrido 5 meses
Entonces el sistema valida que los rendimientos son del 7% mensual sobre el importe más los rendimientos acumulados.
Y El saldo del fondo queda en $7.293.269.

@CP-106
Escenario: Al simular un retiro antes de los 12 meses el sistema calcula el monto disponible con penalización
Dado que Roberto tiene la sesión abierta, un saldo de $7.293.269 y su fondo tiene restricción de retiro antes de 12 meses
Cuando ingresa al simulador para consultar el retiro de su dinero
Entonces el sistema calcula que el monto disponible a retirar es de $4.620.336.
Ejemplos
|Permanencia |Fondo      |Cobro / Penalización                               |
|<12meses    |Digital    |Retencion (10%del saldo) + 20% del aporte mensual  |
|<12meses    |Crecer     |Retencion (10% del saldo) + 50% del aporte mensual |
|=> 12 meses |cualquiera |Retención (10% del saldo)                          |
