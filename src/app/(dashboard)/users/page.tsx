"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { User, Role } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { DataGrid } from "@/components/shared/data-table"
import { UserFormDialog } from "@/components/shared/user-form-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Plus, Pencil, Shield, UserCheck, Loader2 } from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

export default function UsersPage() {
  const [usersList, setUsersList] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)

  const fetchUsers = useCallback(() => {
    fetch("/api/users")
      .then((res) => res.json())
      .then((json) => setUsersList(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const adminCount = usersList.filter((u) => u.role === "ADMIN").length
  const activeCount = usersList.filter((u) => u.isActive).length

  async function handleSave(data: { name: string; email: string; role: Role }) {
    if (editingUser) {
      await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    } else {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, password: "changeme123" }),
      })
    }
    setEditingUser(null)
    fetchUsers()
  }

  async function toggleActive(user: User) {
    await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive }),
    })
    fetchUsers()
  }

  const columnDefs = useMemo<ColDef<User>[]>(
    () => [
      {
        field: "name",
        headerName: "Name",
        filter: "agTextColumnFilter",
        cellClass: "font-medium",
        flex: 1.5,
        minWidth: 150,
      },
      {
        field: "email",
        headerName: "Email",
        filter: "agTextColumnFilter",
        flex: 1.5,
        minWidth: 180,
      },
      {
        field: "role",
        headerName: "Role",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<User>) => {
          const isAdmin = params.value === "ADMIN"
          return (
            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${isAdmin ? "bg-purple-50 text-purple-700" : "bg-blue-50 text-blue-700"}`}>
              <Shield className="size-3" />
              {isAdmin ? "Admin" : "Staff"}
            </span>
          )
        },
        flex: 0.7,
        minWidth: 100,
      },
      {
        field: "isActive",
        headerName: "Status",
        filter: "agTextColumnFilter",
        valueGetter: (params) => (params.data?.isActive ? "Active" : "Inactive"),
        cellRenderer: (params: CustomCellRendererProps<User>) => {
          const isActive = params.value === "Active"
          return (
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${isActive ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"}`}>
              {params.value}
            </span>
          )
        },
        flex: 0.7,
        minWidth: 90,
      },
      {
        field: "createdAt",
        headerName: "Joined",
        filter: "agTextColumnFilter",
        valueFormatter: (params) => params.value ? new Date(params.value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        flex: 0.7,
        minWidth: 100,
      },
      {
        headerName: "Actions",
        sortable: false,
        filter: false,
        resizable: false,
        floatingFilter: false,
        cellRenderer: (params: CustomCellRendererProps<User>) => {
          if (!params.data) return null
          return (
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 cursor-pointer"
                    onClick={() => { setEditingUser(params.data!); setFormOpen(true) }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Edit user</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 cursor-pointer"
                    onClick={() => toggleActive(params.data!)}
                  >
                    <UserCheck className={`size-3.5 ${params.data.isActive ? "text-emerald-600" : "text-zinc-400"}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{params.data.isActive ? "Deactivate user" : "Activate user"}</TooltipContent>
              </Tooltip>
            </div>
          )
        },
        flex: 0.5,
        minWidth: 90,
      },
    ],
    []
  )

  if (loading) {
    return <PageLoader message="Loading users..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Manage admin and staff accounts ({activeCount} active, {adminCount} admins)
          </p>
        </div>
        <Button onClick={() => { setEditingUser(null); setFormOpen(true) }}>
          <Plus className="mr-2 size-4" />
          Add User
        </Button>
      </div>

      <DataGrid
        rowData={usersList}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search users..."
        height="calc(100vh - 240px)"
        pagination={false}
      />

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editingUser}
        onSave={handleSave}
      />
    </div>
  )
}
