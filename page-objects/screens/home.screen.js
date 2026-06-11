import { scrollDown, tapAtRatio } from '../../helpers/gestures.js';
import { tapBottomTab } from '../../helpers/navigation.js';
import { waitForRnPaint } from '../../helpers/rn.js';
import { BaseScreen } from '../base.screen.js';

const LEAD_BANNER_TEXT = 'Подберем тур';

/**
 * Главный экран приложения (вкладка «Поиск»).
 *
 * RN без accessibility-лейблов: проверяем по стабильному UI после онбординга.
 */
export class HomeScreen extends BaseScreen {
  /** Баннер лидогенерации над нижней навигацией (1080x2400, empiric) */
  leadBannerRatio = { x: 0.5, y: 0.86 };
  subscribeButtonRatio = { x: 0.5, y: 0.88 };

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      root: '~home_screen',
      loginButton: '~login_button',
      searchTabA11y: '~tab_search',
      searchHint: 'android=new UiSelector().textContains("Куда отправимся")',
      searchTab: 'android=new UiSelector().text("Поиск")',
      leadBanner: `android=new UiSelector().textContains("${LEAD_BANNER_TEXT}")`,
      leadBannerAlt: 'android=new UiSelector().textContains("Подберём тур")',
    };
  }

  /**
   * RN не отдаёт тексты — после онбординга ждём отрисовку и открываем «Поиск».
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

    const textFound = await this._findAnyDisplayed(
      [
        this.elements.searchHint,
        this.elements.searchTab,
        this.elements.leadBanner,
        this.elements.leadBannerAlt,
      ],
      Math.min(timeout, 8000)
    );

    if (textFound) {
      return;
    }

    await waitForRnPaint(this.driver, 2000);
    await this.openSearchTab();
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
    await this.click(this.elements.searchTabA11y);
  }

  /**
   * @returns {Promise<string>}
   */
  async openSearchTab() {
    const textSelector = await this._findAnyDisplayed([this.elements.searchTab], 3000);
    if (textSelector) {
      await this.click(textSelector);
    } else {
      const point = await tapBottomTab(this.driver, 'search');
      return `tap@(${point.x},${point.y})`;
    }

    await waitForRnPaint(this.driver, 1500);
    return textSelector;
  }

  /**
   * Тап по жёлтому баннеру «Подберём тур» внизу экрана.
   * @returns {Promise<string>}
   */
  async tapLeadBanner() {
    await this.openSearchTab();
    await this.ensureLeadBannerVisible();

    const textSelector = await this._findAnyDisplayed(
      [this.elements.leadBanner, this.elements.leadBannerAlt],
      5000
    );
    if (textSelector) {
      await this.click(textSelector);
      return textSelector;
    }

    const point = await tapAtRatio(this.driver, this.leadBannerRatio);
    return `tap@(${point.x},${point.y})`;
  }

  async ensureLeadBannerVisible() {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (await this._findAnyDisplayed([this.elements.leadBanner, this.elements.leadBannerAlt], 1000)) {
        return;
      }
      await scrollDown(this.driver);
      await this.driver.pause(500);
    }
  }

  /**
   * @param {string[]} selectors
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findAnyDisplayed(selectors, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of selectors) {
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await this.driver.pause(300);
    }

    return null;
  }
}
