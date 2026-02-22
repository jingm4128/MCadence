# MCadence Hidden Features Guide
This guide only covers non-obvious behavior.

## Gestures and Power Shortcuts
- `Long press an item`: opens full edit modal (title/category/due date or completed time for time projects).
- `Swipe item left/right`: action is configurable per tab (`Archive` or `Delete`).
- `Long press archive icon` in tab header: archives all completed items in that tab.
- `Click recurrence icon` on an item: edit recurrence without opening full item edit.
- `Click notes icon`: quick notes editor (`Ctrl/Cmd + Enter` saves).


## Timer Behavior (Spend My Time)
- Tapping a project card toggles start/stop timer.
- Default behavior: starting one timer stops any other running timer.
- You can allow multiple simultaneous timers in `Settings -> Timer Settings`.
- Active timer projects cannot be swiped until stopped.

## Backup/Restore Behaviors You Might Miss
- Export is JSON backup of items, action history, and categories.
- Import supports:
  - `Combine`: merge into current data
  - `Overwrite`: replace current data
- Auto-backup can be scheduled (`Never`, `Daily`, `Weekly`, `Monthly`) and downloads a JSON file when due.

## AI Behavior (Not Automatic)
- AI does nothing until explicitly run.
- `Quick Add`: generates proposals only; nothing is added until `Approve & Add`.
- `Clean-up`: suggestions are pre-selected, but no change happens until `Approve Changes`.
- AI features require a valid provider API key in AI Settings.

## Data Model Practical Notes
- Deletions are soft-deletes in app state (hidden from UI, history retained for logs/backups).
- All data is browser-local; use regular backups (can be set in the settings) if you care about persistence across devices/browser resets.
