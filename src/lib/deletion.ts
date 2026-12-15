import "server-only";

import {
  and,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  sql,
  type SQL,
} from "drizzle-orm";

import type { Tx } from "@/lib/billing/account";
import { dropHold, STALE_AFTER_MS } from "@/lib/billing/credits";
import { deleteCustomer } from "@/lib/billing/stripe";
import { getCritique } from "@/lib/critic/queries";
import { deleteImages } from "@/lib/critic/storage";
import { db, schema } from "@/lib/db";
import { InputError } from "@/lib/errors";
import { getGeneration } from "@/lib/generator/queries";
import { stopQueued } from "@/lib/generator/run";
import { canManageBilling } from "@/lib/roles";
import {
  canDelete,
  canOpen,
  findWorkspace,
  projectIds,
  type Workspace,
} from "@/lib/workspaces";

/**
 * Deletes work, teams and accounts for good. Outside things go first (Stripe,
 * then images) and the rows last, so a deletion that fails halfway can be
 * tried again and never leaves a plan or an image nobody can reach.
 */

/** Deleting an account needs a recent sign-in, in case a device was left open. */
const FRESH_SIGN_IN_MS = 24 * 60 * 60 * 1000;

function gone(what: string) {
  return new InputError(`That ${what} doesn't exist.`, 404);
}

function stillRunning() {
  return new InputError("Wait for the current run to finish first.", 409);
}

async function assertMayDelete(
  userId: string,
  teamId: string | null,
  authorId: string | null,
) {
  const workspace = await findWorkspace(userId, teamId);
  if (workspace && canDelete(workspace, authorId)) return;
  throw new InputError(
    "Only whoever made this, the team's owner or an admin can delete it.",
    403,
  );
}

export async function deleteCritique(id: string, userId: string) {
  const critique = await getCritique(id, userId);
  if (!critique) throw gone("critique");
  await assertMayDelete(
    userId,
    critique.project.organizationId,
    critique.userId,
  );
  if (critique.status === "running") throw stillRunning();
  await deleteImages(critique.images.map(({ blobPathname }) => blobPathname));
  await db.delete(schema.critique).where(eq(schema.critique.id, id));
}

export async function deleteGeneration(id: string, userId: string) {
  const generation = await getGeneration(id, userId);
  if (!generation) throw gone("generation");
  await assertMayDelete(
    userId,
    generation.project.organizationId,
    generation.userId,
  );
  if (generation.versions.some(({ status }) => status === "running")) {
    throw stillRunning();
  }
  const unstarted = await stopQueued(
    db,
    eq(schema.generationVersion.generationId, id),
  );
  for (const versionId of unstarted) await dropHold(versionId);
  await deleteImages(
    generation.versions.flatMap(({ referencePathname }) =>
      referencePathname ? [referencePathname] : [],
    ),
  );
  await db.delete(schema.generation).where(eq(schema.generation.id, id));
}

export async function deleteProject(id: string, userId: string) {
  const here = and(eq(schema.project.id, id), canOpen(userId));
  const project = await db.query.project.findFirst({ where: here });
  if (!project) throw gone("project");
  await assertMayDelete(userId, project.organizationId, project.userId);

  const fresh = new Date(Date.now() - STALE_AFTER_MS);
  const unstarted = await db.transaction(async (tx) => {
    // Nothing can be added to the project while this lock is held.
    await tx
      .select({ id: schema.project.id })
      .from(schema.project)
      .where(eq(schema.project.id, id))
      .for("update");
    const critique = await tx.query.critique.findFirst({
      where: and(
        eq(schema.critique.projectId, id),
        eq(schema.critique.status, "running"),
        gt(schema.critique.createdAt, fresh),
      ),
      columns: { id: true },
    });
    const [version] = await tx
      .select({ id: schema.generationVersion.id })
      .from(schema.generationVersion)
      .innerJoin(
        schema.generation,
        eq(schema.generation.id, schema.generationVersion.generationId),
      )
      .where(
        and(
          eq(schema.generation.projectId, id),
          eq(schema.generationVersion.status, "running"),
          gt(schema.generationVersion.createdAt, fresh),
        ),
      )
      .limit(1);
    if (critique || version) throw stillRunning();

    const stopped = await stopQueued(
      tx,
      inArray(
        schema.generationVersion.generationId,
        tx
          .select({ id: schema.generation.id })
          .from(schema.generation)
          .where(eq(schema.generation.projectId, id)),
      ),
    );
    await deleteImages(await listImages(tx, eq(schema.project.id, id)));
    await tx.delete(schema.project).where(eq(schema.project.id, id));
    return stopped;
  });
  for (const versionId of unstarted) await dropHold(versionId);
}

/** The owner types the team's name. Its plan ends now, without a refund. */
export async function deleteTeam(workspace: Workspace, typedName: unknown) {
  const { teamId, name, role } = workspace;
  if (!teamId || !canManageBilling(role)) {
    throw new InputError("Only the team's owner can delete it.", 403);
  }
  if (typeof typedName !== "string" || typedName.trim() !== name) {
    throw new InputError("Type the team's name exactly to delete it.");
  }
  await db.transaction(async (tx) => {
    // Stronger than lockAccount: nothing new can point at the team meanwhile.
    await tx
      .select({ id: schema.organization.id })
      .from(schema.organization)
      .where(eq(schema.organization.id, teamId))
      .for("update");
    await assertNoRuns(tx, eq(schema.usage.organizationId, teamId));
    await deleteCustomer({ teamId });
    await deleteImages(
      await listImages(tx, eq(schema.project.organizationId, teamId)),
    );
    await tx
      .delete(schema.organization)
      .where(eq(schema.organization.id, teamId));
  });
}

/**
 * Deletes a person, their own workspace and everything that identifies them.
 * Work they did in a team stays with the team, without their name.
 */
export async function deleteAccount(
  user: { id: string; email: string; signedInAt: Date },
  typedEmail: unknown,
) {
  const email = user.email.toLowerCase();
  if (
    typeof typedEmail !== "string" ||
    typedEmail.trim().toLowerCase() !== email
  ) {
    throw new InputError("Type your email address to delete your account.");
  }
  if (Date.now() - user.signedInAt.getTime() > FRESH_SIGN_IN_MS) {
    throw new InputError(
      "To be sure it's you, sign out and in again, then delete your account.",
      403,
    );
  }
  await db.transaction(async (tx) => {
    await tx
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.id, user.id))
      .for("update");
    const owned = await tx
      .select({ name: schema.organization.name })
      .from(schema.member)
      .innerJoin(
        schema.organization,
        eq(schema.organization.id, schema.member.organizationId),
      )
      .where(
        and(eq(schema.member.userId, user.id), eq(schema.member.role, "owner")),
      );
    if (owned.length > 0) {
      const names = owned.map(({ name }) => name).join(", ");
      throw new InputError(
        `You own ${names}. Make someone else the owner or delete it first, under Team.`,
        409,
      );
    }
    await assertNoRuns(tx, eq(schema.usage.userId, user.id));

    await deleteCustomer({ userId: user.id });
    const own = and(
      eq(schema.project.userId, user.id),
      isNull(schema.project.organizationId),
    );
    await deleteImages(await listImages(tx, own));
    await tx.delete(schema.project).where(own);
    // Invites and unused sign-in links hold the email address, not the ID.
    await tx
      .delete(schema.invitation)
      .where(eq(sql`lower(${schema.invitation.email})`, email));
    await tx
      .delete(schema.verification)
      .where(
        sql`position(${`"email":${JSON.stringify(email)}`} in lower(${schema.verification.value})) > 0`,
      );
    await tx.delete(schema.user).where(eq(schema.user.id, user.id));
  });
}

/** Every stored image of the critiques and generations in these projects. */
async function listImages(tx: Tx, projects: SQL | undefined) {
  const shots = await tx
    .select({ pathname: schema.critiqueImage.blobPathname })
    .from(schema.critiqueImage)
    .innerJoin(
      schema.critique,
      eq(schema.critique.id, schema.critiqueImage.critiqueId),
    )
    .where(inArray(schema.critique.projectId, projectIds(projects)));
  const references = await tx
    .select({ pathname: schema.generationVersion.referencePathname })
    .from(schema.generationVersion)
    .innerJoin(
      schema.generation,
      eq(schema.generation.id, schema.generationVersion.generationId),
    )
    .where(
      and(
        inArray(schema.generation.projectId, projectIds(projects)),
        isNotNull(schema.generationVersion.referencePathname),
      ),
    );
  return [...shots, ...references].flatMap(({ pathname }) => pathname ?? []);
}

async function assertNoRuns(tx: Tx, whose: SQL) {
  const run = await tx.query.usage.findFirst({
    where: and(
      whose,
      eq(schema.usage.status, "held"),
      gt(schema.usage.createdAt, new Date(Date.now() - STALE_AFTER_MS)),
    ),
    columns: { id: true },
  });
  if (run) throw stillRunning();
}
