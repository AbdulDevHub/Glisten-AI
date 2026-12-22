import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { organization } from "better-auth/plugins/organization";
import { and, count, gt, sql } from "drizzle-orm";

import { canBuy } from "@/lib/ai/access";
import { socialProviderConfig } from "@/lib/auth-providers";
import { db, schema } from "@/lib/db";
import { isEmailConfigured, sendEmail } from "@/lib/email";

const socialProviders = Object.fromEntries(
  Object.entries(socialProviderConfig)
    .filter(([, p]) => p.clientId && p.clientSecret)
    .map(([id, p]) => [
      id,
      { clientId: p.clientId!, clientSecret: p.clientSecret! },
    ]),
);

/** Teams. lib/teams.ts adds the seat and payment rules. */
const teams = organization({
  allowUserToCreateOrganization: ({ email }) => canBuy(email),
  organizationLimit: 10,
  invitationExpiresIn: 7 * 24 * 60 * 60,
  // An invite can only be accepted from the address it was sent to.
  requireEmailVerificationOnInvitation: true,
  // lib/deletion.ts does it, with the plan and the images.
  disableOrganizationDeletion: true,
});

/** Better Auth's own team URLs, which know nothing about seats or plans. */
const teamPaths = Object.values(teams.endpoints).flatMap(({ path }) =>
  path ? [path] : [],
);

/**
 * Stops someone else's inbox being filled with sign-in links. Higher than one
 * visitor can ask for (rateLimit below), so nobody can lock another person out.
 */
const MAX_LINKS_PER_EMAIL = 10;

async function assertFewLinks(email: string) {
  const address = `"email":${JSON.stringify(email.toLowerCase())}`;
  const [recent] = await db
    .select({ count: count() })
    .from(schema.verification)
    .where(
      and(
        gt(schema.verification.expiresAt, new Date()),
        sql`position(${address} in lower(${schema.verification.value})) > 0`,
      ),
    );
  // The new link is already saved, so it's in the count.
  if (recent.count > MAX_LINKS_PER_EMAIL) {
    throw new APIError("TOO_MANY_REQUESTS", {
      message: "We've sent enough links to that address. Try again later.",
    });
  }
}

/** Server-side auth: magic link email plus GitHub/Google when configured. */
export const auth = betterAuth({
  appName: "Glisten AI",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  socialProviders,
  // For failures so early that Better Auth can't read our own error address.
  onAPIError: { errorURL: "/sign-in" },
  // On in production only. Kept in the database, so every server sees it.
  rateLimit: {
    storage: "database",
    customRules: {
      "/sign-in/magic-link": { window: 15 * 60, max: 5 },
      "/sign-in/social": { window: 60, max: 10 },
    },
  },
  // Only switches off the web endpoints: auth.api.* still works on the server.
  disabledPaths: teamPaths,
  plugins: [
    teams,
    magicLink({
      expiresIn: 60 * 10,
      sendMagicLink: async ({ email, url }) => {
        await assertFewLinks(email);
        if (!isEmailConfigured()) {
          if (process.env.NODE_ENV !== "production") {
            // Local development without Resend: print the link instead.
            console.info(`\n[auth] Magic link for ${email}:\n${url}\n`);
            return;
          }
          throw new APIError("SERVICE_UNAVAILABLE", {
            message: "Email sign-in isn't connected yet. Please try later.",
          });
        }
        await sendEmail({
          to: email,
          subject: "Your Glisten AI sign-in link",
          text: `Sign in to Glisten AI:\n\n${url}\n\nThis link expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
        });
      },
    }),
    nextCookies(), // must stay last
  ],
});

export type Session = typeof auth.$Infer.Session;
