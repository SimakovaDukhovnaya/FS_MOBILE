#!/usr/bin/env node
/**
 * Быстрая проверка Test IT без телефона/Appium.
 * Запуск: npm run testit:smoke
 */
import { loadProjectEnv } from '../helpers/load-env.js';
import { isTestItEnabled } from '../helpers/testit.js';
import { reportSmokeTest } from '../helpers/testit-wdio-report.js';

loadProjectEnv();

if (!isTestItEnabled()) {
  console.error('[testit-smoke] Test IT не настроен — проверьте .env');
  process.exit(1);
}

const WORK_ITEM_ID = 'e8ff79a3-5112-47b2-b251-31f8ac036d76';

console.log('[testit-smoke] отправка в', process.env.TMS_URL);

try {
  await reportSmokeTest('adapter connectivity check (always Passed)', [WORK_ITEM_ID]);
  console.log('[testit-smoke] ok — это проверка связи, статус всегда Passed');
} catch (error) {
  console.error('[testit-smoke] ошибка:', error instanceof Error ? error.message : error);
  process.exit(1);
}
