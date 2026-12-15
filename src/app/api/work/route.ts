import { settingsRoute } from "@/lib/api";
import {
  deleteCritique,
  deleteGeneration,
  deleteProject,
} from "@/lib/deletion";
import { InputError } from "@/lib/errors";

/** Deletes a critique, a generation, or a project with everything in it. */
export const DELETE = settingsRoute(
  async (user, { kind, id }) => {
    const remove =
      kind === "critique"
        ? deleteCritique
        : kind === "generation"
          ? deleteGeneration
          : kind === "project"
            ? deleteProject
            : null;
    if (!remove) throw new InputError("Choose what to delete.");
    await remove(String(id), user.id);
    return {};
  },
  { access: "anyone" },
);
