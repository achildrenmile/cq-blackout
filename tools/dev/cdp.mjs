import { spawn } from 'child_process'; import fs from 'fs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function browser({ w, h, mobile = false }) {
  const port = 20000 + (process.pid % 9000), S = process.cwd(), ch = spawn('./chrome.sh', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${S}/chr-${port}`, '--no-first-run', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  let tab; for (let i = 0; i < 60 && !tab; i++) { await sleep(150); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0, bytes = 0; const wait = new Map(), errs = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m.result ?? m.error); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errs.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 600)); else if (m.method === 'Network.loadingFinished') bytes += m.params.encodedDataLength; };
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Network.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); if (mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const ev = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval'); return r.result?.value; };
  const shot = async (f) => { const p = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); };
  return { cmd, ev, shot, errs, bytes: () => bytes, close: () => { ws.close(); ch.kill(); } };
}
