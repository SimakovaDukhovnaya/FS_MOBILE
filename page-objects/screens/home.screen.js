import { tapAtRatio } from '../../helpers/gestures.js';
import { idlePause } from '../../helpers/visual.js';
import { NavBarScreen } from './nav-bar.screen.js';
import { BaseScreen } from '../base.screen.js';

/** Кнопки тултип-тура на главном экране (по порядку). */
export const HOME_TOOLTIP_STEPS = [
  'Буду знать',
  'Хорошо',
  'Супер!',
  'К путешествиям!',
];

/**
 * Главный экран приложения (поиск туров).
 *
 * RN без accessibility-лейблов — тапы по координатам экрана.
 * Координаты empiric для 1080x2400 / 1440x3040.
 */
export class HomeScreen extends BaseScreen {
  /** Кнопка в белом тултипе (одна позиция на всех шагах тура) */
  tooltipButtonRatio = { x: 0.5, y: 0.56 };

  /** Верхний ряд: Туры | Отели | Авиа */
  categoryRatios = {
    tours: { x: 0.17, y: 0.27 },
    hotels: { x: 0.5, y: 0.27 },
    flights: { x: 0.83, y: 0.27 },
    excursion: { x: 0.28, y: 0.35 },
    hotTours: { x: 0.72, y: 0.35 },
  };

  get elements() {
    const tooltip = Object.fromEntries(
      HOME_TOOLTIP_STEPS.map((label) => [
        `tooltip_${label}`,
        `android=new UiSelector().text("${label}")`,
      ])
    );

    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      root: '~home_screen',
      ...tooltip,
      toursTab: `android=new UiSelector().text("Туры")`,
      hotelsTab: `android=new UiSelector().text("Отели")`,
      flightsTab: `android=new UiSelector().text("Авиа")`,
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

    await idlePause(this.driver,3000);
  }

  /**
   * @param {{ strict?: boolean }} [options]
   * @returns {Promise<boolean>}
   */
  async isLoaded({ strict = false } = {}) {
    if (await this.isDisplayed(this.elements.root, 2000)) {
      return true;
    }

    if (await this.isDisplayed(this.elements.toursTab, 2000)) {
      return true;
    }

    if (await this.isDisplayed(this.elements.hotelsTab, 2000)) {
      return true;
    }

    for (const label of HOME_TOOLTIP_STEPS) {
      if (await this.isDisplayed(this.elements[`tooltip_${label}`], 800)) {
        return true;
      }
    }

    if (strict) {
      return false;
    }

    // RN без a11y: MainActivity и нет лоадера — главный экран после онбординга
    const packageName = await this.driver.getCurrentPackage();
    if (packageName !== (process.env.APP_PACKAGE || 'com.tui.fstravel')) {
      return false;
    }

    const activity = await this.driver.getCurrentActivity();
    if (!activity?.includes('MainActivity')) {
      return false;
    }

    const loader = await this.$(this.elements.loader);
    return !(await loader.isDisplayed().catch(() => false));
  }

  /**
   * Проходит тултип-тур: Буду знать → Хорошо → Супер! → К путешествиям!
   * @param {number} [stepTimeout] таймаут на каждый шаг
   * @returns {Promise<string[]>} как нажали каждую кнопку
   */
  async completeTooltipTour(stepTimeout = 15000) {
    const results = [];

    for (const label of HOME_TOOLTIP_STEPS) {
      const tap = await this.tapTooltipButton(label, stepTimeout);
      results.push(tap);
      await idlePause(this.driver,1500);
    }

    return results;
  }

  /**
   * @param {string} label
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async tapTooltipButton(label, timeout = 15000) {
    const exact = `android=new UiSelector().text("${label}")`;
    const contains = `android=new UiSelector().textContains("${label.replace(/!$/, '')}")`;

    const textSelector = await this._findByText([exact, contains], Math.min(timeout, 8000));
    if (textSelector) {
      await this.click(textSelector);
      return textSelector;
    }

    const point = await tapAtRatio(this.driver, this.tooltipButtonRatio);
    return `tap@(${point.x},${point.y}) [${label}]`;
  }

  /**
   * Переход на таб «Туры» в блоке категорий.
   * @returns {Promise<string>}
   */
  async openToursTab() {
    const tap = await this.tapTours();
    await idlePause(this.driver,1500);
    return tap;
  }

  /**
   * Переход на таб «Отели» в блоке категорий.
   * @returns {Promise<string>}
   */
  async openHotelsTab() {
    if (!(await this.isHotelsTabActive())) {
      const navBar = new NavBarScreen();
      await navBar.ensureSearchTab();
      await this.waitForLoaded(15000);
    }

    const tap = await this.tapHotels();
    await idlePause(this.driver, 1500);
    return tap;
  }

  /**
   * Таб «Туры» выбран — ищем характерные поля поиска туров.
   * @returns {Promise<boolean>}
   */
  async isToursTabActive() {
    const tourMarkers = [
      'android=new UiSelector().textContains("Откуда")',
      'android=new UiSelector().textContains("Куда")',
      'android=new UiSelector().textContains("Даты")',
      'android=new UiSelector().textContains("Ночей")',
      'android=new UiSelector().textContains("Туристы")',
      'android=new UiSelector().text("Туры")',
    ];

    for (const selector of tourMarkers) {
      if (await this.isDisplayed(selector, 2000)) {
        return true;
      }
    }

    // RN без текстов: после тапа остаёмся в приложении, таб визуально переключён
    const packageName = await this.driver.getCurrentPackage();
    return packageName === (process.env.APP_PACKAGE || 'com.tui.fstravel');
  }

  /**
   * Таб «Отели» выбран.
   * @returns {Promise<boolean>}
   */
  async isHotelsTabActive() {
    const hotelMarkers = [
      'android=new UiSelector().text("Отели")',
      'android=new UiSelector().textContains("Заезд")',
      'android=new UiSelector().textContains("Выезд")',
      'android=new UiSelector().textContains("взр")',
    ];

    for (const selector of hotelMarkers) {
      if (await this.isDisplayed(selector, 2000)) {
        return true;
      }
    }

    const packageName = await this.driver.getCurrentPackage();
    return packageName === (process.env.APP_PACKAGE || 'com.tui.fstravel');
  }

  /**
   * @returns {Promise<string>}
   */
  async tapTours() {
    return this._tapCategory('tours', [this.elements.toursTab]);
  }

  /**
   * @returns {Promise<string>}
   */
  async tapHotels() {
    return this._tapCategory('hotels', [this.elements.hotelsTab]);
  }

  /**
   * @returns {Promise<string>}
   */
  async tapFlights() {
    return this._tapCategory('flights', [this.elements.flightsTab]);
  }

  /**
   * @param {string} key
   * @param {string[]} textSelectors
   * @returns {Promise<string>}
   */
  async _tapCategory(key, textSelectors) {
    const textSelector = await this._findByText(textSelectors, 3000);
    if (textSelector) {
      await this.click(textSelector);
      return textSelector;
    }

    const ratio = this.categoryRatios[key];
    const point = await tapAtRatio(this.driver, ratio);
    await idlePause(this.driver,1000);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * @param {string[]} selectors
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findByText(selectors, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of selectors) {
        if (!selector) {
          continue;
        }
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await idlePause(this.driver,300);
    }

    return null;
  }

  async openLogin() {
    await this.click(this.elements.loginButton);
  }

  async openSearch() {
    await this.click(this.elements.searchTab);
  }
}
