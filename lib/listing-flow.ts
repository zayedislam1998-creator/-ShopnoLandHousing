export type ListingActionKind = 'product' | 'rent' | 'service' | 'property'

export type ListingFlowConfig = {
  kind: ListingActionKind
  confirmPrice: boolean
  isUnavailable: boolean
  unavailableLabel: string | null
  primaryLabel: string
  secondaryLabel: string
  paymentTitle: string
  paymentSubtitle: string
  modalTitle: string
  secondaryModalTitle: string
  submitLabel: string
  successTitle: string
  showsQuantity: boolean
}

type FlowInput = {
  status: string
  type: string
  commerceMode?: string | null
  specProductType?: string | null
  priceType?: string | null
  priceMin: number
  priceMax?: number | null
}

const FLOW_TEMPLATES: Record<ListingActionKind, Omit<ListingFlowConfig, 'isUnavailable' | 'unavailableLabel' | 'confirmPrice'>> = {
  product: {
    kind: 'product',
    primaryLabel: 'Order Now',
    secondaryLabel: 'Ask a Question',
    paymentTitle: 'Cash on Delivery / Direct Confirmation',
    paymentSubtitle:
      'অনলাইন পেমেন্ট গেটওয়ে ছাড়াই অর্ডার কনফার্ম হবে — কনফার্মেশনের পর বা ডেলিভারির সময় পেমেন্ট করতে পারবেন।',
    modalTitle: 'Order Checkout (Cash on Delivery)',
    secondaryModalTitle: 'Ask a Question',
    submitLabel: 'Place Order',
    successTitle: 'Order Placed Successfully!',
    showsQuantity: true,
  },
  rent: {
    kind: 'rent',
    primaryLabel: 'Book for Rent',
    secondaryLabel: 'Schedule a Visit',
    paymentTitle: 'Direct Booking / Pay on Agreement',
    paymentSubtitle:
      'কোনো অনলাইন পেমেন্ট প্রয়োজন নেই — বুকিং রিকোয়েস্ট পাঠালে সরাসরি যোগাযোগ করে রুম/ভিজিট কনফার্ম করা হবে।',
    modalTitle: 'Rent Booking Confirmation',
    secondaryModalTitle: 'Schedule a Visit',
    submitLabel: 'Confirm Rent Booking',
    successTitle: 'Rent Booking Submitted!',
    showsQuantity: false,
  },
  service: {
    kind: 'service',
    primaryLabel: 'Book Service',
    secondaryLabel: 'Ask a Question',
    paymentTitle: 'Pay at Venue / Direct Confirmation',
    paymentSubtitle:
      'কোনো অনলাইন পেমেন্ট গেটওয়ে নেই — রিকোয়েস্ট সাবমিট করলে আমাদের প্রতিনিধি যোগাযোগ করে সময় ও সেবা কনফার্ম করবেন।',
    modalTitle: 'Service Booking Request',
    secondaryModalTitle: 'Ask a Question',
    submitLabel: 'Confirm Booking',
    successTitle: 'Booking Request Submitted!',
    showsQuantity: false,
  },
  property: {
    kind: 'property',
    primaryLabel: 'Book Property',
    secondaryLabel: 'Schedule Site Visit',
    paymentTitle: 'Direct Booking / Official Agreement',
    paymentSubtitle:
      'কোনো অনলাইন পেমেন্ট গেটওয়ে নেই — বুকিং রিকোয়েস্ট পাঠালে আমাদের সেলস টিম সরাসরি যোগাযোগ করে পরবর্তী ধাপ সম্পন্ন করবে।',
    modalTitle: 'Property Booking Request',
    secondaryModalTitle: 'Schedule Site Visit',
    submitLabel: 'Confirm Booking',
    successTitle: 'Booking Request Received!',
    showsQuantity: false,
  },
}

export function resolveListingActionKind(input: FlowInput): ListingActionKind {
  const specType = input.specProductType?.toLowerCase() ?? ''

  if (
    input.status === 'RENT' ||
    input.status === 'RENTED' ||
    input.commerceMode === 'RENT'
  ) {
    return 'rent'
  }

  if (specType === 'property' || specType === 'project' || input.commerceMode === 'INSTALLMENT') return 'property'
  if (specType === 'service') return 'service'

  if (
    input.type === 'PHYSICAL' ||
    input.type === 'DIGITAL' ||
    input.commerceMode === 'PHYSICAL' ||
    input.commerceMode === 'DIGITAL' ||
    specType === 'physical' ||
    specType === 'digital'
  ) {
    return 'product'
  }

  return 'property'
}

export function getListingFlowConfig(input: FlowInput): ListingFlowConfig {
  const kind = resolveListingActionKind(input)
  const base = FLOW_TEMPLATES[kind]
  const confirmPrice = kind === 'product' && (
    input.priceMin <= 0 || input.priceType === 'contact_for_price' ||
    input.priceType === 'starting_from' || (input.priceMax ?? 0) > input.priceMin ||
    input.type === 'DIGITAL' || input.commerceMode === 'DIGITAL' || input.specProductType === 'digital'
  )
  const isUnavailable = input.status === 'SOLD' || input.status === 'RENTED'
  const unavailableLabel =
    input.status === 'SOLD'
      ? 'Sold Out'
      : input.status === 'RENTED'
        ? 'Currently Rented'
        : null

  return {
    ...base,
    ...(kind === 'property' && input.commerceMode === 'INSTALLMENT' ? { primaryLabel: 'Book on Installment' } : {}),
    ...(confirmPrice ? {
      paymentTitle: 'Price confirmation after order',
      paymentSubtitle: 'এখনই অনলাইনে অর্ডার দিন। আমাদের টিম আপনার সঙ্গে দাম ও পেমেন্টের পদ্ধতি নিশ্চিত করবে। এখন কোনো টাকা দিতে হবে না।',
      modalTitle: 'Place your order',
      successTitle: 'Order received · Price confirmation pending',
    } : {}),
    confirmPrice,
    isUnavailable,
    unavailableLabel,
  }
}

export function listingFlowFor(item: Omit<FlowInput, 'specProductType' | 'priceType'> & { dynamicSpecs?: unknown }) {
  const specs = item.dynamicSpecs as Record<string, unknown> | null
  return getListingFlowConfig({
    ...item,
    specProductType: typeof specs?.productType === 'string' ? specs.productType : null,
    priceType: typeof specs?.priceType === 'string' ? specs.priceType : null,
  })
}
