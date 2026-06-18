import { idlePause, uiPause } from '../visual.js';
import { FlightSelectScreen, HotelRoomSelectScreen } from '../../page-objects/index.js';

/**
 * Краткое описание текущего экрана для сообщений об ошибке.
 *
 * @param {import('webdriverio').Browser} driver
 * @returns {Promise<string>}
 */
export async function describeCurrentScreen(driver) {
  const source = (await driver.getPageSource()).toLowerCase();
  const markers = [
    ['данным турист', 'экран «Выбор перелёта» (кнопка к туристам)'],
    ['выбор перел', 'экран «Выбор перелёта»'],
    ['перелёт', 'экран «Выбор перелёта»'],
    ['выбор номера', 'экран «Выбор номера»'],
    ['выберите номер', 'экран «Выбор номера»'],
    ['данные туристов', 'экран «Данные туристов»'],
    ['выбрать номер', 'карточка отеля (кнопка «Выбрать номер» видна)'],
    ['akra v hotel', 'карточка Akra V Hotel'],
    ['вот что нашли', 'карточка отеля'],
    ['поиск отеля', 'шит «Поиск отеля»'],
    ['фильтры', 'шит «Фильтры»'],
    ['найти', 'главный / поиск'],
  ];

  const found = markers.filter(([key]) => source.includes(key)).map(([, label]) => label);

  if (found.length === 0) {
    return 'экран не определён по тексту';
  }

  return found.slice(0, 3).join(', ');
}

/**
 * Карточка → «Выбрать номер» → «Выбор перелёта» или «Выбор номера».
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('../../page-objects/screens/hotel-card.screen.js').HotelCardScreen} card
 */
export async function chooseRoomFromCard(driver, card) {
  const flightSelect = new FlightSelectScreen();
  const roomSelect = new HotelRoomSelectScreen();

  await uiPause(driver, 'карточка — «Выбрать номер»');
  const chooseRoomTap = await card.tapChooseRoom();

  if (!chooseRoomTap) {
    const screen = await describeCurrentScreen(driver);
    throw new Error(`Кнопка «Выбрать номер» не нажата. Сейчас: ${screen}`);
  }

  await idlePause(driver, 2000);

  if (await roomSelect.isOpened()) {
    console.log(`[chooseRoom] переход: ${chooseRoomTap} → «Выбор номера»`);
    return { chooseRoomTap, roomSelect, kind: 'room' };
  }

  if (await flightSelect.isFlightScreen()) {
    console.log(`[chooseRoom] переход: ${chooseRoomTap} → «Выбор перелёта» (уже открыт)`);
    return { chooseRoomTap, flightSelect, kind: 'flight' };
  }

  const screen = await describeCurrentScreen(driver);
  throw new Error(
    `Тап «Выбрать номер» (${chooseRoomTap}) выполнен, но экран не сменился. Сейчас: ${screen}`,
  );
}
