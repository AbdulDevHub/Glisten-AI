import assert from "node:assert/strict";
import { test } from "node:test";

import { readImageInfo } from "./image-info.ts";

const hex = (text: string) => Buffer.from(text.replace(/\s/g, ""), "hex");
const riff = (chunk: string, rest: string) =>
  Buffer.concat([
    Buffer.from("RIFF\0\0\0\0WEBP", "latin1"),
    Buffer.from(chunk, "latin1"),
    hex(rest),
  ]);

test("reads a PNG's size", () => {
  const png = hex("89504e470d0a1a0a 0000000d 49484452 000005a0 00000384");
  assert.deepEqual(readImageInfo(png), {
    contentType: "image/png",
    width: 1440,
    height: 900,
  });
});

test("reads a JPEG's size after other segments", () => {
  const jpeg = hex("ffd8 ffe0 0004 0000 ffc4 0003 00 ffc2 0011 08 0384 05a0");
  assert.deepEqual(readImageInfo(jpeg), {
    contentType: "image/jpeg",
    width: 1440,
    height: 900,
  });
});

test("reads the size of all three kinds of WebP", () => {
  const size = { contentType: "image/webp", width: 1440, height: 900 };
  const lossy = riff("VP8 ", "00000000 000000 9d012a a005 8403");
  const bits = 1439 | (899 << 14);
  const packed = Buffer.alloc(4);
  packed.writeUInt32LE(bits);
  const lossless = riff("VP8L", `00000000 2f ${packed.toString("hex")}`);
  const extended = riff("VP8X", "00000000 00000000 9f0500 830300");
  for (const image of [lossy, lossless, extended]) {
    assert.deepEqual(readImageInfo(image), size);
  }
});

test("refuses other files, and images that are cut off", () => {
  for (const data of [
    Buffer.alloc(0),
    Buffer.from("<svg onload=alert(1)>"),
    Buffer.from("<!doctype html><html></html>"),
    hex("89504e470d0a1a0a 0000000d 49484452"),
    hex("ffd8 ffe0 0010"),
    hex("ffd8 ffd9 0000"),
  ]) {
    assert.equal(readImageInfo(data), null);
  }
});
