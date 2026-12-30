# Talking Mail: Missing Audio Devices

## Problem
The audio-device dropdown may be empty when the Talking Mail Python bridge is not running.

## Check audio discovery
Run from the Talking Mail project directory:

    python3 -c "from bridge.audio_devices import devices; print(devices())"

## Check the bridge

    systemctl --user status talking-mail.service

## Optional Linux workaround
Create ~/.config/systemd/user/talking-mail.service containing:

    [Unit]
    Description=Talking Mail Thunderbird Audio Bridge
    After=pipewire.service pipewire-pulse.service

    [Service]
    Type=simple
    WorkingDirectory=/path/to/talking-mail/bridge
    ExecStart=/usr/bin/python3 /path/to/talking-mail/bridge/server.py
    Restart=on-failure
    RestartSec=3

    [Install]
    WantedBy=default.target

Replace /path/to/talking-mail with the actual installation directory.

Enable and start:

    systemctl --user daemon-reload
    systemctl --user enable --now talking-mail.service

Return to Thunderbird and refresh Talking Mail audio devices.

## Troubleshooting

    journalctl --user -u talking-mail.service -n 50 --no-pager

Verify the bridge authentication token matches the extension configuration.
Never publish authentication tokens.

This is an optional Linux workaround, not a requirement for every installation.
