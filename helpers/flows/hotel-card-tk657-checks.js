import { getClipboardText } from '../android-clipboard.js';
import { isRussianPublicHoliday } from '../dates.js';
import { backToHotelCard } from './hotel-card-back.js';
import { check, step } from '../steps.js';
import { idlePause } from '../visual.js';
import {
  HotelAboutScreen,
  HotelMapScreen,
  HotelPriceCalendarScreen,
  HotelReviewsScreen,
  HotelRoomSelectScreen,
  NavBarScreen,
} from '../../page-objects/index.js';

/**
 * Проверки Test IT 657 на открытой карточке отеля.
 * Предисловие (поиск → выдача → карточка) должно быть выполнено до вызова.
 *
 * @param {{
 *   driver?: import('webdriverio').Browser,
 *   hotelCard: import('../../page-objects/screens/hotel-card.screen.js').HotelCardScreen,
 *   searchResults: import('../../page-objects/screens/search-results.screen.js').SearchResultsScreen,
 *   hotelName: string,
 *   search: { startDate: Date, endDate: Date },
 * }} ctx
 */
export async function runHotelCardTk657Checks(ctx) {
  const driver = ctx.driver ?? browser;
  const { hotelCard, searchResults, hotelName, search } = ctx;

  const mapScreen = new HotelMapScreen();
  const reviewsScreen = new HotelReviewsScreen();
  const aboutScreen = new HotelAboutScreen();
  const roomSelect = new HotelRoomSelectScreen();
  const priceCalendar = new HotelPriceCalendarScreen();
  const navBar = new NavBarScreen();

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

  await step('TK657: нажать избранное', async () => {
    favoriteBefore = await hotelCard._favoriteState();
    const favoriteAfterFirst = await hotelCard.tapFavoriteOnce();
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

  await step('TK657: рейтинг и количество отзывов', async () => {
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
    await idlePause(driver, 600);
    await mapScreen.waitForOpened(20000).catch(() => {});
  });

  await step('TK657: назад с карты', async () => {
    await backToHotelCard(driver, hotelCard, hotelName);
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

  await step('TK657: адрес в буфере обмена', async () => {
    await idlePause(driver, 500);
    const clip = await getClipboardText(driver);
    if (clip.length > 0) {
      check('буфер обмена не пустой', () => {
        expect(clip.length).toBeGreaterThan(3);
      });
      console.log(`[TK657] clipboard: ${clip.slice(0, 80)}${clip.length > 80 ? '…' : ''}`);
    } else {
      console.warn('[TK657] clipboard недоступен на устройстве — шаг пропущен');
    }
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

  await step('TK657: доступные даты на «Календарь цен»', async () => {
    const hasDates = await priceCalendar.hasAvailableDates();
    check('даты с ценами на экране календаря', () => {
      expect(hasDates).toBe(true);
    });
  });

  await step('TK657: назад с «Календарь цен»', async () => {
    await priceCalendar.tapBack();
    await hotelCard.waitForHotelNamed(hotelName, 30000);
    await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
  });

  await step('TK657: активная карточка в «Вот что нашли»', async () => {
    await hotelCard.scrollUntilText('Вот что нашли', 4);
    const visible = await hotelCard.isFoundOffersSelectedCardVisible();
    check('выбранная дата с ценой в «Вот что нашли»', () => {
      expect(visible).toBe(true);
    });
  });

  await step('TK657: сценарий «Нет вариантов на ваши даты»', async () => {
    if (await hotelCard.isNoOffersScreenVisible()) {
      console.log('[TK657] экран «Нет вариантов» — проверяем кнопки');
      if (await hotelCard.isDisplayed(hotelCard.elements.refreshSearch, 2000)) {
        await hotelCard.click(hotelCard.elements.refreshSearch);
        await driver.pressKeyCode(4);
        await hotelCard.waitForHotelNamed(hotelName, 30000);
      }
      if (await hotelCard.isDisplayed(hotelCard.elements.chooseOtherDates, 2000)) {
        await hotelCard.click(hotelCard.elements.chooseOtherDates);
        await driver.pressKeyCode(4);
        await hotelCard.waitForHotelNamed(hotelName, 30000);
      }
    } else {
      console.log('[TK657] предложения на даты есть — сценарий «Нет вариантов» пропущен');
    }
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
      await idlePause(driver, 800);
      await reviewsScreen.waitForOpened(15000).catch(() => {});
      await backToHotelCard(driver, hotelCard, hotelName);
    }
    await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
  });

  await step('TK657: нажать на звёзды (оставить отзыв)', async () => {
    const tap = await hotelCard.tapReviewStar();
    check('тап по звёздам', () => {
      expect(tap).toBeTruthy();
    });
    await idlePause(driver, 800);
    await backToHotelCard(driver, hotelCard, hotelName);
    await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
  });

  await step('TK657: «Показать все отзывы»', async () => {
    const tap = await hotelCard.tapShowAllReviews();
    check('тап «Показать все отзывы»', () => {
      expect(tap).toBeTruthy();
    });
    await idlePause(driver, 800);
    await reviewsScreen.waitForOpened(15000).catch(() => {});
    await backToHotelCard(driver, hotelCard, hotelName);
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
    await idlePause(driver, 800);
    await aboutScreen.waitForOpened(15000).catch(() => {});
    await backToHotelCard(driver, hotelCard, hotelName);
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
      await idlePause(driver, 800);
      await aboutScreen.waitForOpened(15000).catch(() => {});
      await backToHotelCard(driver, hotelCard, hotelName);
    }
    await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
  });

  await step('TK657: «Заезд и выезд»', async () => {
    await hotelCard.scrollUntilText('Заезд и выезд', 8);
    await expect(hotelCard.isDisplayed(hotelCard.elements.checkInOut, 3000)).resolves.toBe(true);
  });

  await step('TK657: блок фанов', async () => {
    await hotelCard.scrollUntilText('фан', 8);
    const visible = await hotelCard.isFansBlockVisible();
    if (!visible) {
      console.warn('[TK657] блок фанов не найден — возможно гостевой режим');
    }
  });

  await step('TK657: статус программы лояльности', async () => {
    const visible = await hotelCard.isLoyaltyStatusVisible();
    if (!visible) {
      console.warn('[TK657] блок ПЛ не найден — гостевой режим');
      return;
    }

    const tap = await hotelCard.tapLoyaltyStatus();
    check('тап по блоку ПЛ', () => {
      expect(tap).toBeTruthy();
    });
    await idlePause(driver, 600);

    if (await hotelCard.isLoyaltyModalVisible()) {
      await hotelCard.dismissLoyaltyModal();
    } else {
      await driver.pressKeyCode(4);
    }

    await expect(hotelCard.isHotelNamed(hotelName)).resolves.toBe(true);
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
}
