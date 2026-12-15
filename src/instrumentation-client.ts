import { initBotId } from "botid/client/core";

// Adds Vercel BotID's proof to these requests. A route that calls isBot() must
// be listed here, or it treats everyone as a bot.
initBotId({
  protect: [
    { path: "/api/contact", method: "POST" },
    { path: "/api/critic", method: "POST" },
    { path: "/api/generator", method: "POST" },
    { path: "/api/auth/sign-in/magic-link", method: "POST" },
    { path: "/api/auth/sign-in/social", method: "POST" },
  ],
});
