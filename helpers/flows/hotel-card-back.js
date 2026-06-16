import { idlePause } from '../visual.js';
import {
  HotelAboutScreen,
  HotelCardScreen,
  HotelMapScreen,
  HotelPriceCalendarScreen,
  HotelReviewsScreen,
  HotelRoomSelectScreen,
} from '../../page-objects/index.js';

/**
 * @param {import('webdriverio').Browser} driver
 * @param {HotelCardScreen} hotelCard
 * @param {string} hotelName
 */
export async function backToHotelCard(driver, hotelCard, hotelName) {
  if (await hotelCard.isHotelNamed(hotelName)) {
    return;
  }

  const screens = [
    new HotelMapScreen(),
    new HotelReviewsScreen(),
    new HotelAboutScreen(),
    new HotelRoomSelectScreen(),
    new HotelPriceCalendarScreen(),
  ];

  for (const screen of screens) {
    if (await screen.isOpened()) {
      await screen.tapBack();
      await idlePause(driver, 500);
      if (await hotelCard.isHotelNamed(hotelName)) {
        return;
      }
    }
  }

  if (await hotelCard.isDisplayed(hotelCard.elements.backButton, 1500)) {
    await hotelCard.tapBack();
    await idlePause(driver, 500);
  } else {
    await driver.pressKeyCode(4);
    await idlePause(driver, 500);
  }

  await hotelCard.waitForHotelNamed(hotelName, 30000);
}
