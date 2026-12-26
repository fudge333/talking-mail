import atexit
"""Talking Mail audio-device discovery and routing."""

import json
import os
import subprocess
import time
from pathlib import Path

SPEECH_SOCKET = Path(
    os.environ.get("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}")
) / "talking-mail-speechd.sock"

SPEECH_PROCESS = None
SPEECH_DEVICE = None


def devices():
    result = subprocess.run(
        ["pactl", "--format=json", "list", "sinks"],
        capture_output=True,
        text=True,
        check=True,
        timeout=10,
    )

    return [
        {
            "name": sink["name"],
            "description": sink.get(
                "description", sink["name"]
            ),
        }
        for sink in json.loads(result.stdout)
    ]


def validate_device(name):
    if not name:
        return ""

    names = {device["name"] for device in devices()}

    if name not in names:
        raise ValueError(f"Unknown audio device: {name}")

    return name


def play_sound(filename, device=""):
    device = validate_device(device)

    command = ["paplay"]

    if device:
        command.extend(["--device", device])

    command.append(str(filename))

    subprocess.run(
        command,
        check=True,
        timeout=30,
    )


def ensure_speech_server(device=""):
    global SPEECH_PROCESS, SPEECH_DEVICE

    device = validate_device(device)

    if (
        SPEECH_PROCESS is not None
        and SPEECH_PROCESS.poll() is None
        and SPEECH_DEVICE == device
        and SPEECH_SOCKET.exists()
    ):
        return

    if SPEECH_PROCESS is not None:
        if SPEECH_PROCESS.poll() is None:
            SPEECH_PROCESS.terminate()
            try:
                SPEECH_PROCESS.wait(timeout=5)
            except subprocess.TimeoutExpired:
                SPEECH_PROCESS.kill()
                SPEECH_PROCESS.wait()
        SPEECH_PROCESS = None

    if SPEECH_SOCKET.exists():
        SPEECH_SOCKET.unlink()

    env = os.environ.copy()

    if device:
        env["PULSE_SINK"] = device
    else:
        env.pop("PULSE_SINK", None)

    SPEECH_PROCESS = subprocess.Popen(
        [
            "speech-dispatcher",
            "-s",
            "-c", "unix_socket",
            "-S", str(SPEECH_SOCKET),
            "-P", str(SPEECH_SOCKET) + ".pid",
            "-t", "0",
        ],
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=open(
            "/tmp/talking-mail-speechd-error.log",
            "a"
        ),
    )

    SPEECH_DEVICE = device

    for _ in range(40):
        if SPEECH_SOCKET.exists():
            return
        if SPEECH_PROCESS.poll() is not None:
            raise RuntimeError(
                "Dedicated Speech Dispatcher exited."
            )
        time.sleep(0.1)

    raise RuntimeError(
        "Dedicated Speech Dispatcher did not start."
    )


def speak(text, voice, speed, device=""):
    ensure_speech_server(device)

    env = os.environ.copy()
    env["SPEECHD_ADDRESS"] = (
        f"unix_socket:{SPEECH_SOCKET}"
    )

    subprocess.run(
        [
            "spd-say",
            "-o", "voxin",
            "-y", voice,
            "-r", str(speed),
            "-P", "notification",
            "-w",
            text,
        ],
        env=env,
        check=True,
        timeout=120,
    )



# TALKING MAIL SPEECH LIFECYCLE

def cleanup_talking_mail_speech():
    global SPEECH_PROCESS

    process = SPEECH_PROCESS

    if process is None:
        return

    if process.poll() is None:
        process.terminate()

        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()

    SPEECH_PROCESS = None


atexit.register(cleanup_talking_mail_speech)
