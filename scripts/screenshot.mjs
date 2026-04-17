#!/usr/bin/env node
/** Quick visual verification — headless Chromium with SwiftShader WebGL. */
import { chromium } from 'playwright';
import { setTimeout as delay } from 'timers/promises';
import { writeFileSync } from 'fs';
import { argv } from 'process';

const OUT = argv[2] || '/tmp/seebrain-shot.png';
const URL = argv[3] || 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox', '--disable-setuid-sandbox',
      '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-webgl', '--ignore-gpu-blocklist',
      '--disable-dev-shm-usage',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const client = await page.context().newCDPSession(page);

  const consoleMsgs = [];
  page.on('console', (msg) => consoleMsgs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (err) => consoleMsgs.push(`PAGE ERROR: ${err.message}`));

  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await delay(10000); // 3D + GLB load

    // Optional: transparency toggle — pass `transparency` as extra arg
    if (argv[4] === 'transparency') {
      await page.evaluate(() => {
        // The toggle is a <div> containing the span "투명 모드"
        const spans = Array.from(document.querySelectorAll('span'));
        const labelSpan = spans.find((s) => s.textContent === '투명 모드');
        labelSpan?.closest('div[style]')?.click();
      });
      await delay(2000);
    }

    // Optional: click the cortex to exercise DK region picking.
    // `pick` triggers a click at the given viewport coordinate; falls back
    // to (970, 450) which usually lands on the lateral cortex in the 3/4 view.
    if (argv[4] === 'pick') {
      const x = Number(argv[5] ?? 970);
      const y = Number(argv[6] ?? 450);
      await page.mouse.move(x, y);
      await delay(400);
      await page.mouse.click(x, y);
      await delay(600);
    }

    // `orbit dx dy` — drag the canvas to rotate the camera. Useful to reach
    // angles where cerebellum / brainstem are visible.
    if (argv[4] === 'orbit') {
      const dx = Number(argv[5] ?? 0);
      const dy = Number(argv[6] ?? 200);
      const startX = 720, startY = 450;
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX + dx, startY + dy, { steps: 20 });
      await page.mouse.up();
      await delay(600);
    }

    // `toggle-lobe <ko-label>` — click a lobe row in the ControlPanel to
    // toggle its visibility. Example labels: 소뇌, 뇌간, 전두엽 …
    if (argv[4] === 'toggle-lobe') {
      const label = argv[5] ?? '';
      await page.evaluate((lbl) => {
        const spans = Array.from(document.querySelectorAll('span'));
        const match = spans.find((s) => (s.textContent ?? '').trim() === lbl);
        const row = match ? match.closest('div[style]') : null;
        if (row) row.click();
      }, label);
      await delay(600);
    }

    // `cortex <mode>` — click the cortex mode pill (솔리드 / 반투명 / 숨김).
    if (argv[4] === 'cortex') {
      const label = argv[5] ?? '솔리드';
      await page.evaluate((lbl) => {
        const btns = Array.from(document.querySelectorAll('button'));
        const match = btns.find((b) => (b.textContent ?? '').trim() === lbl);
        if (match) match.click();
      }, label);
      await delay(600);
    }

    // `transmitter <ko-name>` — click a neurotransmitter row to highlight it.
    if (argv[4] === 'transmitter') {
      const label = argv[5] ?? '도파민';
      await page.evaluate((lbl) => {
        const spans = Array.from(document.querySelectorAll('span'));
        const match = spans.find((s) => (s.textContent ?? '').trim() === lbl);
        const row = match ? match.closest('div[style]') : null;
        if (row) row.click();
      }, label);
      await delay(800);
    }

    // `receptor <id>` — click a receptor chip (e.g. D1, 5HT2a, GABAa).
    if (argv[4] === 'receptor') {
      const id = argv[5] ?? 'D1';
      await delay(1500); // wait for pet_receptors.json fetch
      await page.evaluate((rid) => {
        const btns = Array.from(document.querySelectorAll('button'));
        const match = btns.find((b) => (b.textContent ?? '').trim().startsWith(rid));
        if (match) match.click();
      }, id);
      await delay(900);
    }

    const { data } = await client.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(OUT, Buffer.from(data, 'base64'));
    console.log(`Screenshot: ${OUT}`);
    if (consoleMsgs.length) {
      console.log('--- console ---');
      for (const m of consoleMsgs.slice(-40)) console.log(m);
    }
  } catch (err) {
    console.error('Failed:', err.message);
    if (consoleMsgs.length) {
      console.log('--- console ---');
      for (const m of consoleMsgs.slice(-40)) console.log(m);
    }
    process.exit(1);
  } finally {
    await browser.close();
  }
}
main();
