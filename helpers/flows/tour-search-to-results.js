import { getMonthShort } from '../dates.js';
import { uiPause } from '../visual.js';
import {
  CalendarScreen,
  ChildAgeScreen,
  DurationScreen,
  HomeScreen,
  NavBarScreen,
  PassengersScreen,
  SearchResultsScreen,
  ToursScreen,
} from '../../page-objects/index.js';

/**
 * Таб «Туры» → календарь → пассажиры → «Найти» → выдача.
 *
 * @param {{ daysAhead?: number, driver?: import('webdriverio').Browser }} [options]
 */
export async function tourSearchToResults(options = {}) {
  const { daysAhead = 120, driver = browser } = options;

  const home = new HomeScreen();
  const tours = new ToursScreen();
  const calendar = new CalendarScreen();
  const duration = new DurationScreen();
  const passengers = new PassengersScreen();
  const childAge = new ChildAgeScreen();
  const searchResults = new SearchResultsScreen();

  await uiPause(driver, 'переходим на таб «Туры»');
  const toursTap = await home.openToursTab();
  await tours.waitForLoaded();

  await uiPause(driver, 'открываем календарь');
  const calendarOpenTap = await tours.openCalendar();
  await calendar.waitForLoaded();

  await uiPause(driver, 'выбор 1-го числа');
  const { date: selectedDate, swipes, dayTap } = await calendar.selectMonthFirstDay(daysAhead);

  await uiPause(driver, 'длительность — «Применить»');
  await duration.waitForLoaded();
  const durationApplyTap = await duration.tapApply();

  await tours.waitForLoaded();

  await uiPause(driver, 'открываем «2 взр»');
  const passengersOpenTap = await tours.openPassengers();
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

  await uiPause(driver, '«Применить» в модалке пассажиров');
  const applyPassengersTap = await passengers.tapApply();
  await passengers.waitForDismissed();
  await tours.waitForLoaded();

  await uiPause(driver, '«Найти» — выдача');
  const findTap = await tours.tapFind();
  await searchResults.waitForResultsLoaded(90000);

  return {
    home,
    tours,
    calendar,
    duration,
    passengers,
    childAge,
    searchResults,
    selectedDate,
    selectedMonthShort: getMonthShort(selectedDate),
    toursTap,
    calendarOpenTap,
    dayTap,
    swipes,
    durationApplyTap,
    passengersOpenTap,
    age2,
    age1,
    applyPassengersTap,
    findTap,
    resultsLoaded: await searchResults.isLoaded(),
    searchFormVisible: await tours.isSearchFormVisible(),
    hasChildren: await tours.hasChildrenInPassengersField(),
    hasMonth: await tours.hasDateWithMonth(getMonthShort(selectedDate)),
  };
}

/**
 * После авторизации на экране профиля — вернуться на поиск туров.
 *
 * @param {import('webdriverio').Browser} [driver]
 */
export async function openToursFromNavBar(driver = browser) {
  const navBar = new NavBarScreen();
  const home = new HomeScreen();
  const tours = new ToursScreen();

  await uiPause(driver, 'навбар — таб «Поиск»');
  const searchTap = await navBar.openSearch();
  await home.waitForLoaded();

  await uiPause(driver, 'таб «Туры» на главном экране');
  const toursTap = await home.openToursTab();
  await tours.waitForLoaded();

  return { navBar, home, tours, searchTap, toursTap, toursLoaded: await tours.isLoaded() };
}
