/**
 * Тап по относительным координатам экрана (0..1).
 * Нужен для React Native без accessibility-лейблов.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ x: number, y: number }} ratio
 */
export async function tapAtRatio(driver, ratio) {
  const { width, height } = await driver.getWindowRect();
  const x = Math.round(width * ratio.x);
  const y = Math.round(height * ratio.y);

  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x, y },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 100 },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();

  return { x, y, width, height };
}

/**
 * Тап в абсолютных пикселях экрана.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {number} x
 * @param {number} y
 */
export async function tapAtPixel(driver, x, y) {
  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x, y },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 100 },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();

  return { x, y };
}

/**
 * Свайп снизу вверх (скролл календаря вперёд по датам).
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ startY?: number, endY?: number, x?: number, duration?: number }} [options]
 */
export async function swipeUp(driver, options = {}) {
  const { startY = 0.78, endY = 0.28, x = 0.5, duration = 700 } = options;
  const { width, height } = await driver.getWindowRect();
  const xPos = Math.round(width * x);
  const yStart = Math.round(height * startY);
  const yEnd = Math.round(height * endY);

  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: xPos, y: yStart },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 120 },
        { type: 'pointerMove', duration, x: xPos, y: yEnd },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();

  return { x: xPos, yStart, yEnd, width, height };
}

/**
 * Свайп по вертикальному календарю (модал «Когда?»).
 * Начало выше блока «±1 ночь» / «±2 ночи», иначе жмёт кнопки вместо скролла.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ startY?: number, endY?: number, x?: number, duration?: number }} [options]
 */
export async function swipeCalendarUp(driver, options = {}) {
  return swipeUp(driver, {
    startY: 0.62,
    endY: 0.3,
    x: 0.5,
    duration: 700,
    ...options,
  });
}

/**
 * Свайп внутри элемента (wheel picker и т.п.).
 * Координаты fromY/toY — доля высоты элемента (0..1).
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('webdriverio').ChainablePromiseElement} element
 * @param {{ fromY?: number, toY?: number, x?: number, duration?: number }} [options]
 */
export async function swipeInElement(driver, element, options = {}) {
  const { fromY = 0.6, toY = 0.4, x = 0.5, duration = 700 } = options;
  const location = await element.getLocation();
  const size = await element.getSize();
  const xPos = Math.round(location.x + size.width * x);
  const yStart = Math.round(location.y + size.height * fromY);
  const yEnd = Math.round(location.y + size.height * toY);

  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: xPos, y: yStart },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 120 },
        { type: 'pointerMove', duration, x: xPos, y: yEnd },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();

  return { x: xPos, yStart, yEnd };
}

/**
 * Горизонтальный свайп (карусель сторис и т.п.).
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ startX?: number, endX?: number, y?: number, duration?: number }} [options]
 */
export async function swipeHorizontal(driver, options = {}) {
  const { startX = 0.75, endX = 0.25, y = 0.14, duration = 650 } = options;
  const { width, height } = await driver.getWindowRect();
  const yPos = Math.round(height * y);
  const xStart = Math.round(width * startX);
  const xEnd = Math.round(width * endX);

  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: xStart, y: yPos },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 120 },
        { type: 'pointerMove', duration, x: xEnd, y: yPos },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();

  return { xStart, xEnd, y: yPos, width, height };
}

/**
 * Свайп вниз (закрытие сторис, модалок).
 *
 * @param {import('webdriverio').Browser} driver
 * @param {{ startY?: number, endY?: number, x?: number, duration?: number }} [options]
 */
export async function swipeDown(driver, options = {}) {
  const { startY = 0.35, endY = 0.88, x = 0.5, duration = 650 } = options;
  const { width, height } = await driver.getWindowRect();
  const xPos = Math.round(width * x);
  const yStart = Math.round(height * startY);
  const yEnd = Math.round(height * endY);

  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: xPos, y: yStart },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 120 },
        { type: 'pointerMove', duration, x: xPos, y: yEnd },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();

  return { x: xPos, yStart, yEnd, width, height };
}
