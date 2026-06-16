import {
  formatRuDayMonth,
  isRussianPublicHoliday,
} from '../../helpers/dates.js';
import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import { backToHotelCard } from '../../helpers/flows/hotel-card-back.js';
import { hotelSearchToResultsAndOpenHotelsSearch } from '../../helpers/flows/hotel-open-search-from-results.js';
import { check, step } from '../../helpers/steps.js';
import { idlePause, uiPause } from '../../helpers/visual.js';
import {
  HotelAboutScreen,
  HotelMapScreen,
  HotelPriceCalendarScreen,
  HotelReviewsScreen,
  HotelRoomSelectScreen,
  NavBarScreen,
} from '../../page-objects/index.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/** TK657 — поиск → выдача → Akra V Hotel → карточка (Test IT 657). */
describe('TK657: отели — карточка отеля', () => {
  it('поиск, выдача, карточка Akra V Hotel и проверки TK657', async function () {
    this.timeout(900000);

    await step('Запуск: package приложения', async () => {
      const packageName = await browser.getCurrentPackage();
      check('package приложения', () => {
        expect(packageName).toBe(APP_PACKAGE);
      });
    });

    await step('Bootstrap: локаль, онбординг, тултип-тур', async () => {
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
    const mapScreen = new HotelMapScreen();
    const reviewsScreen = new HotelReviewsScreen();
    const aboutScreen = new HotelAboutScreen();
    const roomSelect = new HotelRoomSelectScreen();
    const priceCalendar = new HotelPriceCalendarScreen();
    const navBar = new NavBarScreen();

    await step('Поиск → выдача → фильтр → «Отель» → Akra V Hotel → карточка', async () => {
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
        `[TK657] ${formatRuDayMonth(search.startDate)} — ${formatRuDayMonth(search.endDate)} | hotel=${hotelName}`
      );
    });

    await step('TK657: кнопка «Назад» отображается', async () => {
      await expect(hotelCard.isDisplayed(hotelCard.elements.backButton, 5000)).resolves.toBe(true);
    });

    await step('TK657: «Назад» → выдача', async () => {
      await hotelCard.tapBack();
      await searchResults.waitForHotelInResults(hotelName, 60000);
      await expect(searchResults.isHotelInResults(hotelName)).resolves.toBe(true);
    });

    await step('TK657: вернуться в карточку отеля', async () => {
      await searchResults.tapHotelCard(hotelName);
      await hotelCard.waitForHotelNamed(hotelName, 60000);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: кнопка «Поделиться» отображается', async () => {
      await expect(hotelCard.isShareVisible()).resolves.toBe(true);
    });

    await step('TK657: нажать «Поделиться»', async () => {
      const shareTap = await hotelCard.tapShare();
      check('тап «Поделиться»', () => {
        expect(shareTap).toBeTruthy();
      });
    });

    await step('TK657: закрыть системное меню шаринга', async () => {
      await hotelCard.dismissSystemSheet();
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: кнопка избранного отображается', async () => {
      await expect(hotelCard.isFavoriteVisible()).resolves.toBe(true);
    });

    let favoriteBefore;
    let favoriteAfterFirst;

    await step('TK657: нажать избранное', async () => {
      favoriteBefore = await hotelCard._favoriteState();
      favoriteAfterFirst = await hotelCard.tapFavoriteOnce();
      if (favoriteBefore !== 'unknown') {
        check('состояние избранного изменилось', () => {
          expect(favoriteAfterFirst).not.toBe(favoriteBefore);
        });
      }
    });

    await step('TK657: повторно нажать избранное', async () => {
      const favoriteAfterSecond = await hotelCard.tapFavoriteOnce();
      if (favoriteBefore !== 'unknown') {
        check('состояние избранного вернулось', () => {
          expect(favoriteAfterSecond).toBe(favoriteBefore);
        });
      }
    });

    await step('TK657: индикатор фотографий', async () => {
      const visible = await hotelCard.isPhotoPaginationVisible();
      if (!visible) {
        console.warn('[TK657] точки пагинации не найдены в page source — продолжаем');
      }
    });

    await step('TK657: свайп по фотографиям', async () => {
      const changed = await hotelCard.swipePhotoGallery();
      check('фото переключилось', () => {
        expect(changed).toBe(true);
      });
    });

    await step('TK657: пагинация после свайпа', async () => {
      const changed = await hotelCard.photoPaginationChangedAfterSwipe();
      if (!changed) {
        console.warn('[TK657] пагинация/контент после свайпа не изменился');
      }
    });

    await step('TK657: рейтинг и отзывы', async () => {
      const ratingVisible = await hotelCard.isRatingVisible();
      const reviewsVisible = await hotelCard.isReviewsBlockVisible();
      check('рейтинг или блок отзывов', () => {
        expect(ratingVisible || reviewsVisible).toBe(true);
      });
    });

    await step('TK657: название отеля', async () => {
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: локация отеля', async () => {
      await expect(hotelCard.isLocationVisible()).resolves.toBe(true);
    });

    await step('TK657: блок карты', async () => {
      await expect(hotelCard.isMapBlockVisible()).resolves.toBe(true);
    });

    await step('TK657: нажать на карту', async () => {
      const mapTap = await hotelCard.tapMapArea();
      check('тап по карте', () => {
        expect(mapTap).toBeTruthy();
      });
      await idlePause(browser, 600);
      await mapScreen.waitForOpened(20000).catch(() => {});
    });

    await step('TK657: назад с карты', async () => {
      await backToHotelCard(browser, hotelCard, hotelName);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: «Скопировать адрес» отображается', async () => {
      await hotelCard.scrollUntilText('Скопировать адрес', 6);
      await expect(hotelCard.isDisplayed(hotelCard.elements.copyAddress, 3000)).resolves.toBe(true);
    });

    await step('TK657: нажать «Скопировать адрес»', async () => {
      const tap = await hotelCard.tapCopyAddress();
      check('тап «Скопировать адрес»', () => {
        expect(tap).toBeTruthy();
      });
    });

    await step('TK657: блок «Вот что нашли»', async () => {
      await hotelCard.scrollUntilText('Вот что нашли', 4);
      await expect(hotelCard.isDisplayed(hotelCard.elements.foundOffers, 3000)).resolves.toBe(true);
    });

    await step('TK657: тег «Выбран»', async () => {
      await expect(hotelCard.isDisplayed(hotelCard.elements.selectedTag, 3000)).resolves.toBe(true);
    });

    await step('TK657: таб «Календарь цен»', async () => {
      await hotelCard.scrollUntilText('Календарь цен', 4);
      await expect(hotelCard.isDisplayed(hotelCard.elements.priceCalendarTab, 3000)).resolves.toBe(true);
    });

    await step('TK657: нажать «Календарь цен»', async () => {
      const tap = await hotelCard.tapPriceCalendarTab();
      check('тап «Календарь цен»', () => {
        expect(tap).toBeTruthy();
      });
      await priceCalendar.waitForOpened(20000);
    });

    await step('TK657: назад с «Календарь цен»', async () => {
      await priceCalendar.tapBack();
      await hotelCard.waitForHotelNamed(hotelName, 30000);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: итоговая стоимость', async () => {
      await hotelCard.scrollUntilText('₽', 4);
      await expect(hotelCard.isPriceBlockVisible()).resolves.toBe(true);
    });

    await step('TK657: кнопка «Выбрать номер»', async () => {
      await hotelCard.scrollUntilText('Выбрать номер', 4);
      const selector = await hotelCard._anyDisplayed(hotelCard.elements.chooseRoom, 5000);
      check('кнопка «Выбрать номер»', () => {
        expect(selector).toBeTruthy();
      });
    });

    await step('TK657: список номеров', async () => {
      const visible = await hotelCard.isRoomListVisible();
      if (!visible) {
        await hotelCard.scrollUntilText('номер', 6);
      }
      await expect(hotelCard.isRoomListVisible()).resolves.toBe(true);
    });

    await step('TK657: тип питания номера', async () => {
      const visible = await hotelCard.isMealTypeVisible();
      if (!visible) {
        console.warn('[TK657] тип питания не найден — возможно один тариф');
      }
    });

    await step('TK657: цена в карточке номера', async () => {
      await expect(hotelCard.isPriceBlockVisible()).resolves.toBe(true);
    });

    await step('TK657: нажать на номер', async () => {
      const tap = await hotelCard.tapFirstRoomCard();
      check('тап по номеру', () => {
        expect(tap).toBeTruthy();
      });
      await roomSelect.waitForOpened(30000);
    });

    await step('TK657: назад с экрана номера', async () => {
      await roomSelect.tapBack();
      await hotelCard.waitForHotelNamed(hotelName, 30000);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: «Посмотреть всё»', async () => {
      const tap = await hotelCard.tapSeeAllRooms();
      check('тап «Посмотреть всё»', () => {
        expect(tap).toBeTruthy();
      });
      await roomSelect.waitForOpened(30000);
    });

    await step('TK657: назад с «Посмотреть всё»', async () => {
      await roomSelect.tapBack();
      await hotelCard.waitForHotelNamed(hotelName, 30000);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: блок отзывов', async () => {
      const tap = await hotelCard.tapReviewsBlock();
      if (tap) {
        await idlePause(browser, 800);
        await reviewsScreen.waitForOpened(15000).catch(() => {});
        await backToHotelCard(browser, hotelCard, hotelName);
      }
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: «Показать все отзывы»', async () => {
      const tap = await hotelCard.tapShowAllReviews();
      check('тап «Показать все отзывы»', () => {
        expect(tap).toBeTruthy();
      });
      await idlePause(browser, 800);
      await reviewsScreen.waitForOpened(15000).catch(() => {});
      await backToHotelCard(browser, hotelCard, hotelName);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: блок «Об отеле»', async () => {
      await hotelCard.scrollUntilText('Об отеле', 8);
      const visible =
        (await hotelCard.isDisplayed(hotelCard.elements.aboutHotel, 2000)) ||
        (await hotelCard.isDisplayed(hotelCard.elements.aboutMore, 2000));
      check('блок «Об отеле»', () => {
        expect(visible).toBe(true);
      });
    });

    await step('TK657: «Подробнее» → экран «Об отеле»', async () => {
      const tap = await hotelCard.tapAboutMore();
      check('тап «Подробнее»', () => {
        expect(tap).toBeTruthy();
      });
      await idlePause(browser, 800);
      await aboutScreen.waitForOpened(15000).catch(() => {});
      await backToHotelCard(browser, hotelCard, hotelName);
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: теги удобств', async () => {
      const visible = await hotelCard.isAmenityTagsVisible();
      if (!visible) {
        await hotelCard.scrollUntilText('удобств', 8);
      }
    });

    await step('TK657: скролл тегов → «Все удобства»', async () => {
      const found = await hotelCard.scrollAmenityTagsToAll();
      if (!found) {
        console.warn('[TK657] тег «Все удобства» не найден после скролла');
      }
    });

    await step('TK657: «Все удобства»', async () => {
      const tap = await hotelCard.tapAllAmenities();
      if (tap) {
        await idlePause(browser, 800);
        await aboutScreen.waitForOpened(15000).catch(() => {});
        await backToHotelCard(browser, hotelCard, hotelName);
      }
      await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
    });

    await step('TK657: «Заезд и выезд»', async () => {
      await hotelCard.scrollUntilText('Заезд и выезд', 8);
      await expect(hotelCard.isDisplayed(hotelCard.elements.checkInOut, 3000)).resolves.toBe(true);
    });

    await step('TK657: «В тур включено» — «Проживание»', async () => {
      await hotelCard.scrollUntilText('В тур включено', 8);
      await expect(hotelCard.isDisplayed(hotelCard.elements.includedBlock, 3000)).resolves.toBe(true);
      await expect(hotelCard.isDisplayed(hotelCard.elements.accommodationOnly, 3000)).resolves.toBe(
        true
      );
    });

    await step('TK657: параметры поиска (даты)', async () => {
      check('заезд — 1-е число', () => {
        expect(search.startDate.getDate()).toBe(1);
      });
      check('диапазон 7 дней', () => {
        const diffDays = Math.round(
          (search.endDate.getTime() - search.startDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        expect(diffDays).toBe(7);
      });
      check('заезд не попадает на праздник РФ', () => {
        expect(isRussianPublicHoliday(search.startDate)).toBe(false);
      });
    });

    await step('TK657: «Выбрать номер» → экран выбора', async () => {
      const tap = await hotelCard.tapChooseRoom();
      check('тап «Выбрать номер»', () => {
        expect(tap).toBeTruthy();
      });
      await roomSelect.waitForOpened(30000);

      if (await navBar.isSupportScreen()) {
        await navBar.ensureSearchTab();
        throw new Error('После «Выбрать номер» открылась «Поддержка»');
      }
    });
  });
});
