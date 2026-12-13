import ArticleBody from '@/components/elements/ArticleBody'
import Layout from '@/components/layout/Layout'
import { getCachedPublishedPostBySlug } from '@/lib/page-builder'
import { getRenderSiteSettings } from '@/lib/site-settings'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

type PageProps = {
  params: Promise<{ slug: string }>
}

export default async function BlogArticlePage({ params }: PageProps) {
  const { slug } = await params

  const [settings, post] = await Promise.all([
    getRenderSiteSettings(),
    getCachedPublishedPostBySlug(slug),
  ])

  if (!post) notFound()

  const authorName = post.authorName
  const dateLabel = new Date(post.publishedAt).toLocaleDateString()

  return (
    <Layout headerStyle={settings.headerStyle ?? 4} footerStyle={settings.footerStyle ?? 4}>
      <div className="hero-inner-section-area-sidebar">
        <img
          src={post.coverImageUrl || '/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg'}
          alt={post.title}
          className="hero-img1"
        />
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="hero-header-area text-center">
                <Link href="/">Home</Link> &rsaquo; <Link href="/blog">Blog</Link> &rsaquo;{' '}
                <span>{post.category || 'Article'}</span>
                <div className="space24" />
                <h1>{post.title}</h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="blog-details-section sp1">
        <div className="container">
          <div className="row">
            <div className="col-lg-8 m-auto">
              {post.coverImageUrl && (
                <img
                  src={post.coverImageUrl}
                  alt={post.title}
                  className="w-100 rounded mb-4"
                  style={{ maxHeight: 420, objectFit: 'cover' }}
                />
              )}
              <div className="d-flex gap-3 text-muted mb-3">
                <span>By {authorName}</span>
                <span>•</span>
                <span>{dateLabel}</span>
                {post.category && (
                  <>
                    <span>•</span>
                    <span>{post.category}</span>
                  </>
                )}
              </div>
              {post.excerpt && <p className="lead fw-medium mb-4">{post.excerpt}</p>}
              <ArticleBody content={post.content}/>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
