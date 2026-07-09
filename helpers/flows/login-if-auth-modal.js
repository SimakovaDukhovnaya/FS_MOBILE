import { AuthScreen } from '../../page-objects/screens/auth.screen.js';
import { getTestUserCredentials } from '../test-user.js';
import { waitForState, waitForStateOrTimeout } from '../wait-for-state.js';
import { uiPause } from '../visual.js';

/**
 * Если после «Перейти к данным туристов» открылась модалка «Вход» — логинимся.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ attempts?: number }} [options]
 * @returns {Promise<string | null>}
 */
export async function loginIfAuthModalVisible(driver, options = {}) {
  const attempts = options.attempts ?? 4;
  const auth = new AuthScreen();

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (await auth.isLoginModalVisible()) {
      const { email, password } = getTestUserCredentials();
      await uiPause(driver, 'модалка «Вход» — email и пароль');
      await auth.loginWithEmail({ email, password });
      await waitForState(driver, async () => !(await auth.isLoginModalVisible()), {
        timeout: 30000,
        interval: 500,
        label: 'закрытия модалки «Вход» после авторизации',
      });
      console.log('[openTouristData] авторизация в модалке «Вход»');
      return '~loginButton';
    }

    if (attempt < attempts - 1) {
      await waitForStateOrTimeout(driver, async () => auth.isLoginModalVisible(), {
        timeout: 3000,
        interval: 500,
      });
    }
  }

  return null;
}
