# MCadence Project Structure

This document provides a comprehensive overview of the MCadence codebase to assist with future development.

## Overview

MCadence is a productivity tracking application built with Next.js 14 (App Router), React, and TypeScript. It features:
- Three-tab task management (Day to Day, Hit My Goal, Spend My Time)
- Time tracking with timer functionality (supports concurrent timers)
- AI-powered features (Quick Add, Insights, Cleanup suggestions)
- Multi-provider AI support (OpenAI, Gemini, Anthropic)
- Local storage persistence
- Settings panel with customizable preferences
- Automatic backups with configurable frequency
- Configurable swipe gestures per tab
- Long press to edit items (all tabs: title, category, due date; SpendMyTime also: time spent)
- Recurrence support for all tabs (Day to Day, Hit My Goal, Spend My Time)
- Notes support for all items (free-form text notes per item/occurrence)
- Enter key to save in edit modals (except notes which use Ctrl+Enter)
- Click to edit AI settings items (provider, API key, model)
- Select-all on focus for number inputs (easier editing)

---

## Directory Structure

```
src/
├── app/                    # Next.js App Router
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main page (entry point)
│   ├── globals.css         # Global styles (Tailwind)
│   └── api/                # API Routes
│       ├── insight/route.ts    # AI Insight generation
│       ├── quickadd/route.ts   # AI Quick Add parsing
│       └── cleanup/route.ts    # AI Cleanup suggestions
│
├── components/             # React Components
│   ├── HomePageContent.tsx     # Main app container
│   ├── layout/             # Layout components
│   │   ├── Header.tsx          # App header
│   │   └── Layout.tsx          # Main layout wrapper
│   ├── tabs/               # Tab content components
│   │   ├── DayToDayTab.tsx     # Checklist tab (daily tasks, with recurrence support)
│   │   ├── HitMyGoalTab.tsx    # Checklist tab (goals, with recurrence support)
│   │   └── SpendMyTimeTab.tsx  # Time tracking tab (with recurrence support)
│   ├── ui/                 # Reusable UI components
│   │   ├── Button.tsx          # Button component
│   │   ├── Modal.tsx           # Modal, ConfirmDialog, RecurrenceDeleteDialog, NotesEditorModal
│   │   ├── CategoryEditorModal.tsx  # Category management
│   │   ├── CategorySelector.tsx     # Category dropdown
│   │   ├── ImportExportModal.tsx    # Data import/export
│   │   ├── ProgressBar.tsx          # Progress visualization
│   │   ├── RecurrenceSelector.tsx   # Recurrence settings (with interval support)
│   │   ├── SettingsModal.tsx        # App settings (backup, timers, swipe config)
│   │   ├── SwipeableItem.tsx        # Swipe gestures (configurable actions)
│   │   ├── TabBar.tsx               # Tab navigation
│   │   ├── TabHeader.tsx            # Shared tab header (archive icon, add button, filter)
│   │   └── WelcomeModal.tsx         # First-time user welcome/import prompt
│   └── ai/                 # AI Feature components
│       ├── AiPanel.tsx         # AI settings panel
│       ├── InsightCard.tsx     # Insight display
│       ├── QuickAddSection.tsx # Quick add UI
│       └── CleanupSection.tsx  # Cleanup suggestions UI
│
├── lib/                    # Core libraries
│   ├── types.ts            # TypeScript type definitions
│   ├── constants.ts        # Application constants
│   ├── storage.ts          # LocalStorage persistence
│   ├── state.tsx           # React Context for app state
│   └── ai/                 # AI-related modules
│       ├── providers.ts        # AI provider configurations
│       ├── settings.ts         # User AI settings management
│       ├── server-config.ts    # Server-side AI config
│       ├── types.ts            # Shared AI types
│       ├── utils.ts            # Shared AI utilities (NEW)
│       ├── insight/            # AI Insights module
│       │   ├── index.ts            # Public exports
│       │   ├── types.ts            # Insight-specific types
│       │   ├── stats.ts            # Stats builder
│       │   └── generate.ts         # Insight generator
│       ├── quickadd/           # AI Quick Add module
│       │   ├── index.ts            # Public exports
│       │   ├── types.ts            # QuickAdd-specific types
│       │   └── generate.ts         # Proposal generator
│       └── cleanup/            # AI Cleanup module
│           ├── index.ts            # Public exports
│           ├── types.ts            # Cleanup-specific types
│           ├── stats.ts            # Cleanup stats builder
│           └── generate.ts         # Suggestion generator
│
├── hooks/                  # Custom React hooks
│   ├── index.ts                # Hook exports
│   └── useHistoryGuard.ts      # History/back navigation
│
└── utils/                  # Utility functions
    ├── date.ts                 # Date/time utilities
    └── uuid.ts                 # UUID generation
```

---

## Core Modules

### 1. Type System (`src/lib/types.ts`)

Central type definitions used throughout the app:

```typescript
// Tab identifiers
type TabId = "dayToDay" | "hitMyGoal" | "spendMyTime";

// Base item structure (common fields)
interface BaseItem {
  id: string;
  tab: TabId;
  title: string;
  isArchived: boolean;
  isDeleted?: boolean;    // Soft-delete flag (keeps data, hides from UI)
  deletedAt?: string;     // When the item was soft-deleted
  dueDate?: string | null; // Optional due date (ISO timestamp) - items with no dueDate sort to bottom
  notes?: string;         // Free-form text notes for the item
  // ... other fields
}

// Item types
interface ChecklistItem extends BaseItem { ... }  // For dayToDay, hitMyGoal
interface TimeItem extends BaseItem { ... }       // For spendMyTime

// Recurrence settings (supports arbitrary intervals)
interface RecurrenceSettings {
  frequency: 'daily' | 'weekly' | 'monthly';
  interval: number;           // e.g., 2 = every 2 days/weeks/months
  totalOccurrences: number;
  completedOccurrences: number;
  nextDue?: string;
}

// Type guards
isChecklistItem(item)  // Check if dayToDay or hitMyGoal
isTimeItem(item)       // Check if spendMyTime
```

### 2. State Management (`src/lib/state.tsx`)

React Context providing global app state:

```typescript
const { state, addChecklistItem, addTimeItem, updateItem, ... } = useAppState();

// Archive features
archiveAllCompletedInTab(tabId)  // Batch archive all completed items in a tab
isItemCompleted(item)            // Helper to check completion status

// Delete features
deleteItem(id)                   // Soft-delete a single item
deleteRecurringSeries(id)        // Soft-delete ALL items in a recurring series (same baseTitle)

// Item sorting by due date
// Items are sorted by effective due date (dueDate || recurrence.nextDue)
// Items with no due date are placed at the bottom
```

**Soft-Delete Behavior:**

Items are soft-deleted rather than hard-deleted:
- When deleted, items are marked with `isDeleted: true` and `deletedAt` timestamp
- Item data and all action logs are preserved in storage (for history/analytics)
- Soft-deleted items are filtered out from all UI views
- Recurring items that are deleted will NOT generate new occurrences

**Recurring Item Deletion:**

When deleting a recurring item, users are presented with a choice dialog:
- **Delete this occurrence only** - Deletes just the current period item, recurrence continues
- **Delete all occurrences** - Deletes ALL items with the same `baseTitle`, stopping the series entirely

This is handled by the `RecurrenceDeleteDialog` component in `Modal.tsx`.

**Recurring Item Auto-Creation:**

The state provider includes a useEffect that automatically creates new period items when periods pass for date-tagged recurring items:
- Recurring items use `periodKey` (YYYYMMDD format) to track which period they belong to
- When a period passes (e.g., yesterday's daily item), a new item is created for the current period
- Old items are marked as "missed" if not completed
- **Deduplication**: A `processedRecurrences` Set prevents duplicate items when multiple old period items exist for the same recurring task

**Converting Non-Recurring to Recurring:**

When editing a non-recurring item and enabling recurrence, the `confirmEditRecurrence` function in tab components:
1. Sets `baseTitle` to the original title (without period suffix)
2. Formats `title` with the period key suffix (e.g., "Task-20260126")
3. Sets `periodKey` to the current period (YYYYMMDD format)
4. Sets `recurrence.nextDue` to the appropriate due date for the period
5. Clears the explicit `dueDate` field (recurring items use `recurrence.nextDue` instead)

This ensures the converted item behaves identically to items created as recurring from the start.

### 3. Constants (`src/lib/constants.ts`)

Application constants including:
- `STORAGE_KEY` - LocalStorage key
- `DEFAULT_CATEGORIES` - Pre-populated categories
- `TAB_CONFIG` - Tab metadata (labels, icons)
- `ITEM_STATUS` - Status constants (active, done, missed)
- `FREQUENCY_OPTIONS` - Recurrence frequencies

### 4. Storage (`src/lib/storage.ts`)

LocalStorage persistence functions:
- `loadState()` / `saveState()` - App state
- `loadCategories()` / `saveCategories()` - Categories
- `exportState()` / `importState()` - Import/export
- `loadSettings()` / `saveSettings()` - App settings

Data detection and welcome modal functions:
- `hasData()` - Check if there are any non-deleted items in localStorage
- `hasSeenWelcome()` - Check if user has seen the welcome modal
- `markWelcomeSeen()` - Mark welcome modal as seen
- `clearWelcomeSeen()` - Reset welcome modal state (called by `clearState()`)

### 5. App Settings (`src/lib/types.ts` + `src/lib/storage.ts`)

Configurable app settings with persistence:

```typescript
interface AppSettings {
  // Backup settings
  backupFrequency: 'never' | 'daily' | 'weekly' | 'monthly';
  lastBackupDate?: string;
  
  // Timer concurrency
  allowConcurrentTimers: boolean;  // Allow multiple timers in Spend My Time
  
  // Week start day (0=Sunday, 1=Monday, ..., 6=Saturday)
  weekStartDay: WeekStartDay;  // Affects recurring item due dates for weekly items
  
  // Swipe action configuration per tab
  swipeConfig: {
    dayToDay: { left: SwipeAction; right: SwipeAction };
    hitMyGoal: { left: SwipeAction; right: SwipeAction };
    spendMyTime: { left: SwipeAction; right: SwipeAction };
  };
}

type WeekStartDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;  // Sunday=0 through Saturday=6
type SwipeAction = 'delete' | 'archive';
```

Backup functions:
```typescript
isBackupDue(settings)       // Check if backup should run
performAutoBackup()         // Create and download backup
getTimeUntilNextBackup()    // Human-readable time until next
```

---

## AI Architecture

### Provider Configuration (`src/lib/ai/providers.ts`)

Supports three AI providers:
- **OpenAI** (GPT-4o-mini, GPT-4o, GPT-4-turbo, GPT-3.5-turbo)
- **Gemini** (Gemini-2.0-flash, Gemini-1.5-flash, Gemini-1.5-pro)
- **Anthropic** (Claude-3.5-sonnet, Claude-3.5-haiku, Claude-3-opus)

Key functions:
```typescript
callAIProvider(params)           // Make API call to any provider
validateAPIKeyForProvider(key)   // Validate API key format
detectProviderFromKey(key)       // Auto-detect provider from key
```

### Settings Management (`src/lib/ai/settings.ts`)

Client-side AI settings:
```typescript
loadUserSettings()      // Load from localStorage
saveUserSettings()      // Save to localStorage
getEffectiveSettings()  // Get computed settings
getAIRequestConfig()    // Get config for API calls
isAIEnabled()           // Check if AI is available
```

### Server Configuration (`src/lib/ai/server-config.ts`)

Server-side AI call handling:
```typescript
makeServerAICall(params)    // Execute AI call with proper key
extractAIConfig(body)       // Extract config from request
hasValidApiKey(config)      // Validate API key availability
```

### Shared Utilities (`src/lib/ai/utils.ts`)

Common utilities used across AI features:
```typescript
truncateTitle(title, maxLen)     // Truncate with ellipsis
extractJSONFromText<T>(text)     // Extract JSON from AI response
getErrorStatusCode(errorMessage) // Map errors to HTTP status
clamp(value, min, max)           // Clamp numeric value
```

---

## AI Features

### 1. Quick Add (`src/lib/ai/quickadd/`)

Parses natural language into structured tasks/goals/projects.

**Flow:**
1. User enters text → `QuickAddSection.tsx`
2. Client calls `/api/quickadd` with text + categories
3. Server calls AI via `makeServerAICall()`
4. AI returns proposals with tab, recurrence, duration
5. User edits/approves proposals → items created

**Proposal Editing Features:**
- **Tab Selection** - Switch between Day to Day, Hit My Goal, Spend My Time
- **Title** - Edit the item title
- **Category** - Select from available categories
- **Recurrence** - One-off, Daily, Weekly, Monthly (for all tabs)
- **Interval** - "Every X" days/weeks/months (e.g., every 2 weeks) - available when recurrence is enabled
- **Duration** - Time goal per period (for spendMyTime)
- **Due Date** (optional) - Available for all tabs, allows setting a deadline
- **Total Occurrences** - Limit recurring items (leave empty for forever)

### 2. Insights (`src/lib/ai/insight/`)

Generates weekly productivity insights from aggregated stats.

**Flow:**
1. Stats computed locally → `buildInsightStats()`
2. Stats sent to `/api/insight`
3. AI generates highlights, patterns, friction, encouragement
4. Insights displayed in `InsightCard.tsx`

### 3. Cleanup (`src/lib/ai/cleanup/`)

Suggests items to archive or delete based on staleness.

**Flow:**
1. Cleanup candidates identified → `buildCleanupStats()`
2. Stats sent to `/api/cleanup`
3. AI suggests archive/delete actions with reasons
4. User reviews in `CleanupSection.tsx`

---

## Date Utilities (`src/utils/date.ts`)

Comprehensive date handling using dayjs:

```typescript
// Core
getNowNY()                    // Current time in NY timezone
getWeekStart() / getWeekEnd() // Week boundaries

// Period ranges (for AI Insights)
getThisWeekRangeNY()
getLast7DaysRangeNY()
getCustomRangeNY(start, end)

// Recurrence helpers
calculateNextDue(currentDue, frequency, interval)  // Supports arbitrary intervals
getInitialDueDate(frequency)
advanceRecurrence(settings)                        // Honors interval from settings

// Period keys for recurring items
getCurrentPeriodKey(frequency)
formatTitleWithPeriod(title, periodKey)
isPeriodPassed(periodKey, frequency)
getPeriodDueDate(periodKey, frequency)            // Get due date for a specific period

// Due date display
formatDueDateDisplay(dueDate, isComplete)         // Consistent due date formatting
// Returns "- no due date" when no date exists
// Returns relative time ("2d left") for active items
// Returns formatted date for completed items

// Urgency status (for deadline alerts)
getUrgencyStatus(nextDue, isComplete)              // Basic time-based urgency
getUrgencyStatusWithWork(nextDue, remainingMin, isComplete)  // Work-based urgency
// Alert when: time left < 3X of remaining work time
// Effective due date: uses dueDate if set, otherwise recurrence.nextDue
```

---

## Component Patterns

### Tab Components

Each tab follows a similar pattern:
1. Filter items by tab
2. Separate active vs done/archived
3. Render item list with SwipeableItem wrapper for swipe gestures
4. Handle add/edit/delete/complete

### SwipeableItem Component (`src/components/ui/SwipeableItem.tsx`)

A reusable wrapper that enables swipe and long press gestures on list items:
- **Swipe left** → Configurable action (delete or archive)
- **Swipe right** → Configurable action (delete or archive)
- **Long press** → Opens edit modal for all tabs

```typescript
<SwipeableItem
  onSwipeLeft={swipeHandlers.onSwipeLeft}
  onSwipeRight={swipeHandlers.onSwipeRight}
  onLongPress={() => handleEditItem(item)}  // Optional: long press callback
  leftLabel={swipeHandlers.leftLabel}       // "Delete" or "Archive"
  rightLabel={swipeHandlers.rightLabel}     // "Delete" or "Archive"
  leftColor={swipeHandlers.leftColor}       // bg-red-500 or bg-blue-500
  rightColor={swipeHandlers.rightColor}     // bg-red-500 or bg-blue-500
  longPressDelay={500}                      // Optional: delay in ms (default: 500)
  disabled={isActive}  // Optional: disable swipe during active timer
>
  {/* Item content */}
</SwipeableItem>
```

Supports both touch (mobile) and mouse (desktop) interactions.
Swipe actions are configurable per-tab in Settings.

**Long Press Edit Modal (all tabs):**
- **Day to Day** - Edit title, category, and due date
- **Hit My Goal** - Edit title, category, and due date
- **Spend My Time** - Edit title, category, due date, and completed time

Recurrence editing remains accessible via the small recurrence icon on items.

### TabHeader Component (`src/components/ui/TabHeader.tsx`)

Shared header component used across all three tabs with unified styling:
- **Archive Icon Button** - Box icon that toggles archive view
  - Click: Toggle between active items and archived items view
  - Long press (500ms): Archive all completed items in the current tab
  - Shows count badge when there are archived items
  - Shows green dot indicator when there are completed items to archive
  - Tooltip shows "Long press to archive X completed" on hover
- **Add Button** - "+" icon to open add item modal
- **Category Filter** - Dropdown to filter items by category

All buttons use unified sizing (w-9 h-9) for visual consistency.

### SettingsModal Component (`src/components/ui/SettingsModal.tsx`)

Central settings panel accessible from the menu:
- **Category Management** - Edit categories (moved from direct menu item)
- **Backup Settings** - Configure auto-backup frequency (never/daily/weekly/monthly)
- **Timer Settings** - Enable/disable concurrent timers for Spend My Time
- **Swipe Configuration** - Customize swipe left/right actions per tab

### WelcomeModal Component (`src/components/ui/WelcomeModal.tsx`)

First-time user onboarding modal that appears when:
- No data exists in localStorage (first visit or after clearing data)
- User has not previously dismissed the modal

The modal offers two options:
- **Import Backup** - Opens file picker to import a previous backup JSON file
- **Start Fresh** - Dismisses the modal and begins with empty data

This improves UX for users who need to restore data after browser clear or deployment changes.
The modal state is tracked via `hasSeenWelcome()` and `markWelcomeSeen()` in storage.ts.

### AI Components

Pattern for AI feature components:
1. Check if AI is enabled
2. Show loading state during API call
3. Display results with edit capability
4. Handle approval/rejection

### AI Settings Panel (`src/components/ai/AiPanel.tsx`)

The AI Settings panel uses a click-to-edit pattern for each setting item:
- **Provider** - Shows current provider, click to select different provider
- **API Key** - Shows masked key or "Click to configure", click to edit
- **Model** - Shows current model, click to select different model

Each setting displays as a read-only field that becomes editable on click.
Pressing Enter saves the API key; pressing Escape cancels editing.
Fields highlight on hover to indicate they are clickable.

### Keyboard Shortcuts

**Add/Edit Modals:**
- **Enter** - Save and close modal (for title inputs in Add Task, Add Goal, Add Project, Edit Project)
- Notes editor uses **Ctrl+Enter** (not Enter) to prevent accidental saves while typing

---

## API Route Pattern

All AI routes follow this pattern:

```typescript
export async function POST(request: NextRequest) {
  // 1. Validate request size
  // 2. Parse and validate body
  // 3. Extract AI config
  // 4. Check API key availability
  // 5. Call makeServerAICall()
  // 6. Extract and validate JSON response
  // 7. Return success or error
}
```

---

## Recurrence Management

### Overview

MCadence supports recurring items across all three tabs with advanced features:
- **Interval-based recurrence**: "Every X days/weeks/months" (e.g., every 2 weeks)
- **Period-tagged system**: Automatically creates new period items when periods pass
- **Occurrence limits**: Set total occurrences or run forever
- **Soft-delete series**: Stop entire recurring series while preserving history

### Best Practices

#### Stopping a Recurring Item

To completely stop a recurring series:
1. Delete any occurrence of the recurring item (swipe or delete button)
2. In the dialog, select **"Delete all occurrences"**
3. This soft-deletes all items with the same `baseTitle` and prevents future occurrences

**Important**: Selecting "Delete this occurrence only" will only remove the current period item—new occurrences will still be created.

#### Adjusting Time Commitment (Spend My Time)

**Current Limitation**: There is no direct way to adjust `requiredMinutes` for future occurrences.

**Workaround**:
- Delete all occurrences and recreate with new time commitment, OR
- Manually edit each future occurrence via long-press

**Future Enhancement**: Consider adding `requiredMinutes` to `RecurrenceSettings` so editing recurrence settings updates time commitment for future occurrences.

#### Interval-Based Recurrence

The system now properly handles intervals > 1:
- **Calculation from due date**: [`calculateNextDue()`](src/utils/date.ts:474) uses the current due date, not completion time, preventing schedule drift
- **Period creation with intervals**: Auto-creation logic ([`state.tsx:447-477`](src/lib/state.tsx:447)) checks if enough periods have elapsed using [`calculatePeriodsBetween()`](src/utils/date.ts:747)
- **Examples**:
  - Every 2 weeks: Creates item bi-weekly on the same day
  - Every 3 months: Creates item quarterly on the 1st
  - Every 5 days: Creates item every 5 days at midnight

### Technical Details

#### Two Recurrence Systems

**1. Period-Tagged System (Current)**
- Uses `periodKey` (YYYYMMDD format) to track which period an item belongs to
- Auto-creates new period items when periods pass
- Best for date-based recurring items (daily, weekly, monthly)
- Interval support added via `calculatePeriodsBetween()`

**2. Legacy Auto-Reset System**
- No `periodKey`, resets on completion
- Used for backwards compatibility
- Calls `advanceRecurrence()` when completed
- Honors interval from settings

#### Key Functions

```typescript
// Calculate next due date from current due (prevents drift)
calculateNextDue(currentDue, frequency, tz, interval, weekStartDay)

// Check if enough periods passed for interval > 1
calculatePeriodsBetween(fromPeriodKey, toPeriodKey, frequency, weekStartDay)

// Get current period key for a frequency
getCurrentPeriodKey(frequency, date, weekStartDay)

// Advance recurrence (returns null if limit reached)
advanceRecurrence(recurrence)
```

#### Recurrence Creation Flow

1. User enables recurrence in add/edit form
2. [`RecurrenceSelector`](src/components/ui/RecurrenceSelector.tsx) captures: frequency, interval, total occurrences, timezone
3. Tab component calls `addChecklistItem()` or `addTimeItem()`
4. State provider:
   - Calculates `periodKey` for current period
   - Formats title with period suffix (e.g., "Task-20260222")
   - Sets `baseTitle` (without suffix) for series tracking
   - Calculates `nextDue` from period key
5. Auto-creation logic runs on app load:
   - Finds items where `isPeriodPassed(periodKey)` is true
   - Checks interval: skips if not enough periods elapsed
   - Creates new item for current period
   - Marks old item as "missed" if not completed

---

## Key Files for Common Tasks

| Task | Files |
|------|-------|
| Add new item type | `types.ts`, `state.tsx`, tab component |
| Add AI feature | `ai/*/types.ts`, `ai/*/generate.ts`, `api/*/route.ts`, component |
| Change date logic | `utils/date.ts` |
| Modify categories | `constants.ts`, `CategoryEditorModal.tsx` |
| Change storage | `storage.ts` |
| Add new provider | `ai/providers.ts`, `ai/server-config.ts` |
| Modify settings | `types.ts` (AppSettings), `storage.ts`, `SettingsModal.tsx` |
| Change swipe behavior | `storage.ts` (DEFAULT_SETTINGS), tab components |
| Add backup feature | `storage.ts`, `SettingsModal.tsx` |
| Add long press editing | `SwipeableItem.tsx`, tab component (add onLongPress handler) |
| Recurring item deletion | `state.tsx` (deleteRecurringSeries), `Modal.tsx` (RecurrenceDeleteDialog), tab components |
| Edit item notes | `Modal.tsx` (NotesEditorModal), tab components (notes button + editNotesState) |
| Enter key to save | Tab components (add onKeyDown handler to title inputs) |
| AI settings editing | `AiPanel.tsx` (AISettingsPanel with click-to-edit pattern) |
| First-time user onboarding | `WelcomeModal.tsx`, `storage.ts` (hasData, welcome state functions), `HomePageContent.tsx` |


