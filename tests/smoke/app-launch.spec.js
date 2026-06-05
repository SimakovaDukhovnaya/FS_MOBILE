import { uiPause } from '../../helpers/visual.js';
import { LocaleScreen } from '../../page-objects/index.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

describe('Smoke: запуск приложения', () => {
  it('открывает приложение и нажимает «Продолжить» на экране выбора локали', async () => {
    const locale = new LocaleScreen();

    const packageName = await browser.getCurrentPackage();
    expect(packageName).toBe(APP_PACKAGE);

    const activity = await browser.getCurrentActivity();
    expect(activity).toBeTruthy();

    await uiPause(browser, 'приложение открыто — ждём экран локали');
    await locale.waitForLoaded(45000);

    await uiPause(browser, 'экран локали виден — сейчас нажмём «Продолжить»');
    const usedSelector = await locale.tapContinue();
    expect(usedSelector).toBeTruthy();

    await uiPause(browser, 'кнопка нажата — ждём переход на следующий экран');
    await locale.waitForDismissed(20000);
  });
});
