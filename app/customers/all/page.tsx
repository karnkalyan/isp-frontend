"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CustomersList } from "@/components/customers/customers-list"
import {
  CustomerFilters,
  CustomerFilterValues,
  defaultCustomerFilters,
} from "@/components/customers/customer-filters"
import { useAuth } from "@/contexts/AuthContext"

function CustomersPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { hasPermission } = useAuth()
  const searchParamsKey = searchParams.toString()
  const lastWrittenQueryRef = useRef<string | null>(null)

  const buildFiltersFromQuery = (): CustomerFilterValues => ({
    ...defaultCustomerFilters,
    search: searchParams.get("search") || "",
    exactUsername: searchParams.get("exactUsername") || "",
    area: searchParams.get("area") || "",
    status: searchParams.get("status") || "all",
    onlineStatus: searchParams.get("onlineStatus") || "all",
    expiryFilter: searchParams.get("expiryFilter") || "all",
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
    packageId: searchParams.get("packageId") || "all",
    planId: searchParams.get("planId") || "all",
    duration: searchParams.get("duration") || "all",
    organizationId: searchParams.get("organizationId") || "all",
    branchId: searchParams.get("branchId") || "all",
    connectionType: searchParams.get("connectionType") || "all",
  })

  const [filters, setFilters] = useState<CustomerFilterValues>(buildFiltersFromQuery)

  useEffect(() => {
    if (lastWrittenQueryRef.current === searchParamsKey) {
      lastWrittenQueryRef.current = null
      return
    }
    setFilters(buildFiltersFromQuery())
  }, [searchParamsKey])

  const handleFiltersChange = (next: CustomerFilterValues) => {
    setFilters(next)
    const params = new URLSearchParams()
    if (next.search) params.set("search", next.search)
    if (next.exactUsername) params.set("exactUsername", next.exactUsername)
    if (next.area) params.set("area", next.area)
    if (next.status && next.status !== "all") params.set("status", next.status)
    if (next.onlineStatus && next.onlineStatus !== "all") params.set("onlineStatus", next.onlineStatus)
    if (next.expiryFilter && next.expiryFilter !== "all") params.set("expiryFilter", next.expiryFilter)
    if (next.from) params.set("from", next.from)
    if (next.to) params.set("to", next.to)
    if (next.packageId && next.packageId !== "all") params.set("packageId", next.packageId)
    if (next.planId && next.planId !== "all") params.set("planId", next.planId)
    if (next.duration && next.duration !== "all") params.set("duration", next.duration)
    if (next.organizationId && next.organizationId !== "all") params.set("organizationId", next.organizationId)
    if (next.branchId && next.branchId !== "all") params.set("branchId", next.branchId)
    if (next.connectionType && next.connectionType !== "all") params.set("connectionType", next.connectionType)
    const qs = params.toString()
    const targetUrl = qs ? `/customers/all?${qs}` : "/customers/all"
    if (typeof window !== "undefined") {
      sessionStorage.setItem("customers_return_url", targetUrl)
    }
    if (qs !== searchParamsKey) {
      lastWrittenQueryRef.current = qs
      router.replace(targetUrl, { scroll: false })
    }
  }

  const handleResetFilters = () => {
    setFilters(defaultCustomerFilters)
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("customers_return_url")
    }
    router.replace("/customers/all")
  }

  const actions = [
    ...(hasPermission("customers_create") && !hasPermission("customer_disable_add")
      ? [{ label: "Add Customer", href: "/customers/new" }]
      : []),
    ...(hasPermission("nav_customers_import")
      ? [{ label: "Import Customers", href: "/import?type=customers" }]
      : []),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Management"
        description="View and manage all customer accounts"
        actions={actions}
      />

      <CustomerFilters
        filters={filters}
        onFilterChange={handleFiltersChange}
        onReset={handleResetFilters}
      />
      <CustomersList
        filters={filters}
        onResetFilters={handleResetFilters}
      />
    </div>
  )
}

export default function CustomersPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading customers...</div>}>
        <CustomersPageContent />
      </Suspense>
    </DashboardLayout>
  )
}
