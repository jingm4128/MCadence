# Recurrence Management Improvements - Summary

## Overview

This document summarizes the comprehensive improvements made to MCadence's recurrence management system, including bug fixes and two new user-requested features.

---

## Part 1: Analysis & Bug Fixes

### Issues Identified

#### Bug 1: Schedule Drift in `calculateNextDue()`
**Location**: [`src/utils/date.ts:474`](src/utils/date.ts:474)

**Problem**: The function used `now` instead of `currentDue` to calculate the next due date, causing recurrence schedules to drift based on completion time.

**Example**:
- Task: "Exercise" every 2 weeks starting Feb 1
- Complete on Feb 10 (9 days late)
- **Before fix**: Next due = Feb 24 (2 weeks from Feb 10) ❌
- **After fix**: Next due = Feb 15 (2 weeks from Feb 1) ✅

**Fix Applied**: Changed calculation to use `currentDue` parameter:
```typescript
const current = dayjs(currentDue).tz(tz); // Use currentDue instead of now
```

#### Bug 2: Interval Ignored in Period Creation
**Location**: [`src/lib/state.tsx:447-477`](src/lib/state.tsx:447)

**Problem**: Auto-creation logic didn't check if enough periods had elapsed for interval > 1, creating items every period instead of every N periods.

**Example**:
- Task: "Team Meeting" every 2 weeks
- **Before fix**: Creates item EVERY week ❌
- **After fix**: Creates item every 2 weeks ✅

**Fix Applied**: 
1. Added [`calculatePeriodsBetween()`](src/utils/date.ts:747) helper function
2. Added interval checking in auto-creation logic before creating new items

---

## Part 2: New Features

### Feature 1: Stop All Future Occurrences

**User Request**: "I want to stop something from recurring with a small button"

**Implementation**:
- Added [`stopFutureOccurrences()`](src/lib/state.tsx:787-813) function in state management
- Soft-deletes all future items (from current period onward)
- Added stop button UI in [`SpendMyTimeTab`](src/components/tabs/SpendMyTimeTab.tsx:653-663)
- Icon: Circle with slash (🚫)
- Confirmation dialog before stopping

**How It Works**:
1. User clicks stop button on any recurring item
2. Confirmation dialog appears
3. System finds all items with same `baseTitle` and `periodKey >= current`
4. Soft-deletes them (prevents auto-creation of new occurrences)

**Usage**:
- Best for: Stopping a recurring habit/project you no longer want
- Preserves history: Past occurrences remain in database
- Alternative to: Deleting entire series (which deletes ALL occurrences including past)

### Feature 2: Edit Time Commitment for Future Occurrences

**User Request**: "I want to adjust the time commitment of a recurring Spend My Time item going forward"

**Implementation**:

1. **Updated Type System**:
   - Added `requiredMinutes?` to [`RecurrenceSettings`](src/lib/types.ts:33-41)
   - Allows recurrence to remember desired time commitment

2. **Added State Management Function**:
   - [`updateFutureTimeCommitment()`](src/lib/state.tsx:815-849) in state.tsx
   - Updates all future items AND recurrence settings
   - Newly created items will use updated time commitment

3. **Updated Auto-Creation Logic**:
   - [`state.tsx:530`](src/lib/state.tsx:530) now checks `recurrence.requiredMinutes`
   - Falls back to item's `requiredMinutes` if not set in recurrence

4. **Added UI Components**:
   - Clock icon button in [`SpendMyTimeTab`](src/components/tabs/SpendMyTimeTab.tsx:667-677)
   - Modal dialog with hours/minutes inputs
   - Toast notification showing how many items were updated

**How It Works**:
1. User clicks clock icon on recurring Spend My Time item
2. Modal appears with current time commitment
3. User adjusts hours/minutes
4. System updates:
   - All existing future occurrences
   - Recurrence settings (for newly created occurrences)
5. Toast shows "Updated time commitment for X future occurrence(s)"

**Example Use Case**:
- Project: "Learn Spanish" recurring weekly, currently 2 hours
- Realize you can only dedicate 1 hour going forward
- Click clock icon, change to 1 hour
- All future weeks now show 1 hour requirement
- Past weeks keep their 2-hour commitment (historical accuracy)

---

## Files Modified

### Core System Files

1. **[`src/lib/types.ts`](src/lib/types.ts)**
   - Added `requiredMinutes?` to `RecurrenceSettings` interface

2. **[`src/utils/date.ts`](src/utils/date.ts)**
   - Fixed `calculateNextDue()` to use `currentDue` instead of `now`
   - Added `calculatePeriodsBetween()` helper function

3. **[`src/lib/state.tsx`](src/lib/state.tsx)**
   - Added `stopFutureOccurrences()` function
   - Added `updateFutureTimeCommitment()` function
   - Updated auto-creation logic to check intervals
   - Updated auto-creation logic to use `recurrence.requiredMinutes`
   - Exported new functions in `useAppState()` return

### UI Components

4. **[`src/components/tabs/SpendMyTimeTab.tsx`](src/components/tabs/SpendMyTimeTab.tsx)**
   - Imported new state functions
   - Added state for stop/edit future dialogs
   - Added handler functions
   - Added stop button (circle-slash icon)
   - Added edit time button (clock icon)
   - Added confirmation dialog for stopping
   - Added modal for editing future time commitment

5. **[`src/components/tabs/HitMyGoalTab.tsx`](src/components/tabs/HitMyGoalTab.tsx)**
   - Imported `stopFutureOccurrences` function (ready for UI implementation)

6. **[`src/components/tabs/DayToDayTab.tsx`](src/components/tabs/DayToDayTab.tsx)**
   - (Same as HitMyGoalTab - ready for UI implementation)

### Documentation

7. **[`PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md)**
   - Added comprehensive "Recurrence Management" section
   - Documented best practices
   - Explained two recurrence systems
   - Added key functions reference

8. **[`RECURRENCE_ANALYSIS.md`](RECURRENCE_ANALYSIS.md)** (New)
   - Detailed bug analysis
   - Impact assessment
   - Testing recommendations
   - Data migration notes

---

## Implementation Status

### ✅ Completed

- [x] Bug fix: `calculateNextDue()` schedule drift
- [x] Bug fix: Interval checking in auto-creation
- [x] Feature: Stop future occurrences (state management)
- [x] Feature: Edit future time commitment (state management)
- [x] Feature: Auto-creation uses `recurrence.requiredMinutes`
- [x] UI: Stop button in SpendMyTimeTab
- [x] UI: Edit time button in SpendMyTimeTab
- [x] UI: Dialogs and modals for new features
- [x] Documentation: Analysis document
- [x] Documentation: PROJECT_STRUCTURE.md updates

### 🔄 Partial (Ready for Implementation)

- [ ] UI: Stop button in HitMyGoalTab (function imported, needs UI)
- [ ] UI: Stop button in DayToDayTab (function imported, needs UI)

**Note**: HitMyGoalTab and DayToDayTab don't need the "Edit Time Commitment" button since they're checklist items, not time-based items. They only need the "Stop Future Occurrences" button.

---

## How to Complete HitMyGoalTab & DayToDayTab

Follow the same pattern as SpendMyTimeTab:

1. **Add State**:
```typescript
const [confirmStopFuture, setConfirmStopFuture] = useState<{ itemId: string; title: string } | null>(null);
```

2. **Add Handler**:
```typescript
const handleStopFutureOccurrences = (item: ChecklistItem) => {
  if (item.recurrence && item.baseTitle) {
    setConfirmStopFuture({
      itemId: item.id,
      title: item.baseTitle
    });
  }
};

const confirmStopFutureOccurrences = () => {
  if (confirmStopFuture) {
    const count = stopFutureOccurrences(confirmStopFuture.itemId);
    setToastMessage(`Stopped ${count} future occurrence(s)`);
    setTimeout(() => setToastMessage(null), 3000);
    setConfirmStopFuture(null);
  }
};
```

3. **Add Button** (after recurrence icon button):
```tsx
{item.recurrence && (
  <button
    onClick={(e) => {
      e.stopPropagation();
      handleStopFutureOccurrences(item);
    }}
    className="text-gray-400 hover:text-red-600 p-0.5"
    title="Stop All Future Occurrences"
  >
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
    </svg>
  </button>
)}
```

4. **Add Dialog** (before closing div):
```tsx
<ConfirmDialog
  isOpen={!!confirmStopFuture}
  onClose={() => setConfirmStopFuture(null)}
  onConfirm={confirmStopFutureOccurrences}
  title="Stop Future Occurrences"
  message={`This will stop all future occurrences of "${confirmStopFuture?.title || ''}". Continue?`}
  confirmText="Stop Future Occurrences"
/>
```

---

## Testing Recommendations

### Test Bug Fixes

1. **Schedule Drift Fix**:
   - Create "Exercise" recurring every 2 weeks
   - Complete it 5 days late
   - Verify next occurrence is still 2 weeks from original schedule, not from completion

2. **Interval Support**:
   - Create "Team Meeting" recurring every 3 weeks
   - Wait for auto-creation to trigger
   - Verify items appear every 3 weeks, not weekly

### Test New Features

3. **Stop Future Occurrences**:
   - Create daily recurring task "Meditation"
   - Let 3-4 occurrences accumulate
   - Click stop button on today's occurrence
   - Verify today and future occurrences are deleted
   - Verify past occurrences remain

4. **Edit Future Time Commitment**:
   - Create weekly recurring project "Learn Spanish" with 2 hours
   - Let 2-3 occurrences exist
   - Click clock icon, change to 1 hour
   - Verify all existing future weeks updated to 1 hour
   - Verify next auto-created occurrence has 1 hour
   - Verify past occurrences still show 2 hours

---

## Best Practices Summary

### Stopping Recurring Items

**Option 1: Stop Future Occurrences** (NEW! ⭐)
- Click the circle-slash icon
- Stops from current period onward
- Keeps past occurrences for history

**Option 2: Delete All Occurrences**
- Swipe to delete → "Delete all occurrences"
- Removes entire series (past + future)
- Use when you want to completely erase the series

### Adjusting Time Commitment

**For SpendMyTime Items** (NEW! ⭐)
- Click the clock icon on any recurring item
- Adjust hours/minutes
- Updates all future occurrences + recurrence template

**For Checklist Items**
- No time commitment to adjust
- Can edit title, category, due date individually

---

## Migration Notes

### Existing Data

- Bug fixes apply automatically to future calculations
- Existing items with incorrect schedules will continue with their current schedule
- New items created after fix will have correct schedules
- Consider offering "Reset Schedule" feature if many users have drifted schedules

### New Fields

- `RecurrenceSettings.requiredMinutes` is optional
- Existing recurring items work without it
- Only populated when user uses "Edit Future Time" feature
- Auto-creation falls back to item's `requiredMinutes` if not set

---

## Summary

This update provides a comprehensive improvement to recurrence management:

1. ✅ **Fixed two critical bugs** affecting interval-based recurrence
2. ✅ **Added "Stop Future Occurrences"** for easy recurrence termination
3. ✅ **Added "Edit Future Time Commitment"** for flexible time management
4. ✅ **Improved documentation** with best practices and technical details

Users now have precise control over their recurring items with intuitive UI buttons and proper schedule management.
