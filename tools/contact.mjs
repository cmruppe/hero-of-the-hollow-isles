// Build a contact sheet from screenshots: node tools/contact.mjs out.png "prefix" [cols] [x,y,w,h crop]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [out, prefix, colsArg, cropArg] = process.argv.slice(2);
const dir = path.resolve('tests/out');
const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith('.png')).sort();
const cols = Number(colsArg || 4);
const [cx, cy, cw, ch] = (cropArg || '384,128,512,480').split(',').map(Number);
const scale = 0.5;
const cells = files.map(f => `<div style="width:${cw * scale}px;height:${ch * scale + 14}px;overflow:hidden;position:relative;display:inline-block;margin:2px">
<div style="font:11px monospace;color:#ccc;height:14px">${f}</div>
<div style="width:${cw * scale}px;height:${ch * scale}px;overflow:hidden;position:relative"><img src="${pathToFileURL(path.join(dir, f)).href}" style="position:absolute;left:${-cx * scale}px;top:${-cy * scale}px;transform-origin:0 0;transform:scale(${scale});image-rendering:pixelated"></div></div>`).join('');
const html = `<html><body style="margin:0;background:#222;width:${cols * (cw * scale + 4)}px">${cells}</body></html>`;
const tmp = path.join(dir, '_contact.html');
fs.writeFileSync(tmp, html);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: cols * (cw * scale + 4), height: 300 } });
await p.goto(pathToFileURL(tmp).href);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(`${files.length} images -> ${out}`);
