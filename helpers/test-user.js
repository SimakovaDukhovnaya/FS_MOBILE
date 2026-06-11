/**
 * Тестовый пользователь для auth E2E (как funsun-mobile authProfile-e2e.test.js).
 */
export function getTestUserCredentials() {
  const email = process.env.TEST_USER_EMAIL || 'testfs9090@yandex.ru';
  const password = process.env.TEST_USER_PASSWORD || '44Zazahi';

  return { email, password };
}
