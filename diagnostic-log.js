"use strict";

// Talking Mail diagnostic logging.
// Stores only predefined event names and numeric counts.
// Never accepts arbitrary error text or message metadata.

const TM_LOG_LIMIT = 10 * 1024;
let tmLogQueue = Promise.resolve();

globalThis.talkingMailLog = function(event, count = null) {
  const allowed = new Set([
    "notification-received",
    "notification-suppressed",
    "notification-sent",
    "notification-failed"
  ]);

  if (!allowed.has(event)) return Promise.resolve();

  const api = globalThis.messenger || globalThis.browser;

  tmLogQueue = tmLogQueue.catch(() => {}).then(async () => {
    const saved = await api.storage.local.get({
      talkingMailLoggingEnabled: false,
      talkingMailDiagnosticLog: ""
    });

    if (!saved.talkingMailLoggingEnabled) return;

    const timestamp = new Date().toISOString();
    const number = Number.isSafeInteger(count) && count >= 0
      ? ` count=${count}` : "";

    const entry = `${timestamp} ${event}${number}\n`;

    const lines = (
      saved.talkingMailDiagnosticLog + entry
    ).split("\n").filter(Boolean);

    const encoder = new TextEncoder();

    while (
      lines.length &&
      encoder.encode(lines.join("\n") + "\n").length >
        TM_LOG_LIMIT
    ) {
      lines.shift();
    }

    await api.storage.local.set({
      talkingMailDiagnosticLog:
        lines.length ? lines.join("\n") + "\n" : ""
    });
  });

  return tmLogQueue.catch(() => {});
};
