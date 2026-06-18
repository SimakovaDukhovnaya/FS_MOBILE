#!/usr/bin/env node
/**
 * Проверка переменных Test IT в .env (без телефона и без прогона).
 * Запуск: npm run testit:check
 */
import { loadProjectEnv } from '../helpers/load-env.js';
import { isTestItEnabled } from '../helpers/testit.js';

loadProjectEnv();

const required = [
  ['TMS_URL', process.env.TMS_URL],
  ['TMS_PRIVATE_TOKEN', process.env.TMS_PRIVATE_TOKEN ? '(задан)' : ''],
  ['TMS_PROJECT_ID', process.env.TMS_PROJECT_ID],
  ['TMS_CONFIGURATION_ID', process.env.TMS_CONFIGURATION_ID],
  ['TMS_ADAPTER_MODE', process.env.TMS_ADAPTER_MODE || '(не задан, по умолчанию 1)'],
];

console.log('Test IT — проверка .env\n');

let ok = true;
for (const [name, value] of required) {
  const filled = name === 'TMS_PRIVATE_TOKEN' ? Boolean(process.env.TMS_PRIVATE_TOKEN) : Boolean(value);
  const mark = filled ? '✓' : '✗';
  if (!filled && name !== 'TMS_ADAPTER_MODE') {
    ok = false;
  }
  console.log(`${mark} ${name}: ${value || '(нет)'}`);
}

console.log('');
if (!isTestItEnabled()) {
  console.error('Test IT выключен — заполните TMS_URL, TMS_PRIVATE_TOKEN, TMS_PROJECT_ID, TMS_CONFIGURATION_ID');
  process.exit(1);
}

console.log('Test IT включён. Дальше:');
console.log('  1) npm run testit:smoke     — проверка связи (всегда Passed, не E2E!)');
console.log('  2) npm run test:tourist-data — полный E2E + результат в Test IT');
console.log('');
console.log('Sync-storage для локального WDIO выключен по умолчанию (TMS_SYNC_STORAGE_ENABLED=true — только для CI/параллели).');
process.exit(ok ? 0 : 1);
