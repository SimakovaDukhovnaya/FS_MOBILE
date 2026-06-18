import { uiPause } from '../visual.js';
import {
  HotelCardScreen,
  HotelSearchSheetScreen,
  ResultsFiltersScreen,
  SearchResultsScreen,
} from '../../page-objects/index.js';

const DEFAULT_HOTEL_NAME = 'Akra V Hotel';
const DEFAULT_FILTER_REGION = 'Анталья';

/**
 * Выдача (туры или отели) → фильтры → «Отель» → шит поиска → карточка.
 *
 * @param {{
 *   driver?: import('webdriverio').Browser,
 *   searchResults?: import('../../page-objects/screens/search-results.screen.js').SearchResultsScreen,
 *   hotelName?: string,
 *   filterRegion?: string,
 *   cardScreen?: import('../../page-objects/screens/hotel-card.screen.js').HotelCardScreen,
 * }} [options]
 */
export async function openHotelCardFromResults(options = {}) {
  const {
    driver = browser,
    searchResults = new SearchResultsScreen(),
    hotelName = DEFAULT_HOTEL_NAME,
    filterRegion = DEFAULT_FILTER_REGION,
    cardScreen = new HotelCardScreen(),
  } = options;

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

  await uiPause(driver, `выдача — открываем карточку «${hotelName}»`);
  const hotelCardTap = await searchResults.tapHotelCard(hotelName);
  await cardScreen.waitForHotelNamed(hotelName, 90000);

  return {
    searchResults,
    resultsFilters,
    hotelSearchSheet,
    hotelCard: cardScreen,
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
    hotelCardLoaded: await cardScreen.isLoaded(),
    hotelNameOnCard: await cardScreen.isHotelNamed(hotelName),
  };
}
