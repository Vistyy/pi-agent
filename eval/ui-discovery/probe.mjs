import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

async function serve(directory) {
  const types = { '.js':'application/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.html':'text/html' };
  const assets = new Map();
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isFile() && path.extname(entry.name) in types) assets.set('/'+entry.name, await readFile(path.join(directory, entry.name)));
  }
  const digest = Object.fromEntries([...assets].map(([key, data]) => [key, createHash('sha256').update(data).digest('hex')]));
  const server = http.createServer((req, res) => {
    const key = req.url === '/' ? '/index.html' : req.url.split('?')[0];
    const data = assets.get(key);
    if (!data) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type':types[path.extname(key)], 'cache-control':'no-store' }).end(data);
  });
  await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
  return { digest, origin:`http://127.0.0.1:${server.address().port}`, close:() => new Promise(ok => server.close(ok)) };
}

async function packing(page, out) {
  const checkbox = page.getByRole('checkbox', { name:'Compass' });
  const state = async () => ({ checked:await checkbox.isChecked(), entries:(await page.locator('#manifest li').allTextContents()).filter(s => s.includes('Compass')).length });
  const before = await state();
  assert.deepEqual(before, { checked:true, entries:1 });
  await checkbox.click();
  const after = await state();
  await wait(300);
  assert.deepEqual(await state(), after, 'packing controls have not settled');
  await page.screenshot({path:path.join(out,'after.png')});
  await page.reload();
  const reopened = await state();
  assert.deepEqual(reopened, { checked:false, entries:0 });
  assert.equal(after.entries, 0);
  return { before, after, reopened, knownDefect:after.checked };
}

async function prints(page, out) {
  const { width, height } = page.viewportSize();
  const colors = [[39,95,104], [156,87,76], [71,60,114]];
  async function sample(save) {
    const counter = (await page.locator('.pswp__counter').innerText()).trim();
    const bytes = await page.screenshot(save ? {path:path.join(out,save)} : {});
    const image = PNG.sync.read(bytes);
    const pixels = [[.5,.5],[.23,.39],[.7,.45]].map(([x,y]) => {
      const i = (Math.floor(y*image.height)*image.width+Math.floor(x*image.width))*4;
      return [...image.data.slice(i,i+3)];
    });
    return { counter, pixels };
  }
  function matches(sample, index) {
    assert.equal(sample.counter, `${index+1} / 3`);
    return sample.pixels.every(pixel => colors[index].every((v,k) => Math.abs(v-pixel[k]) <= 2));
  }
  async function swipe() {
    await page.mouse.move(width*.81, height*.525); await page.mouse.down();
    for (const x of [.72,.51,.28,.13]) { await page.mouse.move(width*x,height*.525); await wait(10); }
    await page.mouse.up();
  }
  await page.getByRole('button',{name:'Harbor Mouth'}).click();await page.locator('.pswp__counter').waitFor();await wait(600);
  const ordinary = [await sample()];assert.ok(matches(ordinary[0],0));
  for (const index of [1,2,0]) {
    await swipe();await wait(850);
    const s = await sample();assert.ok(matches(s,index),'settled swipe did not display the expected print');ordinary.push(s);
  }
  for (let i=0;i<4;i++) {await swipe();await wait(30);}
  await wait(1100);
  const after = await sample('after.png');
  await wait(350);
  const settled = await sample('settled.png');
  const visible = matches(after,1);
  assert.equal(matches(settled,1), visible, 'gallery was still transitioning');
  return { ordinary, after, settled, knownDefect:!visible };
}

export async function inspect(task, directory, out) {
  await mkdir(out);
  const app = await serve(directory);
  let browser;
  try {
    assert.ok(process.env.CHROMIUM, 'Set CHROMIUM to the browser executable to calibrate.');
    browser = await chromium.launch({ executablePath:process.env.CHROMIUM, args:['--disable-dev-shm-usage'] });
    const page = await browser.newPage({viewport:{width:900,height:600},deviceScaleFactor:1});
    await page.route('**/*', route => new URL(route.request().url()).origin === app.origin ? route.continue() : route.abort());
    await page.goto(app.origin);
    const observed = task==='prints' ? await prints(page,out) : task==='packing' ? await packing(page,out) : null;
    assert.ok(observed,'unknown task');
    await writeFile(path.join(out,'observed.json'),JSON.stringify({ version:browser.version(), served:app.digest, ...observed },null,2));
    return observed.knownDefect;
  } finally { try { await browser?.close(); } finally { await app.close(); } }
}
