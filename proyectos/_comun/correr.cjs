#!/usr/bin/env node
/*
 * Corre las pruebas de un proyecto y arma su entrega (aunque haya rojos: un rojo también es un resultado).
 *   node proyectos/_comun/correr.cjs proyectos/<proyecto> [argumentos de playwright]
 */
const { spawnSync } = require('child_process');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Uso: node proyectos/_comun/correr.cjs proyectos/<proyecto>'); process.exit(2); }
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const pruebas = spawnSync(npx, ['playwright', 'test', '-c', dir, ...process.argv.slice(3)], { stdio: 'inherit', shell: process.platform === 'win32' });
const entrega = spawnSync(process.execPath, [path.join(__dirname, 'entregar.cjs'), dir], { stdio: 'inherit' });
process.exit(entrega.status || 0);
