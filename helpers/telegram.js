import fs from 'fs';
import { telegramAppiumChannelData } from './telegram.constants.js';

/** Единственный канал для всех уведомлений FSMobile. */
const TELEGRAM_CHANNEL = telegramAppiumChannelData;

/**
 * @returns {boolean}
 */
export function isTelegramEnabled() {
  return process.env.TELEGRAM_ENABLED === 'true';
}

/**
 * Отчёт только в Telegram (без spec-reporter и screenshots/ на диске).
 *
 * @returns {boolean}
 */
export function isTelegramOnly() {
  return isTelegramEnabled() && process.env.TELEGRAM_ONLY !== 'false';
}

/**
 * @param {string} token
 * @returns {string}
 */
function normalizeBotToken(token) {
  return token.startsWith('bot') ? token : `bot${token}`;
}

/**
 * @param {string} endPoint
 * @param {RequestInit} init
 */
async function telegramRequest(endPoint, init) {
  const token = normalizeBotToken(TELEGRAM_CHANNEL.bot_token);
  const url = `https://api.telegram.org/${token}/${endPoint}`;
  const response = await fetch(url, init);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Telegram API ${response.status}: ${body}`);
  }

  return response.json();
}

/**
 * @param {string} text
 * @param {{ parseMode?: 'HTML' | null }} [options]
 */
export async function sendTelegramMessage(text, options = {}) {
  if (!isTelegramEnabled()) {
    return null;
  }

  const form = new FormData();
  form.append('chat_id', TELEGRAM_CHANNEL.chat_id);
  form.append('text', text.slice(0, 4096));

  if (options.parseMode !== null) {
    form.append('parse_mode', options.parseMode ?? 'HTML');
  }

  const result = await telegramRequest('sendMessage', { method: 'POST', body: form });
  console.log('[telegram] сообщение → Appium results');
  return result;
}

/**
 * @param {string} filePath
 * @param {string} [caption]
 * @param {string} [fileName]
 */
export async function sendTelegramPhoto(
  filePath,
  caption = '',
  fileName = 'error_screenshot.png'
) {
  if (!isTelegramEnabled()) {
    return null;
  }

  if (process.env.TELEGRAM_SEND_PHOTOS === 'false') {
    return null;
  }

  if (!fs.existsSync(filePath)) {
    throw new Error(`Файл для Telegram не найден: ${filePath}`);
  }

  const buffer = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('chat_id', TELEGRAM_CHANNEL.chat_id);
  form.append('photo', new Blob([buffer], { type: 'image/png' }), fileName);

  if (caption) {
    form.append('caption', caption.slice(0, 1024));
    form.append('parse_mode', 'HTML');
  }

  const result = await telegramRequest('sendPhoto', { method: 'POST', body: form });
  console.log('[telegram] скриншот → Appium results');
  return result;
}

export { telegramAppiumChannelData };
