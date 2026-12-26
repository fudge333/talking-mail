# Building Talking Mail

## Components

Talking Mail consists of a Thunderbird MailExtension
and a local Python notification bridge.

## Requirements

- Linux
- Mozilla Thunderbird
- Python 3
- Speech Dispatcher
- Compatible speech synthesis module
- Linux audio playback utilities
- zip and unzip

Voxin is supported but optional.

## Python dependencies

The bridge uses Python standard-library modules
and external system utilities.

A requirements.txt file is unnecessary unless external
Python packages are introduced.

## Build the XPI

Run from the repository root:

    python3 -m json.tool manifest.json
    python3 -m py_compile bridge/server.py bridge/audio_devices.py

    zip -r talking-mail-0.1.2.xpi \
        manifest.json \
        background.js \
        diagnostic-log.js \
        incoming-mail.js \
        options/options.html \
        options/options.js \
        content \
        api

Verify the package:

    unzip -t talking-mail-0.1.2.xpi

The XPI must not contain:

- Notification sound files.
- Python bridge files.
- Development backups.
- Local logs.
- Test extensions.

The Python bridge is distributed as source separately
from the Thunderbird XPI.

JavaScript syntax and functional testing are required
before publishing a release.

## Install

In Thunderbird, open Add-ons and Themes and select
Install Add-on From File.

Choose the generated XPI.

## Start the bridge

From the repository root, run:

python3 bridge/server.py

The bridge listens on localhost port 18765.

## Configure

Open Talking Mail Settings and configure:

- Account voices and spoken names.
- Speech rates.
- Global or per-account notification sounds.
- Independent sound and speech audio devices.
- Sender and subject announcement preferences.
- Quiet hours and Do Not Disturb.
- Diagnostics.

## Testing

Test single and multiple message announcements,
audio routing, quiet hours, privacy preferences,
diagnostic logging and Orca compatibility.

## Security

The localhost HTTP interface needs additional
authentication and validation before public release.
