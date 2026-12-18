// Takes the game's screenshots with headless Microsoft Edge over the DevTools protocol
// (Node 22+, standard library only: the built-in WebSocket and fetch).
// Each shot opens game/index.html?shot=<scene> on the local server (node serve.ts), waits for the
// scene to set <body data-ready="1">, and captures the page as a JPEG, unedited.
//
//   node tools/shoot.ts [--out screenshots] [--base http://localhost:8080/] [name=query ...]
// With no name=query pairs it takes the four entry screenshots listed in SHOTS below.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SHOTS: [string, string][] = [
  ['01-table.jpg', '?shot=table&seed=7'],
  ['02-title.jpg', '?shot=title&seed=7'],
  ['03-win.jpg', '?shot=win&seed=7'],
  ['04-loss.jpg', '?shot=loss&seed=7'],
];
const EDGE = process.env.EDGE_PATH ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const MAX_BYTES = 256 * 1024;

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1]! : fallback;
};
const outDir = opt('--out', 'screenshots');
const base = opt('--base', 'http://localhost:8080/');
const quality = Number(opt('--quality', '86'));
const shots: [string, string][] = args.length ? args.map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] as [string, string]) : SHOTS;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  mkdirSync(outDir, { recursive: true });
  const port = 9333;
  const profile = mkdtempSync(join(tmpdir(), 'layang-edge-'));
  const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--window-size=1280,800', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let targets: { type: string; webSocketDebuggerUrl: string }[] = [];
    for (let i = 0; i < 50 && !targets.some((t) => t.type === 'page'); i++) {
      await sleep(200);
      targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => []);
    }
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('Edge did not open a page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0;
    const pending = new Map<number, (v: any) => void>();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)!(msg); pending.delete(msg.id); }
    };
    const send = (method: string, params: object = {}) => new Promise<any>((resolve) => {
      const n = ++id;
      pending.set(n, resolve);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    for (const [name, query] of shots) {
      await send('Page.navigate', { url: base + query });
      let ready = false;
      for (let i = 0; i < 100 && !ready; i++) {
        await sleep(100);
        const r = await send('Runtime.evaluate', { expression: "document.body && document.body.dataset.ready === '1'", returnByValue: true });
        ready = r.result?.result?.value === true;
      }
      if (!ready) throw new Error(`${name}: the scene never set data-ready`);
      await sleep(600);
      let q = quality;
      for (;;) {
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: q });
        const bytes = Buffer.from(shot.result.data, 'base64');
        if (bytes.length <= MAX_BYTES || q <= 40) {
          writeFileSync(join(outDir, name), bytes);
          console.log(`${name}: ${bytes.length} bytes at quality ${q}`);
          break;
        }
        q -= 6;
      }
    }
    ws.close();
  } finally {
    edge.kill();
  }
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
