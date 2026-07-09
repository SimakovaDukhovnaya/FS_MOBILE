/** @typedef {'Passed' | 'Failed' | 'Skipped'} TestItOutcome */

/**
 * @typedef {Object} RecordedStep
 * @property {string} title
 * @property {TestItOutcome} outcome
 * @property {Date} startedOn
 * @property {Date} completedOn
 * @property {number} duration
 * @property {string} [message]
 */

/** @type {RecordedStep[]} */
let recordedSteps = [];

export function beginTestItStepRecording() {
  recordedSteps = [];
}

export function clearTestItStepRecording() {
  recordedSteps = [];
}

/**
 * @param {string} label
 * @param {number | 'precondition'} testItStep
 * @returns {string}
 */
export function formatTestItStepTitle(label, testItStep) {
  if (testItStep === 0 || testItStep === 'precondition') {
    return `Шаг 0. ${label}`;
  }

  return `Шаг ${testItStep}. ${label}`;
}

/**
 * @template T
 * @param {string} title
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function runRecordedStep(title, fn) {
  const startedOn = new Date();
  const startedMs = Date.now();

  try {
    const result = await fn();
    recordedSteps.push({
      title,
      outcome: 'Passed',
      startedOn,
      completedOn: new Date(),
      duration: Date.now() - startedMs,
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    recordedSteps.push({
      title,
      outcome: 'Failed',
      startedOn,
      completedOn: new Date(),
      duration: Date.now() - startedMs,
      message,
    });
    throw error;
  }
}

/**
 * @returns {RecordedStep[]}
 */
export function getRecordedTestItSteps() {
  return recordedSteps;
}

/**
 * @returns {Array<{ title: string }>}
 */
export function toTestItStepDefinitions() {
  return recordedSteps.map(({ title }) => ({ title }));
}

/**
 * @returns {Array<Record<string, unknown>>}
 */
export function toTestItStepResults() {
  return recordedSteps.map((step) => ({
    title: step.title,
    outcome: step.outcome,
    startedOn: step.startedOn,
    completedOn: step.completedOn,
    duration: step.duration,
    ...(step.message ? { description: step.message.split('\n')[0] } : {}),
  }));
}

/**
 * Дополняет результат планом шагов — не пройденные помечаются Skipped.
 *
 * @param {string[]} plannedTitles
 * @param {Array<Record<string, unknown>>} executedResults
 * @returns {Array<Record<string, unknown>>}
 */
export function mergePlannedStepResults(plannedTitles, executedResults) {
  const executedByTitle = new Map(
    executedResults.map((step) => [/** @type {string} */ (step.title), step]),
  );

  return plannedTitles.map((title) => {
    const executed = executedByTitle.get(title);
    if (executed) {
      return executed;
    }

    const now = new Date();
    return {
      title,
      outcome: 'Skipped',
      startedOn: now,
      completedOn: now,
      duration: 0,
    };
  });
}

/**
 * @param {string[]} plannedTitles
 * @returns {Array<{ title: string }>}
 */
export function plannedStepDefinitions(plannedTitles) {
  return plannedTitles.map((title) => ({ title }));
}
