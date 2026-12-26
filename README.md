# Talking Mail

Accessible spoken email notifications for Mozilla Thunderbird.

Developer: Rob Whyte (Fudge)
Version: 0.1.2 beta
Licence: GNU GPL version 3.0

## Features

- Spoken incoming-mail announcements.
- Individual account names, voices and speech rates.
- Optional sender and subject announcements for single messages.
- Global or per-account WAV/OGG notification sounds.
- Independent sound and speech audio-device selection.
- Quiet hours and Do Not Disturb.
- Optional diagnostic logging, limited to 10 KB.
- Accessible settings designed for Orca.

## Announcements

One message with details enabled:
New mail in The Fudge. From Lisa. Subject: Dinner tomorrow.

Multiple messages:
5 new messages in The Fudge.

Users can disable sender and subject announcements.

## Notification sounds

Talking Mail does not ship with a notification sound.

Users select their own WAV or OGG sound during setup.
Speech remains available when no sound is selected.

## Audio routing

Notification sounds and spoken announcements can use
different audio devices.

Talking Mail uses a dedicated Speech Dispatcher instance
to avoid changing Orca's speech configuration.

## Notification schedule

Choose Always notify or Use a schedule.

Default notification hours: 06:00 to 22:00.

Do Not Disturb temporarily silences notifications.

## Diagnostics

Settings includes a Diagnostics section.

Diagnostic logging is off by default.

When enabled, the extension retains up to 10 KB of recent
entries. Users can view and clear the log.

Sender names, subjects, message bodies and email addresses
are not intentionally recorded in diagnostic entries.

The Python bridge has separate operational logs that are
not yet controlled by the extension's 10 KB limit.

## Requirements

- Mozilla Thunderbird
- Linux
- Python 3
- Speech Dispatcher
- Compatible speech synthesis module
- Linux audio utilities

Voxin is supported but not required.

## Installation

See BUILDING.md.

Talking Mail consists of a Thunderbird extension and a
local Python notification bridge.

Both components are required for speech and sound playback.

## Accessibility

Developed and tested with Orca, Speech Dispatcher,
Voxin and Thunderbird on Ubuntu Linux.

## Origins

Talking Mail builds upon the Thunderbird Run Script Filter
extension. See CREDITS.md.

## Security

The bridge listens on localhost port 18765.

Its HTTP interface requires further security hardening
before general public distribution.

Do not expose the bridge to external networks.

## Licence

GNU General Public License version 3.0.
See LICENSE.

Third-party licences and copyright notices remain applicable.\nSee CREDITS.md for the separately licensed MPL-2.0 component.

## Contact

Developer: Rob Whyte (Fudge)
GitHub: fudge333
IRC server: irc.blufudge.net
IRC channel: #blufudge

## Status

Talking Mail 0.1.2 beta is under active development.
