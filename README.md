# Talking Mail

Accessible spoken email notifications for Mozilla Thunderbird.

Developer: Rob Whyte (Fudge)
Version: 0.1.2 beta
Licence: GNU GPL version 3.0

## Why Talking Mail?

Talking Mail was born out of a simple frustration: receiving
an email shouldn't mean having to stop what you're doing
just to find out whether it deserves your attention.

### The problem

Thunderbird can notify users when email arrives, and screen
readers such as Orca make it possible to navigate and read
messages.

However, there is a gap between receiving a notification
and knowing what that notification actually means.

A notification sound tells you something has happened,
but not necessarily which email account received a message,
who sent it or what it's about.

For blind and visually impaired users, discovering those
details can require switching applications, navigating
folders and examining messages.

That can interrupt whatever you're doing.

### Our solution

Talking Mail gives incoming email a voice.

Instead of simply hearing a notification sound, you might
hear:

> New mail in The Fudge. From Lisa. Subject: Dinner tomorrow.

Or, when several messages arrive:

> Five new messages in Gmail.

The information is delivered automatically, without
requiring you to open Thunderbird.

### Everyday benefits

**Less interruption**

Continue working or doing other activities while Talking
Mail announces incoming messages.

**Know which account received mail**

Identify incoming mail across multiple accounts without
constantly checking individual inboxes.

**Personalised voices**

Assign different voices, spoken account names and speech
rates to make notifications easier to recognise.

**Independent audio routing**

Send notification sounds to speakers while keeping spoken
notifications on a headset, or choose another combination.

Talking Mail is designed to complement Orca rather than
interfere with its normal speech.

**Your own notification sounds**

Choose WAV or OGG sounds for all accounts or personalise
them individually.

Talking Mail does not require or bundle a default sound.

**Quiet hours**

Choose when notifications are allowed and when Talking
Mail should remain silent.

Do Not Disturb provides an additional way to temporarily
silence notifications.

**Privacy and control**

Choose whether single-message announcements include
sender and subject information.

Message bodies are not announced.

### Accessibility without unnecessary complexity

Talking Mail does not replace Thunderbird or Orca.

Thunderbird manages your email. Orca helps you interact
with your computer.

Talking Mail fills the gap between them by making useful
incoming-mail information available automatically.

Although accessibility motivated its development, the
convenience of hands-free notifications can benefit anyone.

### Our philosophy

Technology should adapt to how people live and work,
rather than continually demanding their attention.

Talking Mail turns a basic email alert into a useful
spoken announcement, helping people stay informed without
constantly checking their inbox.

The project is open source so others can use it, improve
it and contribute.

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
