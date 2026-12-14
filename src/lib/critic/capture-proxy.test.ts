import assert from "node:assert/strict";
import { connect } from "node:net";
import { test } from "node:test";

import { publicAddress, startCaptureProxy } from "./capture-proxy.ts";

const answers =
  (...addresses: string[]) =>
  async () =>
    addresses;

test("refuses hosts with any private address, and unusual ports", async () => {
  const mixed = answers("93.184.216.34", "127.0.0.1");
  assert.equal(await publicAddress("a.test", 443, mixed), null);
  assert.equal(await publicAddress("a.test", 443, answers()), null);
  assert.equal(await publicAddress("a.test", 22, answers("1.1.1.1")), null);
  assert.equal(await publicAddress("[::1]", 80), null);
  assert.equal(await publicAddress("169.254.169.254", 80), null);
});

test("returns the address it checked, IPv4 first", async () => {
  const both = answers("2606:4700:4700::1111", "1.1.1.1");
  assert.equal(await publicAddress("a.test", 443, both), "1.1.1.1");
});

/** Sends raw text to the proxy and returns its first answer, if any. */
function ask(port: number, text: string) {
  return new Promise<string>((resolve, reject) => {
    const socket = connect(port, "127.0.0.1", () => socket.write(text));
    socket.once("data", (data) => {
      resolve(data.toString());
      socket.destroy();
    });
    socket.once("close", () => resolve(""));
    socket.once("error", reject);
  });
}

test("the proxy checks every request by itself", async () => {
  // A name that was public when it was entered and is private by now.
  const proxy = await startCaptureProxy(answers("127.0.0.1"));
  try {
    const tunnel = "CONNECT rebind.test:443 HTTP/1.1\r\nHost: x\r\n\r\n";
    assert.match(await ask(proxy.port, tunnel), /^HTTP\/1\.1 403/);
    const plain = "GET http://rebind.test/ HTTP/1.1\r\nHost: x\r\n\r\n";
    assert.equal(await ask(proxy.port, plain), "");
  } finally {
    proxy.close();
  }
});
