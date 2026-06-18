import { check, step } from '../steps.js';
import {
  proceedFromFlightSelectToTouristData,
  returnToTouristDataFromFlight,
} from './open-tourist-data.js';
import { FlightSelectScreen } from '../../page-objects/screens/flight-select.screen.js';

/**
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
async function assertReturnViaFlightProceed(touristData) {
  const flightSelect = new FlightSelectScreen();
  const onFlight = await flightSelect.isFlightScreen();

  if (!onFlight) {
    throw new Error('Ожидался экран «Выбор перелёта»');
  }

  const { proceedTap } = await returnToTouristDataFromFlight(
    touristData.driver,
    flightSelect,
    touristData,
  );

  if (await touristData.isFavoriteModalVisible()) {
    await touristData.dismissFavoriteModalKeepForm();
  }
  await touristData.dismissOnboardingOverlay();

  const opened = await touristData.isOpened();
  const onForm = await touristData.isOnTouristDataForm();

  check('тап «Перейти к данным туристов»', () => {
    expect(proceedTap).toBeTruthy();
  });
  check('экран «Данные туристов» открыт', () => {
    expect(opened).toBe(true);
  });
  check('форма заполнения данных туристов доступна', () => {
    expect(onForm).toBe(true);
  });
}

/**
 * ТК шаг 12: блок «Взрослый 1» и загрузка документа.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataAdult1DocumentBlock(touristData) {
  await step(
    'Проверить блок «Взрослый 1» – Отображается блок туриста «Взрослый 1» и блок загрузки скана или фото документа',
    async () => {
      if (!(await touristData.isOnTouristDataForm())) {
        await touristData.dismissOnboardingOverlay();
      }

      const state = await touristData.getAdult1BlockState();

      check('отображается блок «Взрослый 1»', () => {
        expect(state.adultBlock).toBe(true);
      });
      check('отображается блок загрузки скана или фото документа', () => {
        expect(state.documentUpload).toBe(true);
      });
    },
    { testItStep: 12 },
  );
}

/**
 * ТК шаг 11: «Перейти к данным туристов» → «Данные туристов» (после избранного).
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataReturnViaFlightProceedStep11(touristData) {
  await step(
    'Вернуться на экран через кнопку «Перейти к данные туристов» – Происходит переход на экран «Данные туристов»',
    async () => {
      await assertReturnViaFlightProceed(touristData);
    },
    { testItStep: 11 },
  );
}

/**
 * ТК шаг 10: крестик после избранного → «Выбор перелёта» без модалки.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCloseReturnsFlightWithoutModal(touristData) {
  await step(
    'Вернуться на экран «Данные туристов» и нажать кнопку закрытия – Пользователь сразу возвращается на предыдущий шаг бронирования без повторного показа модального окна',
    async () => {
      const flightSelect = new FlightSelectScreen();

      if (!(await flightSelect.isFlightScreen())) {
        if (!(await touristData.isOnTouristDataForm())) {
          throw new Error('Ожидался экран «Выбор перелёта» или «Данные туристов» перед шагом 10');
        }
      } else {
        await assertReturnViaFlightProceed(touristData);
      }

      if (!(await touristData.isOrderSummaryExpanded())) {
        await touristData.scrollUpToExpandOrderSummary();
      }

      const closeTap = await touristData.tapCloseScreenButtonToFlight();
      const modalVisible = await touristData.isFavoriteModalVisible();
      const onFlight = await flightSelect.isFlightScreen();
      const proceedVisible = await flightSelect.isProceedVisible();

      check('тап по кнопке закрытия экрана', () => {
        expect(closeTap).toBeTruthy();
      });
      check('модалка «Избранное» не показана', () => {
        expect(modalVisible).toBe(false);
      });
      check('открыт экран «Выбор перелёта»', () => {
        expect(onFlight).toBe(true);
      });
      check('видна кнопка «Перейти к данным туристов»', () => {
        expect(proceedVisible).toBe(true);
      });
    },
    { testItStep: 10 },
  );
}

/**
 * ТК шаг 9: «Добавить в избранное» → «Выбор перелёта».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataAddToFavoritesReturnsFlight(touristData) {
  await step(
    'Нажать «Добавить в избранное» – Тур добавляется в избранное, пользователь возвращается на предыдущий шаг бронирования «Выбор перелёта»',
    async () => {
      if (!(await touristData.isFavoriteModalVisible())) {
        throw new Error('Ожидалась модалка «Избранное» после шага 8');
      }

      const addTap = await touristData.tapFavoriteModalAdd();
      const modalVisible = await touristData.isFavoriteModalVisible();

      const flightSelect = new FlightSelectScreen();
      const onFlight = await flightSelect.isFlightScreen();
      const proceedVisible = await flightSelect.isProceedVisible();

      check('тап «Добавить в Избранное»', () => {
        expect(addTap).toBeTruthy();
      });
      check('модалка «Избранное» закрыта', () => {
        expect(modalVisible).toBe(false);
      });
      check('открыт экран «Выбор перелёта»', () => {
        expect(onFlight).toBe(true);
      });
      check('видна кнопка «Перейти к данным туристов»', () => {
        expect(proceedVisible).toBe(true);
      });
    },
    { testItStep: 9 },
  );
}

/**
 * ТК шаг 8: повторный крестик → модалка «Избранное».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCloseOpensFavoriteModalAgain(touristData) {
  await step(
    'Нажать кнопку закрытия экрана повторно – Снова открывается модальное окно с предложением добавить тур в избранное',
    async () => {
      if (!(await touristData.isOnTouristDataForm())) {
        throw new Error('Ожидался экран «Данные туристов» перед шагом 8');
      }

      if (!(await touristData.isOrderSummaryExpanded())) {
        await touristData.scrollUpToExpandOrderSummary();
      }

      const closeTap = await touristData.tapCloseScreenButton();
      const modalVisible = await touristData.isFavoriteModalVisible();

      check('повторный тап по кнопке закрытия экрана', () => {
        expect(closeTap).toBeTruthy();
      });
      check('модалка «Добавить в Избранное» снова открыта', () => {
        expect(modalVisible).toBe(true);
      });
    },
    { testItStep: 8 },
  );
}

/**
 * ТК шаг 7: «Перейти к данным туристов» → экран «Данные туристов».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataReturnViaFlightProceed(touristData) {
  await step(
    'Вернуться на экран через кнопку «Перейти к данные туристов» – Происходит переход на экран «Данные туристов»',
    async () => {
      await assertReturnViaFlightProceed(touristData);
    },
    { testItStep: 7 },
  );
}

/**
 * ТК шаг 6: «Отмена» в модалке избранного → «Выбор перелёта».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataDismissFavoriteModal(touristData) {
  await step(
    'Нажать «Отменить» в модальном окне – модальное окно закрывается, пользователь возвращается на экран «Выбора перелёта»',
    async () => {
      if (!(await touristData.isFavoriteModalVisible())) {
        if (!(await touristData.isOnTouristDataForm())) {
          throw new Error('Ожидалась модалка «Избранное» после шага 5');
        }

        await touristData.tapCloseScreenButton();
      }

      const cancelTap = await touristData.tapFavoriteModalCancel();
      const modalVisible = await touristData.isFavoriteModalVisible();

      const flightSelect = new FlightSelectScreen();
      const onFlight = await flightSelect.isFlightScreen();
      const proceedVisible = await flightSelect.isProceedVisible();

      check('тап «Отмена» в модалке избранного', () => {
        expect(cancelTap).toBeTruthy();
      });
      check('модалка «Избранное» закрыта', () => {
        expect(modalVisible).toBe(false);
      });
      check('открыт экран «Выбор перелёта»', () => {
        expect(onFlight).toBe(true);
      });
      check('видна кнопка «Перейти к данным туристов»', () => {
        expect(proceedVisible).toBe(true);
      });
    },
    { testItStep: 6 },
  );
}

/**
 * ТК шаг 5: крестик на экране → модалка «Избранное».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCloseOpensFavoriteModal(touristData) {
  await step(
    'Нажать кнопку закрытия экрана – открывается модальное окно с предложением добавить тур в избранное',
    async () => {
      if (await touristData.isFavoriteModalVisible()) {
        await touristData.tapFavoriteModalCancel();
        await proceedFromFlightSelectToTouristData(touristData.driver, new FlightSelectScreen());
        await touristData.dismissOnboardingOverlay();
      }

      if (!(await touristData.isOrderSummaryExpanded())) {
        await touristData.scrollUpToExpandOrderSummary();
      }

      const closeTap = await touristData.tapCloseScreenButton();
      const modalVisible = await touristData.isFavoriteModalVisible();

      check('тап по кнопке закрытия экрана', () => {
        expect(closeTap).toBeTruthy();
      });
      check('модалка «Добавить в Избранное» открыта', () => {
        expect(modalVisible).toBe(true);
      });
    },
    { testItStep: 5 },
  );
}

/**
 * ТК шаг 4: скролл вниз → схлопывание; скролл вверх → снова развёрнутый блок.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataScrollCollapseSummary(touristData) {
  await step(
    'Проскроллить экран вниз – блок деталей заказа схлопывается в компактный формат',
    async () => {
      let expandedBefore = await touristData.isOrderSummaryExpanded();
      if (!expandedBefore) {
        await touristData.scrollUpToExpandOrderSummary();
        expandedBefore = await touristData.isOrderSummaryExpanded();
      }

      check('блок заказа развёрнут до скролла вниз', () => {
        expect(expandedBefore).toBe(true);
      });

      await touristData.scrollDownToCollapseOrderSummary();

      const compact = await touristData.isOrderSummaryCompact();
      check('блок заказа схлопнут в компактный формат', () => {
        expect(compact).toBe(true);
      });

      await touristData.scrollUpToExpandOrderSummary();

      const expandedAgain = await touristData.isOrderSummaryExpanded();
      check('скролл вверх — блок заказа снова развёрнут', () => {
        expect(expandedAgain).toBe(true);
      });
    },
    { testItStep: 4 },
  );
}

/**
 * ТК шаг 3: крестик на «Детали бронирования» → форма «Данные туристов».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCloseFromOrderDetails(touristData) {
  await step(
    'Нажать крестик в левом верхнем углу – возврат к экрану заполнения данных туриста',
    async () => {
      if (!(await touristData.isOrderDetailsExpanded())) {
        await touristData.tapOrderDetails();
      }

      const closeTap = await touristData.tapCloseFromOrderDetails();
      const onForm = await touristData.isOnTouristDataForm();

      check('тап по крестику', () => {
        expect(closeTap).toBeTruthy();
      });
      check('открыт экран заполнения «Данные туристов»', () => {
        expect(onForm).toBe(true);
      });
    },
    { testItStep: 3 },
  );
}

/**
 * ТК шаг 2: «Подробнее о заказе» → детали бронирования.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataOrderDetails(touristData) {
  await step(
    'Нажать «Подробнее о заказе» – раскрывается блок с деталями бронирования',
    async () => {
      const expandedBefore = await touristData.isOrderDetailsExpanded();
      if (expandedBefore) {
        await touristData.tapHideOrderDetails();
        await touristData.driver.pause(500);
      }

      const orderDetailsTap = await touristData.tapOrderDetails();
      const expanded = await touristData.isOrderDetailsExpanded();

      check('тап «Подробнее о заказе»', () => {
        expect(orderDetailsTap).toBeTruthy();
      });
      check('раскрыт блок «Детали бронирования»', () => {
        expect(expanded).toBe(true);
      });
    },
    { testItStep: 2 },
  );
}

/**
 * ТК шаг 1: шапка «Данные туристов».
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataHeader(touristData) {
  await step(
    'Проверить шапку «Данные туристов» – заголовок, кнопка закрытия, вкладки «Онлайн» и «В офисе»',
    async () => {
      const header = await touristData.getHeaderState();

      check('отображается заголовок «Данные туристов»', () => {
        expect(header.title).toBe(true);
      });
      check('отображается кнопка закрытия', () => {
        expect(header.closeButton).toBe(true);
      });
      check('отображается вкладка «Онлайн»', () => {
        expect(header.tabOnline).toBe(true);
      });
      check('отображается вкладка «В офисе»', () => {
        expect(header.tabOffice).toBe(true);
      });
    },
    { testItStep: 1 },
  );
}

/**
 * Остальные проверки ТК (шаги 2+).
 *
 * @param {{
 *   touristData: import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen,
 *   expectedAdults?: number,
 *   expectedChildren?: number,
 * }} ctx
 */
export async function runTouristDataChecks(ctx) {
  const { touristData, expectedAdults = 2, expectedChildren = 2 } = ctx;

  await checkTouristDataHeader(touristData);

  await step('ТК: поля Фамилия и Имя', async () => {
    const hasFields = await touristData.hasRequiredFields();
    check('обязательные поля туристов', () => {
      expect(hasFields).toBe(true);
    });
  });

  await step('ТК: количество туристов по поиску', async () => {
    const counts = await touristData.countTouristBlocks();
    const totalExpected = expectedAdults + expectedChildren;

    console.log(
      `[touristData] блоки: взрослые=${counts.adults}, дети=${counts.children}, турист=${counts.tourists}, фамилий=${counts.lastNames}`,
    );

    const hasEnoughBlocks =
      counts.lastNames >= totalExpected ||
      counts.adults + counts.children >= totalExpected ||
      counts.tourists >= totalExpected;

    check(`туристов ${totalExpected} (${expectedAdults} взр + ${expectedChildren} дет)`, () => {
      expect(hasEnoughBlocks).toBe(true);
    });
  });

  await step('ТК: дата рождения или паспорт', async () => {
    const hasBirthDate = await touristData.isDisplayed(touristData.elements.birthDate, 3000);
    const hasPassport = await touristData.isDisplayed(touristData.elements.passport, 3000);
    check('дата рождения или паспорт', () => {
      expect(hasBirthDate || hasPassport).toBe(true);
    });
  });

  await step('ТК: кнопка «Продолжить»', async () => {
    const visible = await touristData.isContinueVisible();
    check('кнопка продолжения', () => {
      expect(visible).toBe(true);
    });
  });
}
