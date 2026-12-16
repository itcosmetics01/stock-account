/**
 * The httpOnly cookie that holds the session JWT. The API sets and verifies it; the web app's
 * proxy only checks that it exists before showing signed-in pages.
 */
export const SESSION_COOKIE_NAME = "ss_session";
