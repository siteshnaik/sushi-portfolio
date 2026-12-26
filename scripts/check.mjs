// Builds, then runs the given Firefox tests. Agents queue on a lock so only one
// build and one browser run at a time.  Usage: npm run check -- e2e/chef.spec.ts
// Project apps have their own queue and build alone: npm run check -- --app tasks e2e/tasks.spec.ts
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const args = process.argv.slice(2);
if (args[0] === '--app') [, process.env.CHECK_APP] = args.splice(0, 2);

const lock = process.env.CHECK_APP ? 'node_modules/.check-lock-apps' : 'node_modules/.check-lock';

const isRunning = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer().once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const giveUpAt = Date.now() + 40 * 60_000;
for (;;) {
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' });
    break;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  let owner = 0;
  try {
    owner = Number(readFileSync(lock, 'utf8'));
  } catch {
    continue; // released between the two calls
  }
  if (owner && !isRunning(owner)) rmSync(lock, { force: true });
  else if (Date.now() > giveUpAt) {
    console.error(`Still waiting for process ${owner} after 40 minutes, giving up.`);
    process.exit(1);
  } else await sleep(500);
}

const run = (script, args = []) =>
  spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' }).status ?? 1;

let status = 1;
try {
  // --bypass-lock: the two queues may build at once, each into its own folder
  status = run('node_modules/vite/bin/vite.js', ['build', '--logLevel', 'warn', '--bypass-lock']);
  process.env.CHECK_PORT = String(await freePort());
  if (status === 0) status = run('node_modules/@playwright/test/cli.js', ['test', ...args]);
} finally {
  rmSync(lock, { force: true });
}
process.exit(status);
