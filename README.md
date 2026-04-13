# Google Flow Video Generation Agent

This agent automates video generation on [flow.google](https://flow.google) using keyframe images and predefined prompts.

## Prerequisites
- Node.js (v16+)
- Google Chrome installed (recommended for persistent profile stability)
- A Google account with access to Google Flow (and enough credits)

## Installation
1. Install dependencies:
   ```bash
   npm install
   npx playwright install chromium
   ```

## Usage

### 1. Initial Setup (Manual Login)
Run the setup script to log in to your Google account. This only needs to be done once to save your session.
```bash
npm run setup
```
- A browser window will open at `flow.google`.
- Log in manually.
- Once you see the dashboard, close the browser window.
- Your session is now saved in the `user_data/` directory.

### 2. Configure Prompts
Add or modify predefined prompts in `src/prompts.json`.
Example:
```json
{
  "cinematic_mountain": "A majestic cinematic view of a snow-capped mountain peak at sunset, smooth camera pan left."
}
```

### 3. Generate Video
Use the CLI to generate a video by providing the prompt key and paths to your start and end frames.
```bash
npm run generate -- --prompt cinematic_mountain --start path/to/start.jpg --end path/to/end.jpg
```
- `--prompt`: The key from `prompts.json`.
- `--start`: Local path to the starting keyframe image.
- `--end`: Local path to the ending keyframe image.
- `--output`: (Optional) Directory to save the video.

## Troubleshooting
- **Selectors:** If the automation fails to find buttons or inputs, check the `error_screenshot_*.png` file generated in the project root. The Google Flow UI is dynamic and might change.
- **Headless Mode:** By default, the generation runs in headless mode (no browser window). You can change this in `src/config.json` by setting `"headless": false`.
- **Timeouts:** Video generation can take several minutes. The script has a 5-minute timeout. You can adjust this in `src/generator.ts`.
