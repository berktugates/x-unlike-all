/**
 * X (Twitter) Selectors - Centralized for easy maintenance
 * 2026 Compatible Locators
 */
export const X_SELECTORS = {
  // Primary target for unliking
  UNLIKE_BUTTON: 'div[data-testid="unlike"]',
  
  // Likes tab on profile
  LIKES_TAB_LINK: (username: string) => `a[href="/${username}/likes"]`,
  
  // Error / Rate limit indicators
  TOAST_MESSAGE: 'div[data-testid="toast"]',
  RATE_LIMIT_TEXT: 'Retry again in', // Partial text for rate limits
  
  // Navigation
  PROFILE_MENU: 'a[data-testid="AppTabBar_Profile_Link"]',
  
  // List indicators
  TIMELINE: 'div[data-testid="primaryColumn"]',
  CELL_INNER_DIV: 'div[data-testid="cellInnerDiv"]',
};
