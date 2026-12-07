import React, { useState } from 'react';
import type { LocationCommissionSettings } from '../../types';
import { saveLocationCommissionSettings } from '../../services/territoryCommissionFirebaseService';

interface LocationCommissionSettingsSectionProps {
  settings: LocationCommissionSettings;
}

export const LocationCommissionSettingsSection: React.FC<
  LocationCommissionSettingsSectionProps
> = ({ settings }) => {
  const [defaultRadiusKm, setDefaultRadiusKm] = useState(String(settings.defaultRadiusKm));
  const [minimumCommissionPercent, setMinimumCommissionPercent] = useState(
    String(settings.minimumCommissionPercent)
  );
  const [enableAreaWisePriority, setEnableAreaWisePriority] = useState(
    settings.enableAreaWisePriority
  );
  const [preferLiveRoadRouting, setPreferLiveRoadRouting] = useState(
    settings.preferLiveRoadRouting
  );
  const [autoRecordCalculations, setAutoRecordCalculations] = useState(
    settings.autoRecordCalculations
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [prevSettings, setPrevSettings] = useState(settings);
  if (prevSettings !== settings) {
    setPrevSettings(settings);
    setDefaultRadiusKm(String(settings.defaultRadiusKm));
    setMinimumCommissionPercent(String(settings.minimumCommissionPercent));
    setEnableAreaWisePriority(settings.enableAreaWisePriority);
    setPreferLiveRoadRouting(settings.preferLiveRoadRouting);
    setAutoRecordCalculations(settings.autoRecordCalculations);
  }

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const radius = Number(defaultRadiusKm);
    const minPct = Number(minimumCommissionPercent);
    if (!Number.isFinite(radius) || radius < 1) {
      setFeedback({ type: 'error', text: 'Default radius must be at least 1 KM.' });
      return;
    }
    if (!Number.isFinite(minPct) || minPct < 3 || minPct > 100) {
      setFeedback({ type: 'error', text: 'Minimum starting commission must be between 3% and 100%.' });
      return;
    }

    setSaving(true);
    try {
      await saveLocationCommissionSettings({
        defaultRadiusKm: radius,
        minimumCommissionPercent: minPct,
        enableAreaWisePriority,
        preferLiveRoadRouting,
        autoRecordCalculations,
      });
      setFeedback({
        type: 'success',
        text: 'Global Location & Commission settings saved and applied across the dashboard.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm ${
            feedback.type === 'success'
              ? 'border-light-primary bg-brand-mint text-on-brand-mint'
              : 'border-light-outline-variant bg-light-error-container text-light-on-error-container'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-label-sm font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Centralized System Rules Form */}
      <form
        onSubmit={handleSaveGlobalSettings}
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md"
      >
        <header className="border-b border-light-outline-variant pb-gutter-sm flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Centralized Location &amp; Commission Settings
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Configure geographical defaults, area-priority behavior, road routing, and active commission rules
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
            Admin Only
          </span>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex flex-col gap-1">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Default Service Area Radius (KM)
            </label>
            <input
              type="number"
              min={1}
              value={defaultRadiusKm}
              onChange={(e) => setDefaultRadiusKm(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Minimum Starting Commission (%)
            </label>
            <input
              type="number"
              min={3}
              max={100}
              step="0.1"
              value={minimumCommissionPercent}
              onChange={(e) => setMinimumCommissionPercent(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-md border border-light-outline-variant bg-light-surface p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enableAreaWisePriority}
              onChange={(e) => setEnableAreaWisePriority(e.target.checked)}
              className="rounded text-light-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface">
              Area-Wise Commission Priority Override
            </span>
          </label>

          <label className="flex items-center gap-2.5 rounded-md border border-light-outline-variant bg-light-surface p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={preferLiveRoadRouting}
              onChange={(e) => setPreferLiveRoadRouting(e.target.checked)}
              className="rounded text-light-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface">
              Use Live OSRM Road Routing Distance
            </span>
          </label>
        </div>

        <div className="flex justify-end pt-2 border-t border-light-outline-variant">
          <button
            type="submit"
            disabled={saving}
            className="px-gutter-md py-2 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg shadow-sm cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
