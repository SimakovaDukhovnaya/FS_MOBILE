import { createRequire } from 'module';
import { isTestItEnabled } from './testit.js';
import { TEST_IT_FAILURE } from './testit-failure.js';

const require = createRequire(import.meta.url);
const TestitApiClient = require('testit-api-client');

/** @type {Map<string, string> | null} */
let reasonIdByCategory = null;

/**
 * @param {string} url
 * @param {string} token
 */
function configureApiClient(url, token) {
  const client = TestitApiClient.ApiClient.instance;
  client.basePath = url;
  const auth = client.authentications['Bearer or PrivateToken'];
  auth.apiKeyPrefix = 'PrivateToken';
  auth.apiKey = token;
}

/**
 * @param {Array<{ id: string; name?: string; isDeleted?: boolean; failureCategory?: string; projects?: Array<{ id: string }> }>} classes
 * @param {string} projectId
 * @param {string} failureCategory
 * @returns {string | undefined}
 */
function pickFailureClassId(classes, projectId, failureCategory) {
  const active = classes.filter((item) => !item.isDeleted && item.failureCategory === failureCategory);

  const forProject = active.filter((item) =>
    item.projects?.some((project) => project.id === projectId)
  );
  if (forProject.length > 0) {
    return forProject[0].id;
  }

  const byName = active.find((item) => item.name === failureCategory);
  if (byName) {
    return byName.id;
  }

  return active[0]?.id;
}

/**
 * @returns {Promise<Map<string, string>>}
 */
export async function loadFailureClassIds() {
  if (reasonIdByCategory) {
    return reasonIdByCategory;
  }

  if (!isTestItEnabled()) {
    reasonIdByCategory = new Map();
    return reasonIdByCategory;
  }

  configureApiClient(process.env.TMS_URL, process.env.TMS_PRIVATE_TOKEN);

  const projectId = process.env.TMS_PROJECT_ID;
  const projectsApi = new TestitApiClient.ProjectsApi();
  const response = await projectsApi.apiV2ProjectsIdFailureClassesGet(projectId);
  const classes = /** @type {Array<Record<string, unknown>>} */ (response?.body ?? response ?? []);

  /** @type {Map<string, string>} */
  const map = new Map();

  const envOverrides = {
    [TEST_IT_FAILURE.Infrastructure]: process.env.TMS_FAILURE_CLASS_INFRA,
    [TEST_IT_FAILURE.Product]: process.env.TMS_FAILURE_CLASS_PRODUCT,
    [TEST_IT_FAILURE.Autotest]: process.env.TMS_FAILURE_CLASS_AUTOTEST,
  };

  for (const category of Object.values(TEST_IT_FAILURE)) {
    const envId = envOverrides[category]?.trim();
    if (envId) {
      map.set(category, envId);
      continue;
    }

    const classId = pickFailureClassId(classes, projectId, category);
    if (classId) {
      map.set(category, classId);
    }
  }

  reasonIdByCategory = map;
  return map;
}

/**
 * @param {string} failureCategory
 * @returns {Promise<string | undefined>}
 */
export async function resolveResultReasonId(failureCategory) {
  const map = await loadFailureClassIds();
  return map.get(failureCategory);
}

/**
 * @param {import('testit-js-commons').BaseStrategy} activeStrategy
 * @param {string} runId
 * @param {string} testResultId
 * @param {string} resultReasonId
 * @param {string | undefined} comment
 */
export async function assignFailureClassToResult(
  activeStrategy,
  runId,
  testResultId,
  resultReasonId,
  comment
) {
  const testRunsApi = activeStrategy.client.testRuns._client;

  await testRunsApi.apiV2TestRunsIdTestResultsBulkPut(runId, {
    testRunTestResultsPartialBulkSetModel: {
      selector: {
        testResultIdsExtractionModel: {
          include: [testResultId],
          exclude: [],
        },
      },
      resultReasonIds: [resultReasonId],
      ...(comment ? { comment } : {}),
    },
  });
}
