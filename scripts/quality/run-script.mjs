// Пуска съществуващ проверяващ скрипт в отделен процес и връща находките му като данни (--json). Така правилата остават на едно място.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export async function runScript(ctx, script, args) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'q-')), out = path.join(dir, 'out.json');
  try {
    const { code, err } = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(ctx.appDir, script), ...args, '--json', out], { cwd: ctx.appDir, stdio: ['ignore', 'ignore', 'pipe'], env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: process.env.NODE_ENV }, signal: ctx.signal });
      let err = ''; child.stderr.on('data', (b) => { if (err.length < 1e6) err += b; });
      child.on('error', (e) => (ctx.signal?.aborted ? resolve({ code: null, err: '' }) : reject(e))); child.on('close', (code) => resolve({ code, err }));
    });
    ctx.check();
    if (!fs.existsSync(out)) throw new Error(`${script} спря преждевременно (код ${code}): ${err.split('\n').filter((l) => /Error|error/.test(l)).slice(-1)[0] ?? err.slice(-200)}`);
    return { code, data: JSON.parse(fs.readFileSync(out, 'utf8')) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
