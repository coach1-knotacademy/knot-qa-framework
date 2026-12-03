/**
 * TALLER (dic.) · EL CIERRE de la ejecución real (globalTeardown, solo cuando se pide --project=toolshop-taller).
 *
 * Lo normal es que el reporte salga del test.afterAll del spec. Pero si un caso se quedó sin tiempo y no alcanzó
 * a dejar su resultado, ese afterAll no lo encuentra y no envía nada. Este cierre corre UNA vez, al final de todo
 * y en el proceso principal: si el reporte no salió, lo arma con lo que hay y marca en rojo los casos sin resultado.
 */
import * as fs from 'fs';
import { CARPETA_CORRIDA, catalogo, enviarReporte, hayFuente, leerFuente } from './corrida';

export default async function alTerminar(): Promise<void> {
  // Sin carpeta de la corrida, no hay nada pendiente (el afterAll ya envió el reporte, o no se corrió ningún caso).
  if (!fs.existsSync(CARPETA_CORRIDA) || !hayFuente()) return;
  const fuente = leerFuente();
  if (fuente.vacio) return;
  await enviarReporte(catalogo.casos(fuente.texto), fuente, { completarFaltantes: true });
}
