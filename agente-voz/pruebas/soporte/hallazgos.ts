import { test } from '@playwright/test';

/**
 * Marca una prueba que DEBE fallar porque encontró un defecto conocido (igual que src/soporte/hallazgos.ts de la raíz,
 * copiado aquí para no cargar otro @playwright/test).
 *
 * La prueba se escribe con el resultado CORRECTO. Como el defecto existe, falla, y Playwright la cuenta como
 * «falla esperada»: la suite queda en verde y el hallazgo queda registrado. Si algún día lo corrigen, la prueba pasa
 * y Playwright avisa: es hora de quitar la marca. Se llama JUSTO antes de la aserción que muestra el defecto, para que
 * un error en la preparación siga siendo un rojo de verdad.
 */
export function hallazgoEsperado(id: string, descripcion: string): void {
  test.info().annotations.push({ type: 'hallazgo', description: `${id}: ${descripcion}` });
  test.fail();
}
