import { lookup } from "node:dns/promises";
import {
  createServer,
  request as httpRequest,
  type IncomingHttpHeaders,
} from "node:http";
import { connect, isIP, type Socket } from "node:net";

import { isPrivateAddress } from "./addresses.ts";

/**
 * The only way out for the browser that captures websites. It looks each name
 * up once, refuses private addresses and connects to the address it checked.
 * Checking first and letting the browser look the name up again would let a
 * site answer with a private address the second time (DNS rebinding).
 */

/** Other ports could be used to reach things that aren't websites. */
const PORTS = [80, 443];
const CONNECT_TIMEOUT_MS = 10_000;
/** Enough for heavy pages; stops one that never ends. */
const MAX_BYTES = 80 * 1024 * 1024;

export type Resolve = (host: string) => Promise<string[]>;

const resolveHost: Resolve = async (host) =>
  (await lookup(host, { all: true })).map(({ address }) => address);

/** The address to connect to, or null when the host may not be reached. */
export async function publicAddress(
  hostname: string,
  port: number,
  resolve: Resolve = resolveHost,
) {
  if (!PORTS.includes(port)) return null;
  const host = hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const addresses = isIP(host) ? [host] : await resolve(host).catch(() => []);
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) return null;
  // IPv4 first: Vercel's functions have no IPv6 route.
  return addresses.find((address) => isIP(address) === 4) ?? addresses[0];
}

/** Starts a proxy for one capture. `resolve` is replaced in tests. */
export async function startCaptureProxy(resolve: Resolve = resolveHost) {
  const sockets = new Set<Socket>();
  let bytes = 0;

  function track(socket: Socket) {
    sockets.add(socket);
    socket.setTimeout(CONNECT_TIMEOUT_MS * 3, () => socket.destroy());
    socket.on("error", () => socket.destroy());
    socket.on("close", () => sockets.delete(socket));
  }
  function meter(socket: Socket) {
    socket.on("data", (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > MAX_BYTES) sockets.forEach((open) => open.destroy());
    });
  }

  // Plain http pages arrive here with the whole URL.
  const server = createServer((request, response) => {
    void (async () => {
      // Closed without an answer, so the browser shows no page to capture.
      const refuse = () => response.destroy();
      let url: URL;
      try {
        url = new URL(request.url ?? "");
      } catch {
        return refuse();
      }
      if (url.protocol !== "http:") return refuse();
      const port = Number(url.port || 80);
      const address = await publicAddress(url.hostname, port, resolve);
      if (!address || bytes > MAX_BYTES) return refuse();

      const headers: IncomingHttpHeaders = {
        ...request.headers,
        host: url.host,
      };
      delete headers["proxy-connection"];
      const upstream = httpRequest(
        {
          host: address,
          port,
          method: request.method,
          path: `${url.pathname}${url.search}`,
          headers,
          agent: false,
          timeout: CONNECT_TIMEOUT_MS,
        },
        (answer) => {
          try {
            response.writeHead(answer.statusCode ?? 502, answer.headers);
            answer.pipe(response);
          } catch {
            response.destroy(); // A status or header that isn't valid HTTP.
          }
        },
      );
      upstream.on("socket", (socket) => {
        track(socket);
        meter(socket);
      });
      upstream.on("error", () => response.destroy());
      request.pipe(upstream);
    })().catch(() => response.destroy());
  });

  // https and web sockets ask for a tunnel to host:port.
  server.on("connect", (request, client: Socket, head: Buffer) => {
    void (async () => {
      const [, host, port] = request.url?.match(/^(.+):(\d+)$/) ?? [];
      const address =
        host && (await publicAddress(host, Number(port), resolve));
      if (!address || bytes > MAX_BYTES) {
        client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
        return;
      }
      const upstream = connect(Number(port), address, () => {
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        upstream.write(head);
        upstream.pipe(client).pipe(upstream);
      });
      track(upstream);
      meter(upstream);
      upstream.on("close", () => client.destroy());
      client.on("close", () => upstream.destroy());
    })().catch(() => client.destroy());
  });
  server.on("connection", track);

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address() as { port: number };
  return {
    port,
    close() {
      server.close();
      sockets.forEach((socket) => socket.destroy());
    },
  };
}
