import fs from 'fs';
import path from 'path';
import { rootDir } from './env.js';

const REPORT_FILE = path.join(rootDir, '.wdio-telegram-report.json');

/**
 * @typedef {{
 *   title: string,
 *   parentTitle?: string,
 *   message?: string,
 *   screenshotPath?: string | null,
 *   tempScreenshot?: boolean,
 * }} FailureReport
 */

/**
 * @typedef {{ title: string, parentTitle?: string }} SuccessReport
 */

/**
 * @returns {{ failures: FailureReport[], successes: SuccessReport[] }}
 */
function readReportFile() {
  if (!fs.existsSync(REPORT_FILE)) {
    return { failures: [], successes: [] };
  }

  try {
    return JSON.parse(fs.readFileSync(REPORT_FILE, 'utf8'));
  } catch {
    return { failures: [], successes: [] };
  }
}

/**
 * @param {{ failures: FailureReport[], successes: SuccessReport[] }} report
 */
function writeReportFile(report) {
  fs.writeFileSync(REPORT_FILE, JSON.stringify(report));
}

export function initReport() {
  writeReportFile({ failures: [], successes: [] });
}

/**
 * @param {FailureReport} payload
 */
export function recordFailure(payload) {
  writeReportFile({
    failures: [payload],
    successes: [],
  });
}

/**
 * @param {SuccessReport} payload
 */
export function recordSuccess(payload) {
  const report = readReportFile();
  report.successes.push(payload);
  writeReportFile(report);
}

/**
 * @returns {{ failure: FailureReport | null, successes: SuccessReport[] }}
 */
export function consumeRunReport() {
  const report = readReportFile();

  if (fs.existsSync(REPORT_FILE)) {
    fs.unlinkSync(REPORT_FILE);
  }

  return {
    failure: report.failures.at(-1) ?? null,
    successes: report.successes,
  };
}

export function clearReport() {
  if (fs.existsSync(REPORT_FILE)) {
    fs.unlinkSync(REPORT_FILE);
  }
}

/**
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/**
 * @param {{ title: string, parentTitle?: string, message?: string }} failure
 * @returns {string}
 */
export function formatFailureCaption(failure) {
  return formatFailureBody(failure, 1020);
}

/**
 * Полный текст ошибки для отдельного сообщения в Telegram (до 4096 символов).
 *
 * @param {{ title: string, parentTitle?: string, message?: string }} failure
 * @returns {string}
 */
export function formatFailureMessage(failure) {
  return formatFailureBody(failure, 4000);
}

/**
 * Plain-text fallback без HTML — если Telegram не принял разметку.
 *
 * @param {{ title: string, parentTitle?: string, message?: string }} failure
 * @returns {string}
 */
export function formatFailurePlain(failure) {
  const { stepName, error } = parseFailureMessage(failure.message?.trim() || '');
  const lines = ['❌ Тест не успешен'];

  if (failure.parentTitle) {
    lines.push('', failure.parentTitle);
  }

  lines.push(failure.title);

  if (stepName) {
    lines.push('', `Шаг: ${stepName}`);
  }

  lines.push('', 'Ошибка:', error);

  return lines.join('\n').slice(0, 4000);
}

/**
 * Короткая причина падения для Telegram — без стека и служебного шума WDIO.
 *
 * @param {string} raw
 * @returns {string}
 */
function extractConciseError(raw) {
  let text = raw.trim();
  if (!text) {
    return 'Причина не указана';
  }

  text = text
    .replace(/^waitUntil condition failed[^:]*:\s*/i, '')
    .replace(/^Error:\s*/i, '');

  const withoutStep = text.replace(/^\[[^\]]+\]\s*/, '');
  const lines = withoutStep
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const skip = (line) =>
    /^at\s/.test(line) ||
    /^Expected:/i.test(line) ||
    /^Received:/i.test(line) ||
    /^Трассировка:/i.test(line) ||
    /^waiting for/i.test(line) ||
    /^WebDriver/i.test(line) ||
    /^unknown error/i.test(line);

  const meaningful = lines.filter((line) => !skip(line));
  const first = (meaningful[0] ?? lines[0] ?? text).replace(/^Error:\s*/i, '');

  return first.slice(0, 500);
}

/**
 * @param {string} raw
 * @returns {{ stepName?: string, error: string }}
 */
function parseFailureMessage(raw) {
  const text = raw.trim() || 'Причина не указана';
  const stepMatch = text.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);

  if (stepMatch) {
    return {
      stepName: stepMatch[1],
      error: extractConciseError(stepMatch[2]),
    };
  }

  return { error: extractConciseError(text) };
}

/**
 * @param {{ title: string, parentTitle?: string, message?: string }} failure
 * @param {number} maxLen
 * @returns {string}
 */
function formatFailureBody(failure, maxLen) {
  const { stepName, error } = parseFailureMessage(failure.message?.trim() || '');

  const header = [
    '❌ <b>Тест не успешен</b>',
    failure.parentTitle ? `\n\n<b>${escapeHtml(failure.parentTitle)}</b>` : '',
    `\n<b>${escapeHtml(failure.title)}</b>`,
    stepName ? `\n\n<b>Шаг:</b> ${escapeHtml(stepName)}` : '',
    '\n\n<b>Ошибка:</b>\n<pre>',
  ].join('');

  const footer = '</pre>';
  const maxBodyLen = Math.max(80, maxLen - header.length - footer.length);
  let safeBody = escapeHtml(error);

  if (safeBody.length > maxBodyLen) {
    safeBody = `${safeBody.slice(0, maxBodyLen - 1)}…`;
  }

  return `${header}${safeBody}${footer}`;
}

/**
 * @param {{ title: string, parentTitle?: string }[]} reports
 * @returns {string}
 */
export function formatSuccessMessage(reports) {
  const parts = ['✅ <b>Тест пройден успешно</b>'];

  for (const report of reports) {
    if (report.parentTitle) {
      parts.push(`\n\n<b>${escapeHtml(report.parentTitle)}</b>`);
    }

    parts.push(`\n<b>${escapeHtml(report.title)}</b>`);
  }

  return parts.join('');
}
