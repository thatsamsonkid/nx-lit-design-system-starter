import { arch, platform } from 'node:os';
import { chromium } from 'playwright';
import { runCapture } from './run.mjs';

/**
 * @param {{ baseSha: string, headSha: string, baseRef: string, headRef: string }} shas
 */
export async function collectEnvironmentMetadata(shas) {
  let chromiumVersion;
  try {
    const browser = await chromium.launch({ headless: true });
    chromiumVersion = browser.version();
    await browser.close();
  } catch {
    chromiumVersion = 'unavailable';
  }

  let pnpmVersion;
  try {
    pnpmVersion = runCapture('pnpm', ['-v']);
  } catch {
    pnpmVersion = 'unavailable';
  }

  return {
    runner: process.env.GITHUB_ACTIONS === 'true' ? 'github-actions' : 'local',
    os: platform(),
    arch: arch(),
    node: process.version,
    pnpm: pnpmVersion,
    chromium: chromiumVersion,
    timestamp: new Date().toISOString(),
    ...shas,
  };
}
