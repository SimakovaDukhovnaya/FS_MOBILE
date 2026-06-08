/** @type {string[]} */
const lines = [];

/**
 * @param {{ platform?: string, device?: string, spec?: string }} [meta]
 */
export function initReport(meta = {}) {
  lines.length = 0;

  const parts = ['<b>FSMobile</b>'];
  if (meta.platform) {
    parts.push(`Platform: ${meta.platform}`);
  }
  if (meta.device) {
    parts.push(`Device: ${meta.device}`);
  }
  if (meta.spec) {
    parts.push(`Spec: ${meta.spec}`);
  }

  lines.push(parts.join('\n'));
}

/**
 * @param {string} line
 */
export function appendReport(line) {
  lines.push(line);
}

/**
 * @returns {string}
 */
export function getReport() {
  return lines.join('\n');
}

export function clearReport() {
  lines.length = 0;
}
