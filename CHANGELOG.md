# Changelog

All notable changes to this extension are documented here.

## [Unreleased]

- Works from the terminal: the shortcut now fires while the integrated terminal is focused, using the last active editor — no need to click back into the editor first.
- Renamed the command id to `send-reference-to-terminal.sendToTerminal` to match the extension. Custom keybindings pointing at the old id need updating; the default keybinding is unaffected.

## [1.1.0]

- Clickable terminal links: references printed in the terminal (`@path#L10-20`) now open the file at that line when clicked.
- Renamed display name to **Send Reference to Terminal** and aligned the command title.

## [1.0.0]

- Single smart **Send to Terminal** command: sends the file path with line numbers when text is selected, or just the file path when nothing is selected.
- Default keybinding `Alt+Cmd+K` (macOS) / `Ctrl+Alt+K` (Windows/Linux), matching the Claude Code extension.
- Fork of [Send Selection to Terminal](https://github.com/bryceremick/send_selection_to_terminal_extension) by Bryce Remick.
