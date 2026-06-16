import fs from 'fs';
import path from 'path';
import { rootDir } from './env.js';

const REPORT_FILE = path.join(rootDir, '.wdio-telegram-report.json');

/** @type {{ platform: string, device: string, blocks: string[] }} */
let runReport = {
  platform: 'Android',
  device: '',
  blocks: [],
};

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

/**
 * @param {{ platform?: string, device?: string }} [meta]
 */
export function initReport(meta = {}) {
  runReport = {
    platform: meta.platform || 'Android',
    device: meta.device || process.env.ANDROID_DEVICE_NAME || 'device',
    blocks: [],
  };
  writeReportFile({ failures: [], successes: [] });
}

/**
 * @param {string} block — HTML-фрагмент отчёта
 */
export function appendReport(block) {
  runReport.blocks.push(block);
}

/**
 * @returns {string}
 */
export function getReport() {
  const header = `📱 <b>FSMobile</b>\n${runReport.platform} · <code>${escapeHtml(runReport.device)}</code>`;
  const body = runReport.blocks.join('\n');
  return body ? `${header}\n${body}` : header;
}

export function clearReport() {
  runReport = {
    platform: 'Android',
    device: '',
    blocks: [],
  };

  if (fs.existsSync(REPORT_FILE)) {
    fs.unlinkSync(REPORT_FILE);
  }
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

/** @deprecated */
export function consumeFailureReport() {
  return consumeRunReport().failure;
}

/** @deprecated */
export function consumeSuccessReports() {
  return consumeRunReport().successes;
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
  const parts = ['❌ <b>Тест не успешен</b>'];

  if (failure.parentTitle) {
    parts.push(`\n<b>${escapeHtml(failure.parentTitle)}</b>`);
  }

  parts.push(`\n<b>${escapeHtml(failure.title)}</b>`);

  const message = failure.message?.trim() || 'Причина не указана';
  parts.push(`\n\n<code>${escapeHtml(message.slice(0, 900))}</code>`);

  return parts.join('');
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
