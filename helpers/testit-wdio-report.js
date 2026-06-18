import { createRequire } from 'module';
import path from 'path';
import { isTestItEnabled } from './testit.js';
import { rootDir } from './load-env.js';
import {
  resolveFailureCategory,
  TEST_IT_FAILURE_LABELS,
} from './testit-failure.js';
import {
  assignFailureClassToResult,
  resolveResultReasonId,
} from './testit-failure-classes.js';
import { resolveSuiteRunName } from './testit-run-name.js';
import {
  clearTestItStepRecording,
  mergePlannedStepResults,
  plannedStepDefinitions,
  toTestItStepDefinitions,
  toTestItStepResults,
} from './testit-steps.js';
import { getPrimaryWorkItemName } from './testit-work-item.js';

const require = createRequire(import.meta.url);
const { ConfigComposer, StrategyFactory, Utils } = require('testit-js-commons');

/** @type {import('testit-js-commons').BaseStrategy | null} */
let strategy = null;

/** @type {string | null} */
let testRunId = null;

/** @type {Array<Record<string, unknown>>} */
let testRunResults = [];

/**
 * @returns {import('testit-js-commons').Config}
 */
function composeTestItConfig() {
  const syncStorageEnabled = process.env.TMS_SYNC_STORAGE_ENABLED === 'true';
  const testRunName = resolveSuiteRunName();

  return new ConfigComposer().compose({
    // Для одиночного WDIO-воркера sync-storage только мешает: InProgress без финального Failed.
    syncStorageEnabled,
    ...(testRunName ? { testRunName } : {}),
  });
}

/**
 * @param {import('mocha').Test} test
 * @param {{ error?: Error; passed?: boolean }} result
 * @returns {'Passed' | 'Failed' | 'Skipped'}
 */
function resolveOutcome(test, { error, passed }) {
  const failure = error ?? test.err;

  if (test.state === 'failed' || failure || passed === false) {
    return 'Failed';
  }

  if (test.state === 'pending' || test.pending) {
    return 'Skipped';
  }

  if (test.state === 'passed' || passed === true) {
    return 'Passed';
  }

  return 'Skipped';
}

/**
 * @param {string | undefined} file
 * @returns {string | undefined}
 */
function relativeSpecPath(file) {
  if (!file) {
    return undefined;
  }

  return path.relative(rootDir, file).replace(/\\/g, '/');
}

/**
 * @param {import('mocha').Test} test
 * @returns {Record<string, unknown>}
 */
function getTestContext(test) {
  return /** @type {Record<string, unknown>} */ (test.ctx ?? test);
}

/**
 * @param {import('mocha').Test} test
 * @returns {string}
 */
export function buildTestFullTitle(test) {
  /** @type {string[]} */
  const parts = [];
  let parent = test.parent;

  while (parent?.title) {
    parts.unshift(parent.title);
    parent = parent.parent;
  }

  if (test.title && parts[parts.length - 1] !== test.title) {
    parts.push(test.title);
  }

  return parts.join(' — ') || test.title || 'E2E прогон';
}

/**
 * @param {import('mocha').Test} test
 * @param {Record<string, unknown>} ctx
 * @returns {Promise<string>}
 */
async function resolveAutotestName(test, ctx) {
  const displayName = ctx.displayName ?? ctx.testCaseName;
  if (typeof displayName === 'string' && displayName.trim()) {
    return displayName.trim();
  }

  const workItemIds = ctx.workItemsIds ?? ctx.workItemIds;
  if (Array.isArray(workItemIds) && workItemIds.length > 0) {
    const workItemName = await getPrimaryWorkItemName(
      workItemIds.map((id) => String(id))
    );
    if (workItemName) {
      return workItemName;
    }
  }

  return test.title;
}

/**
 * @param {import('testit-js-commons').BaseStrategy} activeStrategy
 * @param {string} runId
 * @param {Array<Record<string, unknown>>} results
 */
async function sendTestRunResults(activeStrategy, runId, results) {
  const service = activeStrategy.client.testRuns;

  for (const result of results) {
    const model = service._converter.toOriginAutotestResult(result);
    model.outcome = service._converter.toOriginOutcome(result.outcome);

    if (result.outcome === 'Failed' && result.failureCategory) {
      model.failureReasonNames = [result.failureCategory];
    }

    try {
      await service.sendAutotestResultWithRetry(runId, model);

      if (result.outcome === 'Failed' && result.failureCategory) {
        const testResultId = service.testResultIdsByExternalId.get(result.autoTestExternalId);

        if (testResultId) {
          const resultReasonId =
            result.failureClassId ??
            (await resolveResultReasonId(
              /** @type {string} */ (result.failureCategory)
            ));

          if (resultReasonId) {
            await assignFailureClassToResult(
              activeStrategy,
              runId,
              testResultId,
              resultReasonId,
              /** @type {string | undefined} */ (result.message)
            );
            console.log(
              `[testit] категория ошибки: ${TEST_IT_FAILURE_LABELS[result.failureCategory] ?? result.failureCategory}`
            );
          } else {
            console.warn(
              `[testit] не найден класс ошибки для ${result.failureCategory} — виджет «Анализ категорий» будет пустым`
            );
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(
        `[testit] не удалось отправить результат ${result.autoTestExternalId}:`,
        message
      );
    }
  }
}

export async function startTestItRun() {
  if (!isTestItEnabled()) {
    return;
  }

  const config = composeTestItConfig();
  strategy = StrategyFactory.create(config);
  testRunResults = [];
  await strategy.setup();
  testRunId = await strategy.testRunId;
  const suiteName = config.testRunName ?? resolveSuiteRunName();
  console.log(
    `[testit] прогон создан: ${testRunId}${suiteName ? ` — «${suiteName}»` : ''} (sync-storage=${config.syncStorageEnabled ? 'on' : 'off'})`
  );
}

/**
 * @param {import('mocha').Test} test
 * @param {{ error?: Error; passed?: boolean }} result
 */
export async function reportTestItResult(test, { error, passed }) {
  if (!strategy) {
    return;
  }

  const ctx = getTestContext(test);
  const title = test.title;
  const autotestName = await resolveAutotestName(test, ctx);
  const fullTitle = buildTestFullTitle(test);
  const specPath = relativeSpecPath(test.file ?? test.parent?.file);
  const identity = specPath
    ? `${specPath}::${test.parent?.title ?? ''}::${title}`
    : title;
  const externalId = /** @type {string} */ (ctx.externalId ?? Utils.getHash(identity));
  const failure = error ?? test.err;
  const outcome = resolveOutcome(test, { error: failure, passed });
  const failureCategory = outcome === 'Failed' ? resolveFailureCategory(test, failure) : undefined;
  const failureClassId = /** @type {string | undefined} */ (ctx.failureClassId);
  const startedOn = new Date(Date.now() - (test.duration ?? 0));

  const failurePreview = failure?.message?.split('\n')[0];
  const categoryLabel =
    failureCategory && TEST_IT_FAILURE_LABELS[failureCategory]
      ? `, ${TEST_IT_FAILURE_LABELS[failureCategory]}`
      : '';

  const executedStepResults = toTestItStepResults();
  const plannedTitles = Array.isArray(ctx.testItPlannedSteps)
    ? ctx.testItPlannedSteps.map(String)
    : [];

  const stepResults =
    plannedTitles.length > 0
      ? mergePlannedStepResults(plannedTitles, executedStepResults)
      : executedStepResults;
  const stepDefinitions =
    plannedTitles.length > 0
      ? plannedStepDefinitions(plannedTitles)
      : toTestItStepDefinitions();
  const recordedStepCount = executedStepResults.length;

  console.log(
    `[testit] ${outcome}${categoryLabel}: ${autotestName}${failurePreview ? ` — ${failurePreview}` : ''}${recordedStepCount ? ` (${recordedStepCount} шагов)` : ''}`
  );

  const autotestPost = {
    externalId,
    name: autotestName,
    description: ctx.description,
    title: ctx.title,
    links: ctx.links,
    labels: Array.isArray(ctx.labels)
      ? ctx.labels.map((name) => ({ name: String(name) }))
      : undefined,
    tags: ctx.tags,
    namespace:
      /** @type {string | undefined} */ (ctx.nameSpace ?? ctx.namespace) ??
      (specPath ? Utils.getDir(specPath) : undefined),
    classname:
      /** @type {string | undefined} */ (ctx.className ?? ctx.classname) ??
      (specPath ? Utils.getFileName(specPath) : undefined),
    steps: stepDefinitions,
    setup: [],
    teardown: [],
    workItemIds: ctx.workItemsIds ?? ctx.workItemIds,
    externalKey: title,
  };

  await strategy.loadAutotest(autotestPost, outcome);

  testRunResults.push({
    autoTestExternalId: externalId,
    outcome,
    startedOn,
    completedOn: new Date(),
    duration: test.duration ?? 0,
    stepResults,
    setupResults: [],
    teardownResults: [],
    attachments: [],
    links: [],
    message: failure?.message,
    traces: failure?.stack,
    parameters: ctx.parameters,
    properties: {
      ...(typeof ctx.properties === 'object' && ctx.properties ? ctx.properties : {}),
      testTitle: fullTitle,
      testCaseName: autotestName,
      ...(failureCategory ? { failureCategory } : {}),
    },
    failureCategory,
    failureClassId,
  });

  clearTestItStepRecording();
}

export async function finishTestItRun() {
  if (!strategy) {
    return;
  }

  try {
    if (testRunResults.length > 0) {
      await sendTestRunResults(strategy, testRunId, testRunResults);

      const syncActive = Boolean(strategy.syncStorageRunner?.isActive?.());
      if (!syncActive && testRunId) {
        await strategy.client.testRuns.completeTestRun(testRunId);
      }
    }

    await strategy.teardown();

    const summary = testRunResults.reduce((acc, result) => {
      const key = /** @type {string} */ (result.outcome);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, /** @type {Record<string, number>} */ ({}));
    const breakdown = Object.entries(summary)
      .map(([outcome, count]) => `${outcome}: ${count}`)
      .join(', ');

    console.log(
      `[testit] отправлено результатов: ${testRunResults.length}${breakdown ? ` (${breakdown})` : ''}`
    );
    if (testRunId) {
      console.log(`[testit] прогон: ${process.env.TMS_URL}/projects/${process.env.TMS_PROJECT_ID}/test-runs/${testRunId}`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[testit] ошибка отправки результатов:', message);
  } finally {
    strategy = null;
    testRunId = null;
    testRunResults = [];
  }
}

/**
 * @param {string} title
 * @param {string[]} workItemsIds
 */
export async function reportSmokeTest(title, workItemsIds = []) {
  await startTestItRun();

  await reportTestItResult(
    {
      title,
      duration: 0,
      file: path.join(rootDir, 'tests/testit-smoke.spec.js'),
      ctx: { workItemsIds },
    },
    { passed: true }
  );

  await finishTestItRun();
}
