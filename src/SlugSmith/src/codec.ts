import type { BrotliWasmType } from "brotli-wasm";
import { limit, tooLarge } from "./model";
export function encode(api: BrotliWasmType, json: string) {
  const bytes = new TextEncoder().encode(json);
  if (bytes.length > limit) throw Error(tooLarge);
  const packed = api.compress(bytes, { quality: 11 });
  let raw = "";
  for (let i = 0; i < packed.length; i += 8192)
    raw += String.fromCharCode(...packed.subarray(i, i + 8192));
  return btoa(raw).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export function decode(api: BrotliWasmType, payload: string): unknown {
  if (payload.length > limit * 2) throw Error("Link too long.");
  if (!/^[a-zA-Z0-9_-]+$/.test(payload))
    throw Error("Invalid link characters.");
  const raw = atob(payload.replaceAll("-", "+").replaceAll("_", "/"));
  if (
    btoa(raw).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "") !==
    payload
  )
    throw Error("Invalid Base64URL.");
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  const stream = new api.DecompressStream();
  const out = new Uint8Array(limit);
  let offset = 0,
    size = 0;
  try {
    while (true) {
      const result = stream.decompress(
        bytes.subarray(offset),
        Math.min(16384, limit + 1 - size),
      );
      const { buf, input_offset, code } = result;
      result.free();
      offset += input_offset;
      if (size + buf.length > limit) throw Error(tooLarge);
      out.set(buf, size);
      size += buf.length;
      if (
        code === api.BrotliStreamResultCode.ResultSuccess &&
        offset === bytes.length
      )
        break;
      if (code !== api.BrotliStreamResultCode.NeedsMoreOutput || !buf.length)
        throw Error("Incomplete or damaged snapshot.");
    }
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(out.subarray(0, size)),
    );
  } finally {
    stream.free();
  }
}
