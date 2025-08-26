'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  CheckCircle, 
  XCircle, 
  Eye, 
  Mail, 
  DollarSign, 
  Calendar,
  Sparkles,
  Loader2,
  AlertCircle
} from 'lucide-react';

interface DetectedSubscription {
  id: string;
  detected_name: string;
  detected_cost?: number;
  detected_currency?: string;
  detected_billing_cycle?: string;
  detected_category?: string;
  detected_website_url?: string;
  confidence_score: number;
  detection_method: string;
  email_subject: string;
  email_sender: string;
  email_date: string;
  status: 'pending' | 'approved' | 'rejected' | 'ignored';
}

export function DetectedSubscriptions() {
  const [detectedSubscriptions, setDetectedSubscriptions] = useState<DetectedSubscription[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetchDetectedSubscriptions();
  }, []);

  const fetchDetectedSubscriptions = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/detected-subscriptions?status=pending');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch detected subscriptions');
      }

      setDetectedSubscriptions(data.detectedSubscriptions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch detected subscriptions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = async (action: 'approve' | 'reject' | 'ignore', ids?: string[]) => {
    const targetIds = ids || selectedIds;
    if (targetIds.length === 0) return;

    try {
      setActionLoading(true);
      setError(null);

      const response = await fetch('/api/detected-subscriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action,
          detectionIds: targetIds
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Failed to ${action} subscriptions`);
      }

      // Remove processed subscriptions from the list
      setDetectedSubscriptions(prev => 
        prev.filter(sub => !targetIds.includes(sub.id))
      );
      setSelectedIds([]);

      // Show success message or refresh data
      await fetchDetectedSubscriptions();

    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} subscriptions`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(detectedSubscriptions.map(sub => sub.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectSubscription = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
    }
  };

  const formatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-100 text-green-800';
    if (score >= 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getMethodBadgeColor = (method: string) => {
    switch (method) {
      case 'ai_agent': return 'bg-purple-100 text-purple-800';
      case 'pattern_match': return 'bg-blue-100 text-blue-800';
      case 'keyword_match': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <span>Loading detected subscriptions...</span>
        </CardContent>
      </Card>
    );
  }

  if (detectedSubscriptions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Sparkles className="h-5 w-5 mr-2" />
            Detected Subscriptions
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No New Subscriptions Detected</h3>
          <p className="text-muted-foreground">
            We haven&apos;t found any new subscription-related emails recently. 
            Check back after receiving new subscription or billing emails.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Sparkles className="h-5 w-5 mr-2" />
            Detected Subscriptions ({detectedSubscriptions.length})
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="select-all"
              checked={selectedIds.length === detectedSubscriptions.length}
              onCheckedChange={handleSelectAll}
            />
            <label htmlFor="select-all" className="text-sm font-medium">
              Select All
            </label>
          </div>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex space-x-2 mt-2">
            <Button
              size="sm"
              onClick={() => handleAction('approve')}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-1" />
              )}
              Approve ({selectedIds.length})
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAction('reject')}
              disabled={actionLoading}
            >
              <XCircle className="h-4 w-4 mr-1" />
              Reject ({selectedIds.length})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleAction('ignore')}
              disabled={actionLoading}
            >
              <Eye className="h-4 w-4 mr-1" />
              Ignore ({selectedIds.length})
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="h-4 w-4 text-red-600 mr-2" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {detectedSubscriptions.map((subscription) => (
            <div
              key={subscription.id}
              className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start space-x-3">
                <Checkbox
                  checked={selectedIds.includes(subscription.id)}
                  onCheckedChange={(checked) => 
                    handleSelectSubscription(subscription.id, !!checked)
                  }
                  className="mt-1"
                />
                
                <div className="flex-1 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-lg">{subscription.detected_name}</h4>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <span>From: {subscription.email_sender}</span>
                        <span>•</span>
                        <span>{new Date(subscription.email_date).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getConfidenceColor(subscription.confidence_score)}>
                        {Math.round(subscription.confidence_score * 100)}% confident
                      </Badge>
                      <Badge className={getMethodBadgeColor(subscription.detection_method)}>
                        {subscription.detection_method.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    {subscription.detected_cost && (
                      <div className="flex items-center space-x-1">
                        <DollarSign className="h-4 w-4 text-green-600" />
                        <span>{formatCurrency(subscription.detected_cost, subscription.detected_currency)}</span>
                      </div>
                    )}
                    {subscription.detected_billing_cycle && (
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        <span className="capitalize">{subscription.detected_billing_cycle}</span>
                      </div>
                    )}
                    {subscription.detected_category && (
                      <div className="flex items-center space-x-1">
                        <span className="capitalize">{subscription.detected_category}</span>
                      </div>
                    )}
                    {subscription.detected_website_url && (
                      <div className="flex items-center space-x-1">
                        <a 
                          href={subscription.detected_website_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline truncate"
                        >
                          Website
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(
                        expandedId === subscription.id ? null : subscription.id
                      )}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      {expandedId === subscription.id ? 'Hide' : 'View'} Email Details
                    </Button>
                    
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => handleAction('approve', [subscription.id])}
                        disabled={actionLoading}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAction('reject', [subscription.id])}
                        disabled={actionLoading}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>

                  {expandedId === subscription.id && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <h5 className="font-medium mb-2">Email Details:</h5>
                      <div className="space-y-1 text-sm">
                        <p><strong>Subject:</strong> {subscription.email_subject}</p>
                        <p><strong>Sender:</strong> {subscription.email_sender}</p>
                        <p><strong>Date:</strong> {new Date(subscription.email_date).toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
