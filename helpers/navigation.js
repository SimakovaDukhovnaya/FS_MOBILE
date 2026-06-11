import { tapAtRatio } from './gestures.js';

/** Нижняя навигация Fun&Sun (1080x2400, empiric): 5 вкладок */
export const BOTTOM_NAV_Y = 0.96;

export const BOTTOM_TABS = {
  search: { x: 0.1, y: BOTTOM_NAV_Y },
  favorites: { x: 0.3, y: BOTTOM_NAV_Y },
  trips: { x: 0.5, y: BOTTOM_NAV_Y },
  support: { x: 0.7, y: BOTTOM_NAV_Y },
  profile: { x: 0.9, y: BOTTOM_NAV_Y },
};

/**
 * @param {import('webdriverio').Browser} driver
 * @param {'search' | 'favorites' | 'trips' | 'support' | 'profile'} tab
 */
export async function tapBottomTab(driver, tab) {
  return tapAtRatio(driver, BOTTOM_TABS[tab]);
}
