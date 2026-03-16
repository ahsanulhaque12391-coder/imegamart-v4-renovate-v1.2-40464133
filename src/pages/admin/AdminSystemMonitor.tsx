import { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Server, Database, HardDrive, Activity, RefreshCw, Cpu,
  MemoryStick, Image, ShoppingCart, Clock
} from 'lucide-react';

interface HealthData {
  status: string;
  timestamp: string;
  database?: { status: string; ping_ms: number; tables?: Record<string, number | string> };
  cache?: { driver: string; stats?: any; ping_ms?: number };
  php?: { version: string; memory_limit: string; max_upload: string; max_post: string; opcache: string; gd: string; webp_support: string };
  storage?: { product_images: number };
  server?: { software: string; is_litespeed: boolean };
}

export default function AdminSystemMonitor() {
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchHealth = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/health.php');
      const json = await res.json();
      setData(json);
      setError('');
      setLastRefresh(new Date());
    } catch {
      setError('Failed to fetch system status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHealth(); }, [fetchHealth]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchHealth]);

  const StatusBadge = ({ status }: { status: string }) => (
    <Badge variant={status === 'ok' || status === 'connected' ? 'default' : 'destructive'}
      className={status === 'ok' || status === 'connected' ? 'bg-green-600 hover:bg-green-700' : ''}>
      {status}
    </Badge>
  );

  return (
    <>
      <Helmet><title>System Monitor | Admin</title></Helmet>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="!text-xl font-heading font-bold flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" /> System Monitor
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Last updated: {lastRefresh.toLocaleTimeString()} • Auto-refresh: {autoRefresh ? 'ON (30s)' : 'OFF'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setAutoRefresh(!autoRefresh)}>
              {autoRefresh ? 'Pause' : 'Resume'}
            </Button>
            <Button size="sm" onClick={fetchHealth} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {error && <p className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">{error}</p>}

        {data && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {/* System Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Server className="w-4 h-4 text-primary" /> System Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Overall</span>
                  <StatusBadge status={data.status} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Server</span>
                  <span className="text-xs font-medium">{data.server?.software || 'Unknown'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">LiteSpeed</span>
                  <Badge variant={data.server?.is_litespeed ? 'default' : 'secondary'} className={data.server?.is_litespeed ? 'bg-green-600' : ''}>
                    {data.server?.is_litespeed ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Timestamp</span>
                  <span className="text-xs">{new Date(data.timestamp).toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            {/* PHP Info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-primary" /> PHP Environment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.php && Object.entries(data.php).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">{key.replace(/_/g, ' ')}</span>
                    <span className="text-xs font-medium">{String(val)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Database */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Database className="w-4 h-4 text-primary" /> Database
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <StatusBadge status={data.database?.status || 'unknown'} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Ping</span>
                  <span className="text-xs font-mono font-medium">{data.database?.ping_ms ?? '—'} ms</span>
                </div>
                {data.database?.tables && (
                  <div className="border-t pt-2 mt-2 space-y-1.5">
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Table Rows</p>
                    {Object.entries(data.database.tables).map(([table, count]) => (
                      <div key={table} className="flex justify-between items-center">
                        <span className="text-xs text-muted-foreground">{table}</span>
                        <span className="text-xs font-mono">{String(count)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cache */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MemoryStick className="w-4 h-4 text-primary" /> Cache
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Driver</span>
                  <Badge variant="outline" className="font-mono text-xs">{data.cache?.driver || 'none'}</Badge>
                </div>
                {data.cache?.ping_ms !== undefined && (
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">R/W Speed</span>
                    <span className="text-xs font-mono">{data.cache.ping_ms} ms</span>
                  </div>
                )}
                {data.cache?.stats && typeof data.cache.stats === 'object' && 
                  Object.entries(data.cache.stats).map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">{k}</span>
                      <span className="text-xs font-mono">{String(v)}</span>
                    </div>
                  ))
                }
              </CardContent>
            </Card>

            {/* Storage */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Image className="w-4 h-4 text-primary" /> Storage
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Product Images</span>
                  <span className="text-xs font-mono font-medium">{data.storage?.product_images ?? 0}</span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats from DB */}
            {data.database?.tables && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-primary" /> Quick Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Total Products</span>
                    <span className="text-xs font-bold">{data.database.tables.products ?? 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Total Orders</span>
                    <span className="text-xs font-bold">{data.database.tables.orders ?? 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Total Customers</span>
                    <span className="text-xs font-bold">{data.database.tables.customers ?? 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Active Coupons</span>
                    <span className="text-xs font-bold">{data.database.tables.coupons ?? 0}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
