// Screenshots every slide at every build step (animations on, mid-animation and settled).
import {chromium} from 'playwright';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const b = await chromium.launch({executablePath: process.env.CHROME, args: ['--no-sandbox']});
const p = await b.newPage({viewport: {width: 1600, height: 900}});
await p.goto(`file://${path.join(here, '..', 'index.html')}`);
const n = await p.evaluate(() => window.talk.count);
for (let i = 0; i < n; i++) {
  const steps = await p.evaluate((i) => window.talk.slides[i].steps, i);
  for (let k = 0; k <= steps; k++) {
    await p.evaluate(([i, k]) => window.talk.show(i, k), [i, k]);
    await p.waitForTimeout(+(process.env.WAIT || 5000));
    await p.screenshot({path: `shots/s${i + 1}-${k}.png`});
  }
}
await b.close();
