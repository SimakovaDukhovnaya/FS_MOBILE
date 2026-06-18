import { createRequire } from 'module';
import { isTestItEnabled } from './testit.js';

const require = createRequire(import.meta.url);
const TestitApiClient = require('testit-api-client');

/** @type {Map<string, string>} */
const nameByWorkItemId = new Map();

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
 * @param {string} workItemId
 * @returns {Promise<string | undefined>}
 */
export async function getWorkItemName(workItemId) {
  const cached = nameByWorkItemId.get(workItemId);
  if (cached) {
    return cached;
  }

  if (!isTestItEnabled()) {
    return undefined;
  }

  configureApiClient(process.env.TMS_URL, process.env.TMS_PRIVATE_TOKEN);

  const api = new TestitApiClient.WorkItemsApi();
  const response = await api.getWorkItemById(workItemId);
  const name = /** @type {{ name?: string }} */ (response?.body ?? response)?.name;

  if (name) {
    nameByWorkItemId.set(workItemId, name);
  }

  return name;
}

/**
 * @param {string[]} workItemIds
 * @returns {Promise<string | undefined>}
 */
export async function getPrimaryWorkItemName(workItemIds) {
  const firstId = workItemIds.find(Boolean);
  if (!firstId) {
    return undefined;
  }

  return getWorkItemName(firstId);
}
