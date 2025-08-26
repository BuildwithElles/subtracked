'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, ArrowRight, DollarSign, CreditCard, Target, Mail, Loader2, AlertCircle, Sparkles } from 'lucide-react';

interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  completed: boolean;
}

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [detectedSubscriptions, setDetectedSubscriptions] = useState([]);
  const [syncStatus, setSyncStatus] = useState<any>(null);

  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 1,
      title: 'Welcome to Subtracker',
      description: 'Let\'s get you set up to manage your subscriptions effectively',
      icon: CheckCircle,
      completed: false,
    },
    {
      id: 2,
      title: 'Set Your Monthly Budget',
      description: 'Define how much you want to spend on subscriptions each month',
      icon: Target,
      completed: false,
    },
    {
      id: 3,
      title: 'Connect Your Email',
      description: 'Auto-discover your subscriptions from Gmail (optional)',
      icon: Mail,
      completed: false,
    },
    {
      id: 4,
      title: 'Review Detected Subscriptions',
      description: 'Approve subscriptions we found in your emails',
      icon: Sparkles,
      completed: false,
    },
    {
      id: 5,
      title: 'Ready to Go!',
      description: 'You&apos;re all set to start managing your subscriptions',
      icon: CreditCard,
      completed: false,
    },
  ]);

  const totalSteps = steps.length;
  const progress = (currentStep / totalSteps) * 100;

  // Handle Gmail OAuth callback
  useEffect(() => {
    const gmailConnected = searchParams.get('gmail_connected');
    const error = searchParams.get('error');
    
    if (gmailConnected === 'true') {
      setGmailConnected(true);
      setError(null);
      // Auto-advance to next step after Gmail connection
      if (currentStep === 3) {
        setTimeout(() => {
          handleNext();
        }, 1000);
      }
    }
    
    if (error) {
      switch (error) {
        case 'gmail_auth_failed':
          setError('Gmail authorization failed. Please try again.');
          break;
        case 'gmail_setup_failed':
          setError('Failed to set up Gmail integration. Please try again.');
          break;
        default:
          setError('An error occurred during setup.');
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, currentStep]);

  // Fetch detected subscriptions when on step 4
  useEffect(() => {
    if (currentStep === 4 && gmailConnected) {
      fetchDetectedSubscriptions();
    }
  }, [currentStep, gmailConnected]);

  const completeStep = (stepId: number) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId ? { ...step, completed: true } : step
    ));
  };

  const handleNext = () => {
    completeStep(currentStep);
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleSetBudget = async () => {
    const amount = parseFloat(budgetAmount);
    
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid budget amount');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/budget', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          monthly_limit: amount,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to set budget');
      }

      // Budget set successfully, move to next step
      handleNext();

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set budget');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteOnboarding = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Mark onboarding as completed
      const response = await fetch('/api/user/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete onboarding');
      }

      completeStep(currentStep);
      
      // Small delay to show completion
      setTimeout(() => {
        router.push('/dashboard?onboarded=true');
      }, 1000);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete onboarding');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectGmail = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/auth/gmail');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initiate Gmail connection');
      }

      // Redirect to Gmail OAuth
      window.location.href = data.authUrl;

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect Gmail');
      setIsLoading(false);
    }
  };

  const fetchDetectedSubscriptions = async () => {
    try {
      const response = await fetch('/api/detected-subscriptions?status=pending');
      const data = await response.json();

      if (response.ok) {
        setDetectedSubscriptions(data.detectedSubscriptions || []);
      }
    } catch (error) {
      console.error('Failed to fetch detected subscriptions:', error);
    }
  };

  const handleApproveSubscriptions = async (approvedIds: string[]) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/detected-subscriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'approve',
          detectionIds: approvedIds
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to approve subscriptions');
      }

      // Move to next step
      handleNext();

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve subscriptions');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Welcome to Subtracker</h1>
          <p className="text-muted-foreground">
            Let&apos;s set up your account in just a few steps
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">Step {currentStep} of {totalSteps}</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Steps Overview */}
        <div className="grid gap-2 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = step.completed;
            
            return (
              <div
                key={step.id}
                className={`p-3 rounded-lg border text-center transition-colors ${
                  isCompleted
                    ? 'bg-green-50 border-green-200'
                    : isActive
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-white border-gray-200'
                }`}
              >
                <Icon
                  className={`h-6 w-6 mx-auto mb-2 ${
                    isCompleted
                      ? 'text-green-600'
                      : isActive
                      ? 'text-blue-600'
                      : 'text-gray-400'
                  }`}
                />
                <h3 className="text-sm font-medium">{step.title}</h3>
              </div>
            );
          })}
        </div>

        {/* Current Step Content */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle>{steps[currentStep - 1]?.title}</CardTitle>
            <CardDescription>{steps[currentStep - 1]?.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Welcome */}
            {currentStep === 1 && (
              <div className="space-y-4 text-center">
                <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-blue-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Great to have you here!</h3>
                  <p className="text-muted-foreground">
                    Subtracker helps you manage all your subscriptions in one place. 
                    Track spending, set budgets, and never miss a payment again.
                  </p>
                </div>
                <div className="grid gap-3 text-left">
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    <span className="text-sm">Track all your subscriptions</span>
                  </div>
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    <span className="text-sm">Monitor your spending</span>
                  </div>
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <Target className="h-5 w-5 text-purple-600" />
                    <span className="text-sm">Set and stick to budgets</span>
                  </div>
                </div>
                <Button onClick={handleNext} className="w-full">
                  Get Started
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}

            {/* Step 2: Set Budget */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="text-center space-y-2">
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <Target className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold">Set Your Monthly Budget</h3>
                  <p className="text-muted-foreground">
                    How much would you like to spend on subscriptions each month?
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                <div className="space-y-3">
                  <Label htmlFor="budget">Monthly Budget</Label>
                  <Input
                    id="budget"
                    type="number"
                    step="0.01"
                    min="0"
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                    placeholder="Enter amount (e.g., 100.00)"
                    disabled={isLoading}
                  />
                  {budgetAmount && (
                    <p className="text-sm text-muted-foreground text-center">
                      You&apos;ll budget {formatCurrency(budgetAmount)} per month for subscriptions
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Button 
                    onClick={handleSetBudget} 
                    disabled={!budgetAmount || isLoading}
                    className="w-full"
                  >
                    {isLoading ? 'Setting Budget...' : 'Set Budget'}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleNext}
                    className="w-full"
                  >
                    Skip for Now
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Connect Gmail */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="text-center space-y-2">
                  <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                    <Mail className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold">Connect Your Gmail</h3>
                  <p className="text-muted-foreground">
                    Let us scan your email to automatically discover existing subscriptions.
                    This is optional but recommended for a complete setup.
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                    <AlertCircle className="h-4 w-4 mx-auto mb-2 text-red-600" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                {gmailConnected ? (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                    <CheckCircle className="h-6 w-6 mx-auto mb-2 text-green-600" />
                    <h4 className="font-medium text-green-800">Gmail Connected!</h4>
                    <p className="text-sm text-green-700 mt-1">
                      We&apos;re scanning your emails for subscriptions. This may take a moment.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3 text-left">
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Sparkles className="h-5 w-5 text-purple-600" />
                        <span className="text-sm">Auto-detect existing subscriptions</span>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        <span className="text-sm">Weekly monitoring for new subscriptions</span>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Target className="h-5 w-5 text-blue-600" />
                        <span className="text-sm">Secure, read-only access</span>
                      </div>
                    </div>

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs text-blue-800">
                        <strong>Privacy:</strong> We only read emails related to subscriptions and billing. 
                        Your personal emails remain private.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {!gmailConnected && (
                    <Button 
                      onClick={handleConnectGmail} 
                      disabled={isLoading}
                      className="w-full"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4 mr-2" />
                          Connect Gmail
                        </>
                      )}
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    onClick={handleNext}
                    className="w-full"
                    disabled={isLoading}
                  >
                    {gmailConnected ? 'Continue' : 'Skip for Now'}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Review Detected Subscriptions */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div className="text-center space-y-2">
                  <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-semibold">Review Detected Subscriptions</h3>
                  <p className="text-muted-foreground">
                    {detectedSubscriptions.length > 0 
                      ? `We found ${detectedSubscriptions.length} potential subscriptions in your emails.`
                      : 'No subscriptions detected in your recent emails.'}
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                    <AlertCircle className="h-4 w-4 mx-auto mb-2 text-red-600" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                {detectedSubscriptions.length > 0 ? (
                  <div className="space-y-3">
                    <h4 className="font-medium text-sm">Detected Subscriptions:</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {detectedSubscriptions.map((subscription: any) => (
                        <div key={subscription.id} className="p-3 border rounded-lg">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h5 className="font-medium">{subscription.detected_name}</h5>
                              <p className="text-sm text-muted-foreground">
                                {subscription.detected_cost && formatCurrency(subscription.detected_cost)}
                                {subscription.detected_billing_cycle && ` / ${subscription.detected_billing_cycle}`}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                From: {subscription.email_sender}
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-muted-foreground">
                                {Math.round(subscription.confidence_score * 100)}% confident
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-center">
                    <p className="text-sm text-muted-foreground">
                      {gmailConnected 
                        ? 'No subscription-related emails found in the last 30 days. You can add subscriptions manually later.'
                        : 'Connect Gmail to automatically detect subscriptions, or add them manually later.'}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  {detectedSubscriptions.length > 0 && (
                    <Button 
                      onClick={() => handleApproveSubscriptions(detectedSubscriptions.map((s: any) => s.id))} 
                      disabled={isLoading}
                      className="w-full"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Adding Subscriptions...
                        </>
                      ) : (
                        `Add All ${detectedSubscriptions.length} Subscriptions`
                      )}
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    onClick={handleNext}
                    className="w-full"
                    disabled={isLoading}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {/* Step 5: Complete */}
            {currentStep === 5 && (
              <div className="space-y-4 text-center">
                <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-purple-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">You&apos;re All Set!</h3>
                  <p className="text-muted-foreground">
                    Your account is ready. You can now start adding your subscriptions 
                    and tracking your spending.
                  </p>
                </div>
                
                <div className="grid gap-3 text-left">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-medium text-sm">Next Steps:</h4>
                    <ul className="text-sm text-muted-foreground mt-1 space-y-1">
                      <li>• Add your first subscription</li>
                      <li>• Explore the dashboard</li>
                      <li>• Set up notifications (optional)</li>
                    </ul>
                  </div>
                </div>

                <Button 
                  onClick={handleCompleteOnboarding} 
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Completing Setup...
                    </>
                  ) : (
                    <>
                      Go to Dashboard
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          Need help? Contact our support team anytime.
        </div>
      </div>
    </div>
  );
}
