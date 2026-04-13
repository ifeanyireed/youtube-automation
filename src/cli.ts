import { Command } from 'commander';
import { VideoGenerator } from './generator';
import * as path from 'path';

const program = new Command();

program
  .name('video-gen')
  .description('Generate videos on Google Flow from keyframes and prompts')
  .version('1.0.0');

program
  .requiredOption('-p, --prompt <key>', 'Key of the predefined prompt in prompts.json')
  .requiredOption('-s, --start <path>', 'Path to the start keyframe image')
  .requiredOption('-e, --end <path>', 'Path to the end keyframe image')
  .option('-o, --output <dir>', 'Directory to save the generated video');

program.action(async (options) => {
  const generator = new VideoGenerator();
  try {
    console.log('Initializing generator...');
    await generator.init();
    
    console.log(`Starting video generation for prompt: ${options.prompt}`);
    await generator.generateVideo({
      promptKey: options.prompt,
      startImage: options.start,
      endImage: options.end,
      outputDir: options.output
    });

  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  } finally {
    await generator.close();
  }
});

program.parse(process.argv);
