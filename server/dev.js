import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const server = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
  cwd: rootDir,
  stdio: 'inherit',
});

const vite = spawn(
  process.execPath,
  [path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js')],
  {
    cwd: rootDir,
    stdio: 'inherit',
  }
);

function shutdown(code = 0) {
  server.kill();
  vite.kill();
  process.exit(code);
}

server.on('exit', (code) => {
  if (code && code !== 0) shutdown(code);
});

vite.on('exit', (code) => {
  shutdown(code ?? 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
