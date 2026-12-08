// Frames of slide 2's analogy at several times, to check labels during the animation.
import {chromium} from 'playwright';
const b = await chromium.launch({executablePath: process.env.CHROME, args: ['--no-sandbox']});
const p = await b.newPage({viewport: {width: 1600, height: 900}});
await p.goto('file://' + new URL('../index.html', import.meta.url).pathname);
await p.evaluate(() => window.talk.show(1, 0));
let last = 0;
for (const t of [2.6, 5.0, 7.5]) { await p.waitForTimeout((t - last) * 1000); last = t; await p.screenshot({path: `shots/anim-${t}.png`, clip: {x: 380, y: 260, width: 560, height: 540}}); }
await b.close();
