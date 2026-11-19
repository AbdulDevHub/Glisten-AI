/**
 * Until billing ships (phase 6), hosted critiques run on the owner's
 * Anthropic key, so only emails in CRITIC_ALLOWED_EMAILS may start one.
 */
export function canUseHostedCritic(email: string | null | undefined) {
  if (!email) return false;
  const allowed = (process.env.CRITIC_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}
