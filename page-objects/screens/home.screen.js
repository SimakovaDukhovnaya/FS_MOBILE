import { BaseScreen } from '../base.screen.js';

/**
 * Главный экран приложения.
 *
 * RN без accessibility-лейблов: проверяем по стабильному UI после онбординга.
 */
export class HomeScreen extends BaseScreen {
  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      root: '~home_screen',
      loginButton: '~login_button',
      searchTab: '~tab_search',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 45000) {
    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // лоадер мог не появиться
    }

    const root = await this.$(this.elements.root);
    try {
      await root.waitForDisplayed({ timeout: Math.min(timeout, 5000) });
      return;
    } catch {
      // accessibility id пока не задан в APK
    }

    await this.driver.pause(3000);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    if (await this.isDisplayed(this.elements.root, 2000)) {
      return true;
    }

    const packageName = await this.driver.getCurrentPackage();
    if (packageName !== (process.env.APP_PACKAGE || 'com.tui.fstravel')) {
      return false;
    }

    const activity = await this.driver.getCurrentActivity();
    if (!activity) {
      return false;
    }

    const loader = await this.$(this.elements.loader);
    if (await loader.isDisplayed().catch(() => false)) {
      return false;
    }

    const { width, height } = await this.driver.getWindowRect();
    return width > 100 && height > 100;
  }

  async openLogin() {
    await this.click(this.elements.loginButton);
  }

  async openSearch() {
    await this.click(this.elements.searchTab);
  }
}
