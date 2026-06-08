import {
  formatRuDayMonth,
  getMonthShort,
  isRussianPublicHoliday,
} from '../../helpers/dates.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';
import {
  CalendarScreen,
  ChildAgeScreen,
  DurationScreen,
  HomeScreen,
  LocaleScreen,
  OnboardingScreen,
  PassengersScreen,
  SearchResultsScreen,
  ToursScreen,
} from '../../page-objects/index.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

describe('Smoke: запуск приложения', () => {
  it('проходит онбординг, открывает таб «Туры» и выбирает 1-е число через ~120 дней', async () => {
    const locale = new LocaleScreen();
    const onboarding = new OnboardingScreen();
    const home = new HomeScreen();
    const tours = new ToursScreen();
    const calendar = new CalendarScreen();
    const duration = new DurationScreen();
    const passengers = new PassengersScreen();
    const childAge = new ChildAgeScreen();
    const searchResults = new SearchResultsScreen();

    /** @type {Date | undefined} */
    let selectedDate;

    await step('Запуск: package и activity приложения', async () => {
      const packageName = await browser.getCurrentPackage();
      check('package приложения должен совпадать с APP_PACKAGE', () => {
        expect(packageName).toBe(APP_PACKAGE);
      });

      const activity = await browser.getCurrentActivity();
      check('activity приложения должен быть задан', () => {
        expect(activity).toBeTruthy();
      });
    });

    await step('Экран локали: ожидание и «Продолжить»', async () => {
      await uiPause(browser, 'приложение открыто — ждём экран локали');
      await locale.waitForLoaded(45000);

      await uiPause(browser, 'экран локали — нажимаем «Продолжить»');
      const continueTap = await locale.tapContinue();
      check('тап «Продолжить» на экране локали', () => {
        expect(continueTap).toBeTruthy();
      });
      await locale.waitForDismissed(20000);
    });

    await step('Онбординг: «Начать»', async () => {
      await uiPause(browser, 'онбординг — ждём кнопку «Начать»');
      await onboarding.waitForLoaded(30000);

      await uiPause(browser, 'нажимаем «Начать»');
      const startTap = await onboarding.tapStart();
      check('тап «Начать» на онбординге', () => {
        expect(startTap).toBeTruthy();
      });
      await onboarding.waitForDismissed(20000);
    });

    await step('Главный экран: загрузка и тултип-тур', async () => {
      await uiPause(browser, 'ждём главный экран');
      await home.waitForLoaded(45000);
      const homeLoaded = await home.isLoaded();
      check('главный экран загружен', () => {
        expect(homeLoaded).toBe(true);
      });

      await uiPause(browser, 'проходим тултип-тур');
      const tooltipTaps = await home.completeTooltipTour(15000);
      check('тултип-тур: 4 шага', () => {
        expect(tooltipTaps).toHaveLength(4);
      });
    });

    await step('Таб «Туры»: переход и загрузка', async () => {
      await uiPause(browser, 'переходим на таб «Туры»');
      const toursTap = await home.openToursTab();
      check('тап по табу «Туры»', () => {
        expect(toursTap).toBeTruthy();
      });

      await tours.waitForLoaded();
      const toursLoaded = await tours.isLoaded();
      check('экран «Туры» загружен', () => {
        expect(toursLoaded).toBe(true);
      });
    });

    await step('Календарь: открытие модалки', async () => {
      await uiPause(browser, 'открываем календарь — тап по полю даты');
      const calendarOpenTap = await tours.openCalendar();
      check('тап по полю даты — календарь открыт', () => {
        expect(calendarOpenTap).toBeTruthy();
      });

      await calendar.waitForLoaded();
      const calendarLoaded = await calendar.isLoaded();
      check('модалка календаря загружена', () => {
        expect(calendarLoaded).toBe(true);
      });
    });

    await step('Календарь: выбор 1-го числа (~120 дней)', async () => {
      await uiPause(browser, 'скролл до нужного месяца и выбор 1-го числа');
      const { date, swipes, dayTap } = await calendar.selectMonthFirstDay(120);
      selectedDate = date;

      check('тап по дате в календаре', () => {
        expect(dayTap).toBeTruthy();
      });
      check('выбранное число — 1-е', () => {
        expect(date.getDate()).toBe(1);
      });
      check('выбранная дата не попадает на праздник РФ', () => {
        expect(isRussianPublicHoliday(date)).toBe(false);
      });

      console.log(
        `[calendar] 1-е число: ${formatRuDayMonth(date)} (${date.toISOString().slice(0, 10)}), свайпов: ${swipes}`
      );
    });

    await step('Длительность: «Применить» без смены ночей', async () => {
      await uiPause(browser, 'вкладка «Длительность» — «Применить» без смены ночей');
      await duration.waitForLoaded();
      const durationLoaded = await duration.isLoaded();
      check('вкладка «Длительность» открыта', () => {
        expect(durationLoaded).toBe(true);
      });

      const durationApplyTap = await duration.tapApply();
      check('тап «Применить» на вкладке длительности', () => {
        expect(durationApplyTap).toBeTruthy();
      });
    });

    await step('Экран «Туры»: дата после календаря', async () => {
      await tours.waitForLoaded();
      const toursLoadedAgain = await tours.isLoaded();
      check('экран «Туры» снова загружен', () => {
        expect(toursLoadedAgain).toBe(true);
      });

      const hasMonth = await tours.hasDateWithMonth(getMonthShort(selectedDate));
      check('в поле даты отображается выбранный месяц', () => {
        expect(hasMonth).toBe(true);
      });
    });

    await step('Пассажиры: открытие «2 взр»', async () => {
      await uiPause(browser, 'открываем «2 взр»');
      const passengersOpenTap = await tours.openPassengers();
      check('тап по полю «2 взр»', () => {
        expect(passengersOpenTap).toBeTruthy();
      });

      await passengers.waitForLoaded();
      const passengersLoaded = await passengers.isLoaded();
      check('модалка «Кто едет?» открыта', () => {
        expect(passengersLoaded).toBe(true);
      });
    });

    await step('Пассажиры: первый ребёнок — 2 года', async () => {
      await uiPause(browser, 'добавляем первого ребёнка');
      const addChildTap = await passengers.tapAddChild();
      check('тап «Добавить» для первого ребёнка', () => {
        expect(addChildTap).toBeTruthy();
      });

      await childAge.waitForLoaded();
      const childAgeLoaded = await childAge.isLoaded();
      check('модалка возраста ребёнка открыта', () => {
        expect(childAgeLoaded).toBe(true);
      });

      await uiPause(browser, 'скролл до «2 года» и «Применить»');
      const age2 = await childAge.scrollToAge('2 года');
      check('в зоне выбора — 2 года', () => {
        expect(age2.label).toBe('2 года');
      });

      const applyAge2Tap = await childAge.tapApply();
      check('«Применить» после выбора 2 лет', () => {
        expect(applyAge2Tap).toBeTruthy();
      });

      await passengers.waitForLoaded();
      const passengersAgain = await passengers.isLoaded();
      check('вернулись в модалку «Кто едет?»', () => {
        expect(passengersAgain).toBe(true);
      });
    });

    await step('Пассажиры: второй ребёнок — 1 год', async () => {
      await uiPause(browser, 'добавляем второго ребёнка');
      const addChildTap = await passengers.tapAddChild();
      check('тап «Добавить» для второго ребёнка', () => {
        expect(addChildTap).toBeTruthy();
      });

      await childAge.waitForLoaded();
      const childAgeLoaded = await childAge.isLoaded();
      check('модалка возраста второго ребёнка открыта', () => {
        expect(childAgeLoaded).toBe(true);
      });

      await uiPause(browser, 'скролл до «1 год» и «Применить»');
      const age1 = await childAge.scrollToAge('1 год');
      check('в зоне выбора — 1 год', () => {
        expect(age1.label).toBe('1 год');
      });

      const applyAge1Tap = await childAge.tapApply();
      check('«Применить» после выбора 1 года', () => {
        expect(applyAge1Tap).toBeTruthy();
      });

      await passengers.waitForLoaded();
      const passengersAfterSecondChild = await passengers.isLoaded();
      check('модалка «Кто едет?» после второго ребёнка', () => {
        expect(passengersAfterSecondChild).toBe(true);
      });
    });

    await step('Пассажиры: «Применить» — возврат на экран поиска', async () => {
      await uiPause(browser, '«Применить» в модалке пассажиров');
      const applyPassengersTap = await passengers.tapApply();
      check('тап «Применить» — закрыть модалку пассажиров', () => {
        expect(applyPassengersTap).toBeTruthy();
      });

      await passengers.waitForDismissed();

      await tours.waitForLoaded();
      const toursLoaded = await tours.isLoaded();
      check('экран «Туры» загружен', () => {
        expect(toursLoaded).toBe(true);
      });

      const searchFormVisible = await tours.isSearchFormVisible();
      check('форма поиска: поля даты и туристов на месте', () => {
        expect(searchFormVisible).toBe(true);
      });

      const hasChildren = await tours.hasChildrenInPassengersField();
      check('в поле туристов отображаются дети', () => {
        expect(hasChildren).toBe(true);
      });

      const hasMonth = await tours.hasDateWithMonth(getMonthShort(selectedDate));
      check('выбранная дата сохранилась на форме', () => {
        expect(hasMonth).toBe(true);
      });
    });

    await step('Форма поиска: «Найти» — выдача', async () => {
      await uiPause(browser, 'на той же форме (дата, туристы) — «Найти»');
      const findTap = await tours.tapFind();
      check('тап «Найти»', () => {
        expect(findTap).toBeTruthy();
      });

      await searchResults.waitForResultsLoaded(90000);
      const resultsLoaded = await searchResults.isLoaded();
      check('экран выдачи открыт', () => {
        expect(resultsLoaded).toBe(true);
      });
    });
  });
});
