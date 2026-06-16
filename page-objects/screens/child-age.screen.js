import { CHILD_AGE_OPTIONS, DEFAULT_CHILD_AGE_INDEX } from '../../helpers/child-ages.js';
import { swipeInElement } from '../../helpers/gestures.js';
import { idlePause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Модалка выбора возраста ребёнка (wheel picker).
 * Колесо по умолчанию открывается на «7 лет» (selectedIndex = 7).
 */
export class ChildAgeScreen extends BaseScreen {
  constructor() {
    super();
    /** Текущий индекс в wheel picker — обновляется после каждого scrollToAge. */
    this.wheelIndex = DEFAULT_CHILD_AGE_INDEX;
  }

  get elements() {
    return {
      wheel: '~childAgeWheel',
      applyButton: '~applyAgeButton',
      applyByText: 'android=new UiSelector().text("Применить")',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 15000) {
    await this.waitForAnyDisplayed([this.elements.wheel, this.elements.applyButton], timeout);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.wheel, 2000)) ||
      (await this.isDisplayed(this.elements.applyButton, 2000))
    );
  }

  /**
   * Скроллит wheel picker на нужный возраст фиксированным числом свайпов.
   * Без обратной связи по «центру» — иначе колесо перелистывает мимо (3 ↔ 1).
   *
   * @param {string} ageLabel «2 года», «1 год» и т.д.
   * @param {{ fromIndex?: number }} [options]
   * @returns {Promise<{ label: string, swipes: number, fromIndex: number, toIndex: number }>}
   */
  async scrollToAge(ageLabel, options = {}) {
    const targetIndex = CHILD_AGE_OPTIONS.indexOf(ageLabel);
    if (targetIndex < 0) {
      throw new Error(`Неизвестный возраст: «${ageLabel}». Допустимо: ${CHILD_AGE_OPTIONS.join(', ')}`);
    }

    const fromIndex = options.fromIndex ?? this.wheelIndex;
    const wheel = await this.$(this.elements.wheel);
    await wheel.waitForDisplayed({ timeout: 10000 });

    const delta = fromIndex - targetIndex;
    const swipeCount = Math.abs(delta);

    for (let i = 0; i < swipeCount; i += 1) {
      if (delta > 0) {
        await swipeInElement(this.driver, wheel, { fromY: 0.4, toY: 0.58, duration: 500 });
      } else {
        await swipeInElement(this.driver, wheel, { fromY: 0.58, toY: 0.4, duration: 500 });
      }
      await idlePause(this.driver,350);
    }

    this.wheelIndex = targetIndex;

    console.log(
      `[childAge] «${ageLabel}»: ${swipeCount} свайпов (индекс ${fromIndex} → ${targetIndex}, «${CHILD_AGE_OPTIONS[fromIndex]}» → «${ageLabel}»)`
    );

    return { label: ageLabel, swipes: swipeCount, fromIndex, toIndex: targetIndex };
  }

  /** Скролл до возраста и «Применить». */
  async addChildWithAge(ageLabel, options = {}) {
    const scroll = await this.scrollToAge(ageLabel, options);
    const applyTap = await this.tapApply();
    return { ...scroll, applyTap };
  }

  /** Нажимает «Применить» после выбора возраста. */
  async tapApply() {
    const selector = await this.clickFirstAvailable(
      [this.elements.applyButton, this.elements.applyByText],
      10000
    );
    await idlePause(this.driver,1500);
    console.log(`[childAge] нажали «Применить»: ${selector}`);
    return selector;
  }
}
