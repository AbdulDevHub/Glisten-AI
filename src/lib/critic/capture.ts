import "server-only";

import { lookup } from "node:dns/promises";
import { existsSync } from "node:fs";
import { BlockList, isIP } from "node:net";

import type { CapturedImage } from "@/lib/critic/types";

/**
 * Loads a public page in headless Chromium and screenshots it at a desktop
 * and a mobile width. On Vercel the browser comes from @sparticuz/chromium;
 * locally it uses CHROME_EXECUTABLE_PATH or a standard Chrome/Edge install.
 */

const viewports = [
  { viewport: "desktop", width: 1440, height: 900, scale: 1, mobile: false },
  { viewport: "mobile", width: 390, height: 844, scale: 2, mobile: true },
] as const;

/** Capture at most this many screens of page height per viewport. */
const MAX_SCREENS = 2;
const NAV_TIMEOUT_MS = 25_000;
const MAX_PNG_BYTES = 3.5 * 1024 * 1024;

export class CaptureError extends Error {}

/** Only public http(s) pages: no localhost or private network addresses. */
export async function assertPublicUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new CaptureError("That doesn't look like a valid URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new CaptureError("Only http and https pages can be captured.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local")
  ) {
    throw new CaptureError("Local addresses can't be captured.");
  }
  const addresses = isIP(host)
    ? [host]
    : await lookup(host, { all: true })
        .then((results) => results.map((result) => result.address))
        .catch(() => {
          throw new CaptureError("That site's address couldn't be found.");
        });
  if (addresses.some(isPrivateAddress)) {
    throw new CaptureError("Private network addresses can't be captured.");
  }
  return url;
}

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 96], // unspecified, loopback and IPv4-compatible
  ["64:ff9b::", 96], // NAT64
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link local
  ["fec0::", 10], // site local
  ["ff00::", 8], // multicast
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

/** Exported for tests. Handles IPv4-mapped IPv6 such as ::ffff:7f00:1. */
export function isPrivateAddress(address: string): boolean {
  const lower = address.toLowerCase();
  const mapped = lower.match(/^::ffff:(?:0:)?(.+)$/);
  if (mapped) {
    const rest = mapped[1];
    if (isIP(rest) === 4) return isPrivateAddress(rest);
    const hex = rest.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (!hex) return true;
    const high = parseInt(hex[1], 16);
    const low = parseInt(hex[2], 16);
    return isPrivateAddress(
      [high >> 8, high & 255, low >> 8, low & 255].join("."),
    );
  }
  const family = isIP(lower);
  if (family === 4) return blocked.check(lower, "ipv4");
  if (family === 6) return blocked.check(lower, "ipv6");
  return true; // not an IP at all: refuse
}

const localBrowsers = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

async function launchBrowser() {
  const puppeteer = (await import("puppeteer-core")).default;

  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({
        args: chromium.args,
        headless: "shell",
      }),
      executablePath: await chromium.executablePath(),
      headless: "shell",
    });
  }

  const executablePath =
    process.env.CHROME_EXECUTABLE_PATH ||
    localBrowsers.find((path) => existsSync(path));
  if (!executablePath) {
    throw new CaptureError(
      "No local Chrome found. Set CHROME_EXECUTABLE_PATH in .env.local.",
    );
  }
  return puppeteer.launch({ executablePath, headless: true });
}

export async function captureUrl(raw: string): Promise<CapturedImage[]> {
  const url = await assertPublicUrl(raw);
  const browser = await launchBrowser();

  // Every request the page makes (redirect hops, frames, images, fetches)
  // must also be public; results are cached per host for the capture.
  const hostChecks = new Map<string, Promise<boolean>>();
  const allowed = (requestUrl: string) => {
    if (/^(data|blob|about):/i.test(requestUrl)) return Promise.resolve(true);
    let key: string;
    try {
      const parsed = new URL(requestUrl);
      key = `${parsed.protocol}//${parsed.hostname}`;
    } catch {
      return Promise.resolve(false);
    }
    let check = hostChecks.get(key);
    if (!check) {
      check = assertPublicUrl(requestUrl).then(
        () => true,
        () => false,
      );
      hostChecks.set(key, check);
    }
    return check;
  };

  try {
    const images: CapturedImage[] = [];
    for (const spec of viewports) {
      const page = await browser.newPage();
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (request.isInterceptResolutionHandled()) return;
        void allowed(request.url()).then((ok) =>
          ok ? request.continue() : request.abort("blockedbyclient"),
        );
      });
      await page.setViewport({
        width: spec.width,
        height: spec.height,
        deviceScaleFactor: spec.scale,
        isMobile: spec.mobile,
        hasTouch: spec.mobile,
      });
      try {
        await page.goto(url.toString(), {
          waitUntil: "networkidle2",
          timeout: NAV_TIMEOUT_MS,
        });
      } catch {
        // Busy pages may never go idle; capture whatever has rendered.
        if (page.url() === "about:blank") {
          throw new CaptureError("The page didn't load in time.");
        }
      }

      const pageHeight = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      const height = Math.min(
        Math.max(pageHeight, spec.height),
        spec.height * MAX_SCREENS,
      );
      const clip = { x: 0, y: 0, width: spec.width, height };
      let data = Buffer.from(
        await page.screenshot({
          type: "png",
          clip,
          captureBeyondViewport: true,
        }),
      );
      let contentType: CapturedImage["contentType"] = "image/png";
      // Claude rejects images over 5 MB; photo-heavy pages fall back to JPEG.
      if (data.length > MAX_PNG_BYTES) {
        data = Buffer.from(
          await page.screenshot({
            type: "jpeg",
            quality: 85,
            clip,
            captureBeyondViewport: true,
          }),
        );
        contentType = "image/jpeg";
      }
      images.push({
        viewport: spec.viewport,
        data,
        contentType,
        width: spec.width * spec.scale,
        height: height * spec.scale,
      });
      await page.close();
    }
    return images;
  } finally {
    await browser.close();
  }
}
