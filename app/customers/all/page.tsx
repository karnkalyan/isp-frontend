"use client"

import { Suspense, useEffect, useState } from "react"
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

  const buildFiltersFromQuery = (): CustomerFilterValues => ({
    ...defaultCustomerFilters,
    search: searchParams.get("search") || "",
    status: searchParams.get("status") || "all",
    onlineStatus: searchParams.get("onlineStatus") || "all",
    expiryFilter: searchParams.get("expiryFilter") || "all",
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
    packageId: searchParams.get("packageId") || "all",
    organizationId: searchParams.get("organizationId") || "all",
    branchId: searchParams.get("branchId") || "all",
    connectionType: searchParams.get("connectionType") || "all",
  })

  const [filters, setFilters] = useState<CustomerFilterValues>(buildFiltersFromQuery)

  useEffect(() => {
    setFilters(buildFiltersFromQuery())
  }, [searchParams])

  const handleResetFilters = () => {
    setFilters(defaultCustomerFilters)
    router.replace("/customers/all")
  }

  const actions = [
    ...(hasPermission("customers_create") && !hasPermission("customer_disable_add")
      ? [{ label: "Add Customer", href: "/customers/new" }]
      : []),
    ...(hasPermission("nav_customers_import")
      ? [{ label: "Import Customers", href: "/import?type=customers" }]
      : []),
    { label: "Export", href: "#" },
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
        onFilterChange={setFilters}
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
