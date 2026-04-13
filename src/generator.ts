import { chromium, BrowserContext, Page } from 'playwright';
import * as path from 'path';
import * as fs from 'fs';

export interface GenerationOptions {
  promptKey: string;
  startImage: string;
  endImage: string;
  outputDir?: string;
}

export class VideoGenerator {
  private context: BrowserContext | null = null;
  private config: any;
  private prompts: Record<string, string>;

  constructor() {
    this.config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
    this.prompts = JSON.parse(fs.readFileSync(path.join(__dirname, 'prompts.json'), 'utf8'));
  }

  async init() {
    const userDataDir = path.resolve(this.config.browserDataDir);
    this.context = await chromium.launchPersistentContext(userDataDir, {
      headless: this.config.headless,
      args: ['--start-maximized'],
      viewport: null
    });
  }

  async generateVideo(options: GenerationOptions) {
    if (!this.context) throw new Error('Generator not initialized. Call init() first.');

    const prompt = this.prompts[options.promptKey];
    if (!prompt) throw new Error(`Prompt key "${options.promptKey}" not found in prompts.json`);

    const page = await this.context.newPage();
    try {
      console.log('Navigating to flow.google...');
      await page.goto('https://flow.google');

      // Wait for the page to load and check if logged in
      await page.waitForLoadState('networkidle');
      
      // Step 1: Select "Frames to Video" mode
      // This is a rough guess based on search results: model name -> Video -> Frames
      console.log('Selecting "Frames to Video" mode...');
      
      // Look for a button that looks like a model name (e.g., contains "Veo" or "Banana")
      const modelButton = page.locator('button:has-text("Veo"), button:has-text("Banana")').first();
      if (await modelButton.isVisible()) {
        await modelButton.click();
        await page.getByText('Video', { exact: true }).click();
        await page.getByText('Frames', { exact: true }).click();
      } else {
        console.warn('Could not find model selection button. Assuming already in correct mode or UI changed.');
      }

      // Step 2: Upload Start Frame
      console.log(`Uploading start frame: ${options.startImage}`);
      const startFrameInput = page.locator('input[type="file"]').nth(0); // This might need refinement
      if (await startFrameInput.count() > 0) {
        await startFrameInput.setInputFiles(path.resolve(options.startImage));
      } else {
        // Fallback: click the "+ Add start frame" text/button if input is hidden
        const addStart = page.getByText('Add start frame', { exact: false });
        if (await addStart.isVisible()) {
           const [fileChooser] = await Promise.all([
             page.waitForEvent('filechooser'),
             addStart.click(),
           ]);
           await fileChooser.setFiles(path.resolve(options.startImage));
        }
      }

      // Step 3: Upload End Frame
      console.log(`Uploading end frame: ${options.endImage}`);
      const endFrameInput = page.locator('input[type="file"]').nth(1);
      if (await endFrameInput.count() > 1) {
        await endFrameInput.setInputFiles(path.resolve(options.endImage));
      } else {
        const addEnd = page.getByText('Add end frame', { exact: false });
        if (await addEnd.isVisible()) {
           const [fileChooser] = await Promise.all([
             page.waitForEvent('filechooser'),
             addEnd.click(),
           ]);
           await fileChooser.setFiles(path.resolve(options.endImage));
        }
      }

      // Step 4: Enter Prompt
      console.log(`Entering prompt: ${prompt}`);
      const promptArea = page.getByPlaceholder(/Describe|What do you want to see/i);
      await promptArea.fill(prompt);

      // Step 5: Generate
      console.log('Clicking Generate...');
      const generateBtn = page.locator('button:has-text("Generate"), button:has-text("Make Clip")').first();
      await generateBtn.click();

      // Step 6: Wait for generation and download
      console.log('Waiting for video generation...');
      await this.waitForGenerationAndDownload(page, options.outputDir || this.config.outputDir);

      console.log('Video generation complete!');
    } catch (error) {
      console.error('Error during video generation:', error);
      // Take a screenshot for debugging
      const screenshotPath = `error_screenshot_${Date.now()}.png`;
      await page.screenshot({ path: screenshotPath });
      console.log(`Error screenshot saved to ${screenshotPath}`);
      throw error;
    } finally {
      await page.close();
    }
  }

  private async waitForGenerationAndDownload(page: Page, outputDir: string) {
    // This is the trickiest part as it depends on the UI
    // Usually there's a progress bar or a status text
    // We'll wait for a "Download" button to appear
    const downloadBtn = page.locator('button[aria-label*="Download"], button:has-text("Download")').first();
    
    // Increase timeout for video generation (e.g., 5 minutes)
    await downloadBtn.waitFor({ state: 'visible', timeout: 300000 });

    console.log('Download button visible. Starting download...');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      downloadBtn.click(),
    ]);

    const fileName = download.suggestedFilename() || `video_${Date.now()}.mp4`;
    const filePath = path.join(path.resolve(outputDir), fileName);
    
    if (!fs.existsSync(path.resolve(outputDir))) {
      fs.mkdirSync(path.resolve(outputDir), { recursive: true });
    }

    await download.saveAs(filePath);
    console.log(`Video saved to: ${filePath}`);
  }

  async close() {
    if (this.context) {
      await this.context.close();
    }
  }
}
