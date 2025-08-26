'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

export interface SubscriptionFormData {
  name: string;
  cost: number;
  billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  next_billing_date: string;
  category: string;
  description?: string;
  website_url?: string;
  is_trial: boolean;
  trial_end_date?: string;
  notes?: string;
}

interface SubscriptionFormProps {
  initialData?: Partial<SubscriptionFormData>;
  onSubmit: (data: SubscriptionFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  submitLabel?: string;
}

const CATEGORIES = [
  'Entertainment',
  'Productivity',
  'Software',
  'Cloud Storage',
  'Communication',
  'Health & Fitness',
  'Education',
  'News & Media',
  'Gaming',
  'Finance',
  'Other',
];

const BILLING_CYCLES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export function SubscriptionForm({
  initialData = {},
  onSubmit,
  onCancel,
  isLoading = false,
  submitLabel = 'Save Subscription',
}: SubscriptionFormProps) {
  const [formData, setFormData] = useState<SubscriptionFormData>({
    name: initialData.name || '',
    cost: initialData.cost || 0,
    billing_cycle: initialData.billing_cycle || 'monthly',
    next_billing_date: initialData.next_billing_date || '',
    category: initialData.category || '',
    description: initialData.description || '',
    website_url: initialData.website_url || '',
    is_trial: initialData.is_trial || false,
    trial_end_date: initialData.trial_end_date || '',
    notes: initialData.notes || '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof SubscriptionFormData, string>>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof SubscriptionFormData, string>> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Service name is required';
    }

    if (formData.cost <= 0) {
      newErrors.cost = 'Cost must be greater than 0';
    }

    if (!formData.next_billing_date) {
      newErrors.next_billing_date = 'Next billing date is required';
    } else {
      const billingDate = new Date(formData.next_billing_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (billingDate < today) {
        newErrors.next_billing_date = 'Billing date must be in the future';
      }
    }

    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    if (formData.is_trial && formData.trial_end_date) {
      const trialEndDate = new Date(formData.trial_end_date);
      const billingDate = new Date(formData.next_billing_date);
      
      if (trialEndDate > billingDate) {
        newErrors.trial_end_date = 'Trial end date should be before or equal to billing date';
      }
    }

    if (formData.website_url && !isValidUrl(formData.website_url)) {
      newErrors.website_url = 'Please enter a valid URL';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  const handleInputChange = (field: keyof SubscriptionFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>
          {initialData.name ? 'Edit Subscription' : 'Add New Subscription'}
        </CardTitle>
        <CardDescription>
          {initialData.name 
            ? 'Update your subscription details'
            : 'Enter the details of your new subscription'
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Service Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Service Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="e.g., Netflix, Spotify, Adobe Creative Cloud"
              disabled={isLoading}
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Cost and Billing Cycle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cost">Cost *</Label>
              <Input
                id="cost"
                type="number"
                step="0.01"
                min="0"
                value={formData.cost}
                onChange={(e) => handleInputChange('cost', parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                disabled={isLoading}
              />
              {errors.cost && (
                <p className="text-sm text-red-600">{errors.cost}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="billing_cycle">Billing Cycle *</Label>
              <Select
                value={formData.billing_cycle}
                onValueChange={(value) => handleInputChange('billing_cycle', value)}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select billing cycle" />
                </SelectTrigger>
                <SelectContent>
                  {BILLING_CYCLES.map((cycle) => (
                    <SelectItem key={cycle.value} value={cycle.value}>
                      {cycle.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Next Billing Date */}
          <div className="space-y-2">
            <Label htmlFor="next_billing_date">Next Billing Date *</Label>
            <Input
              id="next_billing_date"
              type="date"
              value={formData.next_billing_date}
              onChange={(e) => handleInputChange('next_billing_date', e.target.value)}
              disabled={isLoading}
            />
            {errors.next_billing_date && (
              <p className="text-sm text-red-600">{errors.next_billing_date}</p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => handleInputChange('category', value)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-red-600">{errors.category}</p>
            )}
          </div>

          {/* Trial Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_trial"
                checked={formData.is_trial}
                onCheckedChange={(checked) => handleInputChange('is_trial', checked)}
                disabled={isLoading}
              />
              <Label htmlFor="is_trial">This is a free trial</Label>
            </div>

            {formData.is_trial && (
              <div className="space-y-2">
                <Label htmlFor="trial_end_date">Trial End Date</Label>
                <Input
                  id="trial_end_date"
                  type="date"
                  value={formData.trial_end_date}
                  onChange={(e) => handleInputChange('trial_end_date', e.target.value)}
                  disabled={isLoading}
                />
                {errors.trial_end_date && (
                  <p className="text-sm text-red-600">{errors.trial_end_date}</p>
                )}
              </div>
            )}
          </div>

          {/* Optional Fields */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="website_url">Website URL</Label>
              <Input
                id="website_url"
                type="url"
                value={formData.website_url}
                onChange={(e) => handleInputChange('website_url', e.target.value)}
                placeholder="https://example.com"
                disabled={isLoading}
              />
              {errors.website_url && (
                <p className="text-sm text-red-600">{errors.website_url}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Brief description of the service"
                rows={3}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Any additional notes or reminders"
                rows={3}
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
              >
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

