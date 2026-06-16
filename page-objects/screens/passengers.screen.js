import { idlePause } from '../../helpers/visual.js';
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
      applyButton: '~applyPeopleButton',
      applyByText: 'android=new UiSelector().text("Применить")',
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
    await idlePause(this.driver,1500);
    console.log(`[passengers] нажали «Добавить ребёнка»: ${selector}`);
    return selector;
  }

  /** @deprecated используйте tapAddChild */
  async tapAdd() {
    return this.tapAddChild();
  }

  /** «Применить» — закрывает модалку и возвращает на экран поиска. */
  async tapApply() {
    const selector = await this.clickFirstAvailable(
      [this.elements.applyButton, this.elements.applyByText],
      10000
    );
    await idlePause(this.driver,1500);
    console.log(`[passengers] нажали «Применить»: ${selector}`);
    return selector;
  }

  /**
   * @param {number} [timeout]
   */
  async waitForDismissed(timeout = 15000) {
    await this.waitForAllHidden([this.elements.modal], timeout);
    await idlePause(this.driver,500);
  }
}
