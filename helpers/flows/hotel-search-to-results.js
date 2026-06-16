import { getMonthShort } from '../dates.js';
import { uiPause } from '../visual.js';
import { hotelSelectDateRange } from './hotel-select-date-range.js';
import {
  ChildAgeScreen,
  HomeScreen,
  HotelsScreen,
  NavBarScreen,
  PassengersScreen,
  SearchResultsScreen,
} from '../../page-objects/index.js';

/**
 * Таб «Отели» → календарь → гости → «Найти» → выдача.
 *
 * @param {{ daysAhead?: number, nights?: number, skipHotelsTab?: boolean, waitForCards?: boolean, driver?: import('webdriverio').Browser }} [options]
 */
export async function hotelSearchToResults(options = {}) {
  const {
    daysAhead = 120,
    nights = 7,
    skipHotelsTab = false,
    waitForCards = true,
    driver = browser,
  } = options;

  const home = new HomeScreen();
  const passengers = new PassengersScreen();
  const childAge = new ChildAgeScreen();
  const searchResults = new SearchResultsScreen();

  let hotelsTap;
  if (!skipHotelsTab) {
    await uiPause(driver, 'переходим на таб «Отели»');
    hotelsTap = await home.openHotelsTab();
    await new HotelsScreen().waitForLoaded();
  }

  const dates = await hotelSelectDateRange({ daysAhead, nights, driver });
  const hotels = dates.hotels;

  await uiPause(driver, 'открываем гостей');
  const guestsOpenTap = await hotels.openGuests();
  await passengers.waitForLoaded();

  await uiPause(driver, 'первый ребёнок — 2 года');
  await passengers.tapAddChild();
  await childAge.waitForLoaded();
  const age2 = await childAge.scrollToAge('2 года');
  await childAge.tapApply();
  await passengers.waitForLoaded();

  await uiPause(driver, 'второй ребёнок — 1 год');
  await passengers.tapAddChild();
  await childAge.waitForLoaded();
  const age1 = await childAge.scrollToAge('1 год');
  await childAge.tapApply();
  await passengers.waitForLoaded();

  await uiPause(driver, '«Применить» в модалке гостей');
  const applyGuestsTap = await passengers.tapApply();
  await passengers.waitForDismissed();
  await hotels.waitForLoaded();

  await uiPause(driver, '«Найти» — выдача отелей');
  const findTap = await hotels.tapFind();
  if (waitForCards) {
    await searchResults.waitForResultsLoaded(90000);
  } else {
    await searchResults.waitForOpened(90000);
  }

  return {
    home,
    hotels,
    calendar: dates.calendar,
    passengers,
    childAge,
    searchResults,
    startDate: dates.startDate,
    endDate: dates.endDate,
    nights: dates.nights,
    selectedMonthShort: dates.selectedMonthShort,
    hotelsTap,
    calendarOpenTap: dates.calendarOpenTap,
    swipes: dates.swipes,
    startTap: dates.startTap,
    endTap: dates.endTap,
    guestsOpenTap,
    age2,
    age1,
    applyGuestsTap,
    findTap,
    resultsLoaded: await searchResults.isLoaded(),
    hasMonth: dates.hasMonth,
  };
}

/**
 * После авторизации в профиле — вернуться на поиск отелей.
 *
 * @param {import('webdriverio').Browser} [driver]
 */
export async function openHotelsFromNavBar(driver = browser) {
  const navBar = new NavBarScreen();
  const home = new HomeScreen();
  const hotels = new HotelsScreen();

  await uiPause(driver, 'навбар — таб «Поиск»');
  const searchTap = await navBar.openSearch();
  await home.waitForLoaded();

  await uiPause(driver, 'таб «Отели» на главном экране');
  const hotelsTap = await home.openHotelsTab();
  await hotels.waitForLoaded();

  return {
    navBar,
    home,
    hotels,
    searchTap,
    hotelsTap,
    hotelsLoaded: await hotels.isLoaded(),
  };
}
