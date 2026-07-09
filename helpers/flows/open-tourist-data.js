import { chooseRoomFromCard } from './choose-room-from-card.js';
import { loginIfAuthModalVisible } from './login-if-auth-modal.js';
import { uiPause } from '../visual.js';
import { formatNavigationState, logNavigationState } from '../screen-state.js';
import { waitForState } from '../wait-for-state.js';
import { AuthScreen } from '../../page-objects/screens/auth.screen.js';
import { FlightSelectScreen } from '../../page-objects/screens/flight-select.screen.js';
import { TouristDataScreen } from '../../page-objects/screens/tourist-data.screen.js';

const MAX_PROCEED_ATTEMPTS = 3;
const FLIGHT_LOAD_TIMEOUT = 120000;
const POST_AUTH_TIMEOUT = 60000;

/**
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 * @returns {Promise<boolean>}
 */
async function isOnTouristDataScreenConfirmed(flightSelect, touristData) {
  if (await flightSelect.isFlightScreenReady()) {
    return false;
  }

  return (
    (await touristData.hasTouristDataScreenMarkers()) ||
    (await touristData.hasTouristDataInPageSource())
  );
}

/**
 * @returns {Promise<boolean>}
 */
async function waitForTouristDataAfterNavigation(driver, flightSelect, touristData) {
  try {
    await waitForState(
      driver,
      async () => isOnTouristDataScreenConfirmed(flightSelect, touristData),
      {
        timeout: 120000,
        interval: 500,
        label: 'экрана «Данные туристов»',
      },
    );
    return true;
  } catch {
    await logNavigationState('tourist screen — timeout');
    return false;
  }
}

/**
 * После auth — «Данные туристов», загрузка или возврат на перелёт.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 * @returns {Promise<boolean>}
 */
async function waitForPostAuthResult(driver, flightSelect, touristData) {
  const auth = new AuthScreen();

  console.log('[openTouristData] ждём результат после auth…');

  try {
    await waitForState(
      driver,
      async () => {
        if (await auth.isLoginModalVisible()) {
          return false;
        }

        if (await isOnTouristDataScreenConfirmed(flightSelect, touristData)) {
          return true;
        }

        if (await touristData.isOnTouristDataForm()) {
          return true;
        }

        if (await flightSelect.isFlightScreenReady()) {
          return true;
        }

        if (await touristData.hasTouristDataInPageSource()) {
          return true;
        }

        return false;
      },
      {
        timeout: 90000,
        interval: 500,
        label: 'экрана «Данные туристов» или «Выберите перелёт» после auth',
      },
    );
    return true;
  } catch {
    await logNavigationState('post-auth — timeout');
    return false;
  }
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 * @param {{ firstEntry?: boolean }} [options]
 */
async function openTouristDataFromFlight(driver, flightSelect, touristData, options = {}) {
  const { firstEntry = false } = options;
  let proceedTap = null;
  let authTap = null;

  for (let attempt = 1; attempt <= MAX_PROCEED_ATTEMPTS; attempt += 1) {
    if (await isOnTouristDataScreenConfirmed(flightSelect, touristData)) {
      console.log(`[openTouristData] «Данные туристов» уже открыты (попытка ${attempt})`);
      break;
    }

    if (!(await flightSelect.isFlightScreenReady())) {
      const alreadyThere = await waitForTouristDataAfterNavigation(driver, flightSelect, touristData);
      if (alreadyThere) {
        break;
      }
    }

    await flightSelect.waitForLoaded(FLIGHT_LOAD_TIMEOUT);
    await logNavigationState(`перед proceed (попытка ${attempt})`);

    proceedTap = await flightSelect.tapProceedToTouristData();

    if (!proceedTap) {
      console.warn(
        `[openTouristData] попытка ${attempt}/${MAX_PROCEED_ATTEMPTS}: proceed не изменил экран`,
      );

      if (attempt === MAX_PROCEED_ATTEMPTS) {
        throw new Error(
          `Не удалось перейти на «Данные туристов»: ${await formatNavigationState('финальное состояние')}`,
        );
      }

      continue;
    }

    await logNavigationState(`после proceed (попытка ${attempt})`);

    authTap = await loginIfAuthModalVisible(driver);

    if (authTap) {
      const postAuthOk = await waitForPostAuthResult(driver, flightSelect, touristData);
      await logNavigationState(`после auth (попытка ${attempt})`);

      if (
        (postAuthOk || (await touristData.isDisplayed(touristData.elements.title, 2000))) &&
        !(await isOnTouristDataScreenConfirmed(flightSelect, touristData))
      ) {
        await touristData.dismissOnboardingOverlay();
      }

      if (!postAuthOk && !(await isOnTouristDataScreenConfirmed(flightSelect, touristData))) {
        if (await flightSelect.isFlightScreenReady()) {
          continue;
        }
      }
    }

    if (!(await isOnTouristDataScreenConfirmed(flightSelect, touristData))) {
      if (await flightSelect.isFlightScreenReady()) {
        console.warn(
          `[openTouristData] попытка ${attempt}/${MAX_PROCEED_ATTEMPTS}: proceed не перевёл с «Выберите перелёт»`,
        );

        if (attempt === MAX_PROCEED_ATTEMPTS) {
          throw new Error(
            `Не удалось перейти на «Данные туристов»: ${await formatNavigationState('финальное состояние')}`,
          );
        }

        continue;
      }

      const touristReady = await waitForTouristDataAfterNavigation(driver, flightSelect, touristData);
      if (!touristReady && attempt === MAX_PROCEED_ATTEMPTS) {
        throw new Error(
          `Не дождались «Данные туристов»: ${await formatNavigationState('финальное состояние')}`,
        );
      }

      if (!touristReady) {
        continue;
      }
    }

    console.log(`[openTouristData] «Данные туристов» подтверждены (попытка ${attempt})`);
    break;
  }

  if (!(await isOnTouristDataScreenConfirmed(flightSelect, touristData))) {
    throw new Error(`Переход не подтверждён: ${await formatNavigationState('итог')}`);
  }

  if (firstEntry) {
    await touristData.dismissOnboardingOverlay();
    await touristData.waitForFormReady();
  } else {
    await touristData.waitForFormAfterReturn();
  }

  return { proceedTap, authTap };
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 * @param {import('../../page-objects/screens/tourist-data.screen.js').TouristDataScreen} touristData
 */
export async function returnToTouristDataFromFlight(driver, flightSelect, touristData) {
  await uiPause(driver, 'ждём «Выберите перелёт» перед proceed');
  await flightSelect.waitForLoaded(FLIGHT_LOAD_TIMEOUT);

  return openTouristDataFromFlight(driver, flightSelect, touristData, { firstEntry: false });
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/flight-select.screen.js').FlightSelectScreen} flightSelect
 */
export async function proceedFromFlightSelectToTouristData(driver, flightSelect) {
  const touristData = new TouristDataScreen();

  await uiPause(driver, 'ждём загрузку «Выберите перелёт»');
  await flightSelect.waitForLoaded(FLIGHT_LOAD_TIMEOUT);

  const { proceedTap, authTap } = await openTouristDataFromFlight(driver, flightSelect, touristData, {
    firstEntry: true,
  });

  return { proceedTap, authTap, touristData };
}

/**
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
    await flightSelect.waitForLoaded(FLIGHT_LOAD_TIMEOUT);
    const touristData = new TouristDataScreen();
    const { proceedTap, authTap } = await openTouristDataFromFlight(driver, flightSelect, touristData, {
      firstEntry: true,
    });
    return { ...roomStep, flightTap, proceedTap, authTap, touristData };
  }

  const touristData = new TouristDataScreen();

  await uiPause(driver, '«Выбор номера» — выбираем первый номер');
  const roomTap = await tourCard.tapFirstRoomCard();
  if (!roomTap) {
    throw new Error('Не удалось выбрать номер на экране «Выбор номера»');
  }

  if (!(await touristData.isOpened())) {
    const continueSelector = await touristData._anyDisplayed(touristData.elements.continueButton, 3000);
    if (continueSelector) {
      await tourCard.click(continueSelector);
      await waitForState(
        driver,
        async () => touristData.isOpened(),
        { timeout: 15000, interval: 500, label: 'экрана «Данные туристов» после «Продолжить»' },
      );
    }
  }

  await touristData.waitForFormReady();

  return { ...roomStep, roomTap, touristData };
}

/**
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
