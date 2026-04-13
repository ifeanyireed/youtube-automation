import { chromium } from 'playwright';
import * as path from 'path';
import * as fs from 'fs';

async function setup() {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
  const userDataDir = path.resolve(config.browserDataDir);

  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }

  console.log(`Launching browser with user data directory: ${userDataDir}`);
  console.log('Please log in to your Google account on the opened page.');
  console.log('Close the browser window once you are logged in and ready.');

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    channel: 'chrome', // Use Chrome if installed, or default chromium
    args: ['--start-maximized'],
    viewport: null
  });

  const page = await context.newPage();
  await page.goto('https://flow.google');

  // Wait for the browser to be closed by the user
  await new Promise((resolve) => {
    context.on('close', resolve);
  });

  console.log('Browser closed. Session saved.');
}

setup().catch((err) => {
  console.error('Error during setup:', err);
  process.exit(1);
});
