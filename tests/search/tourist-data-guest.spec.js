import { formatRuDayMonth } from '../../helpers/dates.js';
import { reachTouristDataScreen } from '../../helpers/flows/reach-tourist-data.js';
import {
  checkTouristDataAddToFavoritesReturnsFlight,
  checkTouristDataAdult1DocumentBlock,
  checkTouristDataCloseFromOrderDetails,
  checkTouristDataCloseOpensFavoriteModal,
  checkTouristDataCloseOpensFavoriteModalAgain,
  checkTouristDataCloseReturnsFlightWithoutModal,
  checkTouristDataDismissFavoriteModal,
  checkTouristDataHeader,
  checkTouristDataOrderDetails,
  checkTouristDataReturnViaFlightProceed,
  checkTouristDataReturnViaFlightProceedStep11,
  checkTouristDataScrollCollapseSummary,
} from '../../helpers/flows/tourist-data-checks.js';
import {
  checkTouristDataAdult1TourBuyerCheckbox,
  checkTouristDataAdult2Block,
  checkTouristDataAdult2BuyerAndAddress,
  checkTouristDataAdult2DocumentFields,
  checkTouristDataBuyerContactAtAdult,
  checkTouristDataCloseBonuses,
  checkTouristDataCloseImproveTrip,
  checkTouristDataClosePromocode,
  checkTouristDataCostBlock,
  checkTouristDataEnableBuyerOnAdult2,
  checkTouristDataFillRequiredFields,
  checkTouristDataImproveTrip,
  checkTouristDataInfantBlock,
  checkTouristDataOpenChangeContactLink,
  checkTouristDataOpenDocumentUpload,
  checkTouristDataPromocode,
  checkTouristDataReturnFromDocumentUpload,
  checkTouristDataReturnFromExternalContact,
  checkTouristDataSeparateBuyerBlock,
  checkTouristDataTapContinue,
  checkTouristDataUncheckTourBuyer,
  checkTouristDataUseBonuses,
} from '../../helpers/flows/tourist-data-checks-ext.js';
import {
  applyTestItRunName,
  buildTouristDataTestItPlan,
  TEST_IT_SECTION_CARDS,
  TEST_IT_SUBSECTION_TOURIST_DATA,
} from '../../helpers/testit-metadata.js';
import { formatTestItStepTitle } from '../../helpers/testit-steps.js';
import { check, step } from '../../helpers/steps.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/** UUID ручного тест-кейса в Test IT */
const TEST_IT_WORK_ITEM_ID = 'e8ff79a3-5112-47b2-b251-31f8ac036d76';

applyTestItRunName();

/**
 * Данные туристов — тур → выдача → Akra V Hotel → «Выбрать номер» → форма туристов.
 *
 * Test IT: прогон = «регресс», секция/подраздел как в ручном ТК, автотест = workItemsIds.
 */
describe('Данные туристов: тур → Akra V Hotel', function () {
  this.timeout(Number(process.env.TEST_TIMEOUT_MS) || 3600000);

  it('предисловие и проверки по ТК', async function () {
    this.workItemsIds = [TEST_IT_WORK_ITEM_ID];
    this.namespace = TEST_IT_SECTION_CARDS;
    this.className = TEST_IT_SUBSECTION_TOURIST_DATA;
    this.labels = [TEST_IT_SECTION_CARDS, TEST_IT_SUBSECTION_TOURIST_DATA];
    this.testItPlannedSteps = buildTouristDataTestItPlan(formatTestItStepTitle);
    this.timeout(Number(process.env.TEST_TIMEOUT_MS) || 3600000);

    let touristData;

    await step(
      'Предусловие: package приложения',
      async () => {
        const packageName = await browser.getCurrentPackage();
        check('package приложения', () => {
          expect(packageName).toBe(APP_PACKAGE);
        });
      },
      { testItStep: 0 },
    );

    await step(
      'Предусловие: до экрана «Данные туристов»',
      async () => {
        const ctx = await reachTouristDataScreen(browser);

        touristData = ctx.touristData;

        const opened = await touristData.hasTouristDataScreenMarkers();
        const stillOnFlight = await touristData.isConflictingFlightScreen();
        check('экран «Данные туристов» открыт', () => {
          expect(stillOnFlight).toBe(false);
          expect(opened).toBe(true);
        });

        console.log(
          `[Данные туристов] предусловие: ${formatRuDayMonth(ctx.search.startDate)} | ${ctx.search.hotelName}`,
        );
      },
      { testItStep: 0 },
    );

    await step(
      'Предусловие: тап по экрану — закрыть overlay (инвиз/серая зона)',
      async () => {
        const overlayTap = await touristData.dismissOnboardingOverlay();
        if (overlayTap) {
          console.log(`[touristData] overlay закрыт: ${overlayTap}`);
        }
      },
      { testItStep: 0 },
    );

    await checkTouristDataHeader(touristData);
    await checkTouristDataOrderDetails(touristData);
    await checkTouristDataCloseFromOrderDetails(touristData);
    await checkTouristDataScrollCollapseSummary(touristData);
    await checkTouristDataCloseOpensFavoriteModal(touristData);
    await checkTouristDataDismissFavoriteModal(touristData);
    await checkTouristDataReturnViaFlightProceed(touristData);
    await checkTouristDataCloseOpensFavoriteModalAgain(touristData);
    await checkTouristDataAddToFavoritesReturnsFlight(touristData);
    await checkTouristDataCloseReturnsFlightWithoutModal(touristData);
    await checkTouristDataReturnViaFlightProceedStep11(touristData);
    await checkTouristDataAdult1DocumentBlock(touristData);
    await checkTouristDataAdult1TourBuyerCheckbox(touristData);
    await checkTouristDataBuyerContactAtAdult(touristData);
    await checkTouristDataOpenChangeContactLink(touristData);
    await checkTouristDataReturnFromExternalContact(touristData);
    await checkTouristDataUncheckTourBuyer(touristData);
    await checkTouristDataSeparateBuyerBlock(touristData);
    await checkTouristDataEnableBuyerOnAdult2(touristData);
    await checkTouristDataAdult2BuyerAndAddress(touristData);
    await checkTouristDataAdult2Block(touristData);
    await checkTouristDataAdult2DocumentFields(touristData);
    await checkTouristDataInfantBlock(touristData);
    await checkTouristDataOpenDocumentUpload(touristData);
    await checkTouristDataReturnFromDocumentUpload(touristData);
    await checkTouristDataImproveTrip(touristData);
    await checkTouristDataCloseImproveTrip(touristData);
    await checkTouristDataUseBonuses(touristData);
    await checkTouristDataCloseBonuses(touristData);
    await checkTouristDataPromocode(touristData);
    await checkTouristDataClosePromocode(touristData);
    await checkTouristDataCostBlock(touristData);
    await checkTouristDataFillRequiredFields(touristData);
    await checkTouristDataTapContinue(touristData);
  });
});
