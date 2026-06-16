import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { swipeUp, tapAtPixel } from '../../helpers/gestures.js';
import { filterCheckboxPoints } from '../../helpers/tap-fallbacks.js';
import { idlePause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Шит «Фильтры» на выдаче отелей.
 */
export class ResultsFiltersScreen extends BaseScreen {
  get elements() {
    return {
      resetButton: 'android=new UiSelector().text("Сбросить")',
      applyButton: [
        '~applyFiltersButton',
        '~filtersApplyButton',
        'android=new UiSelector().text("Применить")',
      ],
      hotelSearchTitle: 'android=new UiSelector().text("Поиск отеля")',
    };
  }

  toggleClassNames = [
    'android.widget.CheckBox',
    'android.widget.CompoundButton',
    'android.widget.RadioButton',
    'android.widget.Switch',
    'android.widget.ImageView',
    'android.view.View',
  ];

  /**
   * @returns {Promise<boolean>}
   */
  async isOpened() {
    if (await this.isDisplayed(this.elements.hotelSearchTitle, 400)) {
      return false;
    }

    return this.isDisplayed(this.elements.resetButton, 1000);
  }

  /**
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 30000) {
    await this.driver.waitUntil(async () => this.isOpened(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Шит «Фильтры» на выдаче не открылся',
    });

    console.log('[resultsFilters] шит «Фильтры» открыт');
  }

  /**
   * @param {string} label
   * @param {number} minYRatio
   * @param {number} maxYRatio
   */
  async _findSheetLabel(label, minYRatio = 0.12, maxYRatio = 0.82) {
    const { height } = await this.driver.getWindowRect();
    const minY = Math.round(height * minYRatio);
    const maxY = Math.round(height * maxYRatio);
    const candidates = await this.driver.$$(`android=new UiSelector().textContains("${label}")`);

    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const className = await element.getAttribute('className');
      if (className?.includes('EditText')) {
        continue;
      }

      const location = await element.getLocation();
      if (location.y < minY || location.y > maxY) {
        continue;
      }

      return element;
    }

    return null;
  }

  /**
   * @param {import('webdriverio').ChainablePromiseElement} labelElement
   */
  async _findRowToggleLeftOf(labelElement) {
    const location = await labelElement.getLocation();
    const size = await labelElement.getSize();
    const centerY = location.y + size.height / 2;

    /** @type {import('webdriverio').ChainablePromiseElement | null} */
    let best = null;
    let bestDistance = Infinity;

    for (const className of this.toggleClassNames) {
      const elements = await this.driver.$$(`android=new UiSelector().className("${className}")`);

      for (const element of elements) {
        if (!(await element.isDisplayed().catch(() => false))) {
          continue;
        }

        const toggleLocation = await element.getLocation();
        const toggleSize = await element.getSize();
        if (toggleLocation.x >= location.x - 8) {
          continue;
        }

        const toggleCenterY = toggleLocation.y + toggleSize.height / 2;
        const yDiff = Math.abs(toggleCenterY - centerY);
        if (yDiff > Math.max(size.height, toggleSize.height) * 1.2) {
          continue;
        }

        const xGap = location.x - (toggleLocation.x + toggleSize.width);
        if (xGap < -8 || xGap > 140) {
          continue;
        }

        const distance = yDiff + xGap;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = element;
        }
      }
    }

    return best;
  }

  /**
   * @param {import('webdriverio').ChainablePromiseElement} element
   * @returns {Promise<boolean>}
   */
  async _isToggleChecked(element) {
    for (const attr of ['checked', 'selected']) {
      const value = await element.getAttribute(attr);
      if (value === 'true') {
        return true;
      }
    }

    return false;
  }

  /**
   * @param {import('webdriverio').ChainablePromiseElement} labelElement
   * @returns {Promise<boolean | null>}
   */
  async _isRowSelected(labelElement) {
    const toggle = await this._findRowToggleLeftOf(labelElement);
    if (!toggle) {
      return null;
    }

    return this._isToggleChecked(toggle);
  }

  /**
   * Один тap по чекбоксу слева. RN часто не отдаёт checked — primary tap без жёсткой проверки.
   *
   * @param {import('webdriverio').ChainablePromiseElement} labelElement
   * @param {string} label
   */
  async _tapCheckboxLeftOf(labelElement, label) {
    const selected = await this._isRowSelected(labelElement);
    if (selected === true) {
      console.log(`[resultsFilters] «${label}» уже отмечен`);
      return 'alreadySelected';
    }

    const toggle = await this._findRowToggleLeftOf(labelElement);
    if (toggle) {
      await toggle.click();
      await idlePause(this.driver, 400);
      if (await this._isToggleChecked(toggle)) {
        console.log(`[resultsFilters] «${label}» отмечен (toggleElement)`);
        return 'toggleElement';
      }
    }

    const points = await filterCheckboxPoints(
      this.driver,
      labelElement,
      tapCoordinateSets.filterCheckboxLeft
    );
    const primary = points[0];
    await tapAtPixel(this.driver, primary.x, primary.y);
    await idlePause(this.driver, 400);

    const afterTap = await this._isRowSelected(labelElement);
    if (afterTap === true) {
      console.log(`[resultsFilters] «${label}» отмечен tap@(${primary.x},${primary.y})`);
      return `tap@(${primary.x},${primary.y})`;
    }

    console.warn(
      `[resultsFilters] «${label}» tap@(${primary.x},${primary.y}) — checked не виден в a11y, продолжаем`
    );
    return `tap@(${primary.x},${primary.y})`;
  }

  /**
   * @param {string} label
   * @param {number} [maxSwipes]
   */
  async selectOption(label, maxSwipes = 12) {
    for (let attempt = 0; attempt <= maxSwipes; attempt += 1) {
      const labelElement = await this._findSheetLabel(label);
      if (labelElement) {
        const tap = await this._tapCheckboxLeftOf(labelElement, label);
        await idlePause(this.driver, 500);
        console.log(`[resultsFilters] выбран чекбокс «${label}» (${tap})`);
        return;
      }

      await swipeUp(this.driver, { startY: 0.72, endY: 0.38, x: 0.5, duration: 650 });
      await idlePause(this.driver, 600);
    }

    throw new Error(`Фильтр «${label}» не найден в шите «Фильтры»`);
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async waitForApplyReady(timeout = 15000) {
    const selector = await this.waitForAnyDisplayed(this.elements.applyButton, timeout);
    console.log('[resultsFilters] «Применить» доступна');
    return selector;
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async tapApply(timeout = 10000) {
    const selector = await this.waitForApplyReady(timeout);
    await this.click(selector, timeout);
    console.log('[resultsFilters] нажато «Применить»');
    return selector;
  }

  /**
   * @param {number} [timeout]
   */
  async waitForClosed(timeout = 30000) {
    await this.driver.waitUntil(async () => !(await this.isOpened()), {
      timeout,
      interval: 500,
      timeoutMsg: 'Шит «Фильтры» не закрылся после «Применить»',
    });

    console.log('[resultsFilters] шит закрыт');
  }

  /**
   * @param {string} region
   * @returns {Promise<string>}
   */
  async selectRegionAndApply(region) {
    await this.waitForOpened();
    await this.selectOption(region);
    const applyTap = await this.tapApply();
    await this.waitForClosed();
    return applyTap;
  }
}
