import { isUiMode } from './visual.js';

/**
 * Выполняет шаг с подписью. При любой ошибке в сообщении будет префикс [подпись].
 *
 * @template T
 * @param {string} label — что делаем на этом шаге
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function step(label, fn) {
  if (isUiMode()) {
    console.log(`\n[step] ${label}`);
  }

  try {
    const result = await fn();

    if (isUiMode()) {
      console.log(`[step] ✓ ${label}`);
    }

    return result;
  } catch (error) {
    if (isUiMode()) {
      console.log(`[step] ✗ ${label}`);
    }
    throw wrapError(label, error);
  }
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
