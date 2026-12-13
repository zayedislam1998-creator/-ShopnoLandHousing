'use client'

import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Badge, Button, Col, Form, InputGroup, Modal, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import type { MediaItem } from './MediaPickerModal'
import { formatAspectRatio } from '@/lib/media-types'

export { formatAspectRatio }

type AspectPreset = 'free' | '1:1' | '16:9' | '4:3' | '3:2'

const ASPECT_RATIOS: { key: AspectPreset; label: string; ratio: number | null }[] = [
  { key: 'free', label: 'Free', ratio: null },
  { key: '1:1', label: '1:1 (Logo)', ratio: 1 },
  { key: '16:9', label: '16:9 (Banner)', ratio: 16 / 9 },
  { key: '4:3', label: '4:3 (Card)', ratio: 4 / 3 },
  { key: '3:2', label: '3:2', ratio: 3 / 2 },
]

export default function PhotoEditorModal({
  show,
  imageUrl,
  initialTitle,
  folder = 'uploads',
  defaultAspect = 'free',
  onHide,
  onSaved,
}: {
  show: boolean
  imageUrl: string
  initialTitle?: string
  folder?: string
  defaultAspect?: AspectPreset
  onHide: () => void
  onSaved: (item: MediaItem) => void
}) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)

  const [imgLoaded, setImgLoaded] = useState(false)
  const [origW, setOrigW] = useState(0)
  const [origH, setOrigH] = useState(0)

  // Normalized crop rectangle (0..100%)
  const [cropX, setCropX] = useState(0)
  const [cropY, setCropY] = useState(0)
  const [cropW, setCropW] = useState(100)
  const [cropH, setCropH] = useState(100)
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>(defaultAspect)

  // Output resolution
  const [outW, setOutW] = useState(0)
  const [outH, setOutH] = useState(0)
  const [lockRatio, setLockRatio] = useState(true)

  // Transforms & filters
  const [rotateDeg, setRotateDeg] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [saturate, setSaturate] = useState(100)

  // Export options
  const [format, setFormat] = useState<'image/png' | 'image/webp' | 'image/jpeg'>('image/png')
  const [quality, setQuality] = useState(92)
  const [saving, setSaving] = useState(false)

  const applyAspectCrop = useCallback(
    (preset: AspectPreset, baseW: number, baseH: number) => {
      setAspectPreset(preset)
      if (preset === 'free' || !baseW || !baseH) {
        if (preset === 'free') return
      }
      const found = ASPECT_RATIOS.find((a) => a.key === preset)
      if (!found?.ratio) return

      const targetRatio = found.ratio
      const imgRatio = baseW / baseH

      let wPct = 100
      let hPct = 100
      if (imgRatio > targetRatio) {
        // Image is wider than target ratio
        wPct = Math.round((targetRatio / imgRatio) * 100)
      } else {
        hPct = Math.round((imgRatio / targetRatio) * 100)
      }
      const xPct = Math.round((100 - wPct) / 2)
      const yPct = Math.round((100 - hPct) / 2)

      setCropX(xPct)
      setCropY(yPct)
      setCropW(wPct)
      setCropH(hPct)

      const cw = Math.max(1, Math.round((wPct / 100) * baseW))
      const ch = Math.max(1, Math.round((hPct / 100) * baseH))
      setOutW(cw)
      setOutH(ch)
    },
    [],
  )

  useEffect(() => {
    if (!show || !imageUrl) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset loading before decoding the new image.
    setImgLoaded(false)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imgRef.current = img
      const w = img.naturalWidth
      const h = img.naturalHeight
      setOrigW(w)
      setOrigH(h)
      setRotateDeg(0)
      setFlipH(false)
      setFlipV(false)
      setBrightness(100)
      setContrast(100)
      setSaturate(100)
      setCropX(0)
      setCropY(0)
      setCropW(100)
      setCropH(100)
      setOutW(w)
      setOutH(h)
      if (defaultAspect !== 'free') {
        applyAspectCrop(defaultAspect, w, h)
      }
      setImgLoaded(true)
    }
    img.onerror = () => {
      toast.error('Could not load image into editor')
    }
    img.src = imageUrl
  }, [show, imageUrl, defaultAspect, applyAspectCrop])

  // Draw preview canvas with transforms + crop overlay
  useEffect(() => {
    const canvas = previewCanvasRef.current
    const img = imgRef.current
    if (!canvas || !img || !imgLoaded) return

    const rotated = rotateDeg % 180 !== 0
    const effW = rotated ? origH : origW
    const effH = rotated ? origW : origH

    const maxPreviewW = 540
    const maxPreviewH = 380
    const scale = Math.min(maxPreviewW / effW, maxPreviewH / effH, 1)

    const cw = Math.max(1, Math.round(effW * scale))
    const ch = Math.max(1, Math.round(effH * scale))
    canvas.width = cw
    canvas.height = ch

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, cw, ch)
    ctx.save()
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`
    ctx.translate(cw / 2, ch / 2)
    ctx.rotate((rotateDeg * Math.PI) / 180)
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1)

    const drawW = rotated ? ch : cw
    const drawH = rotated ? cw : ch
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
    ctx.restore()

    // Draw dark overlay outside crop rect
    const rx = (cropX / 100) * cw
    const ry = (cropY / 100) * ch
    const rw = (cropW / 100) * cw
    const rh = (cropH / 100) * ch

    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
    ctx.fillRect(0, 0, cw, ry)
    ctx.fillRect(0, ry + rh, cw, ch - (ry + rh))
    ctx.fillRect(0, ry, rx, rh)
    ctx.fillRect(rx + rw, ry, cw - (rx + rw), rh)

    // Crop border
    ctx.strokeStyle = '#ff6b1e'
    ctx.lineWidth = 2
    ctx.strokeRect(rx, ry, rw, rh)
  }, [imgLoaded, origW, origH, rotateDeg, flipH, flipV, brightness, contrast, saturate, cropX, cropY, cropW, cropH])

  const effectiveOrigW = rotateDeg % 180 !== 0 ? origH : origW
  const effectiveOrigH = rotateDeg % 180 !== 0 ? origW : origH

  const handleCropChange = (nx: number, ny: number, nw: number, nh: number) => {
    const clampedW = Math.max(5, Math.min(100, nw))
    const clampedH = Math.max(5, Math.min(100, nh))
    const clampedX = Math.max(0, Math.min(100 - clampedW, nx))
    const clampedY = Math.max(0, Math.min(100 - clampedH, ny))
    setCropX(clampedX)
    setCropY(clampedY)
    setCropW(clampedW)
    setCropH(clampedH)

    if (effectiveOrigW && effectiveOrigH) {
      setOutW(Math.max(1, Math.round((clampedW / 100) * effectiveOrigW)))
      setOutH(Math.max(1, Math.round((clampedH / 100) * effectiveOrigH)))
    }
  }

  const handleOutWChange = (val: number) => {
    const w = Math.max(1, Math.min(4096, val || 1))
    setOutW(w)
    if (lockRatio && outW > 0) {
      setOutH(Math.max(1, Math.round((w / outW) * outH)))
    }
  }

  const handleOutHChange = (val: number) => {
    const h = Math.max(1, Math.min(4096, val || 1))
    setOutH(h)
    if (lockRatio && outH > 0) {
      setOutW(Math.max(1, Math.round((h / outH) * outW)))
    }
  }

  const applyResolutionPreset = (w: number, h: number) => {
    setOutW(w)
    setOutH(h)
  }

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: cropX,
      origY: cropY,
    }
  }

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || !previewCanvasRef.current) return
    const rect = previewCanvasRef.current.getBoundingClientRect()
    const dxPct = ((e.clientX - draggingRef.current.startX) / rect.width) * 100
    const dyPct = ((e.clientY - draggingRef.current.startY) / rect.height) * 100
    handleCropChange(
      Math.round(draggingRef.current.origX + dxPct),
      Math.round(draggingRef.current.origY + dyPct),
      cropW,
      cropH,
    )
  }

  const handleCanvasMouseUp = () => {
    draggingRef.current = null
  }

  const handleSave = async () => {
    const img = imgRef.current
    if (!img || !imgLoaded) return

    setSaving(true)
    try {
      // Step 1: Render full transformed image to offscreen canvas
      const rotated = rotateDeg % 180 !== 0
      const effW = rotated ? origH : origW
      const effH = rotated ? origW : origH

      const fullCanvas = document.createElement('canvas')
      fullCanvas.width = effW
      fullCanvas.height = effH
      const fullCtx = fullCanvas.getContext('2d')
      if (!fullCtx) throw new Error('Canvas not supported')

      fullCtx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`
      fullCtx.translate(effW / 2, effH / 2)
      fullCtx.rotate((rotateDeg * Math.PI) / 180)
      fullCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1)
      fullCtx.drawImage(img, -origW / 2, -origH / 2, origW, origH)

      // Step 2: Crop & resize into output canvas
      const sx = Math.round((cropX / 100) * effW)
      const sy = Math.round((cropY / 100) * effH)
      const sw = Math.max(1, Math.round((cropW / 100) * effW))
      const sh = Math.max(1, Math.round((cropH / 100) * effH))

      const outCanvas = document.createElement('canvas')
      outCanvas.width = Math.max(1, outW)
      outCanvas.height = Math.max(1, outH)
      const outCtx = outCanvas.getContext('2d')
      if (!outCtx) throw new Error('Canvas not supported')

      outCtx.imageSmoothingEnabled = true
      outCtx.imageSmoothingQuality = 'high'
      outCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, outCanvas.width, outCanvas.height)

      const blob = await new Promise<Blob | null>((resolve) =>
        outCanvas.toBlob(resolve, format, quality / 100),
      )
      if (!blob) throw new Error('Failed to export edited image')

      const ext = format === 'image/webp' ? 'webp' : format === 'image/jpeg' ? 'jpg' : 'png'
      const safeName = (initialTitle || 'edited-image')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-|-$/g, '')
      const file = new File([blob], `${safeName || 'edited'}-${outCanvas.width}x${outCanvas.height}.${ext}`, {
        type: format,
      })

      const formData = new FormData()
      formData.set('folder', folder || 'uploads')
      formData.append('files', file)

      const res = await fetch('/api/admin/media', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save edited image')

      const savedItem = data.items?.[0] as MediaItem | undefined
      if (!savedItem) throw new Error('No saved media returned')

      toast.success(`Saved ${outCanvas.width}×${outCanvas.height}px image to File Manager`)
      onSaved(savedItem)
      onHide()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save image')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 fs-16">
          <IconifyIcon icon="ri:image-edit-line" className="text-primary" />
          <span>Photo Studio &amp; Crop Editor</span>
          {imgLoaded && (
            <Badge bg="light" text="dark" className="border fs-11 ms-2">
              Original: {origW}×{origH}px ({formatAspectRatio(origW, origH)})
            </Badge>
          )}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Row className="g-3">
          {/* Left: Interactive Canvas Preview */}
          <Col lg={7}>
            <div
              className="border rounded bg-dark bg-opacity-10 d-flex flex-column align-items-center justify-content-center p-3"
              style={{ minHeight: 410 }}
            >
              {!imgLoaded ? (
                <Spinner animation="border" variant="primary" />
              ) : (
                <>
                  <canvas
                    ref={previewCanvasRef}
                    onMouseDown={handleCanvasMouseDown}
                    onMouseMove={handleCanvasMouseMove}
                    onMouseUp={handleCanvasMouseUp}
                    onMouseLeave={handleCanvasMouseUp}
                    style={{
                      maxWidth: '100%',
                      borderRadius: 8,
                      cursor: 'move',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                    }}
                    title="Drag to move crop area"
                  />
                  <div className="d-flex flex-wrap align-items-center justify-content-center gap-2 mt-2 fs-12 text-muted">
                    <span>Drag on preview to move crop box</span>
                    <span>•</span>
                    <strong className="text-primary">
                      Output: {outW}×{outH}px ({formatAspectRatio(outW, outH)})
                    </strong>
                  </div>
                </>
              )}
            </div>

            {/* Quick Transform Toolbar */}
            <div className="d-flex flex-wrap gap-2 mt-2">
              <Button size="sm" variant="outline-secondary" onClick={() => setRotateDeg((d) => (d - 90 + 360) % 360)}>
                <IconifyIcon icon="ri:anticlockwise-line" className="me-1" />
                Rotate -90°
              </Button>
              <Button size="sm" variant="outline-secondary" onClick={() => setRotateDeg((d) => (d + 90) % 360)}>
                <IconifyIcon icon="ri:clockwise-line" className="me-1" />
                Rotate +90°
              </Button>
              <Button size="sm" variant={flipH ? 'primary' : 'outline-secondary'} onClick={() => setFlipH((f) => !f)}>
                <IconifyIcon icon="ri:flip-horizontal-line" className="me-1" />
                Flip H
              </Button>
              <Button size="sm" variant={flipV ? 'primary' : 'outline-secondary'} onClick={() => setFlipV((f) => !f)}>
                <IconifyIcon icon="ri:flip-vertical-line" className="me-1" />
                Flip V
              </Button>
            </div>
          </Col>

          {/* Right: Crop, Resolution & Filter Controls */}
          <Col lg={5}>
            <div className="border rounded p-3 bg-light-subtle h-100 d-flex flex-column gap-3">
              {/* Aspect Ratio Presets */}
              <div>
                <div className="fw-semibold fs-13 mb-2">1. Crop Aspect Ratio</div>
                <div className="d-flex flex-wrap gap-1">
                  {ASPECT_RATIOS.map((a) => (
                    <Button
                      key={a.key}
                      size="sm"
                      variant={aspectPreset === a.key ? 'primary' : 'outline-secondary'}
                      onClick={() => applyAspectCrop(a.key, effectiveOrigW, effectiveOrigH)}
                    >
                      {a.label}
                    </Button>
                  ))}
                </div>
                <Row className="g-2 mt-2">
                  <Col xs={6}>
                    <Form.Label className="fs-11 mb-0">Crop Width ({cropW}%)</Form.Label>
                    <Form.Range
                      min={10}
                      max={100}
                      value={cropW}
                      onChange={(e) => {
                        setAspectPreset('free')
                        handleCropChange(cropX, cropY, Number(e.target.value), cropH)
                      }}
                    />
                  </Col>
                  <Col xs={6}>
                    <Form.Label className="fs-11 mb-0">Crop Height ({cropH}%)</Form.Label>
                    <Form.Range
                      min={10}
                      max={100}
                      value={cropH}
                      onChange={(e) => {
                        setAspectPreset('free')
                        handleCropChange(cropX, cropY, cropW, Number(e.target.value))
                      }}
                    />
                  </Col>
                </Row>
              </div>

              {/* Resolution / Resize */}
              <div className="border-top pt-2">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fw-semibold fs-13">2. Output Resolution (px)</span>
                  <Form.Check
                    type="checkbox"
                    id="lock-ratio"
                    label="Lock Ratio"
                    className="fs-12 mb-0"
                    checked={lockRatio}
                    onChange={(e) => setLockRatio(e.target.checked)}
                  />
                </div>
                <Row className="g-2">
                  <Col xs={6}>
                    <InputGroup size="sm">
                      <InputGroup.Text>W</InputGroup.Text>
                      <Form.Control
                        type="number"
                        min={16}
                        max={4096}
                        value={outW}
                        onChange={(e) => handleOutWChange(Number(e.target.value))}
                      />
                    </InputGroup>
                  </Col>
                  <Col xs={6}>
                    <InputGroup size="sm">
                      <InputGroup.Text>H</InputGroup.Text>
                      <Form.Control
                        type="number"
                        min={16}
                        max={4096}
                        value={outH}
                        onChange={(e) => handleOutHChange(Number(e.target.value))}
                      />
                    </InputGroup>
                  </Col>
                </Row>
                <div className="d-flex flex-wrap gap-1 mt-2">
                  <Button size="sm" variant="light" className="border fs-11 py-0" onClick={() => applyResolutionPreset(200, 200)}>
                    200×200 (Logo)
                  </Button>
                  <Button size="sm" variant="light" className="border fs-11 py-0" onClick={() => applyResolutionPreset(400, 400)}>
                    400×400
                  </Button>
                  <Button size="sm" variant="light" className="border fs-11 py-0" onClick={() => applyResolutionPreset(800, 600)}>
                    800×600
                  </Button>
                  <Button size="sm" variant="light" className="border fs-11 py-0" onClick={() => applyResolutionPreset(1200, 630)}>
                    1200×630
                  </Button>
                  <Button size="sm" variant="light" className="border fs-11 py-0" onClick={() => applyResolutionPreset(64, 64)}>
                    64×64 (Favicon)
                  </Button>
                </div>
              </div>

              {/* Color & Light Adjustments */}
              <div className="border-top pt-2">
                <div className="fw-semibold fs-13 mb-1">3. Adjustments &amp; Format</div>
                <Row className="g-2">
                  <Col xs={4}>
                    <Form.Label className="fs-11 mb-0">Bright ({brightness}%)</Form.Label>
                    <Form.Range min={50} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} />
                  </Col>
                  <Col xs={4}>
                    <Form.Label className="fs-11 mb-0">Contrast ({contrast}%)</Form.Label>
                    <Form.Range min={50} max={150} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} />
                  </Col>
                  <Col xs={4}>
                    <Form.Label className="fs-11 mb-0">Saturate ({saturate}%)</Form.Label>
                    <Form.Range min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} />
                  </Col>
                </Row>

                <Row className="g-2 mt-1 align-items-center">
                  <Col xs={6}>
                    <Form.Select
                      size="sm"
                      value={format}
                      onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/webp' | 'image/jpeg')}
                    >
                      <option value="image/png">PNG (Transparent)</option>
                      <option value="image/webp">WebP (Smallest)</option>
                      <option value="image/jpeg">JPEG</option>
                    </Form.Select>
                  </Col>
                  <Col xs={6}>
                    <Form.Label className="fs-11 mb-0">Quality ({quality}%)</Form.Label>
                    <Form.Range min={20} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
                  </Col>
                </Row>
              </div>
            </div>
          </Col>
        </Row>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave} disabled={saving || !imgLoaded}>
          {saving ? <Spinner size="sm" animation="border" className="me-1" /> : <IconifyIcon icon="ri:save-line" className="me-1" />}
          {saving ? 'Saving...' : 'Save Edited Image'}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
