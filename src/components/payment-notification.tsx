'use client';

import { useState, useEffect } from 'react';
import { X, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';

interface PaymentNotificationProps {
  orderId?: string;
  status?: 'success' | 'failed' | 'pending';
  amount?: number;
  currency?: string;
  customerName?: string;
  onClose?: () => void;
}

export function PaymentNotification({ 
  orderId, 
  status, 
  amount, 
  currency = 'TRY', 
  customerName,
  onClose 
}: PaymentNotificationProps) {
  const [isVisible, setIsVisible] = useState(true);

  const handleClose = () => {
    setIsVisible(false);
    onClose?.();
  };

  useEffect(() => {
    // Auto-hide after 10 seconds
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 10000);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible || !status) return null;

  const getStatusConfig = () => {
    switch (status) {
      case 'success':
        return {
          icon: CheckCircle,
          title: 'Payment Successful!',
          description: `Thank you for your donation of $${amount} ${currency}`,
          badge: 'Success',
          badgeVariant: 'default' as const,
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          textColor: 'text-green-800',
        };
      case 'failed':
        return {
          icon: XCircle,
          title: 'Payment Failed',
          description: 'We\'re sorry, but your payment could not be processed.',
          badge: 'Failed',
          badgeVariant: 'destructive' as const,
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          textColor: 'text-red-800',
        };
      case 'pending':
        return {
          icon: Clock,
          title: 'Payment Pending',
          description: 'Your payment is being processed. Please wait...',
          badge: 'Pending',
          badgeVariant: 'secondary' as const,
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          textColor: 'text-yellow-800',
        };
      default:
        return null;
    }
  };

  const config = getStatusConfig();
  if (!config) return null;

  const IconComponent = config.icon;

  return (
    <Card className={`${config.bgColor} ${config.borderColor} border-2 shadow-lg animate-in slide-in-from-top-2 duration-300`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <IconComponent className={`h-6 w-6 ${config.textColor}`} />
            <div>
              <CardTitle className={`text-lg ${config.textColor}`}>
                {config.title}
              </CardTitle>
              <CardDescription className={config.textColor}>
                {config.description}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={config.badgeVariant}>
              {config.badge}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2 text-sm">
          {orderId && (
            <div className="flex justify-between">
              <span className="font-medium">Order ID:</span>
              <span className="font-mono">{orderId}</span>
            </div>
          )}
          {amount && (
            <div className="flex justify-between">
              <span className="font-medium">Amount:</span>
              <span className="font-semibold">${amount} {currency}</span>
            </div>
          )}
          {customerName && (
            <div className="flex justify-between">
              <span className="font-medium">Donor:</span>
              <span>{customerName}</span>
            </div>
          )}
        </div>
        {status === 'failed' && (
          <div className="mt-3 pt-3 border-t border-red-200">
            <p className="text-sm text-red-700">
              Please try again or contact support if the problem persists.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Hook to extract payment status from URL parameters
export function usePaymentStatus() {
  const [paymentStatus, setPaymentStatus] = useState<{
    orderId?: string;
    status?: 'success' | 'failed' | 'pending';
    amount?: number;
    currency?: string;
    customerName?: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('orderId');
    const status = urlParams.get('status') as 'success' | 'failed' | 'pending' | null;
    const amount = urlParams.get('amount');
    const currency = urlParams.get('currency');
    const customerName = urlParams.get('customerName');

    if (orderId && status) {
      setPaymentStatus({
        orderId,
        status,
        amount: amount ? parseFloat(amount) : undefined,
        currency: currency || 'TRY',
        customerName: customerName || undefined,
      });

      // Clean up URL parameters after showing notification
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete('orderId');
      newUrl.searchParams.delete('status');
      newUrl.searchParams.delete('amount');
      newUrl.searchParams.delete('currency');
      newUrl.searchParams.delete('customerName');
      
      window.history.replaceState({}, '', newUrl.toString());
    }
  }, []);

  return paymentStatus;
}
