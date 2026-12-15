/**
 * Reads an image's real type and size from its first bytes, instead of
 * trusting what the browser said. Null when it isn't a PNG, JPEG or WebP.
 */
export type ImageInfo = {
  contentType: "image/png" | "image/jpeg" | "image/webp";
  width: number;
  height: number;
};

export function readImageInfo(data: Buffer): ImageInfo | null {
  try {
    const info = readPng(data) ?? readWebp(data) ?? readJpeg(data);
    return info && info.width > 0 && info.height > 0 ? info : null;
  } catch {
    return null; // The file ends too early.
  }
}

function readPng(data: Buffer): ImageInfo | null {
  if (data.toString("latin1", 0, 8) !== "\x89PNG\r\n\x1a\n") return null;
  if (data.toString("latin1", 12, 16) !== "IHDR") return null;
  return {
    contentType: "image/png",
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
  };
}

function readWebp(data: Buffer): ImageInfo | null {
  if (
    data.toString("latin1", 0, 4) !== "RIFF" ||
    data.toString("latin1", 8, 12) !== "WEBP"
  ) {
    return null;
  }
  const contentType = "image/webp";
  switch (data.toString("latin1", 12, 16)) {
    case "VP8 ":
      return {
        contentType,
        width: data.readUInt16LE(26) & 0x3fff,
        height: data.readUInt16LE(28) & 0x3fff,
      };
    case "VP8L": {
      const bits = data.readUInt32LE(21);
      return {
        contentType,
        width: (bits & 0x3fff) + 1,
        height: ((bits >>> 14) & 0x3fff) + 1,
      };
    }
    case "VP8X":
      return {
        contentType,
        width: data.readUIntLE(24, 3) + 1,
        height: data.readUIntLE(27, 3) + 1,
      };
    default:
      return null;
  }
}

/** Walks a JPEG's segments to the frame header, which holds the size. */
function readJpeg(data: Buffer): ImageInfo | null {
  if (data.readUInt16BE(0) !== 0xffd8) return null;
  let offset = 2;
  while (data.readUInt8(offset) === 0xff) {
    const marker = data.readUInt8(offset + 1);
    if (marker === 0xff) {
      offset += 1; // padding
      continue;
    }
    const frame =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (frame) {
      return {
        contentType: "image/jpeg",
        height: data.readUInt16BE(offset + 5),
        width: data.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + data.readUInt16BE(offset + 2);
  }
  return null;
}
