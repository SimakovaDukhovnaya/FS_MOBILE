import { uiPause } from '../visual.js';
import { hotelSearchToResults } from './hotel-search-to-results.js';
import { openHotelCardFromResults } from './results-open-hotel-card.js';

/**
 * Отели: поиск → выдача → фильтры (Анталья) → «Отель» → шит «Поиск отеля» → Akra V Hotel → карточка.
 *
 * @param {{
 *   daysAhead?: number,
 *   nights?: number,
 *   skipHotelsTab?: boolean,
 *   hotelName?: string,
 *   filterRegion?: string,
 *   driver?: import('webdriverio').Browser,
 * }} [options]
 */
export async function hotelSearchToResultsAndOpenHotelsSearch(options = {}) {
  const search = await hotelSearchToResults({ ...options, waitForCards: false });
  const { driver = browser, ...rest } = options;

  const card = await openHotelCardFromResults({
    driver,
    searchResults: search.searchResults,
    ...rest,
  });

  return {
    ...search,
    ...card,
  };
}
