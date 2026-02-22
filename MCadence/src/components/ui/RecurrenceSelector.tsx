'use client';

import { useState } from 'react';
import { RecurrenceFormSettings, RecurrenceSettings, Frequency } from '@/lib/types';
import { TIMEZONE_OPTIONS, FREQUENCY_OPTIONS, DEFAULT_TIMEZONE } from '@/lib/constants';

interface RecurrenceSelectorProps {
  value: RecurrenceFormSettings | undefined;
  onChange: (value: RecurrenceFormSettings | undefined) => void;
  className?: string;
  showTimeCommitment?: boolean; // Show time commitment fields (for Spend My Time items)
  currentTimeMinutes?: number; // Current item's time commitment for reference
  hasExistingRecurrence?: boolean; // Whether editing existing recurrence
  onStopFutureOccurrences?: () => void; // Handler to stop all future occurrences
}

export function RecurrenceSelector({ value, onChange, className = '', showTimeCommitment = false, currentTimeMinutes, hasExistingRecurrence = false, onStopFutureOccurrences }: RecurrenceSelectorProps) {
  const [isEnabled, setIsEnabled] = useState(value?.enabled ?? false);

  const handleEnableChange = (enabled: boolean) => {
    setIsEnabled(enabled);
    if (enabled) {
      onChange({
        enabled: true,
        frequency: value?.frequency || 'weekly',
        interval: value?.interval || 1,
        totalOccurrences: value?.totalOccurrences ?? null,
        timezone: value?.timezone || DEFAULT_TIMEZONE,
        requiredMinutes: value?.requiredMinutes || currentTimeMinutes,
      });
    } else {
      onChange(undefined);
    }
  };

  const handleFrequencyChange = (frequency: Frequency) => {
    if (value) {
      onChange({ ...value, frequency });
    }
  };

  const handleIntervalChange = (interval: number) => {
    if (value) {
      onChange({ ...value, interval: Math.max(1, interval) });
    }
  };

  const handleOccurrencesChange = (totalOccurrences: number | null) => {
    if (value) {
      onChange({ ...value, totalOccurrences });
    }
  };

  const handleTimezoneChange = (timezone: string) => {
    if (value) {
      onChange({ ...value, timezone });
    }
  };

  const handleTimeCommitmentChange = (hours: number, minutes: number) => {
    if (value) {
      onChange({ ...value, requiredMinutes: hours * 60 + minutes });
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Enable Recurrence Toggle */}
      <div className="flex items-center gap-3">
        <label className="flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => handleEnableChange(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />
          <span className="ml-2 text-sm font-medium text-gray-700">
            Enable Recurrence
          </span>
        </label>
      </div>

      {/* Recurrence Options - only show when enabled */}
      {isEnabled && value && (
        <div className="pl-6 space-y-3 border-l-2 border-blue-200">
          {/* Frequency and Interval */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Repeat Every
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                min="1"
                max="365"
                value={value.interval || 1}
                onChange={(e) => handleIntervalChange(parseInt(e.target.value) || 1)}
                onFocus={(e) => e.target.select()}
                className="w-16 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
              <select
                value={value.frequency}
                onChange={(e) => handleFrequencyChange(e.target.value as Frequency)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {FREQUENCY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {(value.interval || 1) > 1 ? option.labelPlural || option.label : option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Occurrences Limit */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Stop After
            </label>
            <div className="flex gap-2 items-center">
              <select
                value={value.totalOccurrences === null ? 'forever' : 'custom'}
                onChange={(e) => {
                  if (e.target.value === 'forever') {
                    handleOccurrencesChange(null);
                  } else {
                    handleOccurrencesChange(value.totalOccurrences || 1);
                  }
                }}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                <option value="forever">Forever</option>
                <option value="custom">Custom...</option>
              </select>
              
              {value.totalOccurrences !== null && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={value.totalOccurrences}
                    onChange={(e) => handleOccurrencesChange(parseInt(e.target.value) || 1)}
                    onFocus={(e) => e.target.select()}
                    className="w-20 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                  <span className="text-sm text-gray-600">times</span>
                </div>
              )}
            </div>
          </div>

          {/* Timezone Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Timezone
            </label>
            <select
              value={value.timezone}
              onChange={(e) => handleTimezoneChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              {TIMEZONE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Time Commitment for Future Occurrences (Spend My Time only) */}
          {showTimeCommitment && (
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Time Commitment for Future Occurrences
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Set the time goal for all future occurrences. Current occurrence: {Math.floor((currentTimeMinutes || 0) / 60)}h {(currentTimeMinutes || 0) % 60}m
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="999"
                    value={Math.floor((value.requiredMinutes || currentTimeMinutes || 0) / 60)}
                    onChange={(e) => {
                      const hours = parseInt(e.target.value) || 0;
                      const minutes = (value.requiredMinutes || currentTimeMinutes || 0) % 60;
                      handleTimeCommitmentChange(hours, minutes);
                    }}
                    onFocus={(e) => e.target.select()}
                    className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Minutes</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={(value.requiredMinutes || currentTimeMinutes || 0) % 60}
                    onChange={(e) => {
                      const hours = Math.floor((value.requiredMinutes || currentTimeMinutes || 0) / 60);
                      const minutes = parseInt(e.target.value) || 0;
                      handleTimeCommitmentChange(hours, minutes);
                    }}
                    onFocus={(e) => e.target.select()}
                    className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Stop Future Occurrences (only show if editing existing recurrence) */}
          {hasExistingRecurrence && onStopFutureOccurrences && (
            <div className="pt-2 border-t border-gray-200">
              <button
                type="button"
                onClick={onStopFutureOccurrences}
                className="w-full px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                🚫 Stop All Future Occurrences
              </button>
              <p className="text-xs text-gray-500 mt-1">
                This will stop this recurring item from creating new occurrences. Existing occurrences will remain.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Helper function to get display text for recurrence form settings
export function getRecurrenceDisplayText(settings: RecurrenceFormSettings | undefined): string {
  if (!settings || !settings.enabled) return '';
  
  const interval = settings.interval || 1;
  const freqOption = FREQUENCY_OPTIONS.find(f => f.value === settings.frequency);
  const frequency = interval > 1
    ? `${interval} ${freqOption?.labelPlural || settings.frequency}`
    : freqOption?.label || settings.frequency;
  const occurrences = settings.totalOccurrences === null
    ? 'forever'
    : `${settings.totalOccurrences} times`;
  
  return `Every ${frequency}, ${occurrences}`;
}

// Helper function to get display text for saved recurrence settings (stored on items)
export function getSavedRecurrenceDisplayText(settings: RecurrenceSettings | undefined): string {
  if (!settings) return '';
  
  const interval = settings.interval || 1;
  const freqOption = FREQUENCY_OPTIONS.find(f => f.value === settings.frequency);
  const frequency = interval > 1
    ? `${interval} ${freqOption?.labelPlural || settings.frequency}`
    : freqOption?.label || settings.frequency;
  
  if (settings.totalOccurrences === null) {
    return `Every ${frequency}`;
  }
  
  const remaining = settings.totalOccurrences - settings.completedOccurrences;
  return `Every ${frequency} (${remaining} left)`;
}
