import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// Relative paths: drizzle-kit loads this file without the `@/` alias.
import type { Allocation } from "../billing/costs";
import type { CritiqueIssue } from "../critic/types";

/*
 * Better Auth's tables (user, session, account, verification, and for teams
 * organization, member, invitation), then the product tables. Auth field names
 * match what Better Auth 1.7 expects; change them only together with the auth
 * config.
 */

const createdAt = () => timestamp("created_at").defaultNow().notNull();
const updatedAt = () =>
  timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull();

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The team that's open; null is the personal workspace. */
    activeOrganizationId: text("active_organization_id"),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/** Better Auth's request counts, shared by every server (see auth.ts). */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/*
 * Phase 7: teams (Better Auth's organization plugin). Product tables point at
 * a team with a nullable `organization_id`; null means someone's own.
 */

export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"),
  metadata: text("metadata"),
  createdAt: createdAt(),
});

const organizationId = () =>
  text("organization_id").references(() => organization.id, {
    onDelete: "cascade",
  });

export const member = pgTable(
  "member",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "admin", "member"] })
      .default("member")
      .notNull(),
    /** Ours, not Better Auth's: user_settings.run_with for this team. */
    runWith: text("run_with", {
      enum: ["credits", "anthropic", "openai", "gemini"],
    })
      .default("credits")
      .notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("member_organization_id_user_id_idx").on(
      table.organizationId,
      table.userId,
    ),
    index("member_user_id_idx").on(table.userId),
  ],
);

export const invitation = pgTable(
  "invitation",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId().notNull(),
    email: text("email").notNull(),
    role: text("role", { enum: ["owner", "admin", "member"] }),
    /** pending, accepted, rejected or canceled. */
    status: text("status").default("pending").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [
    index("invitation_organization_id_idx").on(table.organizationId),
    index("invitation_email_idx").on(table.email),
  ],
);

/* Product tables (phase 4: critic). */

/**
 * Who made something. Cleared when they delete their account, so their work in
 * a team stays. Their own projects are deleted with them (lib/deletion.ts).
 */
const authorId = () =>
  text("user_id").references(() => user.id, { onDelete: "set null" });

export const project = pgTable(
  "project",
  {
    id: text("id").primaryKey(),
    userId: authorId(),
    /** The team it's shared with. Its critiques and generations follow it. */
    organizationId: organizationId(),
    name: text("name").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("project_user_id_idx").on(table.userId),
    index("project_organization_id_idx").on(table.organizationId),
    // A project is someone's own or a team's, so it can't be left ownerless.
    check(
      "project_owner_check",
      sql`num_nonnulls(${table.userId}, ${table.organizationId}) >= 1`,
    ),
  ],
);

export const critique = pgTable(
  "critique",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: authorId(),
    source: text("source", { enum: ["upload", "url"] }).notNull(),
    sourceUrl: text("source_url"),
    status: text("status", { enum: ["running", "done", "failed"] })
      .default("running")
      .notNull(),
    model: text("model").notNull(),
    score: integer("score"),
    summary: text("summary"),
    issues: jsonb("issues").$type<CritiqueIssue[]>(),
    error: text("error"),
    createdAt: createdAt(),
  },
  (table) => [
    index("critique_project_id_idx").on(table.projectId),
    index("critique_user_id_idx").on(table.userId),
  ],
);

export const critiqueImage = pgTable(
  "critique_image",
  {
    id: text("id").primaryKey(),
    critiqueId: text("critique_id")
      .notNull()
      .references(() => critique.id, { onDelete: "cascade" }),
    viewport: text("viewport", {
      enum: ["upload", "desktop", "mobile"],
    }).notNull(),
    blobPathname: text("blob_pathname").notNull(),
    contentType: text("content_type").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [index("critique_image_critique_id_idx").on(table.critiqueId)],
);

/* Phase 5: generator. A generation is a chat; each request adds a version. */

export const generation = pgTable(
  "generation",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: authorId(),
    /** Set when it was started with "Fix with AI". */
    critiqueId: text("critique_id").references(() => critique.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("generation_project_id_idx").on(table.projectId),
    index("generation_user_id_idx").on(table.userId),
  ],
);

export const generationVersion = pgTable(
  "generation_version",
  {
    id: text("id").primaryKey(),
    generationId: text("generation_id")
      .notNull()
      .references(() => generation.id, { onDelete: "cascade" }),
    /** Who asked for it. Only they can start it. */
    userId: authorId(),
    /** 1, 2, 3… in the order they were asked for. */
    number: integer("number").notNull(),
    /** The version number this one changed; null for the first. */
    baseNumber: integer("base_number"),
    prompt: text("prompt").notNull(),
    /** The AI's one-line note about what it built or changed. */
    reply: text("reply"),
    code: text("code"),
    status: text("status", {
      enum: ["queued", "running", "done", "failed", "stopped"],
    })
      .default("running")
      .notNull(),
    model: text("model").notNull(),
    error: text("error"),
    referencePathname: text("reference_pathname"),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("generation_version_number_idx").on(
      table.generationId,
      table.number,
    ),
  ],
);

/*
 * Phase 6: billing and own API keys. `livemode` separates Stripe's test mode
 * from real payments, so test credits can't be spent once Stripe is live.
 * Customers, plans and credits belong to one person or to one team.
 */

const billedUserId = () =>
  text("user_id").references(() => user.id, { onDelete: "cascade" });

const oneOwner = (
  name: string,
  table: { userId: AnyPgColumn; organizationId: AnyPgColumn },
) =>
  check(name, sql`num_nonnulls(${table.userId}, ${table.organizationId}) = 1`);

export const billingCustomer = pgTable(
  "billing_customer",
  {
    stripeCustomerId: text("stripe_customer_id").primaryKey(),
    userId: billedUserId(),
    organizationId: organizationId(),
    livemode: boolean("livemode").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("billing_customer_user_id_livemode_idx").on(
      table.userId,
      table.livemode,
    ),
    uniqueIndex("billing_customer_organization_id_livemode_idx").on(
      table.organizationId,
      table.livemode,
    ),
    oneOwner("billing_customer_owner_check", table),
  ],
);

export const subscription = pgTable(
  "subscription",
  {
    /** Stripe's subscription ID. */
    id: text("id").primaryKey(),
    userId: billedUserId(),
    organizationId: organizationId(),
    livemode: boolean("livemode").notNull(),
    plan: text("plan", { enum: ["pro", "team"] }).notNull(),
    /** Always 1 for Pro. */
    seats: integer("seats").default(1).notNull(),
    /** Stripe's status, such as active, past_due or canceled. */
    status: text("status").notNull(),
    periodEnd: timestamp("period_end").notNull(),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("subscription_user_id_idx").on(table.userId),
    index("subscription_organization_id_idx").on(table.organizationId),
    oneOwner("subscription_owner_check", table),
  ],
);

/** Credits received: a month of a plan, seats added mid-month, or a top-up. */
export const creditGrant = pgTable(
  "credit_grant",
  {
    id: text("id").primaryKey(),
    userId: billedUserId(),
    organizationId: organizationId(),
    livemode: boolean("livemode").notNull(),
    kind: text("kind", { enum: ["plan", "topup"] }).notNull(),
    amount: integer("amount").notNull(),
    remaining: integer("remaining").notNull(),
    /** Null means the credits don't expire. */
    expiresAt: timestamp("expires_at"),
    /** The paid invoice or checkout; unique, so a payment grants once. */
    stripeRef: text("stripe_ref").notNull().unique(),
    paymentIntentId: text("payment_intent_id"),
    createdAt: createdAt(),
  },
  (table) => [
    index("credit_grant_user_id_idx").on(table.userId),
    index("credit_grant_organization_id_idx").on(table.organizationId),
    oneOwner("credit_grant_owner_check", table),
    check("credit_grant_remaining_check", sql`${table.remaining} >= 0`),
  ],
);

/** One row per AI run, hosted or on someone's own key. */
export const usage = pgTable(
  "usage",
  {
    id: text("id").primaryKey(),
    /** Who ran it. Rows outlive the person, so limits still count them. */
    userId: authorId(),
    /** The team it ran in and whose credits paid; null is personal. */
    organizationId: organizationId(),
    action: text("action", {
      enum: ["critique", "generate", "tweak"],
    }).notNull(),
    /** The critique or generation version it paid for. */
    runId: text("run_id").notNull(),
    source: text("source", {
      enum: ["credits", "anthropic", "openai", "gemini"],
    }).notNull(),
    credits: integer("credits").notNull(),
    /** Images it stores: 1 for an upload, 2 for a website. */
    images: integer("images").default(0).notNull(),
    /** Which grants paid, so a refund goes back to the same ones. */
    allocations: jsonb("allocations").$type<Allocation[]>().notNull(),
    /** Held while running, then kept (charged) or refunded. */
    status: text("status", { enum: ["held", "kept", "refunded"] })
      .default("held")
      .notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: createdAt(),
  },
  (table) => [
    index("usage_user_id_created_at_idx").on(table.userId, table.createdAt),
    index("usage_organization_id_created_at_idx").on(
      table.organizationId,
      table.createdAt,
    ),
  ],
);

/** People's own provider keys, encrypted (see src/lib/keys). */
export const apiKey = pgTable(
  "api_key",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    provider: text("provider", {
      enum: ["anthropic", "openai", "gemini"],
    }).notNull(),
    encryptedKey: text("encrypted_key").notNull(),
    lastFour: text("last_four").notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.provider] })],
);

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** What pays for runs in the personal workspace; teams use member.run_with. */
  runWith: text("run_with", {
    enum: ["credits", "anthropic", "openai", "gemini"],
  })
    .default("credits")
    .notNull(),
});

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  projects: many(project),
}));

export const memberRelations = relations(member, ({ one }) => ({
  user: one(user, { fields: [member.userId], references: [user.id] }),
  organization: one(organization, {
    fields: [member.organizationId],
    references: [organization.id],
  }),
}));

export const usageRelations = relations(usage, ({ one }) => ({
  user: one(user, { fields: [usage.userId], references: [user.id] }),
}));

export const projectRelations = relations(project, ({ one, many }) => ({
  user: one(user, { fields: [project.userId], references: [user.id] }),
  critiques: many(critique),
  generations: many(generation),
}));

export const generationRelations = relations(generation, ({ one, many }) => ({
  user: one(user, { fields: [generation.userId], references: [user.id] }),
  project: one(project, {
    fields: [generation.projectId],
    references: [project.id],
  }),
  versions: many(generationVersion),
}));

export const generationVersionRelations = relations(
  generationVersion,
  ({ one }) => ({
    generation: one(generation, {
      fields: [generationVersion.generationId],
      references: [generation.id],
    }),
    user: one(user, {
      fields: [generationVersion.userId],
      references: [user.id],
    }),
  }),
);

export const critiqueRelations = relations(critique, ({ one, many }) => ({
  user: one(user, { fields: [critique.userId], references: [user.id] }),
  project: one(project, {
    fields: [critique.projectId],
    references: [project.id],
  }),
  images: many(critiqueImage),
}));

export const critiqueImageRelations = relations(critiqueImage, ({ one }) => ({
  critique: one(critique, {
    fields: [critiqueImage.critiqueId],
    references: [critique.id],
  }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));
