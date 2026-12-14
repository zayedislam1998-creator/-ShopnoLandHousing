-- CreateIndex
CREATE INDEX "User_referredById_idx" ON "User"("referredById");

-- CreateIndex
CREATE INDEX "User_role_isActive_createdAt_idx" ON "User"("role", "isActive", "createdAt");

-- CreateIndex
CREATE INDEX "Property_isPublished_isFeatured_sortOrder_createdAt_idx" ON "Property"("isPublished", "isFeatured", "sortOrder", "createdAt");

-- CreateIndex
CREATE INDEX "Property_isPublished_categoryId_idx" ON "Property"("isPublished", "categoryId");

-- CreateIndex
CREATE INDEX "Property_isPublished_city_idx" ON "Property"("isPublished", "city");

-- CreateIndex
CREATE INDEX "Property_categoryId_idx" ON "Property"("categoryId");

-- CreateIndex
CREATE INDEX "Property_agentId_idx" ON "Property"("agentId");

-- CreateIndex
CREATE INDEX "PropertyMedia_mediaId_idx" ON "PropertyMedia"("mediaId");

-- CreateIndex
CREATE INDEX "TeamMember_isActive_sortOrder_createdAt_idx" ON "TeamMember"("isActive", "sortOrder", "createdAt");

-- CreateIndex
CREATE INDEX "Testimonial_isActive_sortOrder_createdAt_idx" ON "Testimonial"("isActive", "sortOrder", "createdAt");

-- CreateIndex
CREATE INDEX "Inquiry_createdAt_idx" ON "Inquiry"("createdAt");

-- CreateIndex
CREATE INDEX "Inquiry_propertyId_idx" ON "Inquiry"("propertyId");

-- CreateIndex
CREATE INDEX "Review_status_createdAt_idx" ON "Review"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Deal_buyerUserId_status_idx" ON "Deal"("buyerUserId", "status");

-- CreateIndex
CREATE INDEX "Deal_propertyId_idx" ON "Deal"("propertyId");

-- CreateIndex
CREATE INDEX "Deal_closingAgentId_idx" ON "Deal"("closingAgentId");

-- CreateIndex
CREATE INDEX "Lease_unitId_status_idx" ON "Lease"("unitId", "status");

-- CreateIndex
CREATE INDEX "FinanceInvoice_leaseId_category_dueDate_idx" ON "FinanceInvoice"("leaseId", "category", "dueDate");

-- CreateIndex
CREATE INDEX "FinancePayment_invoiceId_idx" ON "FinancePayment"("invoiceId");

-- CreateIndex
CREATE INDEX "FinancePayment_paidAt_idx" ON "FinancePayment"("paidAt");

-- CreateIndex
CREATE INDEX "Expense_buildingId_idx" ON "Expense"("buildingId");

-- CreateIndex
CREATE INDEX "Expense_incurredAt_idx" ON "Expense"("incurredAt");
