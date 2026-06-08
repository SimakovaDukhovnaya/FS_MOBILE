import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import { STORIES_TC } from '../../helpers/test-cases/stories-tc-2897.js';
import { check, step } from '../../helpers/steps.js';
import {
  HotelCardScreen,
  SearchResultsScreen,
  StoriesScreen,
} from '../../page-objects/index.js';

describe(`TC-${STORIES_TC.id}: ${STORIES_TC.name}`, () => {
  it('карусель, сторис, выдача и карточки без ошибок бронирования', async function () {
    this.timeout(600000);

    const stories = new StoriesScreen();
    const searchResults = new SearchResultsScreen();
    const hotelCard = new HotelCardScreen();

    await step(`Предусловие: ${STORIES_TC.precondition}`, async () => {
      await bootstrapToHome(browser);
      await stories.waitForHomeReady();
    });

    await step('Открыть сторис — тап по карточке', async () => {
      const open = await stories.openStoryFromCarousel();
      check('сторис открылась', () => {
        expect(open).toBe(true);
      });
    });

    await step('Тап по центру сториса — переключился ли слайд', async () => {
      const result = await stories.tapStoryCenterUntilSwitch(8);
      check('тап по центру переключил слайд', () => {
        expect(result.switched).toBe(true);
      });
    });

    await step('Свайп от центра — переключился ли слайд', async () => {
      const left = await stories.swipeFromCenterAndCheckSwitch('left');
      check('свайп влево переключил слайд', () => {
        expect(left.switched).toBe(true);
      });

      const right = await stories.swipeFromCenterAndCheckSwitch('right');
      check('свайп вправо переключил слайд', () => {
        expect(right.switched).toBe(true);
      });
    });

    await step('«Показать больше» — листаем тапом, потом сворачиваем', async () => {
      const found = await stories.findShowMoreSlide();
      check('найден слайд с «Показать больше»', () => {
        expect(found.found).toBe(true);
      });

      await stories.tapShowMoreAndCollapse();
      const collapsed = !(await stories.hasHideButton());
      check('текст свёрнут («Скрыть» нет)', () => {
        expect(collapsed).toBe(true);
      });
    });

    await step('Найти слайд «Выбрать тур»', async () => {
      const found = await stories.findChooseTourSlide();
      check('есть «Выбрать тур»', () => {
        expect(found.found).toBe(true);
      });
    });

    await step('«Выбрать тур» → выдача', async () => {
      await stories.tapChooseTour();
      await searchResults.waitForResultsLoaded(90000);
      await searchResults.assertNoBookingError();
    });

    await step('Выдача: карточки без ошибок', async () => {
      const cardsCount = await searchResults.getHotelCardsCount();
      check('есть карточки', () => {
        expect(cardsCount).toBeGreaterThan(0);
      });

      await searchResults.tapHotelCard(0);
      await hotelCard.waitForLoaded(60000);
      await hotelCard.assertNoBookingError();
      await hotelCard.goBack();
    });
  });
});
