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
