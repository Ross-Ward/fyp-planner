'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Accessibility, 
  Eye, 
  Volume2, 
  Keyboard, 
  MousePointer,
  Type,
  Contrast,
  Zap
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HighContrastToggle } from './high-contrast-toggle';
import { ReducedMotionToggle } from './reduced-motion-toggle';
import { cn } from '@/lib/utils';

interface AccessibilityPanelProps {
  className?: string;
}

export function AccessibilityPanel({ className }: AccessibilityPanelProps) {
  const t = useTranslations('accessibility');
  const [settings, setSettings] = useState({
    fontSize: 16,
    lineHeight: 1.5,
    letterSpacing: 0,
    focusIndicator: 'default',
    keyboardNavigation: true,
    screenReaderOptimized: false,
    autoplayMedia: false,
    soundEffects: true,
    voiceAnnouncements: true,
    colorBlindnessFilter: 'none',
    textToSpeech: false,
    stickyFocus: false,
    largeClickTargets: false
  });

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    
    // Apply settings immediately
    applyAccessibilitySettings({ ...settings, [key]: value });
  };

  const applyAccessibilitySettings = (newSettings: typeof settings) => {
    const root = document.documentElement;
    
    // Font size
    root.style.setProperty('--base-font-size', `${newSettings.fontSize}px`);
    
    // Line height
    root.style.setProperty('--base-line-height', newSettings.lineHeight.toString());
    
    // Letter spacing
    root.style.setProperty('--letter-spacing', `${newSettings.letterSpacing}px`);
    
    // Focus indicator
    root.setAttribute('data-focus-style', newSettings.focusIndicator);
    
    // Large click targets
    if (newSettings.largeClickTargets) {
      root.classList.add('large-click-targets');
    } else {
      root.classList.remove('large-click-targets');
    }
    
    // Color blindness filter
    if (newSettings.colorBlindnessFilter !== 'none') {
      root.setAttribute('data-color-filter', newSettings.colorBlindnessFilter);
    } else {
      root.removeAttribute('data-color-filter');
    }
    
    // Store settings
    localStorage.setItem('accessibility-settings', JSON.stringify(newSettings));
  };

  const resetSettings = () => {
    const defaultSettings = {
      fontSize: 16,
      lineHeight: 1.5,
      letterSpacing: 0,
      focusIndicator: 'default',
      keyboardNavigation: true,
      screenReaderOptimized: false,
      autoplayMedia: false,
      soundEffects: true,
      voiceAnnouncements: true,
      colorBlindnessFilter: 'none',
      textToSpeech: false,
      stickyFocus: false,
      largeClickTargets: false
    };
    
    setSettings(defaultSettings);
    applyAccessibilitySettings(defaultSettings);
    localStorage.removeItem('accessibility-settings');
  };

  return (
    <Card className={cn('w-full max-w-2xl', className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Accessibility className="h-5 w-5" />
          Accessibility Settings
        </CardTitle>
        <CardDescription>
          Customize the interface to meet your accessibility needs
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Visual Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Visual Settings
          </h3>
          
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="font-size">Font Size: {settings.fontSize}px</Label>
              <Slider
                id="font-size"
                min={12}
                max={24}
                step={1}
                value={[settings.fontSize]}
                onValueChange={([value]) => updateSetting('fontSize', value)}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="line-height">Line Height: {settings.lineHeight}</Label>
              <Slider
                id="line-height"
                min={1.2}
                max={2.0}
                step={0.1}
                value={[settings.lineHeight]}
                onValueChange={([value]) => updateSetting('lineHeight', value)}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="letter-spacing">Letter Spacing: {settings.letterSpacing}px</Label>
              <Slider
                id="letter-spacing"
                min={-1}
                max={3}
                step={0.5}
                value={[settings.letterSpacing]}
                onValueChange={([value]) => updateSetting('letterSpacing', value)}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="color-filter">Color Blindness Filter</Label>
              <Select
                value={settings.colorBlindnessFilter}
                onValueChange={(value) => updateSetting('colorBlindnessFilter', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="protanopia">Protanopia (Red-blind)</SelectItem>
                  <SelectItem value="deuteranopia">Deuteranopia (Green-blind)</SelectItem>
                  <SelectItem value="tritanopia">Tritanopia (Blue-blind)</SelectItem>
                  <SelectItem value="achromatopsia">Achromatopsia (Monochrome)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="large-targets">Large Click Targets</Label>
              <Switch
                id="large-targets"
                checked={settings.largeClickTargets}
                onCheckedChange={(checked) => updateSetting('largeClickTargets', checked)}
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <HighContrastToggle size="sm" />
            <ReducedMotionToggle size="sm" />
          </div>
        </div>

        <Separator />

        {/* Navigation Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Keyboard className="h-4 w-4" />
            Navigation Settings
          </h3>
          
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="focus-style">Focus Indicator Style</Label>
              <Select
                value={settings.focusIndicator}
                onValueChange={(value) => updateSetting('focusIndicator', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="thick">Thick Border</SelectItem>
                  <SelectItem value="glow">Glow Effect</SelectItem>
                  <SelectItem value="underline">Underline</SelectItem>
                  <SelectItem value="background">Background Highlight</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="keyboard-nav">Enhanced Keyboard Navigation</Label>
              <Switch
                id="keyboard-nav"
                checked={settings.keyboardNavigation}
                onCheckedChange={(checked) => updateSetting('keyboardNavigation', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="sticky-focus">Sticky Focus (Focus stays visible)</Label>
              <Switch
                id="sticky-focus"
                checked={settings.stickyFocus}
                onCheckedChange={(checked) => updateSetting('stickyFocus', checked)}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Audio Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Volume2 className="h-4 w-4" />
            Audio Settings
          </h3>
          
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="sound-effects">Sound Effects</Label>
              <Switch
                id="sound-effects"
                checked={settings.soundEffects}
                onCheckedChange={(checked) => updateSetting('soundEffects', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="voice-announcements">Voice Announcements</Label>
              <Switch
                id="voice-announcements"
                checked={settings.voiceAnnouncements}
                onCheckedChange={(checked) => updateSetting('voiceAnnouncements', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="text-to-speech">Text-to-Speech</Label>
              <Switch
                id="text-to-speech"
                checked={settings.textToSpeech}
                onCheckedChange={(checked) => updateSetting('textToSpeech', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="autoplay-media">Autoplay Media</Label>
              <Switch
                id="autoplay-media"
                checked={settings.autoplayMedia}
                onCheckedChange={(checked) => updateSetting('autoplayMedia', checked)}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Screen Reader Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <MousePointer className="h-4 w-4" />
            Screen Reader Settings
          </h3>
          
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="screen-reader-optimized">Screen Reader Optimized Mode</Label>
              <Switch
                id="screen-reader-optimized"
                checked={settings.screenReaderOptimized}
                onCheckedChange={(checked) => updateSetting('screenReaderOptimized', checked)}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Reset Button */}
        <div className="flex justify-end">
          <Button variant="outline" onClick={resetSettings}>
            Reset to Defaults
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Hook for accessibility settings
export function useAccessibilitySettings() {
  const [settings, setSettings] = useState(() => {
    if (typeof window === 'undefined') return {};
    
    const stored = localStorage.getItem('accessibility-settings');
    return stored ? JSON.parse(stored) : {};
  });

  const updateSetting = (key: string, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem('accessibility-settings', JSON.stringify(newSettings));
  };

  return {
    settings,
    updateSetting
  };
}