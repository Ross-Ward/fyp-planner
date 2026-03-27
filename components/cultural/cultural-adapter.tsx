'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { type Locale } from '@/i18n';
import { getRegionalSettings, type RegionalAcademicSystem } from '@/lib/cultural/regional-settings';
import { TimeZoneManager } from '@/lib/cultural/timezone-utils';
import { initializePrivacyCompliance } from '@/lib/cultural/privacy-compliance';

interface CulturalAdapterProps {
  children: React.ReactNode;
  institutionTimeZone?: string;
  institutionCountry?: string;
}

export function CulturalAdapter({ 
  children, 
  institutionTimeZone,
  institutionCountry 
}: CulturalAdapterProps) {
  const locale = useLocale() as Locale;
  const [regionalSettings, setRegionalSettings] = useState<RegionalAcademicSystem | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Initialize cultural adaptations
    const settings = getRegionalSettings(locale);
    setRegionalSettings(settings);

    // Initialize time zone management
    TimeZoneManager.initialize(locale, institutionTimeZone);

    // Initialize privacy compliance
    const privacySettings = initializePrivacyCompliance(locale);

    // Apply cultural CSS variables
    applyCulturalStyles(settings);

    // Apply communication style preferences
    applyCommunicationStyles(settings);

    setIsInitialized(true);
  }, [locale, institutionTimeZone]);

  const applyCulturalStyles = (settings: RegionalAcademicSystem) => {
    const root = document.documentElement;

    // Apply academic year styling
    root.style.setProperty('--academic-year-start', settings.academicYear.startMonth.toString());
    root.style.setProperty('--academic-year-end', settings.academicYear.endMonth.toString());

    // Apply grading system colors
    const gradingColors = getGradingSystemColors(settings.gradingSystem.type);
    Object.entries(gradingColors).forEach(([key, value]) => {
      root.style.setProperty(`--grade-${key}`, value);
    });

    // Apply communication formality
    root.setAttribute('data-formality', settings.communicationStyle.formality);
    root.setAttribute('data-hierarchy', settings.communicationStyle.hierarchical.toString());

    // Apply working days
    root.style.setProperty('--working-days', settings.workingDays.join(','));
  };

  const applyCommunicationStyles = (settings: RegionalAcademicSystem) => {
    const { communicationStyle } = settings;

    // Apply formality classes
    document.body.classList.remove('formal', 'semi-formal', 'informal');
    document.body.classList.add(communicationStyle.formality);

    // Apply hierarchy classes
    if (communicationStyle.hierarchical) {
      document.body.classList.add('hierarchical');
    } else {
      document.body.classList.remove('hierarchical');
    }

    // Apply directness classes
    document.body.classList.remove('direct', 'indirect');
    document.body.classList.add(communicationStyle.directness);
  };

  const getGradingSystemColors = (type: string) => {
    switch (type) {
      case 'letter':
        return {
          'excellent': '#22c55e', // green-500
          'good': '#3b82f6',      // blue-500
          'satisfactory': '#f59e0b', // amber-500
          'poor': '#ef4444',      // red-500
          'fail': '#dc2626'       // red-600
        };
      case 'numeric':
        return {
          'high': '#22c55e',
          'medium': '#3b82f6',
          'low': '#f59e0b',
          'fail': '#ef4444'
        };
      case 'percentage':
        return {
          '90-100': '#22c55e',
          '80-89': '#3b82f6',
          '70-79': '#f59e0b',
          '60-69': '#f97316',
          '0-59': '#ef4444'
        };
      default:
        return {
          'pass': '#22c55e',
          'fail': '#ef4444'
        };
    }
  };

  if (!isInitialized || !regionalSettings) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <CulturalContext.Provider value={{
      regionalSettings,
      locale,
      institutionTimeZone: institutionTimeZone || regionalSettings.timeZone,
      institutionCountry: institutionCountry || regionalSettings.country
    }}>
      {children}
    </CulturalContext.Provider>
  );
}

// Cultural context
import { createContext, useContext } from 'react';

interface CulturalContextType {
  regionalSettings: RegionalAcademicSystem;
  locale: Locale;
  institutionTimeZone: string;
  institutionCountry: string;
}

const CulturalContext = createContext<CulturalContextType | null>(null);

export function useCulturalContext() {
  const context = useContext(CulturalContext);
  if (!context) {
    throw new Error('useCulturalContext must be used within a CulturalAdapter');
  }
  return context;
}

// Cultural settings panel
export function CulturalSettingsPanel() {
  const { regionalSettings, locale } = useCulturalContext();
  const [settings, setSettings] = useState({
    showLocalizedGrades: true,
    useLocalCalendar: true,
    showTimeZoneInfo: true,
    respectWorkingDays: true,
    showCulturalHolidays: true,
    useLocalDateFormat: true,
    showFormalityIndicators: false
  });

  const updateSetting = (key: string, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    localStorage.setItem('cultural-settings', JSON.stringify({ ...settings, [key]: value }));
  };

  return (
    <div className="space-y-6 p-6 bg-card rounded-lg border">
      <div>
        <h3 className="text-lg font-semibold mb-2">Cultural Adaptations</h3>
        <p className="text-sm text-muted-foreground">
          Customize the interface to match your regional academic system and cultural preferences.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Localized Grading System</label>
            <p className="text-sm text-muted-foreground">
              Display grades using your region's grading system ({regionalSettings.gradingSystem.type})
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.showLocalizedGrades}
            onChange={(e) => updateSetting('showLocalizedGrades', e.target.checked)}
            className="rounded"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Academic Calendar</label>
            <p className="text-sm text-muted-foreground">
              Use your region's academic year structure ({regionalSettings.academicYear.structure})
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.useLocalCalendar}
            onChange={(e) => updateSetting('useLocalCalendar', e.target.checked)}
            className="rounded"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Time Zone Information</label>
            <p className="text-sm text-muted-foreground">
              Show time zone information for global collaboration
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.showTimeZoneInfo}
            onChange={(e) => updateSetting('showTimeZoneInfo', e.target.checked)}
            className="rounded"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Working Days</label>
            <p className="text-sm text-muted-foreground">
              Respect regional working days for scheduling and notifications
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.respectWorkingDays}
            onChange={(e) => updateSetting('respectWorkingDays', e.target.checked)}
            className="rounded"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Cultural Holidays</label>
            <p className="text-sm text-muted-foreground">
              Display regional holidays in calendar and scheduling
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.showCulturalHolidays}
            onChange={(e) => updateSetting('showCulturalHolidays', e.target.checked)}
            className="rounded"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Local Date Format</label>
            <p className="text-sm text-muted-foreground">
              Use your region's preferred date and time format
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.useLocalDateFormat}
            onChange={(e) => updateSetting('useLocalDateFormat', e.target.checked)}
            className="rounded"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="font-medium">Communication Style Indicators</label>
            <p className="text-sm text-muted-foreground">
              Show indicators for formal/informal communication contexts
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.showFormalityIndicators}
            onChange={(e) => updateSetting('showFormalityIndicators', e.target.checked)}
            className="rounded"
          />
        </div>
      </div>

      <div className="pt-4 border-t">
        <h4 className="font-medium mb-2">Current Regional Settings</h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Country:</span>
            <span className="ml-2">{regionalSettings.country}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Time Zone:</span>
            <span className="ml-2">{regionalSettings.timeZone}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Academic Year:</span>
            <span className="ml-2">{regionalSettings.academicYear.structure}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Grading System:</span>
            <span className="ml-2">{regionalSettings.gradingSystem.type}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Communication:</span>
            <span className="ml-2">{regionalSettings.communicationStyle.formality}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Working Days:</span>
            <span className="ml-2">{regionalSettings.workingDays.length} days/week</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Hook for cultural settings
export function useCulturalSettings() {
  const { regionalSettings } = useCulturalContext();
  const [settings, setSettings] = useState(() => {
    if (typeof window === 'undefined') return {};
    
    const stored = localStorage.getItem('cultural-settings');
    return stored ? JSON.parse(stored) : {
      showLocalizedGrades: true,
      useLocalCalendar: true,
      showTimeZoneInfo: true,
      respectWorkingDays: true,
      showCulturalHolidays: true,
      useLocalDateFormat: true,
      showFormalityIndicators: false
    };
  });

  const updateSetting = (key: string, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem('cultural-settings', JSON.stringify(newSettings));
  };

  return {
    settings,
    updateSetting,
    regionalSettings
  };
}