import { CHILD_AGE_OPTIONS, DEFAULT_CHILD_AGE_INDEX } from '../../helpers/child-ages.js';
import { swipeInElement } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Модалка выбора возраста ребёнка (wheel picker).
 */
export class ChildAgeScreen extends BaseScreen {
  get elements() {
    return {
      wheel: '~childAgeWheel',
      applyButton: '~applyAgeButton',
      applyByText: 'android=new UiSelector().text("Применить")',
      ageTextView: 'android=new UiSelector().className("android.widget.TextView")',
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
   * Скроллит wheel picker до нужного возраста в центральной зоне, затем можно жать «Применить».
   *
   * @param {string} ageLabel например «2 года», «1 год»
   * @returns {Promise<{ label: string, swipes: number }>}
   */
  async scrollToAge(ageLabel) {
    const targetIndex = CHILD_AGE_OPTIONS.indexOf(ageLabel);
    if (targetIndex < 0) {
      throw new Error(`Неизвестный возраст: «${ageLabel}». Допустимо: ${CHILD_AGE_OPTIONS.join(', ')}`);
    }

    const wheel = await this.$(this.elements.wheel);
    await wheel.waitForDisplayed({ timeout: 10000 });

    const maxSwipes = Math.abs(DEFAULT_CHILD_AGE_INDEX - targetIndex) + 3;
    let swipes = 0;

    while (swipes <= maxSwipes) {
      if (await this.isAgeInSelectionZone(wheel, ageLabel)) {
        console.log(`[childAge] «${ageLabel}» в зоне выбора после ${swipes} свайпов`);
        return { label: ageLabel, swipes };
      }

      const currentIndex = await this.getCenteredAgeIndex(wheel);
      const fromIndex = currentIndex >= 0 ? currentIndex : DEFAULT_CHILD_AGE_INDEX;

      if (fromIndex > targetIndex) {
        await swipeInElement(this.driver, wheel, { fromY: 0.38, toY: 0.62 });
      } else {
        await swipeInElement(this.driver, wheel, { fromY: 0.62, toY: 0.38 });
      }

      swipes += 1;
      await this.driver.pause(500);
    }

    throw new Error(`Не удалось выставить «${ageLabel}» в зону выбора за ${swipes} свайпов`);
  }

  /** Скролл до возраста и «Применить». */
  async addChildWithAge(ageLabel) {
    const scroll = await this.scrollToAge(ageLabel);
    const applyTap = await this.tapApply();
    return { ...scroll, applyTap };
  }

  /** @deprecated используйте scrollToAge */
  async selectAgeInWheel(ageLabel) {
    return this.scrollToAge(ageLabel);
  }

  /** Нажимает «Применить» после выбора возраста. */
  async tapApply() {
    const selector = await this.clickFirstAvailable(
      [this.elements.applyButton, this.elements.applyByText],
      10000
    );
    await this.driver.pause(1500);
    console.log(`[childAge] нажали «Применить»: ${selector}`);
    return selector;
  }

  /**
   * @param {import('webdriverio').ChainablePromiseElement} wheel
   * @param {string} ageLabel
   * @returns {Promise<boolean>}
   */
  async isAgeInSelectionZone(wheel, ageLabel) {
    const centeredLabel = await this.getCenteredAgeLabel(wheel);
    return centeredLabel === ageLabel;
  }

  /**
   * @param {import('webdriverio').ChainablePromiseElement} wheel
   * @returns {Promise<number>}
   */
  async getCenteredAgeIndex(wheel) {
    const label = await this.getCenteredAgeLabel(wheel);
    return label ? CHILD_AGE_OPTIONS.indexOf(label) : -1;
  }

  /**
   * Ищет только TextView внутри wheel — без перебора всех 18 возрастов по всему экрану.
   *
   * @param {import('webdriverio').ChainablePromiseElement} wheel
   * @returns {Promise<string | null>}
   */
  async getCenteredAgeLabel(wheel) {
    const location = await wheel.getLocation();
    const size = await wheel.getSize();
    const centerY = location.y + size.height / 2;
    const tolerance = size.height * 0.15;

    const items = await wheel.$$(this.elements.ageTextView);

    /** @type {{ label: string, distance: number } | null} */
    let closest = null;

    for (const element of items) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const text = (await element.getText().catch(() => '')).trim();
      if (!CHILD_AGE_OPTIONS.includes(text)) {
        continue;
      }

      const itemLocation = await element.getLocation();
      const itemSize = await element.getSize();
      const itemCenterY = itemLocation.y + itemSize.height / 2;
      const distance = Math.abs(itemCenterY - centerY);

      if (distance <= tolerance && (!closest || distance < closest.distance)) {
        closest = { label: text, distance };
      }
    }

    return closest?.label ?? null;
  }
}
