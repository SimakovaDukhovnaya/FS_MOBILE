import { tapAtPixel } from './gestures.js';
import { getIdlePause } from './visual.js';

/**
 * @param {import('webdriverio').Browser} driver
 * @param {Array<{ x: number, y: number, note?: string }>} ratios
 */
export async function ratioPoints(driver, ratios) {
  const { width, height } = await driver.getWindowRect();

  return ratios.map((ratio) => ({
    x: Math.round(width * ratio.x),
    y: Math.round(height * ratio.y),
    note: ratio.note,
  }));
}

/**
 * Точки по горизонтали экрана, Y привязан к центру строки label.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {import('webdriverio').ChainablePromiseElement} labelElement
 * @param {number[]} xRatios
 * @param {Array<{ dy?: number, note?: string }>} [yOffsets]
 */
export async function anchoredHorizontalPoints(driver, labelElement, xRatios, yOffsets = [{ dy: 0 }]) {
  const location = await labelElement.getLocation();
  const size = await labelElement.getSize();
  const { width } = await driver.getWindowRect();
  const baseY = location.y + Math.round(size.height / 2);

  /** @type {Array<{ x: number, y: number, note?: string }>} */
  const points = [];

  for (const xRatio of xRatios) {
    for (const offset of yOffsets) {
      points.push({
        x: Math.round(width * xRatio),
        y: baseY + (offset.dy ?? 0),
        note: offset.note ? `x=${xRatio}, ${offset.note}` : `x=${xRatio}`,
      });
    }
  }

  return points;
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {import('webdriverio').ChainablePromiseElement} labelElement
 * @param {{ offsetHeightMultipliers: number[], xMin: number, fixedXRatios?: number[] }} config
 */
export async function filterCheckboxPoints(driver, labelElement, config) {
  const location = await labelElement.getLocation();
  const size = await labelElement.getSize();
  const { width } = await driver.getWindowRect();
  const y = location.y + Math.round(size.height / 2);

  /** @type {Array<{ x: number, y: number, note?: string }>} */
  const points = [];

  for (const multiplier of config.offsetHeightMultipliers) {
    const offset = Math.max(48, Math.round(size.height * multiplier));
    points.push({
      x: Math.max(config.xMin, location.x - offset),
      y,
      note: `offset=${multiplier}×height`,
    });
  }

  for (const xRatio of config.fixedXRatios ?? []) {
    points.push({
      x: Math.round(width * xRatio),
      y,
      note: `fixedX=${xRatio}`,
    });
  }

  return points;
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {Array<{ x: number, y: number, note?: string }>} points
 * @param {() => Promise<boolean>} isSuccess
 * @param {{ pauseMs?: number, logPrefix?: string }} [options]
 */
export async function tapUntilSuccess(driver, points, isSuccess, options = {}) {
  const { pauseMs = 500, logPrefix = '[tap-fallback]' } = options;
  const effectivePause = getIdlePause(pauseMs);

  for (const point of points) {
    await tapAtPixel(driver, point.x, point.y);
    await driver.pause(effectivePause);

    if (await isSuccess()) {
      console.log(
        `${logPrefix} сработало tap@(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`
      );
      return point;
    }

    console.log(
      `${logPrefix} не сработало tap@(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`
    );
  }

  throw new Error(`${logPrefix} все ${points.length} fallback-tap не сработали`);
}
