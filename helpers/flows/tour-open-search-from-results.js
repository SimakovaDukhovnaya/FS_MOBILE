import { uiPause } from '../visual.js';
import { openHotelCardFromResults } from './results-open-hotel-card.js';
import { tourSearchToResults } from './tour-search-to-results.js';
import { TourCardScreen } from '../../page-objects/index.js';

/**
 * Туры: поиск → выдача → фильтр Анталья → «Отель» → Akra V Hotel → карточка тура.
 *
 * @param {{
 *   daysAhead?: number,
 *   hotelName?: string,
 *   filterRegion?: string,
 *   driver?: import('webdriverio').Browser,
 * }} [options]
 */
export async function tourSearchToResultsAndOpenHotelsSearch(options = {}) {
  const { driver = browser, daysAhead = 120, ...rest } = options;

  await uiPause(driver, 'таб «Туры» → даты → туристы → «Найти»');
  const search = await tourSearchToResults({ daysAhead, driver });

  const card = await openHotelCardFromResults({
    driver,
    searchResults: search.searchResults,
    cardScreen: new TourCardScreen(),
    ...rest,
  });

  return {
    ...search,
    ...card,
    startDate: search.selectedDate,
    resultsLoaded: search.resultsLoaded,
  };
}
