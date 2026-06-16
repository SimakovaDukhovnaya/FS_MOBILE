import { uiPause } from '../visual.js';
import { hotelSearchToResults } from './hotel-search-to-results.js';
import {
  HotelCardScreen,
  HotelSearchSheetScreen,
  ResultsFiltersScreen,
  SearchResultsScreen,
} from '../../page-objects/index.js';

const DEFAULT_HOTEL_NAME = 'Akra V Hotel';
const DEFAULT_FILTER_REGION = 'Анталья';

/**
 * Выдача → фильтры (Анталья) → «Отель» → шит «Поиск отеля» → Akra V Hotel → карточка.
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
  const {
    driver = browser,
    hotelName = DEFAULT_HOTEL_NAME,
    filterRegion = DEFAULT_FILTER_REGION,
  } = options;
  const searchResults = search.searchResults ?? new SearchResultsScreen();
  const resultsFilters = new ResultsFiltersScreen();
  const hotelSearchSheet = new HotelSearchSheetScreen();

  await uiPause(driver, `выдача — фильтры → «${filterRegion}»`);
  const filtersTap = await searchResults.tapFilters();
  const filterApplyTap = await resultsFilters.selectRegionAndApply(filterRegion);
  await searchResults.waitForFiltersApplied(filterRegion, 90000);

  await uiPause(driver, 'выдача — кнопка «Отель» с лупой');
  const hotelsSearchTagTap = await searchResults.tapHotelsSearchTag();
  await searchResults.waitForHotelsSearchOpened(30000);

  await uiPause(driver, `шит «Поиск отеля» — ввод «${hotelName}», «Применить»`);
  await hotelSearchSheet.waitForOpened();
  const hotelApplyTap = await hotelSearchSheet.searchAndApply(hotelName);

  await uiPause(driver, `выдача — ждём загрузку и «${hotelName}»`);
  await searchResults.waitForResultsLoaded(90000);
  await searchResults.waitForHotelInResults(hotelName, 90000);

  const hotelCard = new HotelCardScreen();

  await uiPause(driver, `выдача — открываем карточку «${hotelName}»`);
  const hotelCardTap = await searchResults.tapHotelCard(hotelName);
  await hotelCard.waitForHotelNamed(hotelName, 90000);

  return {
    ...search,
    searchResults,
    resultsFilters,
    hotelSearchSheet,
    hotelCard,
    hotelName,
    filterRegion,
    filtersTap,
    filterApplyTap,
    hotelsSearchTagTap,
    hotelApplyTap,
    hotelCardTap,
    hotelsSearchOpened: true,
    filtersApplied: true,
    hotelFoundInList: true,
    hotelFoundInResults: await searchResults.isHotelInResults(hotelName),
    hotelCardLoaded: await hotelCard.isLoaded(),
    hotelNameOnCard: await hotelCard.isHotelNamed(hotelName),
  };
}
