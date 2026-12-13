'use client'

import dynamic from 'next/dynamic'
const ArticleEditor=dynamic(()=>import('./ArticleEditor'),{ssr:false})

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

export default function PostFormClient() {
  const router = useRouter()
  const editId = useSearchParams().get('edit')

  const [loading, setLoading] = useState(Boolean(editId))
  const [saving, setSaving] = useState(false)
  const [showPicker, setShowPicker] = useState(false)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Real Estate Guide')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [isPublished, setIsPublished] = useState(true)

  useEffect(() => {
    if (!editId) return
    ;(async () => {
      try {
        const res = await fetch(`/api/admin/posts/${editId}`)
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Not found')
        const p = data.item
        setTitle(p.title ?? '')
        setCategory(p.category ?? '')
        setExcerpt(p.excerpt ?? '')
        setContent(p.content ?? '')
        setTagsText(Array.isArray(p.tags) ? p.tags.join(', ') : '')
        setCoverImageUrl(p.coverImageUrl ?? '')
        setIsPublished(p.isPublished !== false)
      } catch {
        toast.error('Failed to load post')
      } finally {
        setLoading(false)
      }
    })()
  }, [editId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      const res = await fetch(editId ? `/api/admin/posts/${editId}` : '/api/admin/posts', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          excerpt,
          content,
          tags,
          coverImageUrl,
          isPublished,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      toast.success(editId ? 'Post updated!' : 'Post created!')
      router.push('/admin/post')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    )
  }

  return (
    <>
      <Form onSubmit={handleSubmit}>
        <Row className="g-3">
          <Col lg={8}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="card-title mb-0">{editId ? 'Edit Post' : 'Create Blog / News Post'}</h5>
                <Link href="/admin/post" className="btn btn-sm btn-light">
                  Back to Posts
                </Link>
              </CardHeader>
              <CardBody>
                <Form.Group className="mb-3">
                  <Form.Label>Post Title *</Form.Label>
                  <Form.Control required value={title} onChange={(e) => setTitle(e.target.value)} />
                </Form.Group>
                <Row className="g-3 mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Category</Form.Label>
                      <Form.Control value={category} onChange={(e) => setCategory(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Tags (comma separated)</Form.Label>
                      <Form.Control value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="Dhaka, Land, Investment" />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-3">
                  <Form.Label>Short Summary / Excerpt</Form.Label>
                  <Form.Control as="textarea" rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
                </Form.Group>
                <Form.Group>
                  <Form.Label>Article Content *</Form.Label>
                  <ArticleEditor value={content} onChange={setContent}/>
                </Form.Group>
              </CardBody>
            </Card>
          </Col>

          <Col lg={4}>
            <Card className="mb-3">
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="card-title mb-0">Cover Image</h5>
                <Button size="sm" variant="primary" onClick={() => setShowPicker(true)}>
                  <IconifyIcon icon="ri:folder-image-line" className="me-1" />
                  Choose
                </Button>
              </CardHeader>
              <CardBody className="text-center">
                {coverImageUrl ? (
                  <img
                    src={coverImageUrl}
                    alt="Cover"
                    className="rounded mb-2 border"
                    style={{ width: '100%', maxHeight: 200, objectFit: 'cover' }}
                  />
                ) : (
                  <div className="py-5 bg-light rounded text-muted">No cover selected</div>
                )}
                <Form.Check
                  type="switch"
                  id="post-published"
                  className="text-start mt-2"
                  label="Published"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
              </CardBody>
            </Card>

            <Button type="submit" variant="primary" size="lg" className="w-100" disabled={saving}>
              {saving ? 'Saving...' : editId ? 'Update Post' : 'Publish Post'}
            </Button>
          </Col>
        </Row>
      </Form>

      <MediaPickerModal
        show={showPicker}
        onHide={() => setShowPicker(false)}
        initialFolder="blog"
        onSelect={(items) => {
          if (items[0]) setCoverImageUrl(items[0].url)
        }}
      />
    </>
  )
}
