import brotli from "brotli-wasm";
import { encode, decode } from "./codec";
import { templates, tooLarge, type Id } from "./model";
self.onmessage = async ({
  data,
}: {
  data: { seq: number; id: Id; json?: string; payload: string };
}) => {
  const { seq, id, json, payload } = data;
  try {
    const api = await brotli;
    if (json) self.postMessage({ seq, payload: encode(api, json) });
    else
      self.postMessage({
        seq,
        value: templates[id].schema.parse(decode(api, payload)),
      });
  } catch (e) {
    self.postMessage({
      seq,
      error:
        e instanceof Error && e.message === tooLarge
          ? tooLarge
          : json
            ? "Could not encode this edit."
            : "This snapshot is damaged or incompatible.",
    });
  }
};
