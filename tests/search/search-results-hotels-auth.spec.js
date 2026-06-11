import {
  formatRuDayMonth,
  isRussianPublicHoliday,
} from '../../helpers/dates.js';
import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import {
  hotelSearchToResults,
  openHotelsFromNavBar,
} from '../../helpers/flows/hotel-search-to-results.js';
import { loginViaProfile } from '../../helpers/flows/login-via-profile.js';
import { getTestUserCredentials } from '../../helpers/test-user.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/** Выдача отелей после авторизации в профиле. */
describe('Выдача отелей: с авторизацией', () => {
  it('логинится в профиль и доходит до выдачи отелей', async () => {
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

    await step('Возврат на поиск отелей', async () => {
      await uiPause(browser, 'из профиля — таб «Поиск» → «Отели»');
      const nav = await openHotelsFromNavBar(browser);
      check('экран «Отели» загружен', () => {
        expect(nav.hotelsLoaded).toBe(true);
      });
    });

    await step('Поиск отелей → выдача', async () => {
      await uiPause(browser, 'формируем поиск отелей и жмём «Найти»');
      const search = await hotelSearchToResults({ driver: browser, skipHotelsTab: true });

      check('тап «Найти»', () => {
        expect(search.findTap).toBeTruthy();
      });
      check('заезд — 1-е число', () => {
        expect(search.startDate.getDate()).toBe(1);
      });
      check('диапазон 7 дней', () => {
        const diffDays = Math.round(
          (search.endDate.getTime() - search.startDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        expect(diffDays).toBe(7);
      });
      check('заезд не попадает на праздник РФ', () => {
        expect(isRussianPublicHoliday(search.startDate)).toBe(false);
      });
      check('экран выдачи открыт', () => {
        expect(search.resultsLoaded).toBe(true);
      });

      console.log(
        `[hotels:auth] ${formatRuDayMonth(search.startDate)} — ${formatRuDayMonth(search.endDate)}`
      );
    });
  });
});
