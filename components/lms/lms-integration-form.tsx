'use client';

import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AlertCircle, Eye, EyeOff, TestTube } from 'lucide-react';

interface LMSIntegrationFormProps {
  integration?: any;
  onSave: (data: any) => Promise<void>;
  onCancel: () => void;
  onTest?: (data: any) => Promise<boolean>;
}

const LMS_TYPES = [
  { value: 'canvas', label: 'Canvas', description: 'Instructure Canvas LMS' },
  { value: 'moodle', label: 'Moodle', description: 'Moodle Learning Platform' },
  { value: 'blackboard', label: 'Blackboard', description: 'Blackboard Learn' },
  { value: 'brightspace', label: 'Brightspace', description: 'D2L Brightspace' },
  { value: 'schoology', label: 'Schoology', description: 'Schoology Learning' },
  { value: 'google-classroom', label: 'Google Classroom', description: 'Google Classroom' },
  { value: 'microsoft-teams', label: 'Microsoft Teams', description: 'Microsoft Teams for Education' }
];

export function LMSIntegrationForm({
  integration,
  onSave,
  onCancel,
  onTest
}: LMSIntegrationFormProps) {
  const [formData, setFormData] = useState({
    name: integration?.name || '',
    type: integration?.type || '',
    baseUrl: integration?.baseUrl || '',
    institutionId: integration?.institutionId || '',
    isActive: integration?.isActive ?? true,
    credentials: {
      clientId: integration?.clientId || '',
      clientSecret: integration?.clientSecret || '',
      apiKey: integration?.apiKey || '',
      apiSecret: integration?.apiSecret || '',
      ltiKey: integration?.ltiKey || '',
      ltiSecret: integration?.ltiSecret || '',
      username: integration?.username || '',
      password: integration?.password || ''
    },
    settings: integration?.settings || {}
  });

  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [loading, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleCredentialChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      credentials: {
        ...prev.credentials,
        [field]: value
      }
    }));
  };

  const toggleSecretVisibility = (field: string) => {
    setShowSecrets(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.type) {
      newErrors.type = 'LMS type is required';
    }

    if (!formData.baseUrl.trim()) {
      newErrors.baseUrl = 'Base URL is required';
    } else {
      try {
        new URL(formData.baseUrl);
      } catch {
        newErrors.baseUrl = 'Invalid URL format';
      }
    }

    // Validate credentials based on LMS type
    if (formData.type === 'canvas') {
      if (!formData.credentials.apiKey.trim()) {
        newErrors.apiKey = 'API token is required for Canvas';
      }
    } else if (formData.type === 'moodle') {
      if (!formData.credentials.username.trim() || !formData.credentials.password.trim()) {
        newErrors.credentials = 'Username and password are required for Moodle';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleTest = async () => {
    if (!validateForm()) return;

    setTesting(true);
    setTestResult(null);

    try {
      if (onTest) {
        const success = await onTest(formData);
        setTestResult({
          success,
          message: success ? 'Connection successful!' : 'Connection failed'
        });
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : 'Connection test failed'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setSaving(true);
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Failed to save integration:', error);
    } finally {
      setSaving(false);
    }
  };

  const getCredentialFields = () => {
    switch (formData.type) {
      case 'canvas':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="apiKey">API Token *</Label>
              <div className="relative">
                <Input
                  id="apiKey"
                  type={showSecrets.apiKey ? 'text' : 'password'}
                  value={formData.credentials.apiKey}
                  onChange={(e) => handleCredentialChange('apiKey', e.target.value)}
                  placeholder="Canvas API token"
                  className={errors.apiKey ? 'border-red-500' : ''}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => toggleSecretVisibility('apiKey')}
                >
                  {showSecrets.apiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {errors.apiKey && (
                <p className="text-sm text-red-600 mt-1">{errors.apiKey}</p>
              )}
            </div>
          </div>
        );

      case 'moodle':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="username">Username *</Label>
              <Input
                id="username"
                value={formData.credentials.username}
                onChange={(e) => handleCredentialChange('username', e.target.value)}
                placeholder="Moodle username"
              />
            </div>
            <div>
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showSecrets.password ? 'text' : 'password'}
                  value={formData.credentials.password}
                  onChange={(e) => handleCredentialChange('password', e.target.value)}
                  placeholder="Moodle password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => toggleSecretVisibility('password')}
                >
                  {showSecrets.password ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            {errors.credentials && (
              <p className="text-sm text-red-600">{errors.credentials}</p>
            )}
          </div>
        );

      default:
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="clientId">Client ID</Label>
                <Input
                  id="clientId"
                  value={formData.credentials.clientId}
                  onChange={(e) => handleCredentialChange('clientId', e.target.value)}
                  placeholder="OAuth client ID"
                />
              </div>
              <div>
                <Label htmlFor="clientSecret">Client Secret</Label>
                <div className="relative">
                  <Input
                    id="clientSecret"
                    type={showSecrets.clientSecret ? 'text' : 'password'}
                    value={formData.credentials.clientSecret}
                    onChange={(e) => handleCredentialChange('clientSecret', e.target.value)}
                    placeholder="OAuth client secret"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => toggleSecretVisibility('clientSecret')}
                  >
                    {showSecrets.clientSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="apiKey">API Key</Label>
                <div className="relative">
                  <Input
                    id="apiKey"
                    type={showSecrets.apiKey ? 'text' : 'password'}
                    value={formData.credentials.apiKey}
                    onChange={(e) => handleCredentialChange('apiKey', e.target.value)}
                    placeholder="API key"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => toggleSecretVisibility('apiKey')}
                  >
                    {showSecrets.apiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div>
                <Label htmlFor="apiSecret">API Secret</Label>
                <div className="relative">
                  <Input
                    id="apiSecret"
                    type={showSecrets.apiSecret ? 'text' : 'password'}
                    value={formData.credentials.apiSecret}
                    onChange={(e) => handleCredentialChange('apiSecret', e.target.value)}
                    placeholder="API secret"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => toggleSecretVisibility('apiSecret')}
                  >
                    {showSecrets.apiSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>
          {integration ? 'Edit LMS Integration' : 'Add LMS Integration'}
        </CardTitle>
        <CardDescription>
          Configure connection to your Learning Management System
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Settings</TabsTrigger>
              <TabsTrigger value="credentials">Credentials</TabsTrigger>
              <TabsTrigger value="lti">LTI Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Integration Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="e.g., Main Campus Canvas"
                    className={errors.name ? 'border-red-500' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600 mt-1">{errors.name}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="type">LMS Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => handleInputChange('type', value)}
                  >
                    <SelectTrigger className={errors.type ? 'border-red-500' : ''}>
                      <SelectValue placeholder="Select LMS type" />
                    </SelectTrigger>
                    <SelectContent>
                      {LMS_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div>
                            <div className="font-medium">{type.label}</div>
                            <div className="text-sm text-gray-500">{type.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.type && (
                    <p className="text-sm text-red-600 mt-1">{errors.type}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="baseUrl">Base URL *</Label>
                <Input
                  id="baseUrl"
                  value={formData.baseUrl}
                  onChange={(e) => handleInputChange('baseUrl', e.target.value)}
                  placeholder="https://your-lms.example.com"
                  className={errors.baseUrl ? 'border-red-500' : ''}
                />
                {errors.baseUrl && (
                  <p className="text-sm text-red-600 mt-1">{errors.baseUrl}</p>
                )}
              </div>

              <div>
                <Label htmlFor="institutionId">Institution ID</Label>
                <Input
                  id="institutionId"
                  value={formData.institutionId}
                  onChange={(e) => handleInputChange('institutionId', e.target.value)}
                  placeholder="Optional institution identifier"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => handleInputChange('isActive', checked)}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </TabsContent>

            <TabsContent value="credentials" className="space-y-4">
              {formData.type ? (
                getCredentialFields()
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                  <p>Please select an LMS type first</p>
                </div>
              )}

              {testResult && (
                <div className={`p-4 rounded-md ${testResult.success
                  ? 'bg-green-50 border border-green-200 text-green-800'
                  : 'bg-red-50 border border-red-200 text-red-800'
                  }`}>
                  <div className="flex items-center">
                    {testResult.success ? (
                      <div className="h-4 w-4 text-green-500 mr-2">✓</div>
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
                    )}
                    {testResult.message}
                  </div>
                </div>
              )}

              {formData.type && onTest && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTest}
                  disabled={testing}
                  className="w-full"
                >
                  {testing ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                  ) : (
                    <TestTube className="h-4 w-4 mr-2" />
                  )}
                  Test Connection
                </Button>
              )}
            </TabsContent>

            <TabsContent value="lti" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ltiKey">LTI Consumer Key</Label>
                  <Input
                    id="ltiKey"
                    value={formData.credentials.ltiKey}
                    onChange={(e) => handleCredentialChange('ltiKey', e.target.value)}
                    placeholder="LTI consumer key"
                  />
                </div>
                <div>
                  <Label htmlFor="ltiSecret">LTI Shared Secret</Label>
                  <div className="relative">
                    <Input
                      id="ltiSecret"
                      type={showSecrets.ltiSecret ? 'text' : 'password'}
                      value={formData.credentials.ltiSecret}
                      onChange={(e) => handleCredentialChange('ltiSecret', e.target.value)}
                      placeholder="LTI shared secret"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => toggleSecretVisibility('ltiSecret')}
                    >
                      {showSecrets.ltiSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <h4 className="font-medium text-blue-900 mb-2">LTI Launch URL</h4>
                <p className="text-sm text-blue-800 mb-2">
                  Use this URL in your LMS to launch the FYP Planner:
                </p>
                <code className="block bg-white p-2 rounded border text-sm">
                  {typeof window !== 'undefined' ? `${window.location.origin}/api/lms/lti/launch` : '/api/lms/lti/launch'}
                </code>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
              ) : null}
              {integration ? 'Update' : 'Create'} Integration
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}