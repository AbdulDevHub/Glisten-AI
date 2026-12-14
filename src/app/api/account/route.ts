import { settingsRoute } from "@/lib/api";
import { deleteAccount } from "@/lib/deletion";

export const DELETE = settingsRoute(
  async (user, { email }) => {
    await deleteAccount(user, email);
    return {};
  },
  { access: "anyone" },
);
