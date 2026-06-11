import { bootstrapToAuthorizedHome } from '../../helpers/bootstrap.js';
import { dismissInterruptionsWithRetry } from '../../helpers/interruptions.js';
import { uiPause } from '../../helpers/visual.js';
import {
  HomeScreen,
  LeadGenerationScreen,
  LEAD_GEN_ERRORS,
} from '../../page-objects/index.js';

/**
 * Test IT #11240 — Лидогенерация: валидация формы «Подберём тур».
 *
 * Предусловие: авторизация через LOGIN_EMAIL / LOGIN_PASSWORD в .env.
 */
describe('Лидогенерация: валидация формы', function () {
  this.timeout(240000);
  /** @type {HomeScreen} */
  let home;
  /** @type {LeadGenerationScreen} */
  let leadGen;

  before(async () => {
    home = await bootstrapToAuthorizedHome();
    leadGen = new LeadGenerationScreen();
  });

  it('проверяет валидацию полей «Ваше имя» и «Телефон»', async () => {
    // Шаг 1 — тап по баннеру, форма с предзаполнением из профиля
    await dismissInterruptionsWithRetry();
    await uiPause(browser, 'главный экран — тап по баннеру «Подберём тур»');
    const bannerSelector = await home.tapLeadBanner();
    expect(bannerSelector).toBeTruthy();

    await leadGen.waitForOpened();
    await leadGen.expectPrefilledFromProfile();

    // Шаг 2 — очистить «Ваше имя»
    await leadGen.clearNameField();
    await leadGen.expectNameEmpty();

    // Шаг 3 — очистить «Телефон» через крестик
    await leadGen.clearPhoneViaCross();
    await leadGen.expectPhoneEmpty();

    // Шаг 4 — валидация пустых полей
    await leadGen.tapSubscribe();
    await leadGen.expectErrorMessage(LEAD_GEN_ERRORS.nameEmpty);
    await leadGen.expectErrorMessage(LEAD_GEN_ERRORS.phoneEmpty);

    // Шаг 5 — числовое значение в «Ваше имя»
    await leadGen.typeName('123');
    await leadGen.expectErrorMessage(LEAD_GEN_ERRORS.nameCyrillicOnly);

    // Шаг 6 — очистить «Ваше имя»
    await leadGen.clearNameField();
    await leadGen.expectNameEmpty();

    // Шаг 7 — латиница в «Ваше имя»
    await leadGen.typeName('Ogvv');
    await leadGen.expectErrorMessage(LEAD_GEN_ERRORS.nameCyrillicOnly);

    // Шаг 8 — очистить «Ваше имя»
    await leadGen.clearNameField();
    await leadGen.expectNameEmpty();

    // Шаг 9 — кириллица в «Ваше имя»
    await leadGen.typeName('Маруся');
    await leadGen.expectNameValid('Маруся');

    // Шаг 10 — телефон короче 10 знаков
    await leadGen.typePhoneDigits('123456789');
    await leadGen.expectErrorMessage(LEAD_GEN_ERRORS.phoneInvalid);

    // Шаг 11 — 11-й символ не вводится
    await leadGen.typePhoneDigits('12345678901');
    await leadGen.expectPhoneDigitCount(10);

    // Шаг 12 — валидный телефон (10 знаков)
    await leadGen.typePhoneDigits('1234567890');
    await leadGen.expectPhoneDigitCount(10);
    await leadGen.expectPhoneValid();
  });
});
