'use client'

import {
  ArrowUpRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Gift,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  User,
  Wallet,
  X,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { ToastContainer } from 'react-toastify'
import type { MediaItem } from '@admin/components/media/MediaPickerModal'
import { canOptimize } from '@/components/media/OptimizeImages'
import { signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createElement, useEffect, useId, useRef, useState } from 'react'
import { useAccountFavorites } from '@/components/common/AuthSessionProvider'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import PropertyCard from '@/components/elements/PropertyCard'
import AccountKyc, { AccountKycBadge, useAccountKyc } from '@/components/account/AccountKyc'
import MemberNotificationsTab from '@/components/account/MemberNotificationsTab'
import { isKycApplicant } from '@/lib/kyc-shared'
import type { PropertyDTO } from '@/lib/properties'

const MyFiles = dynamic(() => import('@/app/(admin)/admin/(panel)/media/components/MediaManagerClient'))
const MyFilePicker = dynamic(() => import('@admin/components/media/MediaPickerModal'))
const OptimizeImages = dynamic(() => import('@/components/media/OptimizeImages'))

type PortalTab = 'overview' | 'inquiries' | 'favorites' | 'listings' | 'files' | 'notifications' | 'referrals' | 'profile'

const INQUIRY_STEPS: Array<{ key: InquiryItem['status']; label: string }> = [
  { key: 'NEW', label: 'Submitted' },
  { key: 'CONTACTED', label: 'Contacted' },
  { key: 'VISITED', label: 'Visited' },
  { key: 'CLOSED', label: 'Closed' },
]

function InquiryStatusStepper({ status }: { status: InquiryItem['status'] }) {
  const currentIdx = Math.max(0, INQUIRY_STEPS.findIndex((s) => s.key === status))
  return (
    <div className="portal-stepper" aria-label="Inquiry progress">
      {INQUIRY_STEPS.map((step, idx) => {
        const cls = idx < currentIdx ? 'is-done' : idx === currentIdx ? 'is-current' : ''
        return (
          <div key={step.key} className={`portal-step ${cls}`}>
            <div className="portal-step-bar" />
            <span>{step.label}</span>
          </div>
        )
      })}
    </div>
  )
}

type UserProfile = {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  role: 'ADMIN' | 'AGENT' | 'VENDOR' | 'CUSTOMER'
  referralCode?: string | null
  createdAt: string
}

type PortalStats = {
  favoritesCount: number
  inquiriesCount: number
  listingsCount: number
  liveListingsCount: number
  pendingListingsCount: number
  referralsCount?: number
  commissionPending?: number
  commissionApproved?: number
  commissionPaid?: number
}

type InquiryItem = {
  id: string
  subject: string | null
  message: string
  phone: string
  email: string | null
  status: 'NEW' | 'CONTACTED' | 'VISITED' | 'CLOSED'
  property: {
    id: string
    slug: string
    title: string
    city: string
    priceMin: number
    status: string
  } | null
  createdAt: string
}

type ListingFormState = {
  title: string
  status: 'SALE' | 'RENT'
  type: 'APARTMENT' | 'VILLA' | 'HOUSE' | 'LAND' | 'COMMERCIAL' | 'DUPLEX' | 'PHYSICAL' | 'DIGITAL'
  priceMin: string
  sizeMin: string
  sizeUnit: string
  bedrooms: string
  bathrooms: string
  city: string
  area: string
  address: string
  summary: string
  description: string
}

const EMPTY_LISTING: ListingFormState = {
  title: '',
  status: 'SALE',
  type: 'APARTMENT',
  priceMin: '',
  sizeMin: '',
  sizeUnit: 'sqft',
  bedrooms: '3',
  bathrooms: '2',
  city: 'Dhaka',
  area: '',
  address: '',
  summary: '',
  description: '',
}

function getInquiryStatusBadge(status: InquiryItem['status']) {
  switch (status) {
    case 'CONTACTED':
      return { label: 'Team Contacted', bg: '#e0f2fe', color: '#0369a1' }
    case 'VISITED':
      return { label: 'Site Visited', bg: '#ede9fe', color: '#6d28d9' }
    case 'CLOSED':
      return { label: 'Completed', bg: '#dcfce7', color: '#15803d' }
    default:
      return { label: 'Received', bg: '#fef3c7', color: '#b45309' }
  }
}

export default function AccountDashboardClient() {
  const { data, status } = useSession()
  const owner = (data?.user as { id?: string } | undefined)?.id
  return <MemberWorkspace key={owner ?? status} authStatus={status} />
}

function MemberWorkspace({ authStatus }: { authStatus: 'loading' | 'unauthenticated' | 'authenticated' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const settings = useSiteSettings()
  const currency = settings.currencySign || '৳'

  const tabParam = searchParams.get('tab') as PortalTab | null
  const activeTab = tabParam && ['overview', 'inquiries', 'favorites', 'listings', 'files', 'notifications', 'referrals', 'profile'].includes(tabParam)
    ? tabParam
    : 'overview'
  const [inquiryFilter, setInquiryFilter] = useState<'ALL' | InquiryItem['status']>('ALL')
  const [referralCopied, setReferralCopied] = useState(false)
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)

  const showSaved = activeTab === 'overview' || activeTab === 'favorites'
  const { ready, items: favorites, toggleFavorite, refreshFavorites, failed, loading: loadingSaved } = useAccountFavorites(showSaved)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const canVerify = authStatus === 'authenticated' && Boolean(profile && isKycApplicant(profile.role))
  const kyc = useAccountKyc(canVerify)
  const [stats, setStats] = useState<PortalStats>({
    favoritesCount: 0,
    inquiriesCount: 0,
    listingsCount: 0,
    liveListingsCount: 0,
    pendingListingsCount: 0,
  })
  const [inquiries, setInquiries] = useState<InquiryItem[]>([])
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [listError, setListError] = useState<string | null>(null)
  const [sectionRetry, setSectionRetry] = useState(0)
  const [loaded, setLoaded] = useState({ inquiries: false, listings: false })
  const [menuOpen, setMenuOpen] = useState(false)
  const menuToggle = useRef<HTMLButtonElement>(null)
  const [myListings, setMyListings] = useState<PropertyDTO[]>([])
  const [loading, setLoading] = useState(true)

  // Listing create / edit form state
  const [showListingForm, setShowListingForm] = useState(false)
  const [editingListingId, setEditingListingId] = useState<string | null>(null)
  const [listingForm, setListingForm] = useState<ListingFormState>(EMPTY_LISTING)
  const [uploadedPhotos, setUploadedPhotos] = useState<Array<{ id: string; url: string }>>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [batch, setBatch] = useState<MediaItem[]>([])
  const [uploadingPhotos, setUploadingPhotos] = useState(false)
  const [savingListing, setSavingListing] = useState(false)
  const [listingMsg, setListingMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Profile form state
  const [fullNameInput, setFullNameInput] = useState('')
  const [phoneInput, setPhoneInput] = useState('')
  const [roleChoice, setRoleChoice] = useState<'CUSTOMER' | 'VENDOR'>('CUSTOMER')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const tabRefs = useRef<Record<PortalTab, HTMLButtonElement | null>>({
    overview: null,
    inquiries: null,
    favorites: null,
    listings: null,
    files: null,
    notifications: null,
    referrals: null,
    profile: null,
  })
  const headingId = useId()

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      router.replace('/account/login?redirectTo=' + encodeURIComponent('/account' + window.location.search))
    }
  }, [authStatus, router])

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    const controller = new AbortController()
    const { signal } = controller
    fetch('/api/account/profile', { signal }).then(async res => {
      if (!res.ok) throw new Error('Profile unavailable')
      const d = await res.json()
      if (signal.aborted) return
      setProfile(d.user)
      setStats(d.stats)
      setFullNameInput([d.user.firstName, d.user.lastName].join(' ').trim())
      setPhoneInput(d.user.phone || '')
      if (d.user.role === 'VENDOR' || d.user.role === 'CUSTOMER') setRoleChoice(d.user.role)
      setError(false)
      setLoading(false)
    }).catch(() => { if (!signal.aborted) setError(true) })
    fetch('/api/account/notifications?limit=1', { signal })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!signal.aborted && d && typeof d.unreadCount === 'number') {
          setUnreadNotifCount(d.unreadCount)
        }
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [authStatus, retry])

  const section = activeTab === 'overview' || activeTab === 'inquiries' ? 'inquiries'
    : activeTab === 'listings' ? 'listings' : null
  useEffect(() => {
    if (authStatus !== 'authenticated' || !section || loaded[section]) return
    const controller = new AbortController()
    const endpoint = section === 'listings' ? 'properties' : 'inquiries'
    fetch('/api/account/' + endpoint, { signal: controller.signal }).then(async res => {
      if (!res.ok) throw new Error('Section unavailable')
      const data = await res.json()
      if (controller.signal.aborted) return
      if (section === 'inquiries') setInquiries(data.items)
      else setMyListings(data.items)
      setLoaded(prev => ({ ...prev, [section]: true }))
      setListError(null)
    }).catch(() => { if (!controller.signal.aborted) setListError(section) })
    return () => controller.abort()
  }, [authStatus, section, loaded, sectionRetry])

  const selectTab = (tab: PortalTab) => {
    setMenuOpen(false)
    if (tab === activeTab) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', tab)
    window.history.pushState(null, '', '/account?' + params.toString())
    if (menuOpen) menuToggle.current?.focus()
  }

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number, tabsOrder: PortalTab[]) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const nextIdx =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (idx + 1) % tabsOrder.length
        : (idx - 1 + tabsOrder.length) % tabsOrder.length
    const nextTab = tabsOrder[nextIdx]
    selectTab(nextTab)
    tabRefs.current[nextTab]?.focus()
  }

  const handleRemoveFavorite = async (propertyId: string) => {
    await toggleFavorite(propertyId)
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    if (files.length === 0) return
    setUploadingPhotos(true)
    setListingMsg(null)
    try {
      const fd = new FormData()
      files.slice(0, 6 - uploadedPhotos.length).forEach((f) => fd.append('files', f))
      const res = await fetch('/api/account/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Image upload failed')
      setBatch((data.items ?? []).filter(canOptimize))
      const added = Array.isArray(data.items)
        ? data.items.map((a: { id: string; url: string }) => ({ id: a.id, url: a.url }))
        : []
      setUploadedPhotos((prev) => [...prev, ...added].slice(0, 6))
    } catch (err) {
      setListingMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not upload photos.',
      })
    } finally {
      setUploadingPhotos(false)
      e.target.value = ''
    }
  }

  const openNewListingForm = () => {
    setEditingListingId(null)
    setListingForm(EMPTY_LISTING)
    setUploadedPhotos([])
    setListingMsg(null)
    setShowListingForm(true)
  }

  const openEditListingForm = (item: PropertyDTO) => {
    setEditingListingId(item.id)
    setListingForm({
      title: item.title,
      status: item.status === 'RENT' ? 'RENT' : 'SALE',
      type: item.type,
      priceMin: String(item.priceMin || ''),
      sizeMin: item.sizeMin ? String(item.sizeMin) : '',
      sizeUnit: item.sizeUnit || 'sqft',
      bedrooms: String(item.bedrooms ?? 0),
      bathrooms: String(item.bathrooms ?? 0),
      city: item.city || 'Dhaka',
      area: item.area || '',
      address: item.address || '',
      summary: item.summary || '',
      description: item.description || '',
    })
    setUploadedPhotos(item.mediaList.map((m) => ({ id: m.id, url: m.url })))
    setListingMsg(null)
    setShowListingForm(true)
  }

  const handleSubmitListing = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (savingListing) return
    setSavingListing(true)
    setListingMsg(null)

    try {
      const payload = {
        ...listingForm,
        priceMin: Number(listingForm.priceMin),
        sizeMin: listingForm.sizeMin ? Number(listingForm.sizeMin) : null,
        bedrooms: Number(listingForm.bedrooms) || 0,
        bathrooms: Number(listingForm.bathrooms) || 0,
        mediaIds: uploadedPhotos.map((p) => p.id),
      }

      const url = editingListingId
        ? `/api/account/properties/${editingListingId}`
        : '/api/account/properties'
      const res = await fetch(url, {
        method: editingListingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save listing')

      setListingMsg({
        type: 'success',
        text: editingListingId
          ? 'Your listing has been updated.'
          : 'Property submitted! Our admin team will review and publish it shortly.',
      })
      setShowListingForm(false)
      setEditingListingId(null)
      setMyListings(prev => [data.item, ...prev.filter(row => row.id !== data.item.id)])
      setStats(prev => ({
        ...prev,
        listingsCount: prev.listingsCount + (editingListingId ? 0 : 1),
        liveListingsCount: Math.max(0, prev.liveListingsCount + Number(Boolean(data.item.isPublished)) -
          Number(Boolean(myListings.find(row => row.id === editingListingId)?.isPublished))),
      }))
    } catch (err) {
      setListingMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save listing.',
      })
    } finally {
      setSavingListing(false)
    }
  }

  const handleDeleteListing = async (item: PropertyDTO) => {
    if (!confirm(`Delete your listing "${item.title}"?`)) return
    const res = await fetch(`/api/account/properties/${item.id}`, { method: 'DELETE' })
    if (res.ok) {
      setMyListings(prev => prev.filter(row => row.id !== item.id))
      setStats(prev => ({ ...prev, listingsCount: Math.max(0, prev.listingsCount - 1), liveListingsCount: Math.max(0, prev.liveListingsCount - Number(item.isPublished)) }))
      await refreshFavorites()
    }
  }

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (savingProfile) return
    setSavingProfile(true)
    setProfileMsg(null)

    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullNameInput.trim(),
          phone: phoneInput.trim(),
          accountType: roleChoice,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not update profile')

      setProfile(previous => ({ ...previous, ...data.user }))
      setCurrentPassword('')
      setNewPassword('')
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Update failed.',
      })
    } finally {
      setSavingProfile(false)
    }
  }

  if (error) return <div className="container py-5" role="alert">Could not load your account. <button type="button" className="btn btn-outline-dark" onClick={() => setRetry(value => value + 1)}>Retry</button></div>
  if (authStatus === 'loading' || authStatus === 'unauthenticated' || loading) {
    return (
      <div className="portal-shell py-5">
        <div className="container text-center py-5">
          <div className="spinner-border text-primary mb-3" role="status" />
          <p className="text-muted mb-0">Loading your Shopno Green City Ltd. portal...</p>
        </div>
      </div>
    )
  }

  const isStaff = profile?.role === 'ADMIN' || profile?.role === 'AGENT'
  const roleLabel =
    profile?.role === 'ADMIN'
      ? 'Administrator'
      : profile?.role === 'AGENT'
        ? 'Verified Agent'
        : profile?.role === 'VENDOR'
          ? 'Property Owner / Vendor'
          : 'Buyer / Customer'

  const tabIcons: Record<PortalTab, typeof LayoutDashboard> = {
    overview: LayoutDashboard,
    inquiries: ShoppingBag,
    favorites: Heart,
    listings: Building2,
    files: FolderOpen,
    notifications: Bell,
    referrals: Gift,
    profile: User,
  }
  const menuGroups: Array<{
    title: string
    items: Array<{ id: PortalTab; label: string; count?: number; alert?: boolean }>
  }> = [
    {
      title: 'Dashboard',
      items: [
        { id: 'overview', label: 'Overview' },
        { id: 'inquiries', label: 'Orders & Inquiries', count: stats.inquiriesCount },
        { id: 'notifications', label: 'Activity & Alerts', count: unreadNotifCount },
        { id: 'favorites', label: 'Saved Items', count: ready ? favorites.length : stats.favoritesCount },
      ],
    },
    {
      title: profile?.role === 'VENDOR' ? 'Business & Catalog' : 'Listings & Files',
      items: [
        { id: 'listings', label: 'My Listings', count: stats.listingsCount },
        { id: 'files', label: 'My Media & Files' },
      ],
    },
    {
      title: 'Earnings & Account',
      items: [
        { id: 'referrals', label: 'Referrals & Wallet', count: stats.referralsCount ?? 0 },
        {
          id: 'profile',
          label: 'Profile & KYC',
          alert: canVerify && kyc.record?.application?.status !== 'APPROVED',
        },
      ],
    },
  ]
  const allTabs = menuGroups.flatMap((group) => group.items)
  const activeTabMeta = allTabs.find((tab) => tab.id === activeTab) ?? allTabs[0]
  const initials =
    `${profile?.firstName?.[0] ?? ''}${profile?.lastName?.[0] ?? ''}`.toUpperCase() ||
    profile?.email?.[0]?.toUpperCase() ||
    'U'
  const totalWalletEarned = (stats.commissionApproved ?? 0) + (stats.commissionPaid ?? 0)
  const kycStatus = kyc.record?.application?.status
  const filteredInquiries =
    inquiryFilter === 'ALL' ? inquiries : inquiries.filter((inq) => inq.status === inquiryFilter)

  return (
    <div className="member-panel-wrapper">
      <ToastContainer theme="colored" />
      {batch.length > 0 && (
        <OptimizeImages
          items={batch}
          endpoint="/api/account/media"
          onClose={() => setBatch([])}
          onSaved={() =>
            setUploadedPhotos((prev) =>
              prev.map((p) => ({ ...p, url: p.url.split('?')[0] + '?v=' + Date.now() })),
            )
          }
        />
      )}
      {pickerOpen && (
        <MyFilePicker
          personal
          multiple
          show
          title="Choose from My Files"
          maxSelection={6 - uploadedPhotos.length}
          selectedUrls={uploadedPhotos.map((p) => p.url.split('?')[0])}
          onHide={() => setPickerOpen(false)}
          onSelect={(picked) => {
            setUploadedPhotos((prev) =>
              [
                ...prev,
                ...picked.filter((item) => !prev.some((p) => p.id === item.id)).map(({ id, url }) => ({ id, url })),
              ].slice(0, 6),
            )
          }}
        />
      )}

      {menuOpen ? (
        <div
          className="member-drawer-backdrop d-lg-none"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      {/* Left Fixed Emerald-Obsidian Panel Sidebar (Desktop sticky + Mobile Drawer) */}
      <aside
        id="portal-menu"
        className={`member-panel-sidebar${menuOpen ? ' is-open' : ''}`}
        aria-label="Member Panel Navigation"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setMenuOpen(false)
            menuToggle.current?.focus()
          }
        }}
      >
        <div className="member-panel-brand">
          <Link href="/" className="d-flex align-items-center gap-2 text-decoration-none text-white min-w-0">
            <span className="sidebar-brand-icon">
              <Home size={18} />
            </span>
            <span className="min-w-0">
              <span className="d-block fw-bold text-truncate" style={{ fontSize: 15, lineHeight: 1.2 }}>
                {settings.siteName || 'Shopno Green City Ltd.'}
              </span>
              <span className="d-block text-white-50" style={{ fontSize: 11 }}>
                {profile?.role === 'VENDOR' ? 'Business Panel' : 'Customer Panel'}
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="btn btn-sm text-white-50 d-lg-none p-1"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="member-panel-nav-scroll" role="tablist" aria-orientation="vertical" aria-label="Account sections">
          {menuGroups.map((group) => (
            <div key={group.title}>
              <div className="member-panel-group-title">{group.title}</div>
              {group.items.map((tab) => {
                const idx = allTabs.findIndex((t) => t.id === tab.id)
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el
                    }}
                    type="button"
                    role="tab"
                    id={`portal-tab-${tab.id}`}
                    aria-selected={activeTab === tab.id}
                    onClick={() => selectTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx, allTabs.map((t) => t.id))}
                    className="member-panel-nav-btn"
                  >
                    <span className="member-panel-nav-icon">
                      {createElement(tabIcons[tab.id], { size: 16 })}
                    </span>
                    <span className="text-truncate">{tab.label}</span>
                    {typeof tab.count === 'number' ? (
                      <span className="member-panel-nav-badge">{tab.count}</span>
                    ) : tab.alert ? (
                      <span className="member-panel-nav-badge bg-warning text-dark">KYC</span>
                    ) : null}
                  </button>
                )
              })}
              {group.title !== 'Dashboard' && group.title !== 'Earnings & Account' ? (
                <button
                  type="button"
                  onClick={() => {
                    selectTab('listings')
                    openNewListingForm()
                  }}
                  className="member-panel-nav-btn"
                >
                  <span className="member-panel-nav-icon">
                    <Plus size={16} />
                  </span>
                  <span className="text-truncate">Submit Property</span>
                </button>
              ) : null}
            </div>
          ))}

          <div className="member-panel-group-title">Website</div>
          <Link href="/" className="member-panel-nav-btn text-decoration-none">
            <span className="member-panel-nav-icon">
              <Home size={16} />
            </span>
            <span>Back to Home</span>
          </Link>
          <Link href="/properties" className="member-panel-nav-btn text-decoration-none">
            <span className="member-panel-nav-icon">
              <ExternalLink size={16} />
            </span>
            <span>Browse Catalog</span>
          </Link>
          {isStaff ? (
            <Link href="/admin/dashboards/analytics" className="member-panel-nav-btn text-decoration-none">
              <span className="member-panel-nav-icon">
                <ShieldCheck size={16} />
              </span>
              <span>Staff Admin Panel</span>
            </Link>
          ) : null}
        </div>

        <div className="member-panel-sidebar-footer">
          <div className="d-flex align-items-center gap-2 mb-2">
            <div
              className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
              style={{ width: 34, height: 34, background: '#ff6b1e', fontSize: 13 }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <div className="small fw-semibold text-white text-truncate">
                {profile?.firstName} {profile?.lastName}
              </div>
              <div className="text-white-50 text-truncate" style={{ fontSize: 11 }}>
                {roleLabel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/' })}
            className="btn btn-sm btn-outline-light w-100 d-inline-flex align-items-center justify-content-center gap-1"
            style={{ borderColor: 'rgba(255,255,255,0.2)' }}
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Right Main Panel Area */}
      <div className="member-panel-main">
        <header className="member-panel-topbar">
          <div className="d-flex align-items-center gap-2 gap-md-3 min-w-0">
            <button
              type="button"
              ref={menuToggle}
              className="btn btn-light border d-lg-none d-inline-flex align-items-center justify-content-center"
              style={{ width: 40, height: 40, borderRadius: 10 }}
              aria-controls="portal-menu"
              aria-expanded={menuOpen}
              aria-label="Open menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Menu size={19} />
            </button>
            <div className="min-w-0">
              <div className="small text-muted d-none d-sm-block" style={{ fontSize: 11 }}>
                {profile?.role === 'VENDOR' ? 'Businessman Portal' : 'Member Dashboard'} › {activeTabMeta.label}
              </div>
              <h1 id={headingId} className="h6 fw-bold text-dark mb-0 text-truncate">
                {activeTabMeta.label}
              </h1>
            </div>
            <form action="/properties" method="get" className="member-panel-search d-none d-md-block ms-2">
              <Search size={15} />
              <input type="search" name="q" placeholder="Search properties & products..." aria-label="Search catalog" />
            </form>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Link
              href="/properties"
              className="btn btn-sm btn-light border d-none d-md-inline-flex align-items-center gap-1 fw-medium"
            >
              <ExternalLink size={14} />
              <span>Catalog</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                selectTab('listings')
                openNewListingForm()
              }}
              className="btn btn-sm fw-semibold d-inline-flex align-items-center gap-1"
              style={{ background: '#ff6b1e', color: '#fff', border: 'none' }}
            >
              <Plus size={15} />
              <span className="d-none d-sm-inline">Add Listing</span>
            </button>
            <button
              type="button"
              onClick={() => selectTab('notifications')}
              className="btn btn-sm btn-light border position-relative d-inline-flex align-items-center justify-content-center"
              style={{ width: 38, height: 38, borderRadius: 10 }}
              title="Notifications & Activity"
              aria-label="Notifications & Activity"
            >
              <Bell size={16} />
              {unreadNotifCount > 0 ? (
                <span
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                  style={{ fontSize: 10 }}
                >
                  {unreadNotifCount}
                </span>
              ) : null}
            </button>
            {canVerify && kycStatus !== 'APPROVED' ? (
              <button
                type="button"
                onClick={() => selectTab('profile')}
                className="btn btn-sm btn-warning-subtle border border-warning text-dark d-inline-flex align-items-center gap-1"
                title="Verify identity (KYC)"
              >
                <Bell size={14} />
                <span className="d-none d-xl-inline small fw-semibold">Verify KYC</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => selectTab('profile')}
              className="btn btn-sm btn-light border d-inline-flex align-items-center gap-2 rounded-pill px-2 py-1"
              title="Open Profile & Settings"
            >
              <span
                className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold text-white"
                style={{ width: 26, height: 26, background: '#174d3c', fontSize: 11 }}
              >
                {initials}
              </span>
              <span className="d-none d-lg-inline small fw-semibold text-dark">
                {profile?.firstName}
              </span>
            </button>
          </div>
        </header>

        <main className="member-panel-content">
          {activeTab === 'overview' && (
            <>
              {/* Hero Welcome Card */}
              <div className="portal-hero-banner mb-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <span
                      className="badge rounded-pill px-3 py-1"
                      style={{ background: 'rgba(255, 107, 30, 0.92)', color: '#fff', fontSize: 11.5 }}
                    >
                      {roleLabel}
                    </span>
                    <span className="small text-white-50">{profile?.email}</span>
                    {canVerify && kyc.record ? <AccountKycBadge application={kyc.record.application} /> : null}
                    <button
              type="button"
              onClick={() => selectTab('notifications')}
              className="btn btn-sm btn-light border position-relative d-inline-flex align-items-center justify-content-center"
              style={{ width: 38, height: 38, borderRadius: 10 }}
              title="Notifications & Activity"
              aria-label="Notifications & Activity"
            >
              <Bell size={16} />
              {unreadNotifCount > 0 ? (
                <span
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                  style={{ fontSize: 10 }}
                >
                  {unreadNotifCount}
                </span>
              ) : null}
            </button>
            {canVerify && kycStatus !== 'APPROVED' ? (
                      <button
                        className="btn btn-sm btn-outline-light py-0 px-2"
                        onClick={() => selectTab('profile')}
                        type="button"
                      >
                        Verify KYC
                      </button>
                    ) : null}
                  </div>
                  <h2 className="h4 fw-bold text-white mb-1">
                    Welcome back, {profile?.firstName} {profile?.lastName}
                  </h2>
                  <p className="mb-0 text-white-50 small">
                    {profile?.role === 'VENDOR'
                      ? 'Manage your listings, track customer inquiries & orders, upload media, and monitor earnings.'
                      : 'Track your orders, property bookings, saved wishlist, listings, and referral earnings in one dashboard.'}
                  </p>
                </div>
                <div className="d-flex flex-wrap gap-2 flex-shrink-0">
                  {isStaff ? (
                    <Link
                      href="/admin/dashboards/analytics"
                      className="btn btn-light btn-sm fw-semibold d-inline-flex align-items-center gap-1"
                    >
                      <ShieldCheck size={15} />
                      Admin Panel
                    </Link>
                  ) : null}
                  <Link href="/properties" className="btn btn-outline-light btn-sm d-inline-flex align-items-center gap-1">
                    <ExternalLink size={14} />
                    Explore Catalog
                  </Link>
                </div>
              </div>

              {/* 4 Interactive KPI Stat Cards */}
              <div className="row g-2 g-md-3 row-cols-2 row-cols-lg-4 mb-4">
                <div className="col">
                  <button type="button" className="member-kpi-card h-100" onClick={() => selectTab('inquiries')}>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted small fw-semibold">Orders &amp; Inquiries</span>
                      <span className="member-kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                        <ShoppingBag size={18} />
                      </span>
                    </div>
                    <div className="h3 fw-bold text-dark mb-0">{stats.inquiriesCount}</div>
                    <div className="text-muted mt-1" style={{ fontSize: 11.5 }}>
                      Track status &amp; visits
                    </div>
                  </button>
                </div>
                <div className="col">
                  <button type="button" className="member-kpi-card h-100" onClick={() => selectTab('favorites')}>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted small fw-semibold">Saved Items</span>
                      <span className="member-kpi-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
                        <Heart size={18} />
                      </span>
                    </div>
                    <div className="h3 fw-bold text-dark mb-0">{ready ? favorites.length : stats.favoritesCount}</div>
                    <div className="text-muted mt-1" style={{ fontSize: 11.5 }}>
                      Wishlist properties
                    </div>
                  </button>
                </div>
                <div className="col">
                  <button type="button" className="member-kpi-card h-100" onClick={() => selectTab('listings')}>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted small fw-semibold">My Listings</span>
                      <span className="member-kpi-icon" style={{ background: '#ffedd5', color: '#ea580c' }}>
                        <Building2 size={18} />
                      </span>
                    </div>
                    <div className="h3 fw-bold text-dark mb-0">{stats.listingsCount}</div>
                    <div className="text-muted mt-1" style={{ fontSize: 11.5 }}>
                      {stats.liveListingsCount} published live
                    </div>
                  </button>
                </div>
                <div className="col">
                  <button type="button" className="member-kpi-card h-100" onClick={() => selectTab('referrals')}>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted small fw-semibold">Referral Wallet</span>
                      <span className="member-kpi-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                        <Wallet size={18} />
                      </span>
                    </div>
                    <div className="h3 fw-bold text-dark mb-0">
                      {currency}
                      {totalWalletEarned.toLocaleString('en-US')}
                    </div>
                    <div className="text-muted mt-1" style={{ fontSize: 11.5 }}>
                      {stats.referralsCount ?? 0} referrals • {currency}
                      {stats.commissionPending ?? 0} pending
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="portal-card portal-content p-3 p-md-4">
            {section && listError === section && (
              <div className="alert alert-warning">
                Could not load this section.{' '}
                <button type="button" className="btn btn-sm btn-outline-dark ms-2" onClick={() => setSectionRetry((value) => value + 1)}>
                  Retry
                </button>
              </div>
            )}
            {showSaved && failed && (
              <div className="alert alert-warning">
                Saved properties unavailable.{' '}
                <button type="button" className="btn btn-sm btn-outline-dark ms-2" onClick={refreshFavorites}>
                  Retry
                </button>
              </div>
            )}
            {/* TAB 0: OVERVIEW */}
            <div role="tabpanel" aria-labelledby="portal-tab-overview" hidden={activeTab !== 'overview'}>
              <div className="row g-4">
                <div className="col-lg-7">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h5 fw-bold mb-0">Recent Inquiries &amp; Visit Progress</h2>
                    <button type="button" onClick={() => selectTab('inquiries')} className="btn btn-sm btn-outline-secondary">
                      View All
                    </button>
                  </div>
                  {!loaded.inquiries ? (listError === section ? null : <p>Loading inquiries...</p>) : inquiries.length === 0 ? (
                    <div className="text-center py-4 border rounded-3 bg-light-subtle">
                      <MessageSquare size={28} className="text-muted mb-2" />
                      <p className="fw-semibold mb-1">No inquiries yet</p>
                      <p className="text-muted small mb-3">Ask about any property or schedule a site visit.</p>
                      <Link href="/properties" className="btn btn-sm btn-dark">
                        Explore Properties
                      </Link>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {inquiries.slice(0, 3).map((inq) => {
                        const badge = getInquiryStatusBadge(inq.status)
                        return (
                          <div key={inq.id} className="border rounded-3 p-3 bg-white">
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                              <span className="fw-bold text-dark">{inq.subject || 'Property Inquiry'}</span>
                              <span
                                className="badge rounded-pill px-2 py-1"
                                style={{ background: badge.bg, color: badge.color, fontSize: 11.5 }}
                              >
                                {badge.label}
                              </span>
                            </div>
                            {inq.property ? (
                              <Link
                                href={`/properties/${inq.property.slug}`}
                                className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                                style={{ color: '#ff6b1e' }}
                              >
                                <Home size={13} />
                                {inq.property.title} ({inq.property.city})
                              </Link>
                            ) : null}
                            <InquiryStatusStepper status={inq.status} />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="col-lg-5">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h5 fw-bold mb-0">Recently Saved Homes</h2>
                    <button type="button" onClick={() => selectTab('favorites')} className="btn btn-sm btn-outline-secondary">
                      View All
                    </button>
                  </div>
                  {failed ? null : !ready || loadingSaved ? <p>Loading saved properties...</p> : favorites.length === 0 ? (
                    <div className="text-center py-4 border rounded-3 bg-light-subtle mb-3">
                      <Heart size={28} className="text-muted mb-2" />
                      <p className="fw-semibold mb-1">No saved homes yet</p>
                      <Link href="/properties" className="btn btn-sm btn-outline-dark mt-1">
                        Browse Listings
                      </Link>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2 mb-3">
                      {favorites.slice(0, 3).map((prop) => (
                        <Link
                          key={prop.id}
                          href={`/properties/${prop.slug}`}
                          className="border rounded-3 p-2 bg-white text-decoration-none d-flex align-items-center gap-3"
                        >
                          <img
                            src={prop.coverImage}
                            alt={prop.title}
                            style={{ width: 64, height: 52, objectFit: 'cover', borderRadius: 8 }}
                          />
                          <div className="flex-grow-1 overflow-hidden">
                            <div className="fw-bold text-dark text-truncate small">{prop.title}</div>
                            <div className="text-muted" style={{ fontSize: 12 }}>
                              {prop.city} • {currency}{prop.minPrice.toLocaleString('en-US')}
                            </div>
                          </div>
                          <ArrowUpRight size={16} className="text-muted flex-shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="border rounded-3 p-3 bg-light-subtle">
                    <div className="fw-bold small mb-2">Quick Actions</div>
                    <div className="d-flex flex-wrap gap-2">
                      <Link href="/properties" className="btn btn-sm btn-dark">
                        Browse Properties
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-dark"
                        onClick={() => {
                          selectTab('listings')
                          openNewListingForm()
                        }}
                      >
                        + Submit Property
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => selectTab('profile')}
                      >
                        Edit Profile
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* TAB 1: INQUIRIES */}
            <div role="tabpanel" aria-labelledby="portal-tab-inquiries" hidden={activeTab !== 'inquiries'}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h5 fw-bold mb-0">Orders, Bookings &amp; Visit Requests</h2>
                  <p className="text-muted small mb-0">Track Cash-on-Delivery orders, rent requests, and site visits.</p>
                </div>
                <Link href="/properties" className="btn btn-sm btn-outline-secondary">
                  Browse Catalog
                </Link>
              </div>

              <div className="d-flex flex-wrap gap-2 mb-3">
                {(['ALL', 'NEW', 'CONTACTED', 'VISITED', 'CLOSED'] as const).map((statusKey) => (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setInquiryFilter(statusKey)}
                    className={`btn btn-sm ${inquiryFilter === statusKey ? 'btn-dark' : 'btn-light border'}`}
                  >
                    {statusKey === 'ALL' ? `All (${inquiries.length})` : getInquiryStatusBadge(statusKey).label}
                  </button>
                ))}
              </div>

              {!loaded.inquiries ? (listError === section ? null : <p>Loading orders &amp; inquiries...</p>) : filteredInquiries.length === 0 ? (
                <div className="text-center py-5 border rounded-3 bg-light-subtle">
                  <ShoppingBag size={32} className="text-muted mb-2" />
                  <p className="fw-semibold mb-1">
                    {inquiries.length === 0 ? 'No orders or inquiries submitted yet' : 'No matching items for this filter'}
                  </p>
                  <p className="text-muted small mb-3">
                    Place an order, request a booking, or schedule a visit on any catalog item to track progress here.
                  </p>
                  <Link href="/properties" className="btn btn-success btn-sm">
                    Explore Properties &amp; Products
                  </Link>
                </div>
              ) : (
                <div className="row g-3">
                  {filteredInquiries.map((inq) => {
                    const badge = getInquiryStatusBadge(inq.status)
                    return (
                      <div key={inq.id} className="col-md-6">
                        <div className="border rounded-3 p-3 h-100 bg-white">
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <span className="fw-bold text-dark">
                              {inq.subject || 'Property Inquiry'}
                            </span>
                            <span
                              className="badge rounded-pill px-2 py-1"
                              style={{ background: badge.bg, color: badge.color, fontSize: 11.5 }}
                            >
                              {badge.label}
                            </span>
                          </div>
                          {inq.property ? (
                            <Link
                              href={`/properties/${inq.property.slug}`}
                              className="d-inline-flex align-items-center gap-1 small fw-semibold text-decoration-none mb-2"
                              style={{ color: '#ff6b1e' }}
                            >
                              <Home size={14} />
                              {inq.property.title} ({inq.property.city})
                            </Link>
                          ) : null}
                          <p className="small text-muted mb-2" style={{ whiteSpace: 'pre-line' }}>{inq.message}</p>
                          <div className="text-muted" style={{ fontSize: 12 }}>
                            Submitted {new Date(inq.createdAt).toLocaleDateString('en-US', { dateStyle: 'medium' })} • Phone: {inq.phone}
                          </div>
                          <InquiryStatusStepper status={inq.status} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* TAB 2: SAVED / FAVORITES */}
            <div role="tabpanel" aria-labelledby="portal-tab-favorites" hidden={activeTab !== 'favorites'}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h5 fw-bold mb-0">Saved Properties</h2>
                <Link href="/properties" className="btn btn-sm btn-outline-secondary">
                  Find More
                </Link>
              </div>

              {failed ? null : !ready || loadingSaved ? <p>Loading saved properties...</p> : favorites.length === 0 ? (
                <div className="text-center py-5 border rounded-3 bg-light-subtle">
                  <Heart size={32} className="text-muted mb-2" />
                  <p className="fw-semibold mb-1">Your saved shortlist is empty</p>
                  <p className="text-muted small mb-3">
                    Tap the heart button on any apartment, house, or land listing to save it here.
                  </p>
                  <Link href="/properties" className="btn btn-success btn-sm">
                    Explore Properties
                  </Link>
                </div>
              ) : (
                <div className="row g-3 mobile-two-col-grid">
                  {favorites.map((prop) => (
                    <div key={prop.id} className="col-lg-4 col-md-6">
                      <div className="d-flex flex-column h-100 gap-2">
                        <PropertyCard property={prop as never} />
                        <button
                          type="button"
                          onClick={() => handleRemoveFavorite(prop.id)}
                          className="btn btn-sm btn-outline-danger w-100 d-inline-flex align-items-center justify-content-center gap-1"
                        >
                          <Trash2 size={14} />
                          <span>Remove from Saved</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TAB 3: VENDOR / MEMBER LISTINGS */}
            <div role="tabpanel" aria-labelledby="portal-tab-listings" hidden={activeTab !== 'listings'}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h5 fw-bold mb-0">My Property Submissions (Vendor Portal)</h2>
                  <p className="text-muted small mb-0">
                    Submit your land, flat, or commercial property. Admin reviews and approves before publishing.
                  </p>
                </div>
                {!showListingForm ? (
                  <button
                    type="button"
                    onClick={openNewListingForm}
                    className="btn btn-sm fw-semibold d-inline-flex align-items-center gap-1"
                    style={{ background: '#ff6b1e', color: '#fff', border: 'none' }}
                  >
                    <Plus size={16} />
                    Add New Listing
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowListingForm(false)
                      setEditingListingId(null)
                    }}
                    className="btn btn-sm btn-outline-secondary"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {listingMsg ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={`alert ${listingMsg.type === 'success' ? 'alert-success' : 'alert-danger'} py-2 px-3 small mb-3`}
                >
                  {listingMsg.text}
                </div>
              ) : null}

              {showListingForm ? (
                <form onSubmit={handleSubmitListing} className="border rounded-3 p-3 p-md-4 bg-light-subtle mb-4">
                  <h3 className="h6 fw-bold mb-3">
                    {editingListingId ? 'Edit Submitted Property' : 'Submit a Property for Review'}
                  </h3>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-title">Property Title *</label>
                        <input
                          id="prop-title"
                          type="text"
                          className="portal-input"
                          required
                          placeholder="e.g. 1650 sqft South-Facing Apartment in Uttara"
                          value={listingForm.title}
                          onChange={(e) => setListingForm((f) => ({ ...f, title: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-status">Listing For</label>
                        <select
                          id="prop-status"
                          className="portal-input"
                          value={listingForm.status}
                          onChange={(e) =>
                            setListingForm((f) => ({ ...f, status: e.target.value as 'SALE' | 'RENT' }))
                          }
                        >
                          <option value="SALE">For Sale</option>
                          <option value="RENT">For Rent</option>
                        </select>
                      </div>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-type">Property Type</label>
                        <select
                          id="prop-type"
                          className="portal-input"
                          value={listingForm.type}
                          onChange={(e) =>
                            setListingForm((f) => ({
                              ...f,
                              type: e.target.value as ListingFormState['type'],
                            }))
                          }
                        >
                          <option value="APARTMENT">Apartment</option>
                          <option value="LAND">Land / Plot</option>
                          <option value="HOUSE">House</option>
                          <option value="VILLA">Villa</option>
                          <option value="DUPLEX">Duplex</option>
                          <option value="COMMERCIAL">Commercial</option>
                        </select>
                      </div>
                    </div>

                    <div className="col-6 col-md-3">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-price">Asking Price ({currency}) *</label>
                        <input
                          id="prop-price"
                          type="number"
                          min={1}
                          required
                          className="portal-input"
                          placeholder="e.g. 9500000"
                          value={listingForm.priceMin}
                          onChange={(e) => setListingForm((f) => ({ ...f, priceMin: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-size">Size</label>
                        <input
                          id="prop-size"
                          type="number"
                          min={0}
                          className="portal-input"
                          placeholder="e.g. 1650"
                          value={listingForm.sizeMin}
                          onChange={(e) => setListingForm((f) => ({ ...f, sizeMin: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="col-4 col-md-2">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-unit">Unit</label>
                        <select
                          id="prop-unit"
                          className="portal-input"
                          value={listingForm.sizeUnit}
                          onChange={(e) => setListingForm((f) => ({ ...f, sizeUnit: e.target.value }))}
                        >
                          <option value="sqft">sqft</option>
                          <option value="katha">katha</option>
                          <option value="decimal">decimal</option>
                        </select>
                      </div>
                    </div>
                    <div className="col-4 col-md-2">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-beds">Beds</label>
                        <input
                          id="prop-beds"
                          type="number"
                          min={0}
                          className="portal-input"
                          value={listingForm.bedrooms}
                          onChange={(e) => setListingForm((f) => ({ ...f, bedrooms: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="col-4 col-md-2">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-baths">Baths</label>
                        <input
                          id="prop-baths"
                          type="number"
                          min={0}
                          className="portal-input"
                          value={listingForm.bathrooms}
                          onChange={(e) => setListingForm((f) => ({ ...f, bathrooms: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="col-md-4">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-city">City *</label>
                        <input
                          id="prop-city"
                          type="text"
                          required
                          className="portal-input"
                          value={listingForm.city}
                          onChange={(e) => setListingForm((f) => ({ ...f, city: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-area">Area / Sector</label>
                        <input
                          id="prop-area"
                          type="text"
                          className="portal-input"
                          placeholder="e.g. Uttara Sector 11"
                          value={listingForm.area}
                          onChange={(e) => setListingForm((f) => ({ ...f, area: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-address">Full Address *</label>
                        <input
                          id="prop-address"
                          type="text"
                          required
                          className="portal-input"
                          placeholder="Road / House / Block"
                          value={listingForm.address}
                          onChange={(e) => setListingForm((f) => ({ ...f, address: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="col-12">
                      <div className="portal-form-field mb-0">
                        <label htmlFor="prop-desc">Description &amp; Highlights</label>
                        <textarea
                          id="prop-desc"
                          rows={3}
                          className="portal-input"
                          placeholder="Describe facing direction, nearby landmarks, legal/paperwork status, and handover timing..."
                          value={listingForm.description}
                          onChange={(e) => setListingForm((f) => ({ ...f, description: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="small fw-semibold d-block mb-2">
                        Property Photos (up to 6 images, max 5MB each)
                      </label>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                        <label className="btn btn-sm btn-outline-dark d-inline-flex align-items-center gap-1 mb-0">
                          <Upload size={15} />
                          <span>{uploadingPhotos ? 'Uploading...' : 'Upload Photos'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            hidden
                            disabled={uploadingPhotos || uploadedPhotos.length >= 6}
                            onChange={handlePhotoUpload}
                          />
                        </label>
                        <button type="button" className="btn btn-sm btn-outline-dark" disabled={uploadingPhotos || uploadedPhotos.length >= 6}
                          onClick={() => setPickerOpen(true)}>Choose from My Files</button>
                        <span className="text-muted small">{uploadedPhotos.length}/6 uploaded</span>
                      </div>
                      {uploadedPhotos.length > 0 ? (
                        <div className="d-flex flex-wrap gap-2">
                          {uploadedPhotos.map((photo, index) => (
                            <div key={photo.id} className="position-relative border rounded overflow-hidden" style={{ width: 88, height: 68 }}>
                              <img src={photo.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              {index === 0 ? (
                                <span
                                  className="position-absolute bottom-0 start-0 px-1 text-white"
                                  style={{ background: 'rgba(0,0,0,0.65)', fontSize: 10 }}
                                >
                                  Cover
                                </span>
                              ) : null}
                              <button
                                type="button"
                                onClick={() =>
                                  setUploadedPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                                }
                                aria-label="Remove photo"
                                className="position-absolute top-0 end-0 btn btn-danger p-0"
                                style={{ width: 20, height: 20, lineHeight: '18px', fontSize: 12 }}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 d-flex gap-2">
                    <button
                      type="submit"
                      disabled={savingListing}
                      className="btn btn-success"
                    >
                      {savingListing
                        ? 'Saving...'
                        : editingListingId
                          ? 'Save Listing Changes'
                          : 'Submit for Approval'}
                    </button>
                  </div>
                </form>
              ) : null}

              {!loaded.listings ? (listError === section ? null : <p>Loading listings...</p>) : myListings.length === 0 ? (
                <div className="text-center py-5 border rounded-3 bg-light-subtle">
                  <Building2 size={32} className="text-muted mb-2" />
                  <p className="fw-semibold mb-1">You haven&apos;t submitted any properties yet</p>
                  <p className="text-muted small mb-0">
                    Click &ldquo;Add New Listing&rdquo; above to list your flat, house, or plot on Shopno Green City Ltd.
                  </p>
                </div>
              ) : (
                <div className="row g-3">
                  {myListings.map((item) => (
                    <div key={item.id} className="col-md-6">
                      <div className="border rounded-3 p-3 bg-white d-flex gap-3 align-items-start h-100">
                        <img
                          src={item.coverImage}
                          alt={item.title}
                          style={{ width: 88, height: 74, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                        />
                        <div className="flex-grow-1 min-w-0">
                          <div className="d-flex flex-wrap align-items-center justify-content-between gap-1 mb-1">
                            <span
                              className="badge rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1"
                              style={
                                item.isPublished
                                  ? { background: '#dcfce7', color: '#15803d', fontSize: 11 }
                                  : { background: '#fef3c7', color: '#b45309', fontSize: 11 }
                              }
                            >
                              {item.isPublished ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                              {item.isPublished ? 'Published Live' : 'Pending Review'}
                            </span>
                            <span className="small text-muted">{item.statusLabel}</span>
                          </div>
                          <div className="fw-bold text-dark text-truncate">{item.title}</div>
                          <div className="small text-muted mb-2">
                            {currency} {item.minPrice.toLocaleString('en-US')} • {item.city}
                          </div>
                          <div className="d-flex flex-wrap gap-2">
                            {item.isPublished ? (
                              <Link href={`/properties/${item.slug}`} className="btn btn-sm btn-outline-primary py-0 px-2">
                                View Live
                              </Link>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => openEditListingForm(item)}
                              className="btn btn-sm btn-outline-secondary py-0 px-2 d-inline-flex align-items-center gap-1"
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteListing(item)}
                              className="btn btn-sm btn-outline-danger py-0 px-2 d-inline-flex align-items-center gap-1"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TAB 4: FILES */}
            {activeTab === 'files' && <div role="tabpanel" aria-labelledby="portal-tab-files"><MyFiles personal /></div>}

            {/* TAB 5: REFERRALS & WALLET */}
            <div role="tabpanel" aria-labelledby="portal-tab-referrals" hidden={activeTab !== 'referrals'}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2">
                    <Gift size={18} />
                    Referrals &amp; Commission Wallet
                  </h2>
                  <p className="text-muted small mb-0">
                    Share your personal referral link to earn commissions when friends buy or book.
                  </p>
                </div>
              </div>

              {profile?.referralCode ? (
                <div className="p-3 p-md-4 rounded-3 border bg-light-subtle mb-4">
                  <div className="small text-muted fw-semibold mb-1">Your Referral Code</div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div>
                      <span className="badge bg-dark fs-6 px-3 py-2">{profile.referralCode}</span>
                      <div className="small text-muted mt-2">
                        Share link: <code>{`/properties?ref=${profile.referralCode}`}</code>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm fw-semibold"
                      onClick={() => {
                        const url = `${window.location.origin}/properties?ref=${profile.referralCode}`
                        navigator.clipboard?.writeText(url)
                        setReferralCopied(true)
                        window.setTimeout(() => setReferralCopied(false), 2500)
                      }}
                    >
                      {referralCopied ? 'Copied!' : 'Copy Referral Link'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="alert alert-info small mb-4">
                  Referral code is generated automatically after profile verification.
                </div>
              )}

              <div className="row g-3 row-cols-2 row-cols-md-4">
                <div className="col">
                  <div className="border rounded-3 p-3 bg-white">
                    <div className="small text-muted">Total Referrals</div>
                    <div className="h4 fw-bold mb-0">{stats.referralsCount ?? 0}</div>
                  </div>
                </div>
                <div className="col">
                  <div className="border rounded-3 p-3 bg-white">
                    <div className="small text-muted">Pending</div>
                    <div className="h4 fw-bold text-warning mb-0">{currency}{stats.commissionPending ?? 0}</div>
                  </div>
                </div>
                <div className="col">
                  <div className="border rounded-3 p-3 bg-white">
                    <div className="small text-muted">Approved</div>
                    <div className="h4 fw-bold text-primary mb-0">{currency}{stats.commissionApproved ?? 0}</div>
                  </div>
                </div>
                <div className="col">
                  <div className="border rounded-3 p-3 bg-white">
                    <div className="small text-muted">Paid Out</div>
                    <div className="h4 fw-bold text-success mb-0">{currency}{stats.commissionPaid ?? 0}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* TAB 6: NOTIFICATIONS & ACTIVITY */}
            {activeTab === 'notifications' && (
              <div role="tabpanel" aria-labelledby="portal-tab-notifications">
                <MemberNotificationsTab
                  onUnreadCountChange={setUnreadNotifCount}
                  onNavigateTab={(t) => selectTab(t as PortalTab)}
                />
              </div>
            )}

            {/* TAB 7: PROFILE & SECURITY */}

            <div role="tabpanel" aria-labelledby="portal-tab-profile" hidden={activeTab !== 'profile'}>
              <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2">
                <User size={18} />
                Profile &amp; Account Settings
              </h2>

              {canVerify && activeTab === 'profile' ? <AccountKyc {...kyc} fullName={`${profile?.firstName ?? ''} ${profile?.lastName ?? ''}`.trim()} /> : null}

              {profileMsg ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={`alert ${profileMsg.type === 'success' ? 'alert-success' : 'alert-danger'} py-2 px-3 small mb-3`}
                >
                  {profileMsg.text}
                </div>
              ) : null}

              <form onSubmit={handleSaveProfile} className="row g-3" style={{ maxWidth: 680 }}>
                <div className="col-md-6">
                  <div className="portal-form-field mb-0">
                    <label htmlFor="prof-name">Full Name *</label>
                    <input
                      id="prof-name"
                      type="text"
                      className="portal-input"
                      autoComplete="name"
                      required
                      value={fullNameInput}
                      onChange={(e) => setFullNameInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="portal-form-field mb-0">
                    <label htmlFor="prof-phone">Phone Number</label>
                    <input
                      id="prof-phone"
                      type="tel"
                      className="portal-input"
                      autoComplete="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                    />
                  </div>
                </div>

                {!isStaff ? (
                  <div className="col-12">
                    <div className="portal-form-field mb-0">
                      <label htmlFor="prof-role">Account Mode</label>
                      <select
                        id="prof-role"
                        className="portal-input"
                        value={roleChoice}
                        onChange={(e) => setRoleChoice(e.target.value as 'CUSTOMER' | 'VENDOR')}
                      >
                        <option value="CUSTOMER">Buyer / Customer Account</option>
                        <option value="VENDOR">Property Owner / Vendor Account</option>
                      </select>
                    </div>
                  </div>
                ) : null}

                <div className="col-12 pt-2">
                  <h3 className="h6 fw-bold mb-2">Change Password (Optional)</h3>
                </div>

                <div className="col-md-6">
                  <div className="portal-form-field mb-0">
                    <label htmlFor="prof-cur-pw">Current Password</label>
                    <div className="portal-password-wrap">
                      <input
                        id="prof-cur-pw"
                        type={showCurrentPw ? 'text' : 'password'}
                        className="portal-input"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="portal-password-toggle"
                        aria-pressed={showCurrentPw}
                        aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                        onClick={() => setShowCurrentPw((v) => !v)}
                      >
                        {showCurrentPw ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="portal-form-field mb-0">
                    <label htmlFor="prof-new-pw">New Password</label>
                    <div className="portal-password-wrap">
                      <input
                        id="prof-new-pw"
                        type={showNewPw ? 'text' : 'password'}
                        className="portal-input"
                        autoComplete="new-password"
                        minLength={6}
                        placeholder="At least 6 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="portal-password-toggle"
                        aria-pressed={showNewPw}
                        aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                        onClick={() => setShowNewPw((v) => !v)}
                      >
                        {showNewPw ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="col-12 mt-3">
                  <button type="submit" disabled={savingProfile} className="btn btn-success">
                    {savingProfile ? 'Saving Changes...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile App Sticky Bottom Dock */}
      <nav className="member-mobile-dock d-lg-none" aria-label="Member Mobile Navigation">
        <div className="member-mobile-dock-grid">
          <button
            type="button"
            className={`member-mobile-dock-btn${activeTab === 'overview' ? ' is-active' : ''}`}
            onClick={() => selectTab('overview')}
          >
            <LayoutDashboard size={19} />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`member-mobile-dock-btn${activeTab === 'inquiries' ? ' is-active' : ''}`}
            onClick={() => selectTab('inquiries')}
          >
            <ShoppingBag size={19} />
            <span>Orders</span>
          </button>
          <button
            type="button"
            className="member-mobile-dock-btn is-center"
            onClick={() => {
              selectTab('listings')
              openNewListingForm()
            }}
          >
            <span className="member-mobile-dock-fab">
              <Plus size={20} />
            </span>
            <span>Add</span>
          </button>
          <button
            type="button"
            className={`member-mobile-dock-btn${activeTab === 'favorites' ? ' is-active' : ''}`}
            onClick={() => selectTab('favorites')}
          >
            <Heart size={19} />
            <span>Saved</span>
          </button>
          <button
            type="button"
            className={`member-mobile-dock-btn${activeTab === 'profile' ? ' is-active' : ''}`}
            onClick={() => selectTab('profile')}
          >
            <User size={19} />
            <span>Account</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
