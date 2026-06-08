import { getTestUserCredentials } from '../../helpers/test-user.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';
import {
  AuthScreen,
  HomeScreen,
  LocaleScreen,
  NavBarScreen,
  OnboardingScreen,
  ProfileScreen,
} from '../../page-objects/index.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

describe('Auth: профиль', () => {
  it('после онбординга входит по email и паролю', async () => {
    const { email, password } = getTestUserCredentials();
    const locale = new LocaleScreen();
    const onboarding = new OnboardingScreen();
    const home = new HomeScreen();
    const navBar = new NavBarScreen();
    const profile = new ProfileScreen();
    const auth = new AuthScreen();

    await step('Запуск: package приложения', async () => {
      const packageName = await browser.getCurrentPackage();
      check('package приложения', () => {
        expect(packageName).toBe(APP_PACKAGE);
      });
    });

    await step('Экран локали: «Продолжить»', async () => {
      await uiPause(browser, 'ждём экран локали');
      await locale.waitForLoaded(45000);
      const continueTap = await locale.tapContinue();
      check('тап «Продолжить»', () => {
        expect(continueTap).toBeTruthy();
      });
      await locale.waitForDismissed(20000);
    });

    await step('Онбординг: «Начать»', async () => {
      await uiPause(browser, 'ждём онбординг');
      await onboarding.waitForLoaded(30000);
      const startTap = await onboarding.tapStart();
      check('тап «Начать»', () => {
        expect(startTap).toBeTruthy();
      });
      await onboarding.waitForDismissed(20000);
    });

    await step('Главный экран: тултип-тур', async () => {
      await uiPause(browser, 'ждём главный экран');
      await home.waitForLoaded(45000);
      const homeLoaded = await home.isLoaded();
      check('главный экран загружен', () => {
        expect(homeLoaded).toBe(true);
      });

      const tooltipTaps = await home.completeTooltipTour(15000);
      check('тултип-тур пройден', () => {
        expect(tooltipTaps).toHaveLength(4);
      });
    });

    await step('Навбар: таб «Профиль»', async () => {
      await uiPause(browser, 'открываем профиль');
      const profileTap = await navBar.openProfile();
      check('тап по «Профиль» в навбаре', () => {
        expect(profileTap).toBeTruthy();
      });

      await profile.waitForLoaded();
      const profileLoaded = await profile.isLoaded();
      check('экран профиля открыт', () => {
        expect(profileLoaded).toBe(true);
      });

      const isGuest = await profile.isGuestProfile();
      check('гостевой профиль — кнопка «Войти в профиль»', () => {
        expect(isGuest).toBe(true);
      });
    });

    await step('Профиль: «Войти в профиль»', async () => {
      await uiPause(browser, '«Войти в профиль»');
      let loginTap;
      try {
        loginTap = await profile.tapLoginToProfile();
      } catch {
        loginTap = await profile.tapLoginToProfileByCoords();
      }
      check('тап «Войти в профиль»', () => {
        expect(loginTap).toBeTruthy();
      });

      await auth.waitForLoaded();
      const authLoaded = await auth.isLoaded();
      check('модалка авторизации открыта', () => {
        expect(authLoaded).toBe(true);
      });
    });

    await step('Авторизация: email и пароль', async () => {
      await uiPause(browser, 'ввод email и пароля');
      await auth.fillEmail(email);
      await auth.fillPassword(password);
    });

    await step('Авторизация: «Войти»', async () => {
      await uiPause(browser, 'нажимаем «Войти»');
      await auth.tapLogin();

      await profile.waitForAuthorized(30000);
      const authorized = await profile.isAuthorized();
      check('пользователь авторизован (~editProfileButton)', () => {
        expect(authorized).toBe(true);
      });
    });
  });
});
