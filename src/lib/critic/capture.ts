import "server-only";

import { existsSync } from "node:fs";

import type { Browser, Page } from "puppeteer-core";

import { MAX_IMAGE_BYTES } from "@/lib/billing/limits";
import { publicAddress, startCaptureProxy } from "@/lib/critic/capture-proxy";
import type { CapturedImage } from "@/lib/critic/types";

/**
 * Loads a public page in headless Chromium and screenshots it at a desktop
 * and a mobile width. On Vercel the browser comes from @sparticuz/chromium;
 * locally it uses CHROME_EXECUTABLE_PATH or a standard Chrome/Edge install.
 * The browser reaches the network only through capture-proxy.ts.
 */

const viewports = [
  { viewport: "desktop", width: 1440, height: 900, scale: 1, mobile: false },
  { viewport: "mobile", width: 390, height: 844, scale: 2, mobile: true },
] as const;

/** Capture at most this many screens of page height per viewport. */
const MAX_SCREENS = 2;
const NAV_TIMEOUT_MS = 25_000;
/** For the whole capture: a page can also hang after it has loaded. */
const CAPTURE_TIMEOUT_MS = 75_000;
/** WebP quality, and a lower one for photo-heavy pages (see MAX_IMAGE_BYTES). */
const QUALITIES = [85, 60, 35];

export class CaptureError extends Error {}

/**
 * Only public http(s) pages: no localhost or private network addresses. This
 * gives a clear answer early; the proxy checks again for every connection.
 */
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
  const port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
  if (!(await publicAddress(url.hostname, port))) {
    throw new CaptureError(
      "That address couldn't be reached. Only public websites can be captured.",
    );
  }
  return url;
}

const localBrowsers = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

/** Sends all traffic through the proxy, including local addresses and WebRTC. */
const networkArgs = (proxyPort: number) => [
  `--proxy-server=http://127.0.0.1:${proxyPort}`,
  "--proxy-bypass-list=<-loopback>",
  "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
  "--disable-quic",
  "--webrtc-ip-handling-policy=disable_non_proxied_udp",
  "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
  // Chrome otherwise refuses sites that only have http.
  "--disable-features=HttpsUpgrades,HttpsFirstBalancedMode,HttpsFirstBalancedModeAutoEnable",
];

async function launchBrowser(proxyPort: number) {
  const puppeteer = (await import("puppeteer-core")).default;
  const network = networkArgs(proxyPort);

  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({
        args: [...chromium.args, ...network],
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
  return puppeteer.launch({ executablePath, headless: true, args: network });
}

/** Notes when each step finished, to show in the logs what was slow. */
function stopwatch() {
  const start = Date.now();
  const steps: string[] = [];
  return {
    mark: (step: string) =>
      void steps.push(`${step} ${((Date.now() - start) / 1000).toFixed(1)}s`),
    toString: () => steps.join(", "),
  };
}
type Stopwatch = ReturnType<typeof stopwatch>;

export async function captureUrl(raw: string): Promise<CapturedImage[]> {
  const url = await assertPublicUrl(raw);
  const proxy = await startCaptureProxy();
  const watch = stopwatch();
  try {
    const browser = await launchBrowser(proxy.port);
    watch.mark("browser");
    let timer: NodeJS.Timeout | undefined;
    const tooSlow = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new CaptureError("The page took too long to capture."));
        // Closing politely could wait for the page that's stuck.
        browser.process()?.kill("SIGKILL");
      }, CAPTURE_TIMEOUT_MS);
    });
    try {
      return await Promise.race([captureAll(browser, url, watch), tooSlow]);
    } finally {
      clearTimeout(timer);
      watch.mark("end");
      console.info(`[critic] capture steps: ${watch}`);
      await browser.close().catch(() => {});
    }
  } finally {
    proxy.close();
  }
}

async function captureAll(browser: Browser, url: URL, watch: Stopwatch) {
  const images: CapturedImage[] = [];
  for (const spec of viewports) {
    images.push(await capture(await browser.newPage(), url, spec, watch));
  }
  return images;
}

async function capture(
  page: Page,
  url: URL,
  spec: (typeof viewports)[number],
  watch: Stopwatch,
): Promise<CapturedImage> {
  // An open alert would freeze the page.
  page.on("dialog", (dialog) => void dialog.dismiss().catch(() => {}));
  await page.setViewport({
    width: spec.width,
    height: spec.height,
    deviceScaleFactor: spec.scale,
    isMobile: spec.mobile,
    hasTouch: spec.mobile,
  });
  // Entrance animations would be caught halfway, and they slow the capture.
  await page.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: "reduce" },
  ]);
  try {
    await page.goto(url.toString(), {
      waitUntil: "networkidle2",
      timeout: NAV_TIMEOUT_MS,
    });
  } catch (error) {
    // Busy pages may never go idle; capture whatever has rendered.
    const slow = error instanceof Error && error.name === "TimeoutError";
    if (!slow || page.url() === "about:blank") {
      throw new CaptureError(
        slow
          ? "The page didn't load in time."
          : "The page couldn't be loaded. Check the address, or upload a screenshot instead.",
      );
    }
  }

  watch.mark(`${spec.viewport} loaded`);

  const pageHeight = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  const height = Math.min(
    Math.max(pageHeight, spec.height),
    spec.height * MAX_SCREENS,
  );
  for (const quality of QUALITIES) {
    const data = Buffer.from(
      await page.screenshot({
        type: "webp",
        quality,
        clip: { x: 0, y: 0, width: spec.width, height },
        captureBeyondViewport: true,
      }),
    );
    watch.mark(`${spec.viewport} picture`);
    if (data.length > MAX_IMAGE_BYTES) continue;
    await page.close();
    return {
      viewport: spec.viewport,
      data,
      contentType: "image/webp",
      width: spec.width * spec.scale,
      height: height * spec.scale,
    };
  }
  throw new CaptureError(
    "That page is too large to capture. Upload a screenshot instead.",
  );
}
