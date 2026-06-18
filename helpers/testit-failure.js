/** @typedef {'InfrastructureDefect' | 'ProductDefect' | 'TestDefect'} TestItFailureCategory */

export const TEST_IT_FAILURE = {
  Infrastructure: 'InfrastructureDefect',
  Product: 'ProductDefect',
  Autotest: 'TestDefect',
};

/** @type {Set<string>} */
const VALID_CATEGORIES = new Set(Object.values(TEST_IT_FAILURE));

/** @type {RegExp[]} */
const INFRA_PATTERNS = [
  /appium/i,
  /webdriver/i,
  /uiautomator/i,
  /econnrefused/i,
  /socket hang up/i,
  /session.*not created/i,
  /invalid session/i,
  /device offline/i,
  /adb exec/i,
  /instrumentation/i,
  /cannot be proxied/i,
  /connection refused/i,
  /appium открыл/i,
  /нет apk/i,
  /не заданы app_package/i,
  /подключён не тот телефон/i,
  /превышен timeout теста/i,
];

/** @type {Record<TestItFailureCategory, string>} */
export const TEST_IT_FAILURE_LABELS = {
  InfrastructureDefect: 'инфраструктура',
  ProductDefect: 'продукт',
  TestDefect: 'автотест',
};

/**
 * @param {import('mocha').Test} test
 * @param {Error | undefined} error
 * @returns {TestItFailureCategory}
 */
export function resolveFailureCategory(test, error) {
  const ctx = /** @type {Record<string, unknown>} */ (test.ctx ?? test);
  const override = ctx.failureCategory ?? ctx.failureReason;

  if (typeof override === 'string' && VALID_CATEGORIES.has(override)) {
    return /** @type {TestItFailureCategory} */ (override);
  }

  const failure = error ?? test.err;
  const combined = `${failure?.message ?? ''}\n${failure?.stack ?? ''}`;

  if (INFRA_PATTERNS.some((pattern) => pattern.test(combined))) {
    return TEST_IT_FAILURE.Infrastructure;
  }

  // Любое падение шага/check/assert в нашем коде — дефект автотеста, если не инфра.
  return TEST_IT_FAILURE.Autotest;
}
