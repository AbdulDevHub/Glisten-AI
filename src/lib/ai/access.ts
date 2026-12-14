/**
 * Until launch, only emails in CRITIC_ALLOWED_EMAILS may run the critic and
 * generator (with credits or their own key) or buy anything.
 */
export function canUseAi(email: string | null | undefined) {
  if (!email) return false;
  const allowed = (process.env.CRITIC_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}
