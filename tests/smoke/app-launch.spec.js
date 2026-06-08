import { uiPause } from '../../helpers/visual.js';
import { HomeScreen, LocaleScreen, OnboardingScreen } from '../../page-objects/index.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

describe('Smoke: запуск приложения', () => {
  it('открывает приложение, проходит онбординг и попадает на главный экран', async () => {
    const locale = new LocaleScreen();
    const onboarding = new OnboardingScreen();
    const home = new HomeScreen();

    const packageName = await browser.getCurrentPackage();
    expect(packageName).toBe(APP_PACKAGE);

    const activity = await browser.getCurrentActivity();
    expect(activity).toBeTruthy();

    await uiPause(browser, 'приложение открыто — ждём экран локали');
    await locale.waitForLoaded(45000);

    await uiPause(browser, 'экран локали — нажимаем «Продолжить»');
    const continueTap = await locale.tapContinue();
    expect(continueTap).toBeTruthy();
    await locale.waitForDismissed(20000);

    await uiPause(browser, 'онбординг — ждём кнопку «Начать»');
    await onboarding.waitForLoaded(30000);

    await uiPause(browser, 'нажимаем «Начать»');
    const startTap = await onboarding.tapStart();
    expect(startTap).toBeTruthy();
    await onboarding.waitForDismissed(20000);

    await uiPause(browser, 'ждём главный экран');
    await home.waitForLoaded(45000);
    expect(await home.isLoaded()).toBe(true);
  });
});
