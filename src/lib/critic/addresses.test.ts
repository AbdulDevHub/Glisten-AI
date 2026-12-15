import assert from "node:assert/strict";
import { test } from "node:test";

import { isPrivateAddress } from "./addresses.ts";

test("refuses private, local and reserved addresses", () => {
  for (const address of [
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254", // cloud metadata
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "224.0.0.1",
    "255.255.255.255",
    "::",
    "::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "::FFFF:10.0.0.1",
    "::ffff:0:192.168.0.1",
    "64:ff9b::7f00:1",
    "2002:7f00:1::",
    "fd00::1",
    "fe80::1",
    "ff02::1",
  ]) {
    assert.equal(isPrivateAddress(address), true, address);
  }
});

test("refuses anything that isn't an address", () => {
  for (const address of ["", "localhost", "example.com", "127.1", "::ffff:x"]) {
    assert.equal(isPrivateAddress(address), true, address);
  }
});

test("allows public addresses", () => {
  for (const address of [
    "1.1.1.1",
    "172.32.0.1",
    "93.184.216.34",
    "::ffff:8.8.8.8",
    "2606:4700:4700::1111",
  ]) {
    assert.equal(isPrivateAddress(address), false, address);
  }
});
