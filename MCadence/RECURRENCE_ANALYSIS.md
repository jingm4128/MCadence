# Recurrence Management Analysis and Recommendations

## Summary

This document analyzes the recurrence management system in MCadence and provides answers to three key questions, along with identified bugs and recommended fixes.

---

## Question 1: How to Stop Something from Recurring?

### Current Best Practice

When you want to stop a recurring item, use the **"Delete all occurrences"** option:

1. Swipe to delete (or tap delete icon) on any occurrence of the recurring item
2. A dialog appears with two options:
   - **"Delete this occurrence only"** - Removes just the current period item, recurrence continues
   - **"Delete all occurrences"** - Stops the entire recurring series
3. Select **"Delete all occurrences"**

### How It Works

- The system calls [`deleteRecurringSeries()`](src/lib/state.tsx:731-759)
- This soft-deletes ALL items with the same `baseTitle` in the same tab
- Soft-deleted items are marked with `isDeleted: true` and `deletedAt` timestamp
- The auto-creation logic (lines 407-545 in state.tsx) excludes deleted items, so no new occurrences are created

### Alternative Method

You can also edit the recurrence settings and disable recurrence:
1. Click the recurrence icon (repeat symbol) on the item
2. Uncheck "Enable Recurrence"
3. Confirm

However, this only affects the current occurrence, not the entire series. **Use "Delete all occurrences" for cleanest results.**

---

## Question 2: How to Adjust Time Commitment for Recurring Spend My Time Items?

### Current Limitation

**There is currently no direct way to adjust the time commitment (required hours/minutes) for future occurrences of a recurring Spend My Time item.**

The recurrence editor allows you to modify:
- ✅ Frequency (daily/weekly/monthly)
- ✅ Interval (every X periods)
- ✅ Total occurrences (limit)
- ❌ **Time commitment (requiredMinutes) - NOT INCLUDED**

### Why This Happens

The `requiredMinutes` field is stored at the item level, NOT in the recurrence settings. When new period items are auto-created ([`state.tsx:504-527`](src/lib/state.tsx:504)), they copy the `requiredMinutes` from the original item.

### Current Workarounds

**Option A: Delete and Recreate**
1. Delete all occurrences of the recurring item
2. Create a new recurring item with the updated time commitment

**Option B: Manual Edit Each Future Occurrence**
1. Long-press each future occurrence to edit
2. Update the time commitment manually
3. Repeat for all existing future occurrences

### Recommended Fix

**Store `requiredMinutes` in recurrence settings** so that:
- Editing recurrence settings includes time commitment
- New period items are created with the updated time commitment
- Past occurrences keep their original time commitment (historical accuracy)

This would require:
1. Adding `requiredMinutes?: number` to [`RecurrenceSettings`](src/lib/types.ts:33-41)
2. Including time commitment editor in the recurrence modal
3. Using `recurrence.requiredMinutes` when creating new period items

---

## Question 3: Is "Every X Days/Weeks/Months" Working Properly?

### ⚠️ BUGS FOUND

After reviewing the code, I found **TWO CRITICAL BUGS** in the interval-based recurrence system:

### Bug 1: `calculateNextDue` Calculates from NOW Instead of Current Due Date

**Location**: [`src/utils/date.ts:474-518`](src/utils/date.ts:474)

**Problem**: The function accepts a `currentDue` parameter but uses `now` to calculate the next due date:

```typescript
export function calculateNextDue(
  currentDue: string,  // ← Parameter is ignored!
  frequency: Frequency,
  tz: string = TIMEZONE,
  interval: number = 1,
  weekStartDay: WeekStartDay = DEFAULT_WEEK_START_DAY
): string {
  const now = getNowNY();  // ← Uses now instead of currentDue
  const n = Math.max(1, interval);
  
  switch (frequency) {
    case 'daily':
      return now.add(n, 'day').startOf('day').toISOString();  // ← Wrong!
    case 'monthly':
      return now.add(n, 'month').startOf('month').toISOString();  // ← Wrong!
    // ...
  }
}
```

**Impact**: This causes recurrence "drift"
- Example: Every 2 weeks starting Feb 1
  - Complete on Feb 10 → Next due = Feb 24 (2 weeks from Feb 10) ❌
  - Should be: Next due = Feb 15 (2 weeks from Feb 1) ✅
- The recurrence schedule shifts based on completion time

**Who This Affects**:
- Any recurring item with interval > 1
- Legacy recurring items without periodKey (auto-reset on completion)

### Bug 2: Period Key Generation Ignores Interval

**Location**: [`src/utils/date.ts:632-659`](src/utils/date.ts:632) and [`src/utils/date.ts:667-690`](src/utils/date.ts:667)

**Problem**: `getCurrentPeriodKey` and `getNextPeriodKey` don't accept or use the `interval` parameter:

```typescript
export function getCurrentPeriodKey(
  frequency: Frequency, 
  date?: dayjs.Dayjs, 
  weekStartDay: WeekStartDay = DEFAULT_WEEK_START_DAY
): string {
  // No interval parameter!
  const d = date || getNowNY();
  
  switch (frequency) {
    case 'weekly':
      // Always returns current week, even if interval = 2
      return weekEnd.format('YYYYMMDD');
    // ...
  }
}
```

**Impact**: "Every 2 weeks" creates items EVERY week
- If interval = 2 (every 2 weeks), the system still creates a new item every week
- The interval setting is completely ignored for period-tagged recurring items

**Who This Affects**:
- All recurring items with periodKey (date-tagged system)
- Any interval > 1 setting

---

## Recommended Fixes

### Fix for Bug 1: Calculate from Current Due Date

```typescript
export function calculateNextDue(
  currentDue: string,
  frequency: Frequency,
  tz: string = TIMEZONE,
  interval: number = 1,
  weekStartDay: WeekStartDay = DEFAULT_WEEK_START_DAY
): string {
  const current = dayjs(currentDue).tz(tz);  // ← Use currentDue instead of now
  const n = Math.max(1, interval);
  
  switch (frequency) {
    case 'daily':
      return current.add(n, 'day').startOf('day').toISOString();
    case 'weekly':
      // Calculate next week start from current due date
      const currentDay = current.day();
      let daysToWeekStart = currentDay - weekStartDay;
      if (daysToWeekStart < 0) {
        daysToWeekStart += 7;
      }
      const currentWeekStart = current.subtract(daysToWeekStart, 'day').startOf('day');
      const nextWeekStart = currentWeekStart.add(n * 7, 'day');
      return nextWeekStart.toISOString();
    case 'monthly':
      return current.add(n, 'month').startOf('month').toISOString();
    case 'annually':
      return current.add(n, 'year').startOf('year').toISOString();
    default:
      return current.add(n, 'week').toISOString();
  }
}
```

### Fix for Bug 2: Add Interval to Period Key Functions

This is more complex because period keys need to track "which period in the interval cycle" we're in.

**Option A**: Store `intervalStartDate` in recurrence settings
- Track when the interval cycle started
- Calculate which periods should have items based on interval

**Option B**: Encode interval info in periodKey
- Change periodKey format to include interval info
- Example: "20260213-2W" for "every 2 weeks ending Feb 13"

**Option C**: Check interval in auto-creation logic
- Keep periodKey as-is (simple date)
- In auto-creation logic, check if enough intervals have passed
- Compare `currentPeriodKey` with last created item's periodKey

I recommend **Option C** for minimal changes:

```typescript
// In state.tsx auto-creation logic
if (!isPeriodPassed(periodKey, recurrence.frequency)) continue;

const currentPeriodKey = getCurrentPeriodKey(recurrence.frequency, undefined, getWeekStartDaySetting());

// Check if we already have an item for the current period
const existingCurrentPeriodItem = state.items.find(i =>
  i.baseTitle === baseTitle &&
  i.periodKey === currentPeriodKey
);

if (existingCurrentPeriodItem) {
  processedRecurrences.add(trackingKey);
  continue;
}

// NEW: Check if enough intervals have passed since last item
const interval = recurrence.interval || 1;
if (interval > 1) {
  // Find the most recent item for this recurrence
  const mostRecentItem = state.items
    .filter(i => i.baseTitle === baseTitle && i.periodKey)
    .sort((a, b) => (b.periodKey || '').localeCompare(a.periodKey || ''))
    [0];
  
  if (mostRecentItem && mostRecentItem.periodKey) {
    const periodsElapsed = calculatePeriodsBetween(
      mostRecentItem.periodKey,
      currentPeriodKey,
      recurrence.frequency,
      weekStartDay
    );
    
    if (periodsElapsed < interval) {
      // Not enough periods have passed yet
      continue;
    }
  }
}
```

This requires a new helper function `calculatePeriodsBetween`.

---

## Testing Recommendations

After implementing fixes, test these scenarios:

### Test 1: Every 2 Weeks
1. Create "Exercise" recurring every 2 weeks
2. Verify items appear bi-weekly, not weekly
3. Complete an item early (day 3 of 14)
4. Verify next item is still 2 weeks from previous due date, not from completion

### Test 2: Every 3 Months
1. Create "Quarterly Review" recurring every 3 months
2. Verify items appear quarterly (Jan 1, Apr 1, Jul 1, Oct 1)
3. Complete February 15
4. Verify next due is still April 1, not May 15

### Test 3: Daily with Interval 1
1. Create "Daily Meditation" (interval 1)
2. Verify items appear every day
3. Ensure no regression from fixes

---

## Impact Assessment

### Who Is Affected?

**Currently Broken**:
- ❌ Any user with interval > 1 on recurring items
- ❌ "Every 2 weeks", "Every 3 days", "Every 6 months", etc.

**Working Correctly**:
- ✅ Interval = 1 (every day/week/month) - these work fine
- ✅ Non-recurring items - unaffected

### Data Migration Needed?

If fixes are implemented:
- Existing recurring items will start behaving correctly going forward
- Past items keep their existing (incorrect) schedule
- Consider offering a "Reset recurrence schedule" option for affected items

---

## Recommendations for PROJECT_STRUCTURE.md

Add a new section documenting recurrence management:

```markdown
### Recurrence Management Best Practices

**Stopping a Recurring Item:**
- Use "Delete all occurrences" when deleting a recurring item
- This soft-deletes the entire series and prevents new occurrences

**Adjusting Time Commitment:**
- Currently requires deleting and recreating the recurring item
- Future enhancement: Add time commitment to recurrence editor

**Known Limitations:**
- Interval-based recurrence (every X periods) has bugs in current version
- Recurrence schedule may drift from original due dates
- See RECURRENCE_ANALYSIS.md for details and fixes
```
