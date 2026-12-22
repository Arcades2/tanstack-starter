import { Writable } from "node:stream";
import { createLog } from "@/platform/logger.server";

export function captureLog() {
  const lines: Array<Record<string, unknown>> = [];
  const reported: Array<{ event: string; error: unknown }> = [];
  const destination = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      lines.push(JSON.parse(chunk.toString()));
      callback();
    },
  });
  const log = createLog({
    destination,
    level: "debug",
    reportError: (event, error) => reported.push({ event, error }),
  });
  return { log, lines, reported };
}
