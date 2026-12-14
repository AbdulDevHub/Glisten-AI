import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { BOT_MESSAGE, isBot } from "@/lib/bots";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: Request) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith("/api/auth/sign-in/") && (await isBot())) {
    return Response.json({ message: BOT_MESSAGE }, { status: 403 });
  }
  return handlers.POST(request);
}
