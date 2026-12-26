"use strict";

const talkingMailAPI = globalThis.messenger || globalThis.browser;

async function talkingMailNotify(accountId, count, message = null) {
  const saved = await talkingMailAPI.storage.local.get({
    talkingMailEnabled: true,
    talkingMailAccounts: {},
    talkingMailSoundDevice: "",
    talkingMailSpeechDevice: "",
    talkingMailSoundMode: "global",
    talkingMailGlobalSound: null,
    talkingMailScheduleMode: "always",
    talkingMailScheduleStart: "06:00",
    talkingMailScheduleEnd: "22:00",
    talkingMailDoNotDisturb: false,
    talkingMailMessageDetails: "sender-subject"
  });

  if (!saved.talkingMailEnabled) return;

  if (!talkingMailWithinSchedule(saved)) {
    await globalThis.talkingMailLog(
      "notification-suppressed", count
    );
    return;
  }

  const config = saved.talkingMailAccounts[accountId] || {};

  if (config.enabled === false) return;

  const account = await talkingMailAPI.accounts.get(
    accountId, false
  );

  const payload = {
    spokenName: config.spokenName ||
      account?.name || "Mail",
    voice: config.voice || "karen-embedded-high",
    speed: config.speed ?? 30,
    soundDevice: saved.talkingMailSoundDevice,
    speechDevice: saved.talkingMailSpeechDevice,
    soundData: saved.talkingMailSoundMode === "per-account"
      ? config.soundData || saved.talkingMailGlobalSound
      : saved.talkingMailGlobalSound,
    count,
    messageDetails: saved.talkingMailMessageDetails,
    sender: count === 1 ? message?.author || "" : "",
    subject: count === 1 ? message?.subject || "" : ""
  };

  const authSettings = await talkingMailAPI.storage.local.get({
    talkingMailBridgeToken: ""
  });

  const response = await fetch(
    "http://127.0.0.1:18765/notify",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Talking-Mail-Token":
          authSettings.talkingMailBridgeToken
      },
      body: JSON.stringify(payload)
    }
  );

  if (!response.ok) {
    throw new Error(`Bridge returned ${response.status}`);
  }

  await globalThis.talkingMailLog(
    "notification-sent", count
  );
}

talkingMailAPI.messages.onNewMailReceived.addListener(
  async (folder, messageList) => {
    try {
      let count = messageList.messages.length;
      let singleMessage = count === 1
        ? messageList.messages[0] : null;
      let page = messageList;

      while (page.id) {
        page = await talkingMailAPI.messages.continueList(
          page.id
        );
        count += page.messages.length;
        if (count !== 1) singleMessage = null;
        else if (!singleMessage) {
          singleMessage = page.messages[0];
        }
      }

      if (count > 0) {
        await globalThis.talkingMailLog(
          "notification-received", count
        );

        await talkingMailNotify(
          folder.accountId, count, singleMessage
        );
      }
    } catch (error) {
      await globalThis.talkingMailLog(
        "notification-failed"
      );
      console.error("Talking Mail notification failed.");
    }
  }
);

console.log("Talking Mail listener registered");


// TALKING MAIL SCHEDULE CHECK

function talkingMailWithinSchedule(saved, now = new Date()) {
  if (saved.talkingMailDoNotDisturb === true) {
    return false;
  }

  if (saved.talkingMailScheduleMode !== "scheduled") {
    return true;
  }

  const start = saved.talkingMailScheduleStart || "06:00";
  const end = saved.talkingMailScheduleEnd || "22:00";

  const valid = value =>
    /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);

  if (!valid(start) || !valid(end) || start === end) {
    console.warn("Talking Mail: Invalid schedule; notification suppressed");
    return false;
  }

  const current =
    String(now.getHours()).padStart(2, "0") + ":" +
    String(now.getMinutes()).padStart(2, "0");

  if (start < end) {
    return current >= start && current < end;
  }

  // Supports schedules crossing midnight.
  return current >= start || current < end;
}
