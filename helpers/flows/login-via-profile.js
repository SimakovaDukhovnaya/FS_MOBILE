import { uiPause } from '../visual.js';
import {
  AuthScreen,
  NavBarScreen,
  ProfileScreen,
} from '../../page-objects/index.js';

/**
 * Профиль → «Войти в профиль» → email/пароль → «Войти».
 *
 * @param {{ email: string, password: string }} credentials
 * @param {import('webdriverio').Browser} [driver]
 */
export async function loginViaProfile(credentials, driver = browser) {
  const navBar = new NavBarScreen();
  const profile = new ProfileScreen();
  const auth = new AuthScreen();

  await uiPause(driver, 'открываем профиль');
  const profileTap = await navBar.openProfile();
  await profile.waitForLoaded();

  await uiPause(driver, '«Войти в профиль»');
  let loginToProfileTap;
  try {
    loginToProfileTap = await profile.tapLoginToProfile();
  } catch {
    loginToProfileTap = await profile.tapLoginToProfileByCoords();
  }

  await auth.waitForLoaded();

  await uiPause(driver, 'ввод email и пароля');
  await auth.fillEmail(credentials.email);
  await auth.fillPassword(credentials.password);

  await uiPause(driver, 'нажимаем «Войти»');
  await auth.tapLogin();
  await profile.waitForAuthorized(30000);

  return {
    navBar,
    profile,
    auth,
    profileTap,
    loginToProfileTap,
    authorized: await profile.isAuthorized(),
  };
}
