/**
 * Test IT включён, когда заданы URL, токен и оба UUID из DevTools.
 */
export function isTestItEnabled() {
  return (
    Boolean(process.env.TMS_URL) &&
    Boolean(process.env.TMS_PRIVATE_TOKEN) &&
    Boolean(process.env.TMS_PROJECT_ID) &&
    Boolean(process.env.TMS_CONFIGURATION_ID)
  );
}
