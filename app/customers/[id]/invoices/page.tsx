"use client"

import { useParams, useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CustomerProfile } from "@/components/customers/customer-profile"

export default function CustomerInvoicesPage() {
  const params = useParams()
  const router = useRouter()
  const id = String(params?.id || "")

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Customer Invoices & Billing"
          description="View and manage invoices, orders, and billing history for this customer"
          actions={[
            {
              label: "Customer Profile",
              href: `/customers/${id}`,
            },
            {
              label: "Back to Customers",
              onClick: () => {
                const saved = typeof window !== "undefined" ? sessionStorage.getItem("customers_return_url") : null
                if (saved) router.push(saved)
                else if (typeof window !== "undefined" && window.history.length > 1) router.back()
                else router.push("/customers/all")
              },
            },
          ]}
        />

        <CustomerProfile customerId={id} defaultTab="billing" />
      </div>
    </DashboardLayout>
  )
}
