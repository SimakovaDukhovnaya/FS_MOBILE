import fs from 'fs';
import {
  telegramAppiumChannelData,
} from './telegram.constants.js';

/**
 * @returns {boolean}
 */
export function isTelegramEnabled() {
  return process.env.TELEGRAM_ENABLED === 'true';
}

/**
 * @typedef {{ bot_token: string, chat_id: string, message_thread_id?: number | string }} TelegramChannel
 */

/**
 * @param {string} token
 * @returns {string}
 */
function normalizeBotToken(token) {
  return token.startsWith('bot') ? token : `bot${token}`;
}

/**
 * @param {string} endPoint
 * @param {TelegramChannel} channelData
 * @param {RequestInit} init
 */
async function telegramRequest(endPoint, channelData, init) {
  const token = normalizeBotToken(channelData.bot_token);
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
 * @param {TelegramChannel} [channelData]
 */
export async function sendTelegramMessage(text, channelData = telegramAppiumChannelData) {
  if (!isTelegramEnabled()) {
    return null;
  }

  const form = new FormData();
  form.append('chat_id', channelData.chat_id);
  form.append('text', text.slice(0, 4096));
  form.append('parse_mode', 'HTML');

  if (channelData.message_thread_id) {
    form.append('message_thread_id', String(channelData.message_thread_id));
  }

  const result = await telegramRequest('sendMessage', channelData, { method: 'POST', body: form });
  console.log('[telegram] сообщение отправлено в Appium results');
  return result;
}

/**
 * @param {string} filePath
 * @param {string} [caption]
 * @param {TelegramChannel} [channelData]
 * @param {string} [fileName]
 */
export async function sendTelegramPhoto(
  filePath,
  caption = '',
  channelData = telegramAppiumChannelData,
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
  form.append('chat_id', channelData.chat_id);
  form.append('photo', new Blob([buffer], { type: 'image/png' }), fileName);

  if (caption) {
    form.append('caption', caption.slice(0, 1024));
    form.append('parse_mode', 'HTML');
  }

  const result = await telegramRequest('sendPhoto', channelData, { method: 'POST', body: form });
  console.log('[telegram] скриншот отправлен в Appium results');
  return result;
}

export { telegramAppiumChannelData };
