import { createHash } from 'node:crypto';
import { swipeDown, swipeHorizontal, tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/** Центр сториса — сюда жмём для листания. */
const STORY_CENTER = { x: 0.5, y: 0.5 };
const CAROUSEL_CARD = { x: 0.2, y: 0.53 };

export class StoriesScreen extends BaseScreen {
  get elements() {
    return {
      showMoreContains: 'android=new UiSelector().textContains("Показать")',
      hideButton: 'android=new UiSelector().text("Скрыть")',
      chooseTour: 'android=new UiSelector().text("Выбрать тур")',
      chooseTourContains: 'android=new UiSelector().textContains("Выбрать тур")',
      chooseButtonContains: 'android=new UiSelector().textContains("Выбрать")',
      watchLive: 'android=new UiSelector().textContains("Смотреть прямой эфир")',
      navSearchTab: '~navBar_Поиск',
      popularDestinations: 'android=new UiSelector().textContains("Популярные направления")',
    };
  }

  /** @returns {Promise<string>} */
  async getScreenHash() {
    const png = await this.driver.takeScreenshot();
    return createHash('md5').update(png).digest('hex');
  }

  /** Простой тап — без проверок до/после. */
  async tapAt(ratio) {
    const { width, height } = await this.driver.getWindowRect();
    const x = Math.round(width * ratio.x);
    const y = Math.round(height * ratio.y);

    try {
      await this.driver.execute('mobile: clickGesture', { x, y });
    } catch {
      await tapAtRatio(this.driver, ratio);
    }

    console.log(`[stories] tap (${x}, ${y})`);
    return { x, y };
  }

  /** Тап по центру сториса. */
  async tapStoryCenter() {
    return this.tapAt(STORY_CENTER);
  }

  /**
   * Тап по центру → переключился ли слайд (скрин до/после).
   * @returns {Promise<{ switched: boolean }>}
   */
  async tapStoryCenterAndCheckSwitch() {
    const before = await this.getScreenHash();
    await this.tapStoryCenter();
    await this.driver.pause(700);
    const after = await this.getScreenHash();
    const switched = before !== after;
    console.log(`[stories] центр: switched=${switched}`);
    return { switched, before, after };
  }

  /**
   * Жмём центр, пока слайд не сменится (макс. попыток).
   * @param {number} [maxAttempts]
   */
  async tapStoryCenterUntilSwitch(maxAttempts = 8) {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const { switched } = await this.tapStoryCenterAndCheckSwitch();
      if (switched) {
        console.log(`[stories] переключился на попытке ${attempt}`);
        return { switched: true, attempt };
      }
    }
    return { switched: false, attempt: maxAttempts };
  }

  /** Свайп от центра к краю + проверка смены. */
  async swipeFromCenterAndCheckSwitch(direction) {
    const endX = direction === 'left' ? 0.05 : 0.95;
    const before = await this.getScreenHash();

    await swipeHorizontal(this.driver, {
      startX: 0.5,
      endX,
      y: 0.5,
      duration: 700,
    });
    await this.driver.pause(700);

    const after = await this.getScreenHash();
    const switched = before !== after;
    console.log(`[stories] свайп ${direction}: switched=${switched}`);
    return { switched, before, after };
  }

  async waitForHomeReady() {
    await this.isDisplayed(this.elements.navSearchTab, 15000);
    await this.driver.pause(1000);
  }

  async isCarouselVisible() {
    return this.isDisplayed(this.elements.navSearchTab, 3000);
  }

  async isStoryViewerOpen() {
    const navHidden = !(await this.isDisplayed(this.elements.navSearchTab, 800));
    const homeHidden = !(await this.isDisplayed(this.elements.popularDestinations, 800));
    return navHidden && homeHidden;
  }

  /** Тап по карточке на главной → открыть сторис. */
  async openStoryFromCarousel() {
    await this.tapAt(CAROUSEL_CARD);
    await this.driver.pause(2000);
    const open = await this.isStoryViewerOpen();
    console.log(`[stories] просмотр открыт=${open}`);
    return open;
  }

  async hasChooseTourButton() {
    return (
      (await this.isDisplayed(this.elements.chooseTour, 800)) ||
      (await this.isDisplayed(this.elements.chooseTourContains, 800)) ||
      (await this.isDisplayed(this.elements.chooseButtonContains, 800))
    );
  }

  async isLiveStreamStory() {
    return this.isDisplayed(this.elements.watchLive, 1000);
  }

  async hasShowMoreButton() {
    return this.isDisplayed(this.elements.showMoreContains, 1500);
  }

  async hasHideButton() {
    return this.isDisplayed(this.elements.hideButton, 1500);
  }

  /**
   * Тап по центру, пока не найдём слайд с «Показать больше».
   * @param {number} [maxAttempts]
   */
  async findShowMoreSlide(maxAttempts = 12) {
    if (await this.hasShowMoreButton()) {
      return { found: true, attempt: 0 };
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      await this.tapStoryCenter();
      await this.driver.pause(700);

      if (await this.hasShowMoreButton()) {
        console.log(`[stories] «Показать больше» на попытке ${attempt}`);
        return { found: true, attempt };
      }
    }

    return { found: false, attempt: maxAttempts };
  }

  /** «Показать больше» → «Скрыть». */
  async tapShowMoreAndCollapse() {
    await this.click(this.elements.showMoreContains);
    await this.driver.pause(800);
    console.log('[stories] «Показать больше»');

    await this.driver.waitUntil(async () => this.hasHideButton(), {
      timeout: 5000,
      interval: 300,
      timeoutMsg: 'Кнопка «Скрыть» не появилась',
    });

    await this.click(this.elements.hideButton);
    await this.driver.pause(800);
    console.log('[stories] «Скрыть» — текст свёрнут');
  }

  /** Листаем центром, пока не найдём «Выбрать тур». */
  async findChooseTourSlide(maxAttempts = 12) {
    if (await this.hasChooseTourButton()) {
      return { found: true, attempt: 0 };
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      await this.tapStoryCenter();
      await this.driver.pause(700);

      if (await this.hasChooseTourButton()) {
        console.log(`[stories] «Выбрать тур» на попытке ${attempt}`);
        return { found: true, attempt };
      }
    }

    return { found: false, attempt: maxAttempts };
  }

  async tapChooseTour() {
    const selector = await this.clickFirstAvailable(
      [
        this.elements.chooseTour,
        this.elements.chooseTourContains,
        this.elements.chooseButtonContains,
      ],
      8000
    );
    await this.driver.pause(2000);
    return selector;
  }

  async closeBySwipeDown() {
    await swipeDown(this.driver);
    await this.driver.pause(1000);
  }
}
