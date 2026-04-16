import { chromium, BrowserContext, Page } from 'playwright';
import { config } from './config';
import { logger } from './logger';
import { X_SELECTORS } from './xSelectors';
import * as fs from 'fs';

interface AppState {
  totalUnliked: number;
  lastRun: string;
}

export class UnlikeService {
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private state: AppState = { totalUnliked: 0, lastRun: '' };
  private statePath = './state.json';

  constructor() {
    this.loadState();
  }

  private loadState() {
    if (fs.existsSync(this.statePath)) {
      this.state = JSON.parse(fs.readFileSync(this.statePath, 'utf8'));
    }
  }

  private saveState() {
    this.state.lastRun = new Date().toISOString();
    fs.writeFileSync(this.statePath, JSON.stringify(this.state, null, 2));
  }

  private getRandomDelay(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1) + min);
  }

  public async initialize() {
    logger.info(`🚀 Initializing Playwright (Context: ${config.USER_DATA_DIR})`);
    
    this.context = await chromium.launchPersistentContext(config.USER_DATA_DIR, {
      headless: config.HEADLESS,
      viewport: { width: 1280, height: 800 },
      args: ['--disable-blink-features=AutomationControlled']
    });

    this.page = await this.context.newPage();
    
    // Stealth enhancements
    await this.page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    });
  }

  public async run() {
    if (!this.page) throw new Error('Service not initialized');

    const targetUrl = `https://x.com/${config.X_USERNAME}/likes`;
    logger.info(`🔍 Navigating to: ${targetUrl}`);
    
    await this.page.goto(targetUrl, { waitUntil: 'networkidle' });

    // Ensure we are logged in
    const isLoggedIn = await this.page.locator(X_SELECTORS.PROFILE_MENU).isVisible().catch(() => false);
    if (!isLoggedIn) {
      logger.error('❌ Not logged in. Please login manually in the browser first.');
      if (config.HEADLESS) {
        logger.warn('💡 Tip: Run with HEADLESS=false for the first time to login.');
      }
      return;
    }

    let idleRounds = 0;
    let localActions = 0;

    while (idleRounds < config.MAX_IDLE_ROUNDS) {
      if (config.MAX_TOTAL_ACTIONS > 0 && this.state.totalUnliked >= config.MAX_TOTAL_ACTIONS) {
        logger.info(`🏁 Max total actions (${config.MAX_TOTAL_ACTIONS}) reached.`);
        break;
      }

      const unlikeButtons = this.page.locator(X_SELECTORS.UNLIKE_BUTTON);
      const count = await unlikeButtons.count();

      if (count === 0) {
        idleRounds++;
        logger.info(`⏳ No unlike buttons found. Idle round: ${idleRounds}/${config.MAX_IDLE_ROUNDS}`);
        
        // Human-like scroll
        await this.page.mouse.wheel(0, this.getRandomDelay(800, 1500));
        await this.page.waitForTimeout(this.getRandomDelay(config.SCROLL_DELAY_MS_MIN, config.SCROLL_DELAY_MS_MAX));
        continue;
      }

      idleRounds = 0; // Reset idle rounds if we found buttons

      for (let i = 0; i < count; i++) {
        if (config.MAX_TOTAL_ACTIONS > 0 && this.state.totalUnliked >= config.MAX_TOTAL_ACTIONS) break;

        const btn = unlikeButtons.nth(0); // Always take the first one after state change
        
        try {
          // Check for rate limit toast before each action
          const toast = this.page.locator(X_SELECTORS.TOAST_MESSAGE);
          if (await toast.isVisible()) {
            const toastText = await toast.innerText();
            if (toastText.includes(X_SELECTORS.RATE_LIMIT_TEXT)) {
              logger.warn('⚠️ Rate limit detected! Sleeping for 5 minutes...');
              await this.page.waitForTimeout(5 * 60 * 1000);
              break;
            }
          }

          if (config.DRY_RUN) {
            logger.info(`[DRY-RUN] Would unlike tweet at index ${i}`);
          } else {
            await btn.click({ delay: this.getRandomDelay(50, 150) });
            logger.info(`✅ Unliked tweet. Total: ${this.state.totalUnliked + 1}`);
          }

          this.state.totalUnliked++;
          localActions++;
          this.saveState();

          // Action pacing
          await this.page.waitForTimeout(this.getRandomDelay(config.CLICK_DELAY_MS_MIN, config.CLICK_DELAY_MS_MAX));
        } catch (err) {
          logger.error(`Failed to click unlike button: ${(err as Error).message}`);
          // Refresh list if elements go stale
          break;
        }
      }

      // Loop pacing
      await this.page.waitForTimeout(this.getRandomDelay(config.LOOP_DELAY_MS_MIN, config.LOOP_DELAY_MS_MAX));
      
      // Periodic Scroll
      await this.page.mouse.wheel(0, 500);
    }

    logger.info('🎉 Session completed successfully.');
  }

  public async close() {
    if (this.context) {
      await this.context.close();
    }
  }
}
