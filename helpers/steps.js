import { isTestItEnabled } from './testit.js';
import {
  formatTestItStepTitle,
  runRecordedStep,
} from './testit-steps.js';
import { isUiMode } from './visual.js';

/**
 * @typedef {Object} StepOptions
 * @property {number | 'precondition'} [testItStep] — номер шага для Test IT (0 = предусловие)
 */

/**
 * Выполняет шаг с подписью. При любой ошибке в сообщении будет префикс [подпись].
 *
 * @template T
 * @param {string} label — что делаем на этом шаге
 * @param {() => Promise<T>} fn
 * @param {StepOptions} [options]
 * @returns {Promise<T>}
 */
export async function step(label, fn, options = {}) {
  const recordInTestIt =
    isTestItEnabled() && options.testItStep !== undefined;
  const displayLabel = recordInTestIt
    ? formatTestItStepTitle(label, options.testItStep)
    : label;

  const execute = async () => {
    if (isUiMode()) {
      console.log(`\n[step] ${displayLabel}`);
    }

    try {
      const result = await fn();

      if (isUiMode()) {
        console.log(`[step] ✓ ${displayLabel}`);
      }

      return result;
    } catch (error) {
      if (isUiMode()) {
        console.log(`[step] ✗ ${displayLabel}`);
      }
      throw wrapError(label, error);
    }
  };

  if (recordInTestIt) {
    return runRecordedStep(displayLabel, execute);
  }

  return execute();
}

/**
 * expect с подписью. Jest expect не поддерживает второй аргумент с текстом,
 * поэтому проверку передаём колбэком.
 *
 * @param {string} label — что именно проверяем
 * @param {() => void} fn
 */
export function check(label, fn) {
  if (isUiMode()) {
    console.log(`[check] → ${label}`);
  }

  try {
    fn();

    if (isUiMode()) {
      console.log(`[check] ✓ ${label}`);
    }
  } catch (error) {
    if (isUiMode()) {
      console.log(`[check] ✗ ${label}`);
    }
    throw wrapError(label, error);
  }
}

/**
 * @param {string} label
 * @param {unknown} error
 * @returns {Error}
 */
function wrapError(label, error) {
  const prefix = `[${label}]`;
  const message = error instanceof Error ? error.message : String(error);

  if (message.startsWith(prefix)) {
    return error instanceof Error ? error : new Error(message);
  }

  const wrapped = new Error(`${prefix} ${message}`);

  if (error instanceof Error && error.stack) {
    wrapped.stack = error.stack;
  }

  return wrapped;
}
