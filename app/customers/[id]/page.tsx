"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CustomerProfile } from "@/components/customers/customer-profile"
import { useAuth } from "@/contexts/AuthContext"

export default function CustomerDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const id = String(params?.id || "")
  const { hasPermission } = useAuth()
  const [returnUrl, setReturnUrl] = useState("/customers/all")

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("customers_return_url")
      if (saved) setReturnUrl(saved)
    }
  }, [])

  const actions = [
    ...(hasPermission("customer_edit_profile")
      ? [{ label: "Edit Profile", href: `/customers/${id}/edit` }]
      : []),
    {
      label: "Back to Customers",
      onClick: () => {
        if (typeof window !== "undefined" && sessionStorage.getItem("customers_return_url")) {
          router.push(returnUrl)
        } else if (typeof window !== "undefined" && window.history.length > 1) {
          router.back()
        } else {
          router.push("/customers/all")
        }
      },
    },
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
