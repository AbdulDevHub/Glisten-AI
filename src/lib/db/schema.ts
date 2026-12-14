import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Relative path: drizzle-kit loads this file without the `@/` alias.
import type { CritiqueIssue } from "../critic/types";

/*
 * Better Auth's core tables (user, session, account, verification), then the
 * product tables. Auth field names match what Better Auth 1.7 expects; change
 * them only together with the auth config.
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

/* Product tables (phase 4: critic). */

export const project = pgTable(
  "project",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("project_user_id_idx").on(table.userId)],
);

export const critique = pgTable(
  "critique",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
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
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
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

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  projects: many(project),
}));

export const projectRelations = relations(project, ({ one, many }) => ({
  user: one(user, { fields: [project.userId], references: [user.id] }),
  critiques: many(critique),
  generations: many(generation),
}));

export const generationRelations = relations(generation, ({ one, many }) => ({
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
  }),
);

export const critiqueRelations = relations(critique, ({ one, many }) => ({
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
