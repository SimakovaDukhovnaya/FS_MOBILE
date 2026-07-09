import { uiPause } from '../visual.js';
import { HomeScreen, LocaleScreen, OnboardingScreen } from '../../page-objects/index.js';

/**
 * Локаль → онбординг → главный экран → тултип-тур.
 *
 * @param {import('webdriverio').Browser} driver
 */
export async function bootstrapToHome(driver = browser) {
  const locale = new LocaleScreen();
  const onboarding = new OnboardingScreen();
  const home = new HomeScreen();

  await uiPause(driver, 'ждём экран локали');
  await locale.waitForReady(120000);
  const continueTap = await locale.tapContinue();
  await locale.waitForDismissed(20000);

  await uiPause(driver, 'ждём онбординг');
  await onboarding.waitForReady(30000);
  const startTap = await onboarding.completeOnboarding();
  await onboarding.waitForDismissed(20000);

  await uiPause(driver, 'ждём главный экран');
  await home.waitForLoaded(45000);
  const homeLoaded = await home.isLoaded();
  const tooltipTaps = await home.completeTooltipTour(15000);

  return {
    home,
    locale,
    onboarding,
    continueTap,
    startTap,
    homeLoaded,
    tooltipTaps,
  };
}
