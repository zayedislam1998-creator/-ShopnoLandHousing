import ArticleBody from '@/components/elements/ArticleBody'
import PageTitle from '@admin/components/PageTitle'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge, Card, CardBody, CardHeader } from 'react-bootstrap'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Post Details' }

export default async function AdminPostDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const { id } = await searchParams
  const post = id
    ? await prisma.blogPost.findUnique({ where: { id } })
    : await prisma.blogPost.findFirst({ orderBy: { createdAt: 'desc' } })

  if (!post) {
    return (
      <>
        <PageTitle subName="Blog & News" title="Post Details" />
        <Card>
          <CardBody className="text-center py-5">
            <p className="text-muted mb-3">No blog posts found.</p>
            <Link href="/admin/post" className="btn btn-primary btn-sm">
              Back to Posts
            </Link>
          </CardBody>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageTitle subName="Blog & News" title={post.title} />
      <Card>
        <CardHeader className="d-flex justify-content-between align-items-center">
          <div>
            <Badge bg={post.isPublished ? 'success' : 'secondary'} className="me-2">
              {post.isPublished ? 'Published' : 'Draft'}
            </Badge>
            <span className="text-muted small">{post.category || 'Uncategorized'}</span>
          </div>
          <div className="d-flex gap-2">
            <Link href={`/admin/post/create?edit=${post.id}`} className="btn btn-sm btn-primary">
              Edit Post
            </Link>
            <Link href={`/blog/${post.slug}`} target="_blank" className="btn btn-sm btn-outline-secondary">
              View Public Article
            </Link>
          </div>
        </CardHeader>
        <CardBody>
          {post.coverImageUrl ? (
            <img
              src={post.coverImageUrl}
              alt={post.title}
              className="w-100 rounded mb-3"
              style={{ maxHeight: 340, objectFit: 'cover' }}
            />
          ) : null}
          {post.excerpt ? <p className="lead">{post.excerpt}</p> : null}
          <ArticleBody content={post.content}/>
        </CardBody>
      </Card>
    </>
  )
}
