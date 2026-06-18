import { bootstrapToHome } from './app-bootstrap.js';
import {
  chooseRoomFromCard,
  proceedToTouristData,
} from './open-tourist-data.js';
import { tourSearchToResultsAndOpenHotelsSearch } from './tour-open-search-from-results.js';
import { uiPause } from '../visual.js';

/**
 * Предусловие ТК «Данные туристов»:
 * главная → поиск → Akra V Hotel → номер → перелёт → auth → «Данные туристов».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ daysAhead?: number }} [options]
 */
export async function reachTouristDataScreen(driver, options = {}) {
  const daysAhead = options.daysAhead ?? 120;

  await uiPause(driver, 'предусловие — bootstrap');
  const boot = await bootstrapToHome(driver);

  await uiPause(driver, 'предусловие — поиск тура и карточка отеля');
  const search = await tourSearchToResultsAndOpenHotelsSearch({ driver, daysAhead });
  const tourCard = search.hotelCard;

  await uiPause(driver, 'предусловие — «Выбрать номер»');
  const chooseStep = await chooseRoomFromCard(driver, tourCard);

  await uiPause(driver, 'предусловие — перелёт и «Данные туристов»');
  const opened = await proceedToTouristData(driver, tourCard, chooseStep);
  const touristData = opened.touristData;

  return {
    boot,
    search,
    tourCard,
    chooseStep,
    opened,
    touristData,
  };
}
