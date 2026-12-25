// Static server for docs/ so a phone on the same network can play.
// It always uses port 65269 (PORT=n picks another, PORT=0 a random free one) and listens only on this machine's
// 192.168.5.* and 10.0.0.* addresses, whichever exist (NET=192.168.5 picks just one).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
// NET=192.168.5 (an address prefix) limits it to one of these networks for this run
const ONLY = process.env.NET ? process.env.NET.replace(/\.?$/, '.') : '';
const NETS = [/^192\.168\.5\./, /^10\.0\.0\./];

const stamp = () => new Date().toTimeString().slice(0, 8);

function handler(req, res) {
  res.on('finish', () => console.log(`${stamp()} ${req.socket.remoteAddress} -> ${req.socket.localAddress} ${req.method} ${req.url} ${res.statusCode}`));
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, ...p.split('/').filter(s => s && s !== '..'));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const lan = Object.values(os.networkInterfaces()).flat()
  .filter(i => i && i.family === 'IPv4' && !i.internal && NETS.some(re => re.test(i.address)) && i.address.startsWith(ONLY))
  .map(i => i.address);
const hosts = [...new Set(lan)];
if (!hosts.length) { console.error('no 192.168.5.* or 10.0.0.* address on this machine: not serving'); process.exit(1); }

const listen = (host, port) => new Promise((ok, fail) => {
  const s = http.createServer(handler);
  // log every connection attempt, even ones that never send a request
  s.on('connection', sock => console.log(`${stamp()} connect ${sock.remoteAddress} -> ${host}:${sock.localPort}`));
  s.once('error', fail);
  s.listen(port, host, () => ok(s));
});

// the first address picks a free port; every other address must get the same one, or try again
async function start() {
  const fixed = process.env.PORT === undefined || process.env.PORT === '' ? 65269 : Number(process.env.PORT) || 0;
  for (let attempt = 0; attempt < 20; attempt++) {
    const servers = [];
    try {
      servers.push(await listen(hosts[0], fixed));
      const port = servers[0].address().port;
      for (const h of hosts.slice(1)) servers.push(await listen(h, port));
      return port;
    } catch (e) {
      for (const s of servers) s.close();
      if (fixed) throw e;
    }
  }
  throw new Error('no free port found on every address');
}

const port = await start();
console.log(`serving docs/ on port ${port}`);
for (const h of hosts) console.log(`  http://${h}:${port}/`);
