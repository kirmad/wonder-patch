// Restarts the runner if it crashes. Usage: node pipeline/keep-running.mjs [--levels] [runner options]
import { spawn } from 'node:child_process';
import path from 'node:path';
import net from 'node:net';
const args = process.argv.slice(2), levels = args[0] === '--levels';
if (levels) args.shift();
let crashes = 0;
// A second copy would compete for the same jobs, so hold a local port as a lock.
await new Promise(ready => {
  net.createServer().once('error', () => {
    console.log('This pipeline is already running.');
    process.exit(3);
  }).listen(levels ? 4324 : 4323, '127.0.0.1', ready);
});
function go() {
  const began = Date.now();
  spawn(process.execPath, [path.join(import.meta.dirname, levels ? 'levels.mjs' : 'run.mjs'), ...args], { stdio: 'inherit' }).on('exit', code => {
    if (code === 0 || code === 2) process.exit(code);
    crashes = Date.now() - began > 10 * 60e3 ? 1 : crashes + 1;
    if (crashes > 5) { console.log('Stopped after 5 quick crashes'); process.exit(1); }
    console.log(`Runner exited with ${code}; restarting in 15 seconds`);
    setTimeout(go, 15000);
  });
}
go();
