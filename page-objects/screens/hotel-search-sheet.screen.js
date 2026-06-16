import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { tapAtRatio } from '../../helpers/gestures.js';
import { anchoredHorizontalPoints, tapUntilSuccess } from '../../helpers/tap-fallbacks.js';
import { idlePause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Шит «Поиск отеля» на выдаче (фильтр по названию отеля).
 */
export class HotelSearchSheetScreen extends BaseScreen {
  get elements() {
    return {
      title: 'android=new UiSelector().text("Поиск отеля")',
      searchInput: [
        'android=new UiSelector().className("android.widget.EditText")',
        'android=new UiSelector().textContains("Введите название отеля")',
        'android=new UiSelector().descriptionContains("Введите название отеля")',
      ],
      allHotelsHeader: 'android=new UiSelector().text("Все отели")',
      selectedHotelsHeader: 'android=new UiSelector().text("Выбранные отели")',
      applyButton: 'android=new UiSelector().text("Применить")',
      resetButton: 'android=new UiSelector().text("Сбросить")',
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 30000) {
    await this.waitForAnyDisplayed(
      [this.elements.title, ...this.elements.searchInput, this.elements.allHotelsHeader],
      timeout
    );
    console.log('[hotelSearchSheet] шит «Поиск отеля» открыт');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isOpened() {
    return (
      (await this.isDisplayed(this.elements.title, 1500)) ||
      (await this.isDisplayed(this.elements.allHotelsHeader, 1500))
    );
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async _resolveSearchInput(timeout = 10000) {
    return this.waitForAnyDisplayed(this.elements.searchInput, timeout);
  }

  /**
   * @param {string} name
   * @param {number} [timeout]
   */
  async fillHotelName(name, timeout = 10000) {
    const selector = await this._resolveSearchInput(timeout);
    const element = await this.$(selector);
    await element.waitForDisplayed({ timeout });
    await element.click();
    await element.clearValue();
    await element.setValue(name);
    await idlePause(this.driver,800);
    console.log(`[hotelSearchSheet] введено: ${name}`);
  }

  /**
   * @param {string} name
   * @returns {Promise<import('webdriverio').ChainablePromiseElement[]>}
   */
  async _listHotelElements(name) {
    const candidates = await this.driver.$$(`android=new UiSelector().textContains("${name}")`);
    /** @type {import('webdriverio').ChainablePromiseElement[]} */
    const items = [];

    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const className = await element.getAttribute('className');
      if (className?.includes('EditText')) {
        continue;
      }

      items.push(element);
    }

    return items;
  }


  /**
   * После ввода — дождаться debounce поиска и скрытия лоадера.
   *
   * @param {number} [timeout]
   */
  async _waitForSearchListSettled(timeout = 30000) {
    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // без лоадера
    }

    await idlePause(this.driver,1200);
    console.log('[hotelSearchSheet] список после ввода стабилизировался');
  }

  /**
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async _isHotelInSelectedSection(name) {
    if (!(await this.isDisplayed(this.elements.selectedHotelsHeader, 500))) {
      return false;
    }

    const header = await this.$(this.elements.selectedHotelsHeader);
    const headerLocation = await header.getLocation();
    const headerSize = await header.getSize();
    const selectedTop = headerLocation.y + headerSize.height - 4;

    for (const item of await this._listHotelElements(name)) {
      const location = await item.getLocation();
      if (location.y >= selectedTop) {
        return true;
      }
    }

    return false;
  }

  /**
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async _isHotelInSearchList(name) {
    return Boolean(await this._findListHotelLabel(name));
  }

  /**
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async isHotelInList(name) {
    return this._isHotelInSearchList(name);
  }

  /**
   * Строка отеля под «Все отели», не поле поиска и не блок «Выбранные отели».
   *
   * @param {string} name
   * @returns {Promise<import('webdriverio').ChainablePromiseElement | null>}
   */
  async _findListHotelLabel(name) {
    const items = await this._listHotelElements(name);
    if (items.length === 0) {
      return null;
    }

    const header = await this.$(this.elements.allHotelsHeader);
    let headerY = 0;
    if (await header.isDisplayed().catch(() => false)) {
      headerY = (await header.getLocation()).y;
    }

    /** @type {import('webdriverio').ChainablePromiseElement | null} */
    let best = null;
    let bestOffset = Infinity;

    for (const item of items) {
      const location = await item.getLocation();
      if (location.y <= headerY) {
        continue;
      }

      const offset = location.y - headerY;
      if (offset < bestOffset) {
        bestOffset = offset;
        best = item;
      }
    }

    return best ?? items.at(-1) ?? null;
  }

  /**
   * @param {string} name
   * @param {number} [timeout]
   */
  async waitForHotelSelected(name, timeout = 15000) {
    await this.driver.waitUntil(async () => this._isHotelInSelectedSection(name), {
      timeout,
      interval: 400,
      timeoutMsg: `Отель «${name}» не попал в «Выбранные отели» — кружок справа не активирован`,
    });

    console.log(`[hotelSearchSheet] «${name}» в блоке «Выбранные отели»`);
  }

  /**
   * @param {string} name
   */
  async tapHotelInList(name) {
    const labelElement = await this._findListHotelLabel(name);
    if (!labelElement) {
      throw new Error(`Отель «${name}» не найден в списке шита для выбора`);
    }

    const { ratios, yOffsets } = tapCoordinateSets.hotelSheetRadioX;
    const points = await anchoredHorizontalPoints(this.driver, labelElement, ratios, yOffsets);
    const point = await tapUntilSuccess(
      this.driver,
      points,
      async () => this._isHotelInSelectedSection(name),
      { pauseMs: 500, logPrefix: `[hotelSearchSheet] radio «${name}»` }
    );

    console.log(`[hotelSearchSheet] выбран кружок «${name}» (tap@(${point.x},${point.y}))`);
    await this.waitForHotelSelected(name);
  }

  async hideKeyboardIfVisible() {
    try {
      if (await this.driver.isKeyboardShown()) {
        await this.driver.hideKeyboard();
        await idlePause(this.driver,400);
      }
    } catch {
      // fallback ниже
    }

    if (await this.driver.isKeyboardShown().catch(() => false)) {
      if (await this.isDisplayed(this.elements.title, 1000)) {
        await this.click(this.elements.title);
      } else {
        await tapAtRatio(this.driver, { x: 0.5, y: 0.14 });
      }
      await idlePause(this.driver,400);
    }

    console.log('[hotelSearchSheet] клавиатура скрыта');
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async tapApply(timeout = 10000) {
    await this.click(this.elements.applyButton, timeout);
    console.log('[hotelSearchSheet] нажато «Применить»');
    return this.elements.applyButton;
  }

  /**
   * @param {number} [timeout]
   */
  async waitForClosed(timeout = 90000) {
    await this.driver.waitUntil(async () => !(await this.isOpened()), {
      timeout,
      interval: 500,
      timeoutMsg: 'Шит «Поиск отеля» не закрылся после «Применить»',
    });

    console.log('[hotelSearchSheet] шит закрыт');
  }

  /**
   * @param {string} name
   * @param {number} [timeout]
   */
  async waitForHotelInList(name, timeout = 30000) {
    await this._waitForSearchListSettled(timeout);

    await this.driver.waitUntil(async () => this._isHotelInSearchList(name), {
      timeout,
      interval: 500,
      timeoutMsg: `Отель «${name}» не найден в списке шита «Поиск отеля» после загрузки`,
    });

    console.log(`[hotelSearchSheet] отель в списке: ${name}`);
  }

  /**
   * Ввод → дождаться списка → выбор → «Применить» → закрытие шита.
   *
   * @param {string} name
   * @returns {Promise<string>}
   */
  async searchAndApply(name) {
    await this.fillHotelName(name);
    await this.waitForHotelInList(name);
    await this.tapHotelInList(name);
    await this.hideKeyboardIfVisible();
    const applyTap = await this.tapApply();
    await this.waitForClosed();
    return applyTap;
  }
}
