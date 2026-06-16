import { uiPause } from '../visual.js';
import { hotelSearchToResults } from './hotel-search-to-results.js';
import { HotelCardScreen, SearchResultsScreen } from '../../page-objects/index.js';

/**
 * Выдача → тег «Отели» с лупой → первая карточка.
 * TODO: включить в TK657, когда выдача станет hotel-only и появится нижний тег.
 *
 * @param {{
 *   daysAhead?: number,
 *   nights?: number,
 *   skipHotelsTab?: boolean,
 *   driver?: import('webdriverio').Browser,
 * }} [options]
 */
export async function hotelSearchToCard(options = {}) {
  const search = await hotelSearchToResults({ ...options, waitForCards: false });
  const { driver = browser } = options;
  const searchResults = search.searchResults ?? new SearchResultsScreen();
  const hotelCard = new HotelCardScreen();

  await uiPause(driver, 'выдача — тег «Отели» с лупой');
  const hotelsSearchTagTap = await searchResults.tapHotelsSearchTag();
  await searchResults.waitForHotelsSearchOpened(45000);
  await searchResults.waitForResultsLoaded(90000);

  await uiPause(driver, 'выдача — первая карточка отеля');
  const hotelCardTap = await searchResults.tapFirstHotelCard();
  await hotelCard.waitForLoaded(90000);

  return {
    ...search,
    searchResults,
    hotelCard,
    hotelsSearchTagTap,
    hotelCardTap,
    hotelCardLoaded: await hotelCard.isLoaded(),
  };
}
