import {
  formatRuDayMonth,
  isRussianPublicHoliday,
} from '../../helpers/dates.js';
import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import { loginViaProfile } from '../../helpers/flows/login-via-profile.js';
import {
  openToursFromNavBar,
  tourSearchToResults,
} from '../../helpers/flows/tour-search-to-results.js';
import { getTestUserCredentials } from '../../helpers/test-user.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/**
 * Заготовка: выдача туров после авторизации.
 * Дальше отсюда — карточка отеля, фильтры, бронирование и т.д.
 */
describe('Выдача: с авторизацией', () => {
  it('логинится в профиль и доходит до выдачи туров', async () => {
    const { email, password } = getTestUserCredentials();

    await step('Запуск: package приложения', async () => {
      const packageName = await browser.getCurrentPackage();
      check('package приложения', () => {
        expect(packageName).toBe(APP_PACKAGE);
      });
    });

    await step('Bootstrap: локаль, онбординг, тултип-тур', async () => {
      const boot = await bootstrapToHome(browser);
      check('главный экран загружен', () => {
        expect(boot.homeLoaded).toBe(true);
      });
      check('тултип-тур: 4 шага', () => {
        expect(boot.tooltipTaps).toHaveLength(4);
      });
    });

    await step('Авторизация через профиль', async () => {
      const login = await loginViaProfile({ email, password }, browser);
      check('пользователь авторизован (~editProfileButton)', () => {
        expect(login.authorized).toBe(true);
      });
    });

    await step('Возврат на поиск туров', async () => {
      await uiPause(browser, 'из профиля — таб «Поиск» → «Туры»');
      const nav = await openToursFromNavBar(browser);
      check('экран «Туры» загружен', () => {
        expect(nav.toursLoaded).toBe(true);
      });
    });

    await step('Поиск туров → выдача', async () => {
      await uiPause(browser, 'формируем поиск и жмём «Найти»');
      const search = await tourSearchToResults({ driver: browser });

      check('тап «Найти»', () => {
        expect(search.findTap).toBeTruthy();
      });
      check('выбранное число — 1-е', () => {
        expect(search.selectedDate.getDate()).toBe(1);
      });
      check('выбранная дата не попадает на праздник РФ', () => {
        expect(isRussianPublicHoliday(search.selectedDate)).toBe(false);
      });
      check('экран выдачи открыт', () => {
        expect(search.resultsLoaded).toBe(true);
      });

      console.log(
        `[search:auth] 1-е число: ${formatRuDayMonth(search.selectedDate)} (${search.selectedDate.toISOString().slice(0, 10)})`
      );
    });
  });
});
