import { _electron as electron } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const outDir = 'C:/Users/dell/.gemini/antigravity/brain/09717964-bc59-4729-9b23-324de293b2e2/scratch';
fs.mkdirSync(outDir, { recursive: true });
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nocturne-viz-test-'));

async function run() {
  const app = await electron.launch({
    args: ['dist-electron/main.js', `--user-data-dir=${userDataDir}`],
    cwd: process.cwd(),
  });

  try {
    const page = await app.firstWindow();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(2000);

    // Search for KALYANI
    await page.getByRole('button', { name: /Search/i }).first().click();
    const searchInput = page.getByPlaceholder(/Search tracks/i);
    await searchInput.fill('KALYANI');
    await searchInput.press('Enter');
    await page.waitForTimeout(3500);

    // Click first track row to play
    const firstRow = page.locator('[data-testid="track-row"]').first();
    if (await firstRow.count()) {
      await firstRow.click();
    } else {
      await page.getByText('KALYANI').first().click();
    }
    await page.waitForTimeout(2500);

    // Open Now Playing
    await page.getByRole('button', { name: /Now Playing/i }).first().click();
    await page.waitForTimeout(1000);

    // Switch to Messages mode & enter Immersive
    await page.getByRole('button', { name: 'Messages', exact: true }).click();
    await page.waitForTimeout(800);
    const immersiveBtn = page.getByRole('button', { name: /Immersive/i }).first();
    if (await immersiveBtn.count()) {
      await immersiveBtn.click();
    }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(outDir, 'messages_immersive.png') });

    // Exit Immersive, switch to Glow Rain, re-enter Immersive
    const exitBtn = page.getByRole('button', { name: /Exit/i }).first();
    if (await exitBtn.count()) {
      await exitBtn.click();
    }
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Glow Rain', exact: true }).click();
    await page.waitForTimeout(800);
    if (await immersiveBtn.count()) {
      await immersiveBtn.click();
    }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(outDir, 'glow_rain_immersive.png') });

    console.log('PASS | Captured messages_immersive.png and glow_rain_immersive.png');
  } finally {
    await app.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
