import { dismissInterruptionsWithRetry } from './interruptions.js';
import { getLoginCredentials } from './env.js';
import { HomeScreen, LoginScreen, ProfileScreen } from '../page-objects/index.js';

/**
 * Вход по LOGIN_EMAIL / LOGIN_PASSWORD из .env, если сессия не активна.
 */
export async function ensureLoggedIn() {
  const credentials = getLoginCredentials();
  if (!credentials) {
    throw new Error(
      'Для авторизации задайте LOGIN_EMAIL и LOGIN_PASSWORD в .env (скопируйте из .env.example).'
    );
  }

  const profile = new ProfileScreen();
  const login = new LoginScreen();
  const home = new HomeScreen();

  await dismissInterruptionsWithRetry();

  await profile.openTab();
  await dismissInterruptionsWithRetry();

  if (await profile.isLoggedIn()) {
    await home.waitForLoaded();
    return;
  }

  await profile.openLoginIfNeeded();
  await login.loginWithEmail(credentials.email, credentials.password);
  await dismissInterruptionsWithRetry();

  await profile.openTab();
  const loggedIn = await profile.isLoggedIn();
  if (!loggedIn) {
    console.warn(
      '[auth] Маркеры авторизации не найдены в UI — продолжаем (RN без accessibility).'
    );
  }

  await home.waitForLoaded();
}
