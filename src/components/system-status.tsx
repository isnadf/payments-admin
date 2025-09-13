"use client"

import * as React from "react"
import { cn } from "~/lib/utils"

interface SystemStatusProps {
  className?: string;
}

export function SystemStatus({ className }: SystemStatusProps) {
  const [isHealthy, setIsHealthy] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const checkPaymentsAPI = React.useCallback(async () => {
    try {
      setError(null);
      const response = await fetch('/api/admin/payments?page=1&limit=1');
      const data = await response.json();
      
      if (data.success) {
        setIsHealthy(true);
      } else {
        setIsHealthy(false);
        setError(data.error || 'API Error');
      }
    } catch (err) {
      console.error('Payments API check failed:', err);
      setIsHealthy(false);
      setError('Connection Error');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void checkPaymentsAPI();
    
    // Check every 30 seconds
    const interval = setInterval(checkPaymentsAPI, 30000);
    return () => clearInterval(interval);
  }, [checkPaymentsAPI]);

  const getStatusColor = () => {
    if (loading) return 'bg-gray-400';
    if (error || !isHealthy) return 'bg-red-500';
    return 'bg-green-500';
  };

  const getStatusText = () => {
    if (loading) return 'Checking...';
    if (error || !isHealthy) return 'API Down';
    return 'All Systems Operational';
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex items-center gap-2">
        <div className="relative">
          <div 
            className={cn(
              "h-2 w-2 rounded-full transition-colors duration-300",
              getStatusColor()
            )}
          />
          {loading && (
            <div className="absolute inset-0 h-2 w-2 rounded-full bg-gray-400 animate-pulse" />
          )}
        </div>
        <span className="text-sm font-medium text-muted-foreground">
          {getStatusText()}
        </span>
      </div>
    </div>
  );
}
