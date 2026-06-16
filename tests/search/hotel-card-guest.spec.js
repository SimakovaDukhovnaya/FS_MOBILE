import { formatRuDayMonth } from '../../helpers/dates.js';
import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import { runHotelCardTk657Checks } from '../../helpers/flows/hotel-card-tk657-checks.js';
import { hotelSearchToResultsAndOpenHotelsSearch } from '../../helpers/flows/hotel-open-search-from-results.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/**
 * Test IT 657 — карточка отеля.
 *
 * Предисловие: запуск → онбординг → поиск → выдача → Akra V Hotel → карточка.
 * Далее: все шаги ТК 657 на открытой карточке.
 */
describe('TK657: отели — карточка отеля', () => {
  it('предисловие и проверки Test IT 657', async function () {
    this.timeout(900000);

    await step('Предисловие: package приложения', async () => {
      const packageName = await browser.getCurrentPackage();
      check('package приложения', () => {
        expect(packageName).toBe(APP_PACKAGE);
      });
    });

    await step('Предисловие: локаль, онбординг, тултип-тур', async () => {
      const boot = await bootstrapToHome(browser);
      check('главный экран загружен', () => {
        expect(boot.homeLoaded).toBe(true);
      });
      check('тултип-тур: 4 шага', () => {
        expect(boot.tooltipTaps).toHaveLength(4);
      });
    });

    let search;
    let hotelCard;
    let searchResults;
    let hotelName;

    await step('Предисловие: поиск → выдача → фильтр → Akra V Hotel → карточка', async () => {
      await uiPause(browser, 'формируем поиск, фильтр Анталья, поиск Akra V Hotel');
      search = await hotelSearchToResultsAndOpenHotelsSearch({
        driver: browser,
        daysAhead: 120,
      });

      hotelCard = search.hotelCard;
      searchResults = search.searchResults;
      hotelName = search.hotelName;

      check('экран выдачи открыт', () => {
        expect(search.resultsLoaded).toBe(true);
      });
      check('фильтры открыты', () => {
        expect(search.filtersTap).toBeTruthy();
      });
      check('фильтр «Анталья» — «Применить»', () => {
        expect(search.filterApplyTap).toBeTruthy();
      });
      check('тап «Отель» с лупой', () => {
        expect(search.hotelsSearchTagTap).toBeTruthy();
      });
      check('шит «Поиск отеля» открыт', () => {
        expect(search.hotelsSearchOpened).toBe(true);
      });
      check('«Применить» в поиске отеля', () => {
        expect(search.hotelApplyTap).toBeTruthy();
      });
      check('Akra V Hotel на выдаче после поиска', () => {
        expect(search.hotelFoundInResults).toBe(true);
      });
      check('карточка отеля загружена', () => {
        expect(search.hotelCardLoaded).toBe(true);
        expect(search.hotelNameOnCard).toBe(true);
      });

      console.log(
        `[TK657] предисловие готово: ${formatRuDayMonth(search.startDate)} — ${formatRuDayMonth(search.endDate)} | ${hotelName}`
      );
    });

    await runHotelCardTk657Checks({
      driver: browser,
      hotelCard,
      searchResults,
      hotelName,
      search,
    });
  });
});
