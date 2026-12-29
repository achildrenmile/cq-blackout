import { spawn, type ChildProcess } from 'child_process'; import fs from 'fs'; import { fileURLToPath } from 'url';
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** What this file and its users read of the answers of the browser (Chrome DevTools Protocol). */
type Answers = {
  'Runtime.evaluate': { result?: { value?: unknown }; exceptionDetails?: { exception?: { description?: string } } };
  'Page.captureScreenshot': { data: string };
};
type Tab = { type: string; webSocketDebuggerUrl: string };
type Answer<M extends string> = M extends keyof Answers ? Answers[M] : unknown;
export async function browser({ w, h, mobile = false }: { w: number; h: number; mobile?: boolean }) {
  const port = 20000 + (process.pid % 9000), S = process.cwd(), profile = `${S}/chr-${port}`;
  // On GitHub (CI is set) there is no graphics card: the installed Chrome computes the picture in software.
  const [exe, extra] = process.env.CI ? [[process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f)), ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']] : [process.env.CHROME ?? fileURLToPath(new URL('chrome.sh', import.meta.url)), ['--use-angle=vulkan', '--enable-features=Vulkan']];
  const ch = spawn(exe!, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', ...extra, '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore' }) as ChildProcess;
  process.on('exit', () => ch.kill()); for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => process.exit(1));
  let tab: Tab | undefined; for (let i = 0; i < 300 && !tab; i++) { await sleep(150); try { tab = ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as Tab[]).find((t) => t.type === 'page'); } catch {} }
  if (!tab) throw new Error('the browser has not opened a page within 45 seconds');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0, bytes = 0; const wait = new Map<number, (answer: unknown) => void>(), errs: string[] = [], bad: string[] = []; // errs: all warnings and errors. bad: script errors and missing files
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m.result ?? m.error); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') { const e = m.params.exceptionDetails, text = e.exception?.description ?? e.text; errs.push(text); bad.push(text); } else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) { const text = m.params.args.map((a: { value?: unknown; description?: string }) => a.value ?? a.description).join(' ').slice(0, 600); errs.push(text); if (m.params.type === 'error') bad.push(text); } else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !m.params.response.url.endsWith('/favicon.ico')) bad.push(`${m.params.response.status} for ${m.params.response.url}`); else if (m.method === 'Network.loadingFinished') bytes += m.params.encodedDataLength; };
  const cmd = <M extends string>(method: M, params = {}) => new Promise<Answer<M>>((r, no) => { if (ws.readyState !== 1) { no(new Error('the browser is gone')); return; } wait.set(++id, r as (answer: unknown) => void); ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Network.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile && !process.env.CI ? 2 : 1, mobile }); if (mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  /** T: what the expression gives in the page, whoever asks knows it. */
  const ev = async <T = unknown>(expression: string): Promise<T> => { const r = await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval'); return r.result?.value as T; };
  const shot = async (f: string) => { const p = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); };
  return { cmd, ev, shot, errs, bad, bytes: () => bytes, close: () => { ws.close(); ch.kill(); } };
}
