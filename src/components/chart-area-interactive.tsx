"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "~/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import type { ChartConfig } from "~/components/ui/chart";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "~/components/ui/chart";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "~/components/ui/toggle-group"

export const description = "An interactive area chart showing payment status trends with real data"

interface PaymentTrendData {
  date: string;
  successful: number;
  failed: number;
  cancelled: number;
}

const chartConfig = {
  successful: {
    label: "Successful Payments",
    color: "hsl(120, 60%, 50%)", // Green for success
  },
  failed: {
    label: "Failed Payments", 
    color: "hsl(0, 70%, 50%)", // Red for failure
  },
  cancelled: {
    label: "Cancelled Payments",
    color: "hsl(60, 70%, 50%)", // Yellow for cancelled
  },
} satisfies ChartConfig

export function ChartAreaInteractive() {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("1d")
  const [chartData, setChartData] = React.useState<PaymentTrendData[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  React.useEffect(() => {
    const fetchPaymentTrends = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Convert time range to days
        let days = 90;
        if (timeRange === "30d") {
          days = 30;
        } else if (timeRange === "7d") {
          days = 7;
        } else if (timeRange === "1d") {
          days = 1;
        }
        
        // Fetch real payment trends from API
        const response = await fetch(`/api/admin/trends?days=${days}`);
        const data = await response.json();
        
        if (data.success) {
          setChartData(data.data);
        } else {
          throw new Error(data.error ?? 'Failed to fetch payment trends');
        }
      } catch (error) {
        console.error('Failed to fetch payment trends:', error)
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch payment trends';
        setError(errorMessage)
        setChartData([])
      } finally {
        setLoading(false)
      }
    }

    void fetchPaymentTrends()
  }, [timeRange])

  // Data is already filtered by the API based on timeRange
  const filteredData = chartData

  if (loading) {
    return (
      <Card className="@container/card">
        <CardHeader>
          <CardTitle>Payment Trends</CardTitle>
          <CardDescription>Loading payment trends...</CardDescription>
        </CardHeader>
        <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
          <div className="h-[250px] w-full flex items-center justify-center">
            <div className="text-muted-foreground">Loading chart...</div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="@container/card">
        <CardHeader>
          <CardTitle>Payment Trends</CardTitle>
          <CardDescription className="text-destructive">Connection Error</CardDescription>
        </CardHeader>
        <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
          <div className="h-[250px] w-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-destructive mb-2">Unable to load payment trends</div>
              <div className="text-sm text-muted-foreground">{error}</div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (filteredData.length === 0) {
    return (
      <Card className="@container/card">
        <CardHeader>
          <CardTitle>Payment Trends</CardTitle>
          <CardDescription>
            <span className="hidden @[540px]/card:block">
              Payment success, failure, and cancellation trends over time. Use "Full Day" to see today's hourly details (00:00-23:59).
            </span>
            <span className="@[540px]/card:hidden">Payment trends</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
          <div className="h-[250px] w-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-muted-foreground mb-2">No payment data available</div>
              <div className="text-sm text-muted-foreground">
                Payment trends will appear here once data is available
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Payment Trends</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Payment status trends over time. Green = Successful, Red = Failed, Yellow = Cancelled. Use "Full Day" to see today's hourly details (00:00-23:59).
          </span>
          <span className="@[540px]/card:hidden">Payment status trends</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:!px-4 @[767px]/card:flex"
          >
            <ToggleGroupItem value="90d">Last 3 months</ToggleGroupItem>
            <ToggleGroupItem value="30d">Last 30 days</ToggleGroupItem>
            <ToggleGroupItem value="7d">Last 7 days</ToggleGroupItem>
            <ToggleGroupItem value="1d">Full Day</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select a value"
            >
              <SelectValue placeholder="Last 3 months" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                Last 3 months
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                Last 30 days
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                Last 7 days
              </SelectItem>
              <SelectItem value="1d" className="rounded-lg">
                Full Day
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full [&_*]:!border-none [&_*]:!outline-none [&_*]:!ring-0 [&_*]:!shadow-none"
        >
          <AreaChart 
            data={filteredData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="fillSuccessful" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="hsl(120, 60%, 50%)"
                  stopOpacity={0.6}
                />
                <stop
                  offset="95%"
                  stopColor="hsl(120, 60%, 50%)"
                  stopOpacity={0.05}
                />
              </linearGradient>
              <linearGradient id="fillFailed" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="hsl(0, 70%, 50%)"
                  stopOpacity={0.6}
                />
                <stop
                  offset="95%"
                  stopColor="hsl(0, 70%, 50%)"
                  stopOpacity={0.05}
                />
              </linearGradient>
              <linearGradient id="fillCancelled" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="hsl(60, 70%, 50%)"
                  stopOpacity={0.6}
                />
                <stop
                  offset="95%"
                  stopColor="hsl(60, 70%, 50%)"
                  stopOpacity={0.05}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={timeRange === "1d" ? 20 : 32}
              tickFormatter={(value: string) => {
                try {
                  const date = new Date(value)
                  if (timeRange === "1d") {
                    // For hourly view, show hour format
                    return date.toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })
                  } else {
                    // For daily view, show date format
                    return date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  }
                } catch (error) {
                  console.error('Error formatting date:', value, error)
                  return value
                }
              }}
            />
            <ChartTooltip
              cursor={false}
              defaultIndex={isMobile ? -1 : 10}
              content={
                <ChartTooltipContent
                  labelFormatter={(value: string) => {
                    const date = new Date(value)
                    if (timeRange === "1d") {
                      // For hourly view, show full date and time
                      return date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      }) + " " + date.toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })
                    } else {
                      // For daily view, show date format
                      return date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    }
                  }}
                  indicator="dot"
                  className="[&>*]:!border-none [&>*]:!bg-white [&>*]:!shadow-lg [&>*]:!rounded-lg [&>*]:!p-3 [&>*]:!backdrop-blur-sm"
                  formatter={(value, name) => {
                    const colorMap = {
                      successful: { 
                        color: "hsl(120, 60%, 50%)", 
                        label: "Successful Payments",
                        bgColor: "hsl(120, 60%, 50%)"
                      },
                      failed: { 
                        color: "hsl(0, 70%, 50%)", 
                        label: "Failed Payments",
                        bgColor: "hsl(0, 70%, 50%)"
                      },
                      cancelled: { 
                        color: "hsl(60, 70%, 50%)", 
                        label: "Cancelled Payments",
                        bgColor: "hsl(60, 70%, 50%)"
                      }
                    };
                    const config = colorMap[name as keyof typeof colorMap];
                    if (value && value > 0) {
                      return [
                        <div key={name} className="flex items-center gap-3 py-1">
                          <div 
                            className="w-4 h-4 rounded-full border-2 border-white shadow-sm" 
                            style={{ backgroundColor: config.bgColor }}
                          />
                          <span className="font-semibold text-sm" style={{ color: config.color }}>
                            {config.label}: <span className="font-bold">{value}</span>
                          </span>
                        </div>,
                        ""
                      ];
                    }
                    return null;
                  }}
                />
              }
            />
            <Area
              dataKey="successful"
              type="monotone"
              fill="url(#fillSuccessful)"
              stackId="a"
              stroke="hsl(120, 60%, 50%)"
              strokeWidth={1}
              dot={timeRange === "1d" ? false : { r: 2 }}
              activeDot={{ r: 6 }}
            />
            <Area
              dataKey="cancelled"
              type="monotone"
              fill="url(#fillCancelled)"
              stackId="a"
              stroke="hsl(60, 70%, 50%)"
              strokeWidth={1}
              dot={timeRange === "1d" ? false : { r: 2 }}
              activeDot={{ r: 6 }}
            />
            <Area
              dataKey="failed"
              type="monotone"
              fill="url(#fillFailed)"
              stackId="a"
              stroke="hsl(0, 70%, 50%)"
              strokeWidth={1}
              dot={timeRange === "1d" ? false : { r: 2 }}
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ChartContainer>
        
        {/* Color Legend */}
        <div className="flex flex-wrap justify-center gap-4 mt-4 px-2">
          <div className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full border border-gray-200" 
              style={{ backgroundColor: "hsl(120, 60%, 50%)" }}
            />
            <span className="text-xs font-medium text-gray-600">Successful</span>
          </div>
          <div className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full border border-gray-200" 
              style={{ backgroundColor: "hsl(60, 70%, 50%)" }}
            />
            <span className="text-xs font-medium text-gray-600">Cancelled</span>
          </div>
          <div className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full border border-gray-200" 
              style={{ backgroundColor: "hsl(0, 70%, 50%)" }}
            />
            <span className="text-xs font-medium text-gray-600">Failed</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}