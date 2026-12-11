/**
 * Record the note page's panels for buying from another EVM chain (app/src/components/access/EvmAccess.tsx) with the
 * Demo Wallet. Real testnet transactions from the key file.
 *
 *   MODE=open  NOTE=base-sepolia:0x..:7 SPOKE=bnb-testnet CAP=2 FLOAT=2 KEY_FILE=.keys/deployer.json  OUT=dir npx tsx scripts/demo/record-evm-spoke.ts
 *   MODE=buy   NOTE=... SPOKE=bnb-testnet UNITS=2 KEY_FILE=.keys/investor1.json OUT=dir npx tsx ...
 *   MODE=claim NOTE=... SPOKE=bnb-testnet KEY_FILE=.keys/investor1.json OUT=dir npx tsx ...
 *   MODE=proceeds NOTE=... SPOKE=bnb-testnet KEY_FILE=.keys/deployer.json OUT=dir npx tsx ...
 *
 * APP_URL (default https://notes.markets/app) names the app. Writes <OUT>/<MODE>-<SPOKE>.webm and a screenshot.
 */
import { mkdirSync, renameSync } from 'node:fs';
import { chromium } from 'playwright';
import { click, installDemoWallet, showPointer } from './wallet';

const OUT = process.env.OUT ?? 'deployments/local/demo';
const APP = process.env.APP_URL ?? 'https://notes.markets/app';
const NOTE = process.env.NOTE!;
const SPOKE = process.env.SPOKE ?? 'bnb-testnet';
const MODE = process.env.MODE ?? 'buy';
const NAME = `${MODE}-${SPOKE}`;
const WAIT = Number(process.env.WAIT ?? 180000);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
});
await installDemoWallet(ctx, process.env.KEY_FILE!, { log: (s) => console.log('[wallet]', s) });
await showPointer(ctx);
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)));
let ok = false;
try {
  await page.goto(`${APP}/note/${encodeURIComponent(NOTE)}`);
  await page.locator('h1').first().waitFor();
  await page.waitForTimeout(2500);
  const connect = page.getByRole('button', { name: /connect/i }).first();
  if (await connect.count()) {
    await click(page, connect, 1200);
    await click(page, page.getByText('Demo Wallet').first(), 2500);
  }
  const status = (scope: string) => page.locator(`${scope} [role="status"]`).last();
  if (MODE === 'open') {
    const panel = page.locator('[data-open-to-evm]');
    await panel.waitFor({ timeout: 60000 });
    await panel.scrollIntoViewIfNeeded();
    const sponsor = panel.locator('[data-evm-sponsor]');
    if (await sponsor.count()) {
      await click(page, sponsor, 1000);
      await panel.locator('[data-evm-float]').waitFor({ timeout: WAIT });
    }
    if (process.env.FLOAT) {
      await panel.locator('#evm-float').fill(process.env.FLOAT);
      await click(page, panel.locator('[data-evm-float]'), 1000);
      await page.getByText(/^Lent /).waitFor({ timeout: WAIT });
    }
    await panel.locator(`#evm-cap-${SPOKE}`).fill(process.env.CAP ?? '2');
    await click(page, panel.locator(`[data-evm-open="${SPOKE}"]`), 1000);
    await page.getByText(/^Sent\. /).waitFor({ timeout: WAIT });
    console.log('status:', await status('[data-open-to-evm]').innerText());
  } else if (MODE === 'proceeds') {
    const b = page.locator(`[data-evm-proceeds="${SPOKE}"]`);
    await b.waitFor({ timeout: 60000 });
    await b.scrollIntoViewIfNeeded();
    console.log('button:', await b.innerText());
    await click(page, b, 1000);
    await page.getByText(/^Sent\. /).waitFor({ timeout: WAIT });
    console.log('status:', await status('[data-open-to-evm]').innerText());
  } else {
    const desk = page.locator(`[data-evm-desk="${SPOKE}"]`);
    await desk.waitFor({ timeout: 60000 });
    await desk.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    console.log('desk:', (await desk.innerText()).replace(/\n+/g, ' | ').slice(0, 500));
    if (MODE === 'buy') {
      await desk.locator(`#evm-units-${SPOKE}`).fill(process.env.UNITS ?? '1');
      await page.waitForTimeout(1200);
      await click(page, desk.locator(`[data-evm-subscribe="${SPOKE}"]`), 1000);
      await desk.getByText(/^Paid /).waitFor({ timeout: WAIT });
    } else {
      const b = desk.locator(`[data-evm-claim="${SPOKE}"]`);
      await b.waitFor({ timeout: 60000 });
      console.log('button:', await b.innerText());
      await click(page, b, 1000);
      await desk.getByText(/^Claim sent\. /).waitFor({ timeout: WAIT });
    }
    console.log('status:', await desk.locator('[role="status"]').last().innerText());
  }
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT}/${NAME}.png`, fullPage: true });
  ok = true;
} catch (e) {
  await page.screenshot({ path: `${OUT}/${NAME}-failed.png`, fullPage: true });
  console.log('FAILED', (e as Error).message.slice(0, 400));
}
const video = page.video();
await ctx.close();
if (video) renameSync(await video.path(), `${OUT}/${NAME}${ok ? '' : '-failed'}.webm`);
await browser.close();
console.log(ok ? 'done' : 'failed', OUT);
