import { chooseRoomFromCard } from './choose-room-from-card.js';
import { loginIfAuthModalVisible } from './login-if-auth-modal.js';
import { idlePause, uiPause } from '../visual.js';
import { AuthScreen } from '../../page-objects/screens/auth.screen.js';
import { FlightSelectScreen } from '../../page-objects/screens/flight-select.screen.js';
import { TouristDataScreen } from '../../page-objects/screens/tourist-data.screen.js';

/**
 * После тапа proceed — ждём модалку «Вход» или форму «Данные туристов».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
async function waitForAuthOrTouristForm(driver, touristData) {
  const auth = new AuthScreen();

  await driver.waitUntil(
    async () =>
      (await auth.isLoginModalVisible()) ||
      (await touristData.isOnTouristDataForm()) ||
      (await touristData.isOpened()),
    {
      timeout: 120000,
      interval: 1500,
      timeoutMsg:
        'После «Перейти к данным туристов» не появились модалка «Вход» или экран «Данные туристов»',
    },
  );
}

/**
 * После proceed/auth: overlay на «Данные туристов» или повтор proceed только с «Выбор перелёта».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 * @returns {Promise<string | null>}
 */
async function recoverTouristFormAfterProceed(driver, flightSelect, touristData) {
  if (await touristData.isOnTouristDataForm()) {
    return null;
  }

  if (await touristData.isOpened()) {
    console.log('[openTouristData] «Данные туристов» открыт — закрываем overlay (инвиз/серая зона)');
    await touristData.dismissOnboardingOverlay();
    return null;
  }

  if (!(await flightSelect.isFlightScreen())) {
    await idlePause(driver, 2000);

    if (await touristData.isOpened()) {
      console.log('[openTouristData] «Данные туристов» — закрываем overlay после ожидания');
      await touristData.dismissOnboardingOverlay();
      return null;
    }
  }

  if (!(await flightSelect.isFlightScreen())) {
    return null;
  }

  console.log('[openTouristData] на «Выбор перелёта» — снова «Перейти к данным туристов»');
  await flightSelect.waitForLoaded(180000);
  const proceedTap = await flightSelect.tapProceedToTouristData();
  await waitForAuthOrTouristForm(driver, touristData);
  await loginIfAuthModalVisible(driver);

  if (await touristData.isOpened()) {
    await touristData.dismissOnboardingOverlay();
  }

  return proceedTap;
}

/**
 * Тап proceed → auth (если есть) → повтор proceed → overlay → форма.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
async function openTouristDataFromFlight(driver, flightSelect, touristData) {
  let proceedTap = await flightSelect.tapProceedToTouristData();
  await waitForAuthOrTouristForm(driver, touristData);

  const authTap = await loginIfAuthModalVisible(driver);

  if (authTap) {
    await idlePause(driver, 2000);
  }

  const retryProceedTap = await recoverTouristFormAfterProceed(driver, flightSelect, touristData);
  if (retryProceedTap) {
    proceedTap = retryProceedTap;
  }

  await touristData.dismissOnboardingOverlay();
  await touristData.waitForOpened(120000);

  return { proceedTap, authTap };
}

/**
 * Уже на «Выбор перелёта» — ждём «Выберите перелёт», затем proceed → «Данные туристов».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function returnToTouristDataFromFlight(driver, flightSelect, touristData) {
  await uiPause(driver, 'ждём «Выберите перелёт» перед proceed');
  await flightSelect.waitForLoaded(180000);

  return openTouristDataFromFlight(driver, flightSelect, touristData);
}

/**
 * «Выбор перелёта» (долгая загрузка) → «Перейти к данным туристов».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 */
export async function proceedFromFlightSelectToTouristData(driver, flightSelect) {
  const touristData = new TouristDataScreen();

  await uiPause(driver, 'ждём загрузку «Выберите перелёт»');
  await flightSelect.waitForLoaded(180000);

  const { proceedTap, authTap } = await openTouristDataFromFlight(driver, flightSelect, touristData);

  return { proceedTap, authTap, touristData };
}

/**
 * «Выбор номера» → первый номер → «Данные туристов» (fallback-путь).
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/tour-card.screen.js').TourCardScreen} tourCard
 * @param {{ chooseRoomTap: string, roomSelect: import('../../page-objects/screens/hotel-room-select.screen.js').HotelRoomSelectScreen }} roomStep
 */
export async function openTouristDataAfterRoomSelect(driver, tourCard, roomStep) {
  const flightSelect = new FlightSelectScreen();
  const { roomSelect } = roomStep;

  await roomSelect.waitForOpened(60000);

  if (await roomSelect.hasFlightSelectCta()) {
    const flightTap = await roomSelect.tapFlightSelect();
    await flightSelect.waitForLoaded(180000);
    const touristData = new TouristDataScreen();
    const { proceedTap, authTap } = await openTouristDataFromFlight(driver, flightSelect, touristData);
    return { ...roomStep, flightTap, proceedTap, authTap, touristData };
  }

  const touristData = new TouristDataScreen();

  await uiPause(driver, '«Выбор номера» — выбираем первый номер');
  const roomTap = await tourCard.tapFirstRoomCard();
  if (!roomTap) {
    throw new Error('Не удалось выбрать номер на экране «Выбор номера»');
  }

  await idlePause(driver, 2000);

  if (!(await touristData.isOpened())) {
    const continueSelector = await touristData._anyDisplayed(touristData.elements.continueButton, 3000);
    if (continueSelector) {
      await tourCard.click(continueSelector);
      await idlePause(driver, 1000);
    }
  }

  await touristData.waitForOpened(120000);

  return { ...roomStep, roomTap, touristData };
}

/**
 * После «Выбрать номер» — перелёт или номер → «Данные туристов».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/tour-card.screen.js').TourCardScreen} tourCard
 * @param {Awaited<ReturnType<typeof chooseRoomFromCard>>} chooseStep
 */
export async function proceedToTouristData(driver, tourCard, chooseStep) {
  if (chooseStep.kind === 'flight') {
    return proceedFromFlightSelectToTouristData(driver, chooseStep.flightSelect);
  }

  return openTouristDataAfterRoomSelect(driver, tourCard, chooseStep);
}

export { chooseRoomFromCard };
