import { BaseScreen } from '../base.screen.js';

/**
 * Модалка «Кто едет?» — количество взрослых и детей.
 */
export class PassengersScreen extends BaseScreen {
  get elements() {
    return {
      modal: '~whoTravelsModal',
      addChildButton: '~addChildButton',
      plusAdults: '~plusAdults',
      minusAdults: '~minusAdults',
      addByText: 'android=new UiSelector().text("Добавить")',
      addByTextContains: 'android=new UiSelector().textContains("Добавить")',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 15000) {
    await this.waitForAnyDisplayed(
      [
        this.elements.modal,
        this.elements.plusAdults,
        this.elements.minusAdults,
        this.elements.addChildButton,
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
      (await this.isDisplayed(this.elements.plusAdults, 2000)) ||
      (await this.isDisplayed(this.elements.minusAdults, 2000))
    );
  }

  /** Нажимает «+ ребёнок» / «Добавить». */
  async tapAddChild() {
    const selector = await this.clickFirstAvailable(
      [
        this.elements.addChildButton,
        this.elements.addByText,
        this.elements.addByTextContains,
      ],
      10000
    );
    await this.driver.pause(1500);
    console.log(`[passengers] нажали «Добавить ребёнка»: ${selector}`);
    return selector;
  }

  /** @deprecated используйте tapAddChild */
  async tapAdd() {
    return this.tapAddChild();
  }
}
