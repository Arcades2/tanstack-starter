import { Writable } from "node:stream";
import { createLog } from "@/platform/logger.server";

export function captureLog() {
  const lines: Array<Record<string, unknown>> = [];
  const destination = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      lines.push(JSON.parse(chunk.toString()));
      callback();
    },
  });
  return { log: createLog({ destination, level: "debug" }), lines };
}
