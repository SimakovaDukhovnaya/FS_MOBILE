import { check, step } from '../steps.js';

/**
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
async function ensureOnTouristForm(touristData) {
  if (!(await touristData.isOnTouristDataForm())) {
    throw new Error('Ожидался экран заполнения «Данные туристов»');
  }
}

/**
 * ТК шаг 14.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataAdult1TourBuyerCheckbox(touristData) {
  await step(
    'Проверить чекбокс «Является покупателем тура» у «Взрослый 1» – Чекбокс отображается и по умолчанию активирован',
    async () => {
      await ensureOnTouristForm(touristData);
      await touristData.scrollToTextContains('Взрослый 1');

      const state = await touristData.getTourBuyerCheckboxState();

      check('отображается чекбокс «Является покупателем тура»', () => {
        expect(state.visible).toBe(true);
      });
      check('чекбокс покупателя активирован по умолчанию', () => {
        expect(state.checked).toBe(true);
      });
    },
    { testItStep: 14 },
  );
}

/**
 * ТК шаг 15.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataBuyerContactAtAdult(touristData) {
  await step(
    'Проверить данные покупателя у выбранного взрослого – Отображаются e-mail, номер телефона и ссылка «Изменить номер или e-mail»',
    async () => {
      await ensureOnTouristForm(touristData);

      const contact = await touristData.getBuyerContactState();

      check('отображается e-mail покупателя', () => {
        expect(contact.email).toBe(true);
      });
      check('отображается номер телефона покупателя', () => {
        expect(contact.phone).toBe(true);
      });
      check('отображается ссылка «Изменить номер или e-mail»', () => {
        expect(contact.changeLink).toBe(true);
      });
    },
    { testItStep: 15 },
  );
}

/**
 * ТК шаг 16.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataOpenChangeContactLink(touristData) {
  await step(
    'Нажать ссылку «Изменить номер или e-mail» – Открывается внешний сервис fstravel.com',
    async () => {
      await ensureOnTouristForm(touristData);

      const linkTap = await touristData.tapChangeContactLink();
      const external = await touristData.waitForExternalFstravelService();

      check('тап по ссылке «Изменить номер или e-mail»', () => {
        expect(linkTap).toBeTruthy();
      });
      check('открыт внешний сервис fstravel.com', () => {
        expect(external).toBe(true);
      });
    },
    { testItStep: 16 },
  );
}

/**
 * ТК шаг 17.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataReturnFromExternalContact(touristData) {
  await step(
    'Вернуться в приложение на экран «Данные туристов» – Пользователь возвращается на экран «Данные туристов»',
    async () => {
      const returned = await touristData.returnToTouristDataFormFromExternal();

      check('экран «Данные туристов» открыт после возврата', () => {
        expect(returned).toBe(true);
      });
    },
    { testItStep: 17 },
  );
}

/**
 * ТК шаг 18.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataUncheckTourBuyer(touristData) {
  await step(
    'Отключить чекбокс «Является покупателем тура» у текущего взрослого – Блок данных покупателя переносится в отдельный блок «Покупатель тура»',
    async () => {
      await ensureOnTouristForm(touristData);

      const before = await touristData.getTourBuyerCheckboxState();
      if (before.checked) {
        await touristData.tapTourBuyerCheckboxNearAdult(1);
        await touristData.driver.pause(800);
      }

      const separate = await touristData.isSeparateTourBuyerBlockVisible();

      check('отображается отдельный блок «Покупатель тура»', () => {
        expect(separate).toBe(true);
      });
    },
    { testItStep: 18 },
  );
}

/**
 * ТК шаг 19.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataSeparateBuyerBlock(touristData) {
  await step(
    'Проверить отдельный блок «Покупатель тура» – Отображаются данные покупателя, e-mail, номер телефона и ссылка «Изменить номер или e-mail»',
    async () => {
      await ensureOnTouristForm(touristData);

      const contact = await touristData.getBuyerContactState({ separateBlock: true });

      check('в блоке «Покупатель тура» отображается e-mail', () => {
        expect(contact.email).toBe(true);
      });
      check('в блоке «Покупатель тура» отображается телефон', () => {
        expect(contact.phone).toBe(true);
      });
      check('в блоке «Покупатель тура» отображается ссылка «Изменить номер или e-mail»', () => {
        expect(contact.changeLink).toBe(true);
      });
    },
    { testItStep: 19 },
  );
}

/**
 * ТК шаг 20.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataEnableBuyerOnAdult2(touristData) {
  await step(
    'Активировать чекбокс «Является покупателем тура» у другого взрослого – Покупателем тура становится выбранный взрослый',
    async () => {
      await ensureOnTouristForm(touristData);

      const tap = await touristData.tapTourBuyerCheckboxNearAdult(2);
      await touristData.driver.pause(1000);

      const adult2 = await touristData.getAdultBlockDetails(2);

      check('тап по чекбоксу покупателя у «Взрослый 2»', () => {
        expect(tap).toBeTruthy();
      });
      check('у «Взрослый 2» отображаются данные покупателя', () => {
        expect(adult2.buyerContact).toBe(true);
      });
    },
    { testItStep: 20 },
  );
}

/**
 * ТК шаг 21.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataAdult2BuyerAndAddress(touristData) {
  await step(
    'Проверить блок выбранного взрослого – У выбранного взрослого отображаются данные покупателя и поле «Адрес проживания»',
    async () => {
      await ensureOnTouristForm(touristData);

      const adult2 = await touristData.getAdultBlockDetails(2);

      check('у выбранного взрослого отображаются данные покупателя', () => {
        expect(adult2.buyerContact).toBe(true);
      });
      check('у выбранного взрослого отображается поле «Адрес проживания»', () => {
        expect(adult2.residenceAddress).toBe(true);
      });
    },
    { testItStep: 21 },
  );
}

/**
 * ТК шаг 22.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataAdult2Block(touristData) {
  await step(
    'Проверить блок «Взрослый 2» – Отображается блок туриста, поля документа и блок загрузки скана или фото документа',
    async () => {
      await ensureOnTouristForm(touristData);

      const adult2 = await touristData.getAdultBlockDetails(2);

      check('отображается блок «Взрослый 2»', () => {
        expect(adult2.adultTitle).toBe(true);
      });
      check('отображаются поля документа у «Взрослый 2»', () => {
        expect(adult2.documentFields).toBe(true);
      });
      check('отображается блок загрузки документа у «Взрослый 2»', () => {
        expect(adult2.documentUpload).toBe(true);
      });
    },
    { testItStep: 22 },
  );
}

/**
 * ТК шаг 23.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataAdult2DocumentFields(touristData) {
  await step(
    'Проверить поля документа у «Взрослый 2» – Поля документа доступны для заполнения согласно выбранному типу документа',
    async () => {
      await ensureOnTouristForm(touristData);
      await touristData.scrollToTextContains('Взрослый 2');

      const editable = await touristData.areDocumentFieldsEditable();

      check('поля документа у «Взрослый 2» доступны для заполнения', () => {
        expect(editable).toBe(true);
      });
    },
    { testItStep: 23 },
  );
}

/**
 * ТК шаг 24.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataInfantBlock(touristData) {
  await step(
    'Проверить блок «Младенец» – Отображается блок туриста, поля документа и блок загрузки скана или фото документа',
    async () => {
      await ensureOnTouristForm(touristData);

      const infant = await touristData.getInfantBlockState();

      check('отображается блок «Младенец»', () => {
        expect(infant.touristBlock).toBe(true);
      });
      check('отображаются поля документа у «Младенец»', () => {
        expect(infant.documentFields).toBe(true);
      });
      check('отображается блок загрузки документа у «Младенец»', () => {
        expect(infant.documentUpload).toBe(true);
      });
    },
    { testItStep: 24 },
  );
}

/**
 * ТК шаг 25.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataOpenDocumentUpload(touristData) {
  await step(
    'Нажать «Загрузите фото документа» у любого туриста – Открывается сценарий загрузки фото или скана документа',
    async () => {
      await ensureOnTouristForm(touristData);

      const tap = await touristData.tapDocumentUpload();
      const opened = await touristData.waitForDocumentUploadFlow();

      check('тап «Загрузите фото документа»', () => {
        expect(tap).toBeTruthy();
      });
      check('открыт сценарий загрузки документа', () => {
        expect(opened).toBe(true);
      });
    },
    { testItStep: 25 },
  );
}

/**
 * ТК шаг 26.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataReturnFromDocumentUpload(touristData) {
  await step(
    'Вернуться на экран «Данные туристов» – Пользователь возвращается на экран заполнения данных туристов',
    async () => {
      const returned = await touristData.dismissDocumentUploadFlow();

      check('экран «Данные туристов» открыт', () => {
        expect(returned).toBe(true);
      });
    },
    { testItStep: 26 },
  );
}

/**
 * ТК шаг 27.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataImproveTrip(touristData) {
  await step(
    'Нажать блок «Улучшить свою поездку» – Открывается экран дополнительных услуг',
    async () => {
      await ensureOnTouristForm(touristData);

      const tap = await touristData.tapImproveTripBlock();
      const opened = await touristData.waitForExtrasScreen();

      check('тап по блоку «Улучшить свою поездку»', () => {
        expect(tap).toBeTruthy();
      });
      check('открыт экран дополнительных услуг', () => {
        expect(opened).toBe(true);
      });
    },
    { testItStep: 27 },
  );
}

/**
 * ТК шаг 28.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCloseImproveTrip(touristData) {
  await step(
    'Нажать крестик на экране дополнительных услуг – Пользователь возвращается на экран «Данные туристов»',
    async () => {
      const returned = await touristData.closeExtrasScreen();

      check('возврат на экран «Данные туристов»', () => {
        expect(returned).toBe(true);
      });
    },
    { testItStep: 28 },
  );
}

/**
 * ТК шаг 29.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataUseBonuses(touristData) {
  await step(
    'Нажать блок «Использовать бонусы» – Открывается блок выбора списания бонусов',
    async () => {
      await ensureOnTouristForm(touristData);

      const tap = await touristData.tapUseBonusesBlock();
      await touristData.driver.pause(800);

      const source = await touristData.driver.getPageSource();
      const opened =
        (/спис/i.test(source) || /бонус/i.test(source)) &&
        (await touristData.isOnTouristDataForm());

      check('тап по блоку «Использовать бонусы»', () => {
        expect(tap).toBeTruthy();
      });
      check('открыт блок выбора списания бонусов', () => {
        expect(opened).toBe(true);
      });
    },
    { testItStep: 29 },
  );
}

/**
 * ТК шаг 30.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCloseBonuses(touristData) {
  await step(
    'Закрыть блок выбора бонусов – Пользователь возвращается на экран «Данные туристов»',
    async () => {
      const returned = await touristData.closeBonusesBlock();

      check('возврат на экран «Данные туристов»', () => {
        expect(returned).toBe(true);
      });
    },
    { testItStep: 30 },
  );
}

/**
 * ТК шаг 31.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataPromocode(touristData) {
  await step(
    'Нажать блок «Промокод» – Открывается модальное окно ввода промокода',
    async () => {
      await ensureOnTouristForm(touristData);

      const tap = await touristData.tapPromocodeBlock();
      await touristData.driver.pause(800);
      const modal = await touristData.isPromocodeModalVisible();

      check('тап по блоку «Промокод»', () => {
        expect(tap).toBeTruthy();
      });
      check('открыто модальное окно промокода', () => {
        expect(modal).toBe(true);
      });
    },
    { testItStep: 31 },
  );
}

/**
 * ТК шаг 32.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataClosePromocode(touristData) {
  await step(
    'Закрыть модальное окно промокода – Пользователь возвращается на экран «Данные туристов»',
    async () => {
      const returned = await touristData.closePromocodeModal();

      check('возврат на экран «Данные туристов»', () => {
        expect(returned).toBe(true);
      });
    },
    { testItStep: 32 },
  );
}

/**
 * ТК шаг 33.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataCostBlock(touristData) {
  await step(
    'Проверить блок стоимости – Отображаются поля «Итого» и «К оплате»',
    async () => {
      await ensureOnTouristForm(touristData);

      const cost = await touristData.getCostBlockState();

      check('отображается поле «Итого»', () => {
        expect(cost.total).toBe(true);
      });
      check('отображается поле «К оплате»', () => {
        expect(cost.toPay).toBe(true);
      });
    },
    { testItStep: 33 },
  );
}

/**
 * ТК шаг 34.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataFillRequiredFields(touristData) {
  await step(
    'Заполнить обязательные данные туристов и покупателя – Все обязательные поля заполнены валидными данными',
    async () => {
      await ensureOnTouristForm(touristData);

      const filled = await touristData.fillRequiredTouristAndBuyerData();

      check('заполнены обязательные поля туристов', () => {
        expect(filled).toBeGreaterThan(0);
      });
    },
    { testItStep: 34 },
  );
}

/**
 * ТК шаг 35.
 *
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function checkTouristDataTapContinue(touristData) {
  await step(
    'Нажать кнопку «Продолжить» – Происходит переход на следующий этап оформления бронирования без ошибок',
    async () => {
      await ensureOnTouristForm(touristData);

      const tap = await touristData.tapContinueButton();
      const proceeded = await touristData.waitForProceedAfterContinue();

      check('тап «Продолжить»', () => {
        expect(tap).toBeTruthy();
      });
      check('переход на следующий этап бронирования', () => {
        expect(proceeded).toBe(true);
      });
    },
    { testItStep: 35 },
  );
}
