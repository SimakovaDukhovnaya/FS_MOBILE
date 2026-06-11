import { ensureLoggedIn } from './auth.js';
import { dismissInterruptionsWithRetry } from './interruptions.js';
import { HomeScreen, LocaleScreen } from '../page-objects/index.js';

/**
 * Запуск приложения → экран локали → главный экран.
 */
export async function bootstrapToHome() {
  const locale = new LocaleScreen();
  const home = new HomeScreen();

  await locale.waitForLoaded(45000);
  await dismissInterruptionsWithRetry();

  await locale.completeOnboarding();
  await dismissInterruptionsWithRetry();

  await home.waitForLoaded(30000);
  await dismissInterruptionsWithRetry();
  return home;
}

/**
 * Главный экран + авторизация тестовой учёткой из .env.
 */
export async function bootstrapToAuthorizedHome() {
  const home = await bootstrapToHome();
  await ensureLoggedIn();
  return home;
}
