'use client';

import { DetectedSubscriptions } from '@/components/subscriptions/detected-subscriptions';

export default function DetectedSubscriptionsPage() {
  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Detected Subscriptions</h1>
          <p className="text-muted-foreground">
            Review and approve subscriptions we found in your emails
          </p>
        </div>
      </div>

      <DetectedSubscriptions />
    </div>
  );
}
