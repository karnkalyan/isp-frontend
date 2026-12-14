"use client"

import { useEffect, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { BranchSettings } from "@/components/branch/branch-settings"
import { Building } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"

export default function BranchSettingsPage() {
  const routeParams = useParams()
  const router = useRouter()
  const { user, loading } = useAuth()
  const branchId = Number(routeParams?.id)

  const isGlobal = useMemo(() => {
    if (!user) return false
    const roleStr = typeof user.role === 'string' ? user.role : (user.role?.name || '')
    const roleName = roleStr.toLowerCase()
    return roleName === 'administrator' || 
           roleName === 'admin' || 
           roleName === 'isp_admin' || 
           roleName === 'super admin' || 
           roleName.startsWith('global')
  }, [user])

  useEffect(() => {
    if (!loading && !isGlobal) {
      router.replace("/")
    }
  }, [isGlobal, loading, router])

  if (loading || !isGlobal) {
    return null
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <PageHeader
          title="Branch Settings"
          description="Manage operational settings for this branch"
          icon={Building}
          breadcrumbs={[
            { label: "Dashboard", href: "/" },
            { label: "Branches", href: "/branch" },
            { label: "Settings", href: `/branch/${branchId || ""}/settings` },
          ]}
        />
        {branchId && !Number.isNaN(branchId) ? (
          <BranchSettings branchId={branchId} />
        ) : (
          <div className="text-sm text-muted-foreground">Invalid branch ID.</div>
        )}
      </div>
    </DashboardLayout>
  )
}
