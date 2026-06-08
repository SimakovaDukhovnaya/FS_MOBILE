/**
 * Выполняет шаг с подписью. При любой ошибке в сообщении будет префикс [подпись].
 *
 * @template T
 * @param {string} label — что делаем на этом шаге
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function step(label, fn) {
  try {
    return await fn();
  } catch (error) {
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
  try {
    fn();
  } catch (error) {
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
