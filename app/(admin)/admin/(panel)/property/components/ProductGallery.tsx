'use client'

import { useState } from 'react'
import { Button, Modal } from 'react-bootstrap'
import { ArrowLeft, ArrowRight, ImagePlus } from 'lucide-react'
import PhotoEditorModal from '@admin/components/media/PhotoEditorModal'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'

type Photo = { id: string; url: string }

export default function ProductGallery({ photos, onChange }: { photos: Photo[]; onChange: (next: Photo[]) => void }) {
  const [picker, setPicker] = useState<number | 'add' | null>(null)
  const [crop, setCrop] = useState<Photo | null>(null)
  const [preview, setPreview] = useState<Photo | null>(null)

  function move(from: number, to: number) {
    const next = [...photos]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }

  return <>
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <strong>Photos ({photos.length})</strong>
      <Button type="button" size="sm" onClick={() => setPicker('add')}><ImagePlus size={16} /> Add / upload photos</Button>
    </div>
    <p className="text-muted small">The first photo is the cover. Removing a photo here keeps it in File Manager.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%, 178px),1fr))', gap: 12 }}>
      {photos.map((photo, i) => (
        <div key={photo.id} className="border rounded-3 p-2 bg-body">
          <button type="button" aria-label={'Preview photo ' + (i+1)} className="border-0 bg-light w-100 p-0" onClick={() => setPreview(photo)}>
            <img src={photo.url} alt={'Photo ' + (i+1)} style={{ width: '100%', height: 142, objectFit: 'contain' }} />
          </button>
          <div className="d-flex flex-wrap gap-1 mt-2">
            <Button type="button" size="sm" variant={i ? 'light' : 'success'} disabled={!i} onClick={() => move(i,0)} className="flex-grow-1">{i ? 'Set cover' : 'Cover'}</Button>
            <Button type="button" size="sm" variant="light" aria-label="Move earlier" disabled={!i} onClick={() => move(i,i-1)}><ArrowLeft size={14} /></Button>
            <Button type="button" size="sm" variant="light" aria-label="Move later" disabled={i === photos.length-1} onClick={() => move(i,i+1)}><ArrowRight size={14} /></Button>
          </div>
          <Button type="button" size="sm" variant="light" className="w-100 mt-1" onClick={() => setCrop(photo)}>Crop / resize</Button>
          <div className="d-flex gap-1 mt-1 flex-wrap">
            <Button type="button" size="sm" variant="outline-primary" className="flex-fill" onClick={() => setPicker(i)}>Replace</Button>
            <Button type="button" size="sm" variant="outline-danger" className="flex-fill" onClick={() => onChange(photos.filter(p => p.id !== photo.id))}>Remove</Button>
          </div>
        </div>
      ))}
    </div>
    <MediaPickerModal show={picker !== null} initialFolder="properties" multiple={picker === 'add'}
      selectedUrls={photos.map(p => p.url)} onHide={() => setPicker(null)}
      onSelect={items => {
        const additions = items.filter(item => !photos.some(p => p.id === item.id)).map(({id,url,revision}) => ({
          id, url: revision ? url + '?v=' + revision : url,
        }))
        if (!additions.length) return
        if (typeof picker === 'number') onChange(photos.map((p,i) => i === picker ? additions[0] : p))
        else onChange([...photos, ...additions])
      }} />
    {crop && <PhotoEditorModal show imageUrl={crop.url} folder="properties" defaultAspect="1:1"
      initialTitle="Product photo" onHide={() => setCrop(null)}
      onSaved={saved => onChange(photos.map(p => p.id === crop.id ? { id: saved.id, url: saved.url } : p))} />}
    <Modal centered size="lg" show={!!preview} onHide={() => setPreview(null)}>
      <Modal.Header closeButton>Photo preview</Modal.Header>
      <Modal.Body>{preview && <img src={preview.url} alt="Product preview" style={{ width: '100%', maxHeight: '72dvh', objectFit: 'contain' }} />}</Modal.Body>
    </Modal>
  </>
}
