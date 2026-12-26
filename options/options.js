"use strict";

const api = globalThis.messenger || globalThis.browser;

async function talkingMailToken() {
  const saved = await api.storage.local.get({
    talkingMailBridgeToken: ""
  });

  return saved.talkingMailBridgeToken;
}

const accountsContainer = document.getElementById("accounts");
const status = document.getElementById("status");

const voices = [
  "karen-embedded-high",
  "karen-embedded-pro",
  "lee-embedded-high",
  "ava-embedded-high",
  "ava-embedded-pro",
  "evan-embedded-pro",
  "nathan-embedded-high",
  "nathan-embedded-compact",
  "american_english"
];

let accounts = [];

async function loadSettings() {
  try {
    const saved = await api.storage.local.get({
      talkingMailEnabled: true,
      talkingMailAccounts: {}
    });

    document.getElementById("enabled").checked =
      saved.talkingMailEnabled;

    accounts = await api.accounts.list(false);
    accountsContainer.replaceChildren();

    for (const account of accounts) {
      const config = saved.talkingMailAccounts[account.id] || {};

      const fieldset = document.createElement("fieldset");
      const legend = document.createElement("legend");
      legend.textContent = account.name;
      fieldset.appendChild(legend);

      function addField(labelText, control) {
        const label = document.createElement("label");
        label.textContent = labelText;
        label.appendChild(document.createElement("br"));
        label.appendChild(control);
        fieldset.appendChild(label);
      }

      const enabled = document.createElement("input");
      enabled.type = "checkbox";
      enabled.checked = config.enabled !== false;
      enabled.dataset.field = "enabled";

      const enabledLabel = document.createElement("label");
      enabledLabel.append(enabled, " Enable this account");
      fieldset.appendChild(enabledLabel);

      const spoken = document.createElement("input");
      spoken.type = "text";
      spoken.value = config.spokenName ?? account.name;
      spoken.dataset.field = "spokenName";
      addField("Phonetic spoken account name", spoken);

      const voice = document.createElement("select");
      voice.dataset.field = "voice";

      for (const name of voices) {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        voice.appendChild(option);
      }

      voice.value = voices.includes(config.voice)
        ? config.voice : "karen-embedded-high";

      addField("Speech voice", voice);

      const speed = document.createElement("input");
      speed.type = "number";
      speed.min = "-100";
      speed.max = "100";
      speed.step = "1";
      speed.value = config.speed ?? 30;
      speed.dataset.field = "speed";
      addField("Speech speed", speed);


      // TALKING MAIL ACCOUNT TEST BUTTON
      const testButton = document.createElement("button");
      testButton.type = "button";
      testButton.textContent = "Test announcement";

      testButton.addEventListener("click", async () => {
        try {
          const payload = {
            spokenName: spoken.value || account.name,
            voice: voice.value,
            speed: Number(speed.value),
            soundDevice: soundDevice.value,
            speechDevice: speechDevice.value,
            count: 30
          };

          await bridgeRequest("/notify", payload);

          status.textContent =
            `Testing ${account.name}.`;

        } catch (error) {
          status.textContent =
            `Test failed: ${error.message}`;
        }
      });

      fieldset.appendChild(testButton);


      const soundLabel = document.createElement("label");
      soundLabel.textContent = "Assign notification sound";

      const soundInput = document.createElement("input");
      soundInput.type = "file";
      soundInput.accept = ".wav,.ogg,audio/wav,audio/ogg";
      soundInput.dataset.field = "soundFile";

      soundLabel.appendChild(document.createElement("br"));
      soundLabel.appendChild(soundInput);
      fieldset.appendChild(soundLabel);

      const soundTest = document.createElement("button");
      soundTest.type = "button";
      soundTest.textContent = "Test account sound";

      soundTest.addEventListener("click", async () => {
        try {
          const sound = await selectedAccountSound(
            account.id, soundInput
          );

          await bridgeRequest("/test-sound", {
            soundDevice: soundDevice.value,
            soundData: sound
          });

          announceStatus("Account sound test requested.");
        } catch (error) {
          announceStatus(`Sound test failed: ${error.message}`);
        }
      });

      fieldset.appendChild(soundTest);

      soundLabel.classList.add("account-sound-control");
      soundTest.classList.add("account-sound-control");

      fieldset.dataset.accountId = account.id;
      accountsContainer.appendChild(fieldset);
    }

    status.textContent =
      `${accounts.length} accounts loaded.`;

  } catch (error) {
    status.textContent = `Error loading settings: ${error.message}`;
  }
}

async function saveSettings() {
  try {
    const settings = {};

    for (const fieldset of accountsContainer.querySelectorAll(
      "fieldset[data-account-id]"
    )) {
      const get = name =>
        fieldset.querySelector(`[data-field="${name}"]`);

      const speed = Number(get("speed").value);

      if (!Number.isFinite(speed) ||
          speed < -100 || speed > 100) {
        throw new Error("Speech speed must be between -100 and 100.");
      }

      const accountId = fieldset.dataset.accountId;
      const previous = (
        await api.storage.local.get("talkingMailAccounts")
      ).talkingMailAccounts || {};

      const soundFile = get("soundFile").files[0];

      const soundData = soundFile
        ? await readSound(soundFile)
        : previous[accountId]?.soundData || "";

      settings[accountId] = {
        soundData,
        enabled: get("enabled").checked,
        spokenName: get("spokenName").value,
        voice: get("voice").value,
        speed
      };
    }

    await api.storage.local.set({
      talkingMailEnabled:
        document.getElementById("enabled").checked,
      talkingMailAccounts: settings
    });

    await saveAudioDevices();
    await saveSoundPreferences();
    await saveSchedulePreferences();
    await saveMessageDetails();
    await saveDiagnosticPreferences();
    await api.storage.local.set({
      talkingMailBridgeToken:
        document.getElementById("bridge-token").value.trim()
    });

    announceStatus("Talking Mail settings saved.");

  } catch (error) {
    status.textContent = `Save failed: ${error.message}`;
  }
}

document.getElementById("save")
  .addEventListener("click", saveSettings);

async function initialiseTalkingMailSettings() {
  const token = await talkingMailToken();

  document.getElementById("bridge-token").value = token;

  await loadSettings();
  await refreshAudioDevices();
}

initialiseTalkingMailSettings().catch(error => {
  status.textContent =
    `Settings initialisation failed: ${error.message}`;
});


// TALKING MAIL AUDIO DEVICE SETTINGS

const soundDevice = document.getElementById("sound-device");
const speechDevice = document.getElementById("speech-device");

const bridgeURL = "http://127.0.0.1:18765";

async function bridgeRequest(path, data) {
  const token = document.getElementById("bridge-token").value.trim();

  const response = await fetch(bridgeURL + path, {
    method: data === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Talking-Mail-Token": token
    },
    ...(data === undefined ? {} : {
      body: JSON.stringify(data)
    })
  });

  if (!response.ok) {
    throw new Error(`Bridge error ${response.status}`);
  }

  return response.json();
}

async function refreshAudioDevices() {
  try {
    const result = await bridgeRequest("/devices");

    const saved = await api.storage.local.get({
      talkingMailSoundDevice: "",
      talkingMailSpeechDevice: ""
    });

    for (const [select, selected] of [
      [soundDevice, saved.talkingMailSoundDevice],
      [speechDevice, saved.talkingMailSpeechDevice]
    ]) {
      select.replaceChildren();

      const defaultOption = document.createElement("option");
      defaultOption.value = "";
      defaultOption.textContent = "System default";
      select.appendChild(defaultOption);

      for (const device of result.devices) {
        const option = document.createElement("option");
        option.value = device.name;
        option.textContent = device.description;
        select.appendChild(option);
      }

      select.value = selected || "";
    }

    status.textContent =
      `${result.devices.length} audio devices available.`;

  } catch (error) {
    status.textContent =
      `Audio device discovery failed: ${error.message}`;
  }
}

async function saveAudioDevices() {
  await api.storage.local.set({
    talkingMailSoundDevice: soundDevice.value,
    talkingMailSpeechDevice: speechDevice.value
  });
}

document.getElementById("refresh-devices")
  .addEventListener("click", refreshAudioDevices);

document.getElementById("test-sound")
  .addEventListener("click", async () => {
    try {
      const file =
        document.getElementById("global-sound").files[0];

      const saved = await api.storage.local.get({
        talkingMailGlobalSound: null
      });

      const sound = file
        ? await readSound(file)
        : saved.talkingMailGlobalSound;

      if (!sound) {
        throw new Error(
          "Choose a WAV or OGG notification sound first."
        );
      }

      await bridgeRequest("/test-sound", {
        soundDevice: soundDevice.value,
        soundData: sound
      });

      status.textContent = "Sound test requested.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

document.getElementById("test-speech")
  .addEventListener("click", async () => {
    try {
      await bridgeRequest("/test-speech", {
        speechDevice: speechDevice.value
      });
      status.textContent = "Speech test requested.";
    } catch (error) {
      status.textContent = error.message;
    }
  });



// TALKING MAIL ACCESSIBLE STATUS

function announceStatus(message) {
  const region = document.getElementById("status");

  region.textContent = "";

  setTimeout(() => {
    region.textContent = message;
  }, 100);
}

// TALKING MAIL SOUND SELECTION

const MAX_SOUND_BYTES = 2 * 1024 * 1024;

async function readSound(file) {
  const extension = file.name.toLowerCase().split(".").pop();

  if (!["wav", "ogg"].includes(extension)) {
    throw new Error("Choose a WAV or OGG sound.");
  }

  if (file.size > MAX_SOUND_BYTES) {
    throw new Error("Sound must be smaller than 2 MB.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  const validWav =
    extension === "wav" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WAVE";

  const validOgg =
    extension === "ogg" &&
    bytes.length >= 4 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "OggS";

  if (!validWav && !validOgg) {
    throw new Error("Invalid WAV or OGG file.");
  }

  let binary = "";

  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(
      ...bytes.slice(i, i + 8192)
    );
  }

  return {
    format: extension,
    data: btoa(binary)
  };
}

async function selectedAccountSound(accountId, input) {
  if (input.files.length) {
    return readSound(input.files[0]);
  }

  const saved = await api.storage.local.get({
    talkingMailAccounts: {}
  });

  return saved.talkingMailAccounts[accountId]?.soundData || null;
}

async function saveSoundPreferences() {
  const selected = document.querySelector(
    'input[name="sound-mode"]:checked'
  );

  const file = document.getElementById("global-sound").files[0];

  const saved = await api.storage.local.get({
    talkingMailGlobalSound: null
  });

  await api.storage.local.set({
    talkingMailSoundMode: selected.value,
    talkingMailGlobalSound: file
      ? await readSound(file)
      : saved.talkingMailGlobalSound
  });
}

async function loadSoundPreferences() {
  const saved = await api.storage.local.get({
    talkingMailSoundMode: "global"
  });

  const radio = document.querySelector(
    `input[name="sound-mode"][value="${saved.talkingMailSoundMode}"]`
  );

  if (radio) radio.checked = true;
}

document.getElementById("test-global-sound")
  .addEventListener("click", async () => {
    try {
      const file = document.getElementById("global-sound").files[0];

      const saved = await api.storage.local.get({
        talkingMailGlobalSound: null
      });

      const sound = file
        ? await readSound(file)
        : saved.talkingMailGlobalSound;

      await bridgeRequest("/test-sound", {
        soundDevice: soundDevice.value,
        soundData: sound
      });

      announceStatus("Global sound test requested.");
    } catch (error) {
      announceStatus(`Sound test failed: ${error.message}`);
    }
  });

loadSoundPreferences();


// TALKING MAIL NOTIFICATION SCHEDULE

const scheduleStart =
  document.getElementById("schedule-start");

const scheduleEnd =
  document.getElementById("schedule-end");

const scheduleTimes =
  document.getElementById("schedule-times");

function updateScheduleControls() {
  const scheduled = document.querySelector(
    'input[name="notification-schedule"]:checked'
  )?.value === "scheduled";

  scheduleTimes.disabled = !scheduled;
}

function validTime(value) {
  return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
}

async function loadSchedulePreferences() {
  const saved = await api.storage.local.get({
    talkingMailScheduleMode: "always",
    talkingMailScheduleStart: "06:00",
    talkingMailScheduleEnd: "22:00",
    talkingMailDoNotDisturb: false
  });

  const mode = saved.talkingMailScheduleMode === "scheduled"
    ? "scheduled" : "always";

  document.querySelector(
    `input[name="notification-schedule"][value="${mode}"]`
  ).checked = true;

  scheduleStart.value = validTime(saved.talkingMailScheduleStart)
    ? saved.talkingMailScheduleStart : "06:00";

  scheduleEnd.value = validTime(saved.talkingMailScheduleEnd)
    ? saved.talkingMailScheduleEnd : "22:00";

  document.getElementById("do-not-disturb").checked =
    saved.talkingMailDoNotDisturb === true;

  updateScheduleControls();
}

async function saveSchedulePreferences() {
  const mode = document.querySelector(
    'input[name="notification-schedule"]:checked'
  )?.value;

  if (!validTime(scheduleStart.value) ||
      !validTime(scheduleEnd.value)) {
    throw new Error("Enter valid notification times.");
  }

  if (mode === "scheduled" &&
      scheduleStart.value === scheduleEnd.value) {
    throw new Error("Start and end times must differ.");
  }

  await api.storage.local.set({
    talkingMailScheduleMode: mode === "scheduled"
      ? "scheduled" : "always",
    talkingMailScheduleStart: scheduleStart.value,
    talkingMailScheduleEnd: scheduleEnd.value,
    talkingMailDoNotDisturb:
      document.getElementById("do-not-disturb").checked
  });
}

document.querySelectorAll(
  'input[name="notification-schedule"]'
).forEach(radio => {
  radio.addEventListener("change", updateScheduleControls);
});

loadSchedulePreferences().catch(error => {
  announceStatus(`Schedule loading failed: ${error.message}`);
});


// TALKING MAIL MESSAGE DETAILS

async function loadMessageDetails() {
  const saved = await api.storage.local.get({
    talkingMailMessageDetails: "sender-subject"
  });

  const mode = saved.talkingMailMessageDetails === "account"
    ? "account" : "sender-subject";

  document.querySelector(
    `input[name="message-details"][value="${mode}"]`
  ).checked = true;
}

async function saveMessageDetails() {
  const mode = document.querySelector(
    'input[name="message-details"]:checked'
  )?.value;

  await api.storage.local.set({
    talkingMailMessageDetails:
      mode === "account" ? "account" : "sender-subject"
  });
}

loadMessageDetails().catch(error => {
  announceStatus(`Message details loading failed: ${error.message}`);
});


// TALKING MAIL SOUND MODE VISIBILITY

function updateSoundModeVisibility() {
  const personalised = document.querySelector(
    'input[name="sound-mode"]:checked'
  )?.value === "per-account";

  document.querySelectorAll(
    ".account-sound-control"
  ).forEach(element => {
    element.hidden = !personalised;
  });
}

document.querySelectorAll(
  'input[name="sound-mode"]'
).forEach(radio => {
  radio.addEventListener(
    "change", updateSoundModeVisibility
  );
});

const originalLoadSoundPreferences = loadSoundPreferences;

loadSoundPreferences = async function() {
  await originalLoadSoundPreferences();
  updateSoundModeVisibility();
};

const originalLoadSettings = loadSettings;

loadSettings = async function() {
  await originalLoadSettings();
  updateSoundModeVisibility();
};


// TALKING MAIL DIAGNOSTICS

const diagnosticLogging =
  document.getElementById("diagnostic-logging");

const diagnosticView =
  document.getElementById("diagnostic-log-view");

async function loadDiagnosticPreferences() {
  const saved = await api.storage.local.get({
    talkingMailLoggingEnabled: false
  });

  diagnosticLogging.checked =
    saved.talkingMailLoggingEnabled === true;
}

async function saveDiagnosticPreferences() {
  await api.storage.local.set({
    talkingMailLoggingEnabled: diagnosticLogging.checked
  });
}

document.getElementById("view-diagnostic-log")
  .addEventListener("click", async () => {
    try {
      const saved = await api.storage.local.get({
        talkingMailDiagnosticLog: ""
      });

      diagnosticView.value =
        saved.talkingMailDiagnosticLog || "";

      announceStatus("Diagnostic log loaded.");
    } catch (error) {
      announceStatus("Could not load diagnostic log.");
    }
  });

document.getElementById("clear-diagnostic-log")
  .addEventListener("click", async () => {
    try {
      await api.storage.local.set({
        talkingMailDiagnosticLog: ""
      });

      diagnosticView.value = "";
      announceStatus("Diagnostic log cleared.");
    } catch (error) {
      announceStatus("Could not clear diagnostic log.");
    }
  });

loadDiagnosticPreferences().catch(() => {
  announceStatus("Could not load diagnostic preferences.");
});
