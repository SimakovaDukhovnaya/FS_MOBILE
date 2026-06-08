/** Маркеры модалки ошибки бронирования на карточке тура. */
export const BOOKING_ERROR_SELECTORS = [
  'android=new UiSelector().textContains("Иногда")',
  'android=new UiSelector().textContains("иногда так")',
  'android=new UiSelector().textContains("ошибк")',
];

/**
 * @param {{ isDisplayed: (selector: string, timeout?: number) => Promise<boolean> }} screen
 * @param {number} [pauseMs]
 * @returns {Promise<boolean>}
 */
export async function hasBookingErrorModal(screen, pauseMs = 2500) {
  if (pauseMs > 0) {
    await screen.driver.pause(pauseMs);
  }

  for (const selector of BOOKING_ERROR_SELECTORS) {
    if (await screen.isDisplayed(selector, 1500)) {
      return true;
    }
  }

  return false;
}

/**
 * @param {{ isDisplayed: (selector: string, timeout?: number) => Promise<boolean>, driver: import('webdriverio').Browser }} screen
 */
export async function assertNoBookingErrorModal(screen) {
  const visible = await hasBookingErrorModal(screen, 2500);
  if (visible) {
    throw new Error('Появилась модалка ошибки бронирования');
  }
}
