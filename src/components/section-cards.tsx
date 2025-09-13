'use client';

import { useState, useEffect } from 'react';
import { IconTrendingDown, IconTrendingUp, IconCreditCard, IconHeart } from "@tabler/icons-react";

import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

interface PaymentStats {
  totalPayments: number;
  totalAmount: number;
  successfulPayments: number;
  failedPayments: number;
  pendingPayments: number;
  successRate: number;
  averageAmount: number;
}

export function SectionCards() {
  const [paymentStats, setPaymentStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPaymentStats = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Check if API URL is configured
        const apiUrl = process.env.NEXT_PUBLIC_PALESTINIAN_FUND_URL;
        if (!apiUrl) {
          throw new Error('Payment API URL is not configured');
        }
        
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
          setPaymentStats(data.data);
        } else {
          throw new Error(data.error || 'Failed to fetch payment statistics');
        }
      } catch (error) {
        console.error('Failed to fetch payment stats:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch payment statistics';
        setError(errorMessage);
        setPaymentStats(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentStats();
  }, []);

  if (loading) {
    return (
      <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="@container/card">
            <CardHeader>
              <CardDescription>Loading...</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                --
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 lg:px-6">
        <Card className="@container/card">
          <CardHeader>
            <CardDescription className="text-destructive">Connection Error</CardDescription>
            <CardTitle className="text-lg font-semibold">
              Unable to load payment statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {error}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stats = paymentStats || {
    totalPayments: 0,
    totalAmount: 0,
    successfulPayments: 0,
    failedPayments: 0,
    pendingPayments: 0,
    successRate: 0,
    averageAmount: 0,
  };

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Donations</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            ${stats.totalAmount.toFixed(2)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              {stats.successRate.toFixed(1)}%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Success rate <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            From {stats.totalPayments} total payments
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Successful Payments</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.successfulPayments}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconCreditCard />
              Active
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Completed donations <IconCreditCard className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Average: ${stats.averageAmount.toFixed(2)}
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending Payments</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.pendingPayments}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconHeart />
              Processing
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Awaiting completion <IconHeart className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Payments in progress
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Failed Payments</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.failedPayments}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingDown />
              {stats.failedPayments > 0 ? 'Needs attention' : 'All good'}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {stats.failedPayments > 0 ? 'Requires review' : 'No issues'} <IconTrendingDown className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Payment processing errors
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}