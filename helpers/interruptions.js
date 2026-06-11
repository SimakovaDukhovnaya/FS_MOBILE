import { AppUpdateScreen } from '../page-objects/index.js';

/**
 * Закрывает периодические модалки, не блокирующие сценарий.
 * @returns {Promise<boolean>} true — что-то было закрыто
 */
export async function dismissInterruptions() {
  const appUpdate = new AppUpdateScreen();
  return appUpdate.dismissIfShown();
}

/**
 * Несколько попыток — модалка может появиться с задержкой после загрузки экрана.
 * @param {number} [attempts]
 */
export async function dismissInterruptionsWithRetry(attempts = 2) {
  let dismissed = false;

  for (let i = 0; i < attempts; i += 1) {
    if (await dismissInterruptions()) {
      dismissed = true;
    }
    await browser.pause(800);
  }

  return dismissed;
}
