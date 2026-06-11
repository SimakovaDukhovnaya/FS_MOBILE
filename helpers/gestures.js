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
 * @param {import('webdriverio').Browser} driver
 */
export async function scrollDown(driver) {
  const { width, height } = await driver.getWindowRect();
  const startX = Math.round(width / 2);
  const startY = Math.round(height * 0.75);
  const endY = Math.round(height * 0.35);

  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: startX, y: startY },
        { type: 'pointerDown', button: 0 },
        { type: 'pointerMove', duration: 500, x: startX, y: endY },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();
}
