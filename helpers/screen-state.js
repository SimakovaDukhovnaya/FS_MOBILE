import { AuthScreen } from '../page-objects/screens/auth.screen.js';
import { FlightSelectScreen } from '../page-objects/screens/flight-select.screen.js';
import { TouristDataScreen } from '../page-objects/screens/tourist-data.screen.js';

/**
 * @returns {Promise<{ flightReady: boolean, authModal: boolean, touristMarkers: boolean, touristForm: boolean }>}
 */
export async function readNavigationState() {
  const flightSelect = new FlightSelectScreen();
  const auth = new AuthScreen();
  const touristData = new TouristDataScreen();

  return {
    flightReady: await flightSelect.isFlightScreenReady(),
    authModal: await auth.isLoginModalVisible(),
    touristMarkers: await touristData.hasTouristDataScreenMarkers(),
    touristForm: await touristData.isOnTouristDataForm(),
  };
}

/**
 * @param {string} label
 */
export async function logNavigationState(label) {
  const state = await readNavigationState();
  let hint = '';

  try {
    const source = (await browser.getPageSource()).toLowerCase();
    if (source.includes('данные туристов')) {
      hint += ' src:tourist';
    }
    if (source.includes('выберите перел')) {
      hint += ' src:flight';
    }
    if (source.includes('войти') || source.includes('inputname_email')) {
      hint += ' src:auth';
    }
  } catch {
    hint += ' src:unavailable';
  }

  console.log(
    `[screen] ${label}: flight=${state.flightReady} auth=${state.authModal} tourist=${state.touristMarkers} form=${state.touristForm}${hint}`,
  );
  return state;
}

/**
 * @param {string} label
 * @returns {Promise<string>}
 */
export async function formatNavigationState(label) {
  const state = await readNavigationState();
  return `${label}: flight=${state.flightReady}, auth=${state.authModal}, tourist=${state.touristMarkers}, form=${state.touristForm}`;
}
