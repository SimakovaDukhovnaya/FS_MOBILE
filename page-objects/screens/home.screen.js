import { BaseScreen } from '../base.screen.js';

/**
 * Главный экран приложения.
 * Замените селекторы после съёма локаторов в Appium Inspector.
 */
export class HomeScreen extends BaseScreen {
  get elements() {
    return {
      /** Корневой контейнер главного экрана */
      root: '~home_screen',

      /** Пример: кнопка входа */
      loginButton: '~login_button',

      /** Пример: вкладка «Поиск» */
      searchTab: '~tab_search',
    };
  }

  async waitForLoaded(timeout = 15000) {
    const root = await this.$(this.elements.root);
    await root.waitForDisplayed({ timeout });
  }

  async openLogin() {
    await this.click(this.elements.loginButton);
  }

  async openSearch() {
    await this.click(this.elements.searchTab);
  }
}
