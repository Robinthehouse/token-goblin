#!/usr/bin/env node
/**
 * Launch electron-vite with a clean Electron environment.
 *
 * Electron-based editors (VS Code, Cursor, Claude Code) run their integrated
 * terminals with `ELECTRON_RUN_AS_NODE=1` set. Inherited by a child Electron
 * process, that flag makes it boot as plain Node: no window, no GUI, and
 * `require('electron')` resolves to the npm helper package instead of the
 * built-in module — which surfaces as a baffling
 * "Cannot read properties of undefined (reading 'app')".
 *
 * Doing the cleanup here rather than with `env -u` in the npm script keeps it
 * working on Windows too.
 */
import { spawn } from 'node:child_process';

const env = { ...process.env };
delete env['ELECTRON_RUN_AS_NODE'];

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('usage: electron-env.mjs <electron-vite-command> [...args]');
  process.exit(1);
}

const child = spawn('electron-vite', args, {
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
