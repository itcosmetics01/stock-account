import { useMe } from "@/service/session/getMe";

/**
 * Whether the signed-in user is an owner. Hides owner-only actions (delete, settings, export) from
 * staff. The API enforces the same rule, so this is only about not showing buttons that would fail.
 */
export const useIsOwner = (): boolean => useMe().data?.user.role === "OWNER";
