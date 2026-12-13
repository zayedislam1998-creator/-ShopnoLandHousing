'use client'

import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import { useState } from 'react'
import { Badge, Button, Card, CardBody, Col, ProgressBar, Row, Spinner } from 'react-bootstrap'

type HealthData = {
  checkedAt: string
  node: {
    version: string
    platform: string
    uptimeSeconds: number
    rssBytes: number
    heapUsedBytes: number
    heapTotalBytes: number
    externalBytes: number
  }
  server: {
    hostname: string
    osUptimeSeconds: number
    cpuCores: number
    cpuModel: string
    load1m: number
    load5m: number
    load15m: number
    totalRamBytes: number
    usedRamBytes: number
    freeRamBytes: number
  }
  storage: {
    diskTotalBytes: number
    diskFreeBytes: number
    diskUsedBytes: number
    uploadsBytes: number
  }
  database: {
    latencyMs: number
    sizeBytes: number
    counts: { properties: number; users: number; inquiries: number; media: number }
  }
}

function fmtBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx >= 2 ? 1 : 0)} ${units[idx]}`
}

function fmtUptime(sec: number): string {
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (d > 0) return `${d}d ${h}h ${m}m`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m ${sec % 60}s`
}

export default function SystemHealthPanel() {
  const [data, setData] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runCheck = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/system-health', { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to check server health')
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Health check failed')
    } finally {
      setLoading(false)
    }
  }

  const ramPct = data?.server.totalRamBytes
    ? Math.round((data.server.usedRamBytes / data.server.totalRamBytes) * 100)
    : 0
  const heapPct = data?.node.heapTotalBytes
    ? Math.round((data.node.heapUsedBytes / data.node.heapTotalBytes) * 100)
    : 0
  const diskPct = data?.storage.diskTotalBytes
    ? Math.round((data.storage.diskUsedBytes / data.storage.diskTotalBytes) * 100)
    : 0

  return (
    <div className="mt-2">
      <Card className="border-0 mb-3" style={{ boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)' }}>
        <CardBody className="d-flex flex-wrap align-items-center justify-content-between gap-3 py-3">
          <div>
            <h5 className="mb-1 fw-bold d-flex align-items-center gap-2">
              <IconifyIcon icon="ri:pulse-line" className="text-primary" width={22} height={22} />
              <span>On-Demand Server &amp; Site Health Monitor</span>
              <Badge bg="success-subtle" text="success" className="fs-11">
                Zero Idle Overhead
              </Badge>
            </h5>
            <p className="text-muted mb-0 fs-13">
              Checks real-time Node.js RAM, VPS Load, Disk Space &amp; PostgreSQL size only when you click{' '}
              <strong>Check Now</strong>.
            </p>
          </div>

          <div className="d-flex align-items-center gap-3">
            {data && (
              <span className="text-muted fs-12">
                Last checked: <strong>{new Date(data.checkedAt).toLocaleTimeString()}</strong>
              </span>
            )}
            <Button
              type="button"
              variant="primary"
              disabled={loading}
              onClick={runCheck}
              className="d-inline-flex align-items-center gap-2 px-4 py-2 rounded-pill shadow-sm"
            >
              {loading ? (
                <>
                  <Spinner size="sm" animation="border" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <IconifyIcon icon="ri:refresh-line" width={17} height={17} />
                  <span>{data ? 'Refresh Check' : 'Check Now'}</span>
                </>
              )}
            </Button>
          </div>
        </CardBody>
      </Card>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {!data && !loading && (
        <Card className="border-0 text-center py-5">
          <CardBody>
            <IconifyIcon icon="ri:server-line" width={42} height={42} className="text-primary mb-2" />
            <h5 className="fw-bold mb-1">Ready to Inspect Server Resources</h5>
            <p className="text-muted fs-13 mb-3">
              Click <strong>Check Now</strong> above to take an instant snapshot of RAM, CPU load, Disk, and Database usage.
            </p>
            <Button variant="outline-primary" className="rounded-pill px-4" onClick={runCheck}>
              Run Instant Check
            </Button>
          </CardBody>
        </Card>
      )}

      {data && (
        <>
          <Row className="g-3 mb-3">
            {/* 1. App Process RAM */}
            <Col md={6} xl={3}>
              <Card className="h-100 mb-0">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted fs-13 fw-semibold">Site RAM (Node.js)</span>
                    <IconifyIcon icon="ri:cpu-line" className="text-primary" width={20} height={20} />
                  </div>
                  <h3 className="fw-bold mb-1">{fmtBytes(data.node.rssBytes)}</h3>
                  <div className="text-muted fs-12 mb-2">
                    Heap: {fmtBytes(data.node.heapUsedBytes)} / {fmtBytes(data.node.heapTotalBytes)}
                  </div>
                  <ProgressBar
                    now={heapPct}
                    variant={heapPct > 85 ? 'danger' : heapPct > 65 ? 'warning' : 'primary'}
                    style={{ height: 7 }}
                  />
                  <div className="text-muted fs-11 mt-2">
                    App Uptime: <strong>{fmtUptime(data.node.uptimeSeconds)}</strong>
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* 2. VPS Server RAM */}
            <Col md={6} xl={3}>
              <Card className="h-100 mb-0">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted fs-13 fw-semibold">VPS Total RAM</span>
                    <IconifyIcon icon="ri:ram-line" className="text-success" width={20} height={20} />
                  </div>
                  <h3 className="fw-bold mb-1">
                    {fmtBytes(data.server.usedRamBytes)}{' '}
                    <span className="fs-13 fw-normal text-muted">/ {fmtBytes(data.server.totalRamBytes)}</span>
                  </h3>
                  <div className="text-muted fs-12 mb-2">
                    {ramPct}% used • Free: {fmtBytes(data.server.freeRamBytes)}
                  </div>
                  <ProgressBar
                    now={ramPct}
                    variant={ramPct > 85 ? 'danger' : ramPct > 70 ? 'warning' : 'success'}
                    style={{ height: 7 }}
                  />
                  <div className="text-muted fs-11 mt-2">
                    OS: {data.server.hostname} ({data.node.platform})
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* 3. CPU & Server Load */}
            <Col md={6} xl={3}>
              <Card className="h-100 mb-0">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted fs-13 fw-semibold">CPU &amp; Server Load</span>
                    <IconifyIcon icon="ri:speed-up-line" className="text-warning" width={20} height={20} />
                  </div>
                  <h3 className="fw-bold mb-1">
                    {data.server.load1m}{' '}
                    <Badge
                      bg={data.server.load1m > data.server.cpuCores ? 'danger-subtle' : 'success-subtle'}
                      text={data.server.load1m > data.server.cpuCores ? 'danger' : 'success'}
                      className="fs-11"
                    >
                      {data.server.load1m > data.server.cpuCores ? 'High Load' : 'Healthy'}
                    </Badge>
                  </h3>
                  <div className="text-muted fs-12 mb-2">
                    Load Avg: {data.server.load1m} / {data.server.load5m} / {data.server.load15m}
                  </div>
                  <div className="text-muted fs-12">
                    CPU Cores: <strong>{data.server.cpuCores}</strong>
                  </div>
                  <div className="text-muted fs-11 mt-1 text-truncate" title={data.server.cpuModel}>
                    {data.server.cpuModel}
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* 4. Disk & Database Storage */}
            <Col md={6} xl={3}>
              <Card className="h-100 mb-0">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted fs-13 fw-semibold">Disk &amp; Database</span>
                    <IconifyIcon icon="ri:hard-drive-2-line" className="text-info" width={20} height={20} />
                  </div>
                  <h3 className="fw-bold mb-1">
                    {fmtBytes(data.storage.diskUsedBytes)}{' '}
                    <span className="fs-13 fw-normal text-muted">/ {fmtBytes(data.storage.diskTotalBytes)}</span>
                  </h3>
                  <div className="text-muted fs-12 mb-2">
                    {diskPct}% disk • Uploads: <strong>{fmtBytes(data.storage.uploadsBytes)}</strong>
                  </div>
                  <ProgressBar
                    now={diskPct}
                    variant={diskPct > 85 ? 'danger' : diskPct > 70 ? 'warning' : 'info'}
                    style={{ height: 7 }}
                  />
                  <div className="text-muted fs-11 mt-2">
                    PostgreSQL: <strong>{fmtBytes(data.database.sizeBytes)}</strong> (
                    {data.database.latencyMs >= 0 ? `${data.database.latencyMs} ms` : 'offline'})
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>

          {/* Database Record Counts */}
          <Card className="mb-0">
            <CardBody className="py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="fw-semibold fs-13 text-dark">Live Database Records:</div>
              <div className="d-flex flex-wrap gap-3 fs-13">
                <span>
                  Properties: <strong>{data.database.counts.properties}</strong>
                </span>
                <span>
                  Users: <strong>{data.database.counts.users}</strong>
                </span>
                <span>
                  Inquiries: <strong>{data.database.counts.inquiries}</strong>
                </span>
                <span>
                  Media Files: <strong>{data.database.counts.media}</strong>
                </span>
              </div>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  )
}
