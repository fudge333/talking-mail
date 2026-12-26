from email.utils import parseaddr
#!/usr/bin/env python3
"""Talking Mail local notification bridge."""

import base64
import binascii
import json
import tempfile
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from audio_devices import devices, play_sound, speak

import hmac
import secrets

HOST = "127.0.0.1"
PORT = 18765

ALERT = Path.home() / ".thunderbird/email-alert.wav"

if not ALERT.is_file():
    ALERT = Path.home() / ".thunderbird/email-alert.wav"

if not ALERT.is_file():
    ALERT = Path.home() / ".thunderbird/email-alert.ogg"

VOICES = {
    "american_english",
    "ava-embedded-high",
    "ava-embedded-pro",
    "evan-embedded-pro",
    "nathan-embedded-high",
    "nathan-embedded-compact",
    "karen-embedded-high",
    "karen-embedded-pro",
    "lee-embedded-high",
}


# TALKING MAIL CUSTOM SOUND SUPPORT

MAX_SOUND_BYTES = 2 * 1024 * 1024
MAX_REQUEST_BYTES = 3 * 1024 * 1024


def decode_sound(sound):
    """Validate and decode a selected WAV or OGG sound."""

    if not isinstance(sound, dict):
        raise ValueError("Invalid sound selection")

    fmt = sound.get("format")
    encoded = sound.get("data")

    if fmt not in ("wav", "ogg"):
        raise ValueError("Unsupported sound format")

    if not isinstance(encoded, str):
        raise ValueError("Invalid sound data")

    if len(encoded) > 4 * ((MAX_SOUND_BYTES + 2) // 3):
        raise ValueError("Sound exceeds size limit")

    try:
        raw = base64.b64decode(
            encoded,
            validate=True
        )
    except (ValueError, binascii.Error):
        raise ValueError("Invalid base64 audio")

    if len(raw) > MAX_SOUND_BYTES:
        raise ValueError("Sound exceeds size limit")

    if fmt == "wav":
        valid = (
            len(raw) >= 12
            and raw[:4] == b"RIFF"
            and raw[8:12] == b"WAVE"
        )
    else:
        valid = raw[:4] == b"OggS"

    if not valid:
        raise ValueError("Invalid audio file")

    return fmt, raw


def play_selected_sound(sound, device):
    """Play a custom sound or the configured fallback."""

    if sound:
        fmt, raw = decode_sound(sound)

        with tempfile.NamedTemporaryFile(
            prefix="talking-mail-",
            suffix="." + fmt,
            delete=False
        ) as temporary:
            temporary.write(raw)
            filename = temporary.name

        try:
            play_sound(filename, device)
        finally:
            Path(filename).unlink(missing_ok=True)

    else:
        # No user-selected sound: speech-only notification.
        pass


lock = threading.Lock()


def notification(data, sound=True, speech=True):
    name = str(data.get("spokenName", "Mail"))[:200]

    voice = str(
        data.get("voice", "karen-embedded-high")
    )

    if voice not in VOICES:
        voice = "karen-embedded-high"

    speed = max(
        -100,
        min(100, int(data.get("speed", 30)))
    )

    count = max(1, int(data.get("count", 1)))

    if count == 1:
        text = f"New mail in {name}."

        if data.get("messageDetails") == "sender-subject":
            sender = str(data.get("sender", "")).strip()
            subject = str(data.get("subject", "")).strip()

            if sender:
                display_name = parseaddr(sender)[0] or sender
                display_name = " ".join(
                    display_name.split()
                )[:100]
                text += f" From {display_name}."

            if subject:
                subject = " ".join(subject.split())[:100]
                text += f" Subject: {subject}."
    else:
        text = f"{count} new messages in {name}."

    sound_device = str(data.get("soundDevice", ""))
    speech_device = str(data.get("speechDevice", ""))

    with lock:
        if sound:
            play_selected_sound(
                data.get("soundData"),
                sound_device
            )

        if speech:
            speak(
                text,
                voice,
                speed,
                speech_device,
            )

    print(
        "Talking Mail: notification processed "
        f"count={count} "
        f"sound={sound_device or 'default'} "
        f"speech={speech_device or 'default'}",
        flush=True,
    )



# TALKING MAIL AUTHENTICATION

TOKEN_FILE = Path.home() / ".config/talking-mail/token"


def load_auth_token():
    TOKEN_FILE.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    TOKEN_FILE.parent.chmod(0o700)

    if not TOKEN_FILE.exists():
        token = secrets.token_hex(32)
        fd = os.open(
            TOKEN_FILE,
            os.O_WRONLY | os.O_CREAT | os.O_EXCL,
            0o600,
        )
        with os.fdopen(fd, "w") as output:
            output.write(token + "\n")

    TOKEN_FILE.chmod(0o600)
    return TOKEN_FILE.read_text().strip()


AUTH_TOKEN = load_auth_token()


def allowed_origin(origin):
    if not origin:
        return True

    return (
        origin.startswith("moz-extension://")
        and "/" not in origin[len("moz-extension://"):]
    )


class Handler(BaseHTTPRequestHandler):

    def authenticated(self):
        supplied = self.headers.get("X-Talking-Mail-Token", "")
        return hmac.compare_digest(supplied, AUTH_TOKEN)

    def authorised_request(self):
        if not allowed_origin(self.headers.get("Origin", "")):
            self.respond(403, {"error": "Origin rejected"})
            return False

        if not self.authenticated():
            self.respond(401, {"error": "Authentication required"})
            return False

        return True

    def cors_headers(self):
        origin = self.headers.get("Origin", "")

        if origin and allowed_origin(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")

    def respond(self, code, data):
        body = json.dumps(data).encode("utf-8")

        self.send_response(code)
        self.send_header(
            "Content-Type", "application/json"
        )
        self.send_header(
            "Content-Length", str(len(body))
        )
        self.cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if not allowed_origin(self.headers.get("Origin", "")):
            self.respond(403, {"error": "Origin rejected"})
            return

        self.send_response(204)
        self.cors_headers()
        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type, X-Talking-Mail-Token"
        )
        self.send_header(
            "Access-Control-Allow-Methods",
            "GET, POST, OPTIONS"
        )
        self.end_headers()

    def do_GET(self):
        if not self.authorised_request():
            return

        if self.path == "/devices":
            try:
                self.respond(200, {
                    "devices": devices()
                })
            except Exception as error:
                self.respond(500, {
                    "error": str(error)
                })
            return

        self.respond(404, {
            "error": "Unknown endpoint"
        })

    def do_POST(self):
        if not self.authorised_request():
            return

        if self.path not in (
            "/notify",
            "/test-sound",
            "/test-speech",
        ):
            self.respond(404, {
                "error": "Unknown endpoint"
            })
            return

        try:
            length = int(
                self.headers.get("Content-Length", "0")
            )

            if length < 1 or length > MAX_REQUEST_BYTES:
                self.respond(413, {
                    "error": "Invalid request size"
                })
                return

            data = json.loads(
                self.rfile.read(length).decode("utf-8")
            )

            if not isinstance(data, dict):
                raise ValueError("Expected JSON object")

            sound = self.path != "/test-speech"
            speech = self.path != "/test-sound"

            threading.Thread(
                target=self.run_notification,
                args=(data, sound, speech),
                daemon=True,
            ).start()

            self.respond(202, {
                "status": "accepted"
            })

        except Exception as error:
            self.respond(400, {
                "error": str(error)
            })

    @staticmethod
    def run_notification(data, sound, speech):
        try:
            notification(data, sound, speech)
        except Exception as error:
            print(
                f"Talking Mail notification error: {error}",
                flush=True,
            )


if __name__ == "__main__":
    print(
        f"Talking Mail bridge listening on {HOST}:{PORT}",
        flush=True,
    )

    ThreadingHTTPServer(
        (HOST, PORT),
        Handler,
    ).serve_forever()
