/**
 * @returns {Promise<string>}
 */
export async function getClipboardText(driver = browser) {
  try {
    const encoded = await driver.getClipboard();
    if (!encoded) {
      return '';
    }

    return Buffer.from(encoded, 'base64').toString('utf-8').trim();
  } catch {
    return '';
  }
}
