'use client';

import { useState, useEffect } from 'react';
import { IconTrendingDown, IconTrendingUp, IconCreditCard, IconX } from "@tabler/icons-react";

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
  total: number;
  successful: number;
  failed: number;
  cancelled: number;
  totalAmount: number;
}

export function SectionCards() {
  const [paymentStats, setPaymentStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
          setPaymentStats({
            total: data.data.totalPayments ?? 0,
            successful: data.data.successfulPayments ?? 0,
            failed: data.data.failedPayments ?? 0,
            cancelled: data.data.cancelledPayments ?? 0,
            totalAmount: data.data.totalAmount ?? 0,
          });
        } else {
          throw new Error(data.error ?? 'Failed to fetch payment statistics');
        }
      } catch (err) {
        console.error('Failed to fetch payment stats:', err);
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch payment statistics';
        setError(errorMessage);
        setPaymentStats(null);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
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
            <CardDescription className="text-destructive">Database Connection Error</CardDescription>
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
    total: 0,
    successful: 0,
    failed: 0,
    cancelled: 0,
    totalAmount: 0,
  };

  const successRate = stats.total > 0 ? (stats.successful / stats.total) * 100 : 0;
  const averageAmount = stats.successful > 0 ? Number(stats.totalAmount) / stats.successful : 0;

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Donations</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            ${Number(stats.totalAmount).toFixed(2)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              {successRate.toFixed(1)}%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Success rate <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            From {stats.total} total payments
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Successful Payments</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.successful}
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
            Average: ${averageAmount.toFixed(2)}
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Cancelled Payments</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.cancelled}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconX />
              Cancelled
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Cancelled transactions <IconX className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Payments that were cancelled
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Failed Payments</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.failed}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingDown />
              {stats.failed > 0 ? 'Needs attention' : 'All good'}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {stats.failed > 0 ? 'Requires review' : 'No issues'} <IconTrendingDown className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Payment processing errors
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}