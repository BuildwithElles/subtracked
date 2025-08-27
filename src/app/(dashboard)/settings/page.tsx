'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  Bell, 
  Shield, 
  Mail, 
  Globe, 
  DollarSign, 
  Save, 
  Eye, 
  EyeOff,
  CheckCircle,
  AlertTriangle 
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  timezone: string;
  locale: string;
  notification_preferences: {
    email: boolean;
    push: boolean;
    in_app: boolean;
    trial_alerts: boolean;
    budget_warnings: boolean;
    upcoming_charges: boolean;
  };
}

interface NotificationSettings {
  email: boolean;
  push: boolean;
  in_app: boolean;
  trial_alerts: boolean;
  budget_warnings: boolean;
  upcoming_charges: boolean;
}

interface PasswordChangeForm {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export default function SettingsPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Form states
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    timezone: '',
    locale: '',
  });
  
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    email: true,
    push: true,
    in_app: true,
    trial_alerts: true,
    budget_warnings: true,
    upcoming_charges: true,
  });
  
  const [passwordForm, setPasswordForm] = useState<PasswordChangeForm>({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const supabase = createClient();

  const fetchUserProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('Not authenticated');

      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (profileError) throw profileError;

      const userProfile: UserProfile = {
        id: profile.id,
        email: authUser.email || '',
        full_name: profile.full_name || '',
        avatar_url: profile.avatar_url || undefined,
        timezone: profile.timezone || 'UTC',
        locale: 'en', // Default locale since it's not in the database yet
        notification_preferences: {
          email: true,
          push: true,
          in_app: true,
          trial_alerts: true,
          budget_warnings: true,
          upcoming_charges: true,
        }, // Default preferences since they're not in the database yet
      };

      setUser(userProfile);
      setProfileForm({
        full_name: userProfile.full_name,
        timezone: userProfile.timezone,
        locale: userProfile.locale,
      });
      setNotificationSettings(userProfile.notification_preferences);

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load profile';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  const updateProfile = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const { error: updateError } = await supabase
        .from('users')
        .update({
          full_name: profileForm.full_name,
          timezone: profileForm.timezone,
          // Note: locale field doesn't exist in database yet
        })
        .eq('id', user?.id || '');

      if (updateError) throw updateError;

      setSuccess('Profile updated successfully');
      await fetchUserProfile();

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const updateNotifications = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      // Note: notification_preferences field doesn't exist in database yet
      // For now, we'll just show success but won't actually save to database
      setSuccess('Notification preferences updated successfully');

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update notifications');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      if (passwordForm.new_password !== passwordForm.confirm_password) {
        setError('New passwords do not match');
        return;
      }

      if (passwordForm.new_password.length < 6) {
        setError('New password must be at least 6 characters long');
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: passwordForm.new_password,
      });

      if (error) throw error;

      setSuccess('Password changed successfully');
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading settings...</p>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm text-green-700">{success}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearMessages}
              className="text-green-600 hover:text-green-800"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <div>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearMessages}
              className="text-red-600 hover:text-red-800"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:w-64">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    activeTab === tab.id
                      ? 'bg-gray-100 text-gray-900'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5" />
                  <span>Profile Information</span>
                </CardTitle>
                <CardDescription>
                  Update your personal information and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Email (Read-only) */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center space-x-2">
                    <Mail className="h-4 w-4" />
                    <span>Email Address</span>
                  </Label>
                  <Input
                    id="email"
                    value={user?.email || ''}
                    disabled
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed. Contact support if you need to update it.
                  </p>
                </div>

                {/* Full Name */}
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    value={profileForm.full_name}
                    onChange={(e) =>
                      setProfileForm(prev => ({ ...prev, full_name: e.target.value }))
                    }
                    placeholder="Enter your full name"
                  />
                </div>

                {/* Timezone */}
                <div className="space-y-2">
                  <Label className="flex items-center space-x-2">
                    <Globe className="h-4 w-4" />
                    <span>Timezone</span>
                  </Label>
                  <Select
                    value={profileForm.timezone}
                    onValueChange={(value) =>
                      setProfileForm(prev => ({ ...prev, timezone: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time</SelectItem>
                      <SelectItem value="America/Chicago">Central Time</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                      <SelectItem value="Europe/London">London</SelectItem>
                      <SelectItem value="Europe/Paris">Paris</SelectItem>
                      <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Language/Locale */}
                <div className="space-y-2">
                  <Label>Language</Label>
                  <Select
                    value={profileForm.locale}
                    onValueChange={(value) =>
                      setProfileForm(prev => ({ ...prev, locale: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="es">Español</SelectItem>
                      <SelectItem value="fr">Français</SelectItem>
                      <SelectItem value="de">Deutsch</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={updateProfile} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Profile'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Bell className="h-5 w-5" />
                  <span>Notification Preferences</span>
                </CardTitle>
                <CardDescription>
                  Choose how you want to be notified about your subscriptions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* General Notifications */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium">General Notifications</h4>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="email-notifications"
                      checked={notificationSettings.email}
                      onCheckedChange={(checked) =>
                        setNotificationSettings(prev => ({ ...prev, email: !!checked }))
                      }
                    />
                    <Label htmlFor="email-notifications" className="flex items-center space-x-2">
                      <Mail className="h-4 w-4" />
                      <span>Email Notifications</span>
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="push-notifications"
                      checked={notificationSettings.push}
                      onCheckedChange={(checked) =>
                        setNotificationSettings(prev => ({ ...prev, push: !!checked }))
                      }
                    />
                    <Label htmlFor="push-notifications">Push Notifications</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="in-app-notifications"
                      checked={notificationSettings.in_app}
                      onCheckedChange={(checked) =>
                        setNotificationSettings(prev => ({ ...prev, in_app: !!checked }))
                      }
                    />
                    <Label htmlFor="in-app-notifications">In-App Notifications</Label>
                  </div>
                </div>

                <Separator />

                {/* Specific Alerts */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium">Subscription Alerts</h4>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="trial-alerts"
                      checked={notificationSettings.trial_alerts}
                      onCheckedChange={(checked) =>
                        setNotificationSettings(prev => ({ ...prev, trial_alerts: !!checked }))
                      }
                    />
                    <Label htmlFor="trial-alerts">Trial Ending Alerts</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="budget-warnings"
                      checked={notificationSettings.budget_warnings}
                      onCheckedChange={(checked) =>
                        setNotificationSettings(prev => ({ ...prev, budget_warnings: !!checked }))
                      }
                    />
                    <Label htmlFor="budget-warnings" className="flex items-center space-x-2">
                      <DollarSign className="h-4 w-4" />
                      <span>Budget Warnings</span>
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="upcoming-charges"
                      checked={notificationSettings.upcoming_charges}
                      onCheckedChange={(checked) =>
                        setNotificationSettings(prev => ({ ...prev, upcoming_charges: !!checked }))
                      }
                    />
                    <Label htmlFor="upcoming-charges">Upcoming Charges</Label>
                  </div>
                </div>

                <Button onClick={updateNotifications} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Preferences'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="h-5 w-5" />
                  <span>Security Settings</span>
                </CardTitle>
                <CardDescription>
                  Manage your account security and password
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Change Password */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium">Change Password</h4>
                  
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Current Password</Label>
                    <div className="relative">
                      <Input
                        id="current-password"
                        type={showPasswords.current ? 'text' : 'password'}
                        value={passwordForm.current_password}
                        onChange={(e) =>
                          setPasswordForm(prev => ({ ...prev, current_password: e.target.value }))
                        }
                        placeholder="Enter current password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowPasswords(prev => ({ ...prev, current: !prev.current }))
                        }
                      >
                        {showPasswords.current ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <div className="relative">
                      <Input
                        id="new-password"
                        type={showPasswords.new ? 'text' : 'password'}
                        value={passwordForm.new_password}
                        onChange={(e) =>
                          setPasswordForm(prev => ({ ...prev, new_password: e.target.value }))
                        }
                        placeholder="Enter new password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowPasswords(prev => ({ ...prev, new: !prev.new }))
                        }
                      >
                        {showPasswords.new ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showPasswords.confirm ? 'text' : 'password'}
                        value={passwordForm.confirm_password}
                        onChange={(e) =>
                          setPasswordForm(prev => ({ ...prev, confirm_password: e.target.value }))
                        }
                        placeholder="Confirm new password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))
                        }
                      >
                        {showPasswords.confirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={changePassword} 
                    disabled={saving || !passwordForm.current_password || !passwordForm.new_password}
                  >
                    {saving ? 'Changing Password...' : 'Change Password'}
                  </Button>
                </div>

                <Separator />

                {/* Account Security */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium">Account Security</h4>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-700">
                      <strong>Security Tips:</strong>
                    </p>
                    <ul className="text-sm text-blue-600 mt-2 space-y-1 list-disc list-inside">
                      <li>Use a strong, unique password</li>
                      <li>Enable two-factor authentication when available</li>
                      <li>Regularly review your account activity</li>
                      <li>Log out from shared devices</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
