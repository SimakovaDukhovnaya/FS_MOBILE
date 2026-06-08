import { BaseScreen } from '../base.screen.js';

/**
 * Вкладка «Длительность» в модалке поиска (после выбора даты).
 */
export class DurationScreen extends BaseScreen {
  get elements() {
    return {
      modal: '~durationModal',
      applyButton: '~durationApplyButton',
      applyDateButton: '~applyDateButton',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 15000) {
    await this.driver.pause(1500);
    await this.waitForAnyDisplayed(
      [
        this.elements.modal,
        this.elements.applyButton,
        this.elements.applyDateButton,
      ],
      timeout
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.modal, 2000)) ||
      (await this.isDisplayed(this.elements.applyButton, 2000)) ||
      (await this.isDisplayed(this.elements.applyDateButton, 2000))
    );
  }

  /** Оставляем ночи по умолчанию и нажимаем «Применить». */
  async tapApply() {
    const selector = await this.clickFirstAvailable(
      [this.elements.applyButton, this.elements.applyDateButton],
      10000
    );
    await this.driver.pause(2000);
    console.log(`[duration] нажали «Применить»: ${selector}`);
    return selector;
  }
}
