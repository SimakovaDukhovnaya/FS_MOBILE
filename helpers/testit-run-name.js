import fs from 'fs';
import path from 'path';
import { rootDir } from './load-env.js';

/**
 * @param {string} specPath
 * @returns {string | undefined}
 */
export function suiteNameFromSpec(specPath) {
  const absolutePath = path.isAbsolute(specPath)
    ? specPath
    : path.join(rootDir, specPath.replace(/^\.\//, ''));

  if (!fs.existsSync(absolutePath)) {
    return undefined;
  }

  const content = fs.readFileSync(absolutePath, 'utf8');
  const match = content.match(/describe\s*\(\s*['"`]([^'"`]+)['"`]/);

  return match?.[1];
}

/**
 * Имя прогона = общий сьюt (describe). Внутри прогона каждый it — отдельный автотест.
 *
 * @returns {string | undefined}
 */
export function resolveSuiteRunName() {
  const fromEnv = process.env.TMS_TEST_RUN_NAME?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  const specPath = process.env.TMS_SPEC_PATH?.trim();
  if (!specPath) {
    return undefined;
  }

  return suiteNameFromSpec(specPath);
}

/**
 * @param {string[]} specs
 */
export function applySuiteRunNameFromSpecs(specs) {
  if (specs[0]) {
    process.env.TMS_SPEC_PATH = specs[0];
  }

  if (process.env.TMS_TEST_RUN_NAME?.trim()) {
    return;
  }

  if (specs.length !== 1) {
    return;
  }

  const absolutePath = path.isAbsolute(specs[0])
    ? specs[0]
    : path.join(rootDir, specs[0].replace(/^\.\//, ''));

  if (fs.existsSync(absolutePath)) {
    const content = fs.readFileSync(absolutePath, 'utf8');
    if (content.includes('applyTestItRunName(')) {
      return;
    }
  }

  const suiteName = suiteNameFromSpec(specs[0]);
  if (suiteName) {
    process.env.TMS_TEST_RUN_NAME = suiteName;
  }
}
