import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, FileText, AlertTriangle, Info, AlertCircle, Search } from 'lucide-react';

interface LogEntry {
  timestamp: string;
  level: string;
  ip: string;
  method: string;
  uri: string;
  message: string;
}

function parseLogLine(line: string): LogEntry | null {
  // Format: [2024-01-01 12:00:00] [INFO] [127.0.0.1] [GET /api/health.php] Message
  const match = line.match(/\[(.+?)\]\s*\[(.+?)\]\s*\[(.+?)\]\s*\[(.+?)\s+(.+?)\]\s*(.*)/);
  if (!match) return null;
  return {
    timestamp: match[1],
    level: match[2],
    ip: match[3],
    method: match[4],
    uri: match[5],
    message: match[6],
  };
}

export default function AdminSystemLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/logs.php', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('Backend not available');
      const data = await res.json();
      if (data.success && data.logs) {
        const parsed = data.logs
          .split('\n')
          .filter((l: string) => l.trim())
          .map(parseLogLine)
          .filter(Boolean)
          .reverse() as LogEntry[];
        setLogs(parsed);
      } else {
        setError(data.error || 'Failed to load logs');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch logs');
    }
    setLoading(false);
  };

  useEffect(() => { fetchLogs(); }, []);

  const filteredLogs = logs.filter(log => {
    if (filter !== 'all' && log.level !== filter) return false;
    if (search && !log.message.toLowerCase().includes(search.toLowerCase()) && !log.uri.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const levelIcon = (level: string) => {
    switch (level) {
      case 'ERROR':
      case 'CRITICAL': return <AlertCircle className="w-3.5 h-3.5 text-destructive" />;
      case 'WARNING': return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
      default: return <Info className="w-3.5 h-3.5 text-blue-500" />;
    }
  };

  const levelColor = (level: string) => {
    switch (level) {
      case 'ERROR':
      case 'CRITICAL': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'WARNING': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      default: return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
    }
  };

  return (
    <>
      <Helmet><title>System Logs | Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-lg font-heading font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-primary" /> System Logs</h1>
            <p className="text-xs text-muted-foreground">{filteredLogs.length} entries shown</p>
          </div>
          <Button size="sm" onClick={fetchLogs} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <label htmlFor="log-search" className="sr-only">Search logs</label>
            <input id="log-search" value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="Search logs..." />
          </div>
          <div className="flex gap-1.5">
            {['all', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'].map(level => (
              <Button key={level} size="sm" variant={filter === level ? 'default' : 'outline'}
                onClick={() => setFilter(level)} className="text-xs capitalize">
                {level.toLowerCase()}
              </Button>
            ))}
          </div>
        </div>

        {error && (
          <Card className="border-destructive/50">
            <CardContent className="p-4 text-sm text-destructive">⚠️ {error}</CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-0">
            {filteredLogs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                {loading ? 'Loading...' : 'No log entries found'}
              </div>
            ) : (
              <div className="divide-y max-h-[70vh] overflow-y-auto">
                {filteredLogs.slice(0, 200).map((log, i) => (
                  <div key={i} className="px-4 py-2.5 hover:bg-secondary/30 transition-colors">
                    <div className="flex items-start gap-2">
                      {levelIcon(log.level)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className={`text-[10px] py-0 ${levelColor(log.level)}`}>{log.level}</Badge>
                          <span className="text-[10px] text-muted-foreground font-mono">{log.timestamp}</span>
                          <span className="text-[10px] text-muted-foreground">{log.ip}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">{log.method} {log.uri}</span>
                        </div>
                        <p className="text-xs mt-0.5 break-all">{log.message}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}