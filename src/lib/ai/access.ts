/**
 * Who may use what. Strangers can use the critic and generator with their own
 * key once OPEN_TO_EVERYONE is "true". Buying plans and creating teams stay
 * with the approved emails until payments open.
 */
export function isOpen() {
  return process.env.OPEN_TO_EVERYONE === "true";
}

export function approvedEmails() {
  return (process.env.CRITIC_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

/** Approved people: they can buy, create teams, and have higher limits. */
export function canBuy(email: string | null | undefined) {
  return Boolean(email) && approvedEmails().includes(email!.toLowerCase());
}

export function canUseTools(email: string | null | undefined) {
  return isOpen() || canBuy(email);
}
