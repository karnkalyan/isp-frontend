"use client"

import { useParams } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CustomerProfile } from "@/components/customers/customer-profile"
import { useAuth } from "@/contexts/AuthContext"

export default function CustomerDetailsPage() {
  const params = useParams()
  const id = String(params?.id || "")
  const { hasPermission } = useAuth()

  const actions = [
    ...(hasPermission("customer_edit_profile")
      ? [{ label: "Edit Profile", href: `/customers/${id}/edit` }]
      : []),
    { label: "Back to Customers", href: "/customers/all" },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Customer Profile"
          description="View and manage customer details"
          actions={actions}
        />

        <CustomerProfile customerId={id} />
      </div>
    </DashboardLayout>
  )
}
