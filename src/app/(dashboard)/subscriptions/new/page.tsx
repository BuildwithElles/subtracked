'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SubscriptionForm, SubscriptionFormData } from '@/components/subscriptions/subscription-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewSubscriptionPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: SubscriptionFormData) => {
    setIsLoading(true);
    
    try {
      // TODO: Replace with actual API call when implemented
      console.log('Creating subscription:', data);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock successful creation
      const mockResponse = {
        id: Date.now().toString(),
        ...data,
        user_id: 'mock-user-id',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true,
      };
      
      console.log('Subscription created:', mockResponse);
      
      // Redirect to subscriptions list with success message
      router.push('/subscriptions?created=true');
      
    } catch (error) {
      console.error('Failed to create subscription:', error);
      // TODO: Show error toast/message
      alert('Failed to create subscription. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header with back button */}
      <div className="flex items-center space-x-4">
        <Link href="/subscriptions">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add New Subscription</h1>
          <p className="text-muted-foreground">
            Enter the details of your new subscription
          </p>
        </div>
      </div>

      {/* Subscription Form */}
      <div className="max-w-2xl mx-auto">
        <SubscriptionForm
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isLoading={isLoading}
          submitLabel="Create Subscription"
        />
      </div>
    </div>
  );
}

