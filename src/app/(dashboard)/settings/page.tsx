"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Save, Building2, Receipt, AlertTriangle, Loader2, CheckCircle2 } from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

export default function SettingsPage() {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  // Company Info
  const [companyName, setCompanyName] = useState("")
  const [companyAddress, setCompanyAddress] = useState("")
  const [companyPhone, setCompanyPhone] = useState("")
  const [companyGST, setCompanyGST] = useState("")

  // Tax Configuration
  const [gstRate, setGstRate] = useState(18)
  const [enableIGST, setEnableIGST] = useState(false)

  // Invoice Settings
  const [invoicePrefix, setInvoicePrefix] = useState("INV-")
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState(1001)
  const [invoiceTerms, setInvoiceTerms] = useState("")

  // Inventory Settings
  const [lowStockThreshold, setLowStockThreshold] = useState(10)
  const [criticalStockThreshold, setCriticalStockThreshold] = useState(3)

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((json) => {
        const s = json.data
        if (s) {
          setCompanyName(s.companyName ?? "")
          setCompanyAddress(s.companyAddress ?? "")
          setCompanyPhone(s.companyPhone ?? "")
          setCompanyGST(s.companyGST ?? "")
          setGstRate(s.gstRate ?? 18)
          setEnableIGST(s.enableIGST ?? false)
          setInvoicePrefix(s.invoicePrefix ?? "INV-")
          setNextInvoiceNumber(s.nextInvoiceNumber ?? 1001)
          setInvoiceTerms(s.invoiceTerms ?? "")
          setLowStockThreshold(s.lowStockThreshold ?? 10)
          setCriticalStockThreshold(s.criticalStockThreshold ?? 3)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName, companyAddress, companyPhone, companyGST,
        gstRate, enableIGST,
        invoicePrefix, nextInvoiceNumber, invoiceTerms,
        lowStockThreshold, criticalStockThreshold,
      }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  if (loading) {
    return <PageLoader message="Loading settings..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure business, tax, invoicing, and inventory defaults
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Company Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4" /> Company Information
            </CardTitle>
            <CardDescription>Your business details shown on invoices</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>GST Number</Label>
              <Input value={companyGST} onChange={(e) => setCompanyGST(e.target.value)} placeholder="33AABCT1234A1ZA" />
            </div>
          </CardContent>
        </Card>

        {/* Tax Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="size-4" /> Tax Configuration
            </CardTitle>
            <CardDescription>GST rates applied to invoices</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Default GST Rate (%)</Label>
                <Input type="number" min={0} max={28} value={gstRate} onChange={(e) => setGstRate(Number(e.target.value))} />
              </div>
              <div className="flex items-end gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableIGST}
                    onChange={(e) => setEnableIGST(e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <span className="text-sm">Enable IGST (inter-state)</span>
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="size-4" /> Invoice Settings
            </CardTitle>
            <CardDescription>Invoice numbering and defaults</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Invoice Prefix</Label>
                <Input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Next Invoice Number</Label>
                <Input type="number" min={1} value={nextInvoiceNumber} onChange={(e) => setNextInvoiceNumber(Number(e.target.value))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Default Payment Terms</Label>
              <Input value={invoiceTerms} onChange={(e) => setInvoiceTerms(e.target.value)} />
            </div>
            <p className="text-xs text-muted-foreground">
              Preview: <span className="font-mono font-medium">{invoicePrefix}{nextInvoiceNumber}</span>
            </p>
          </CardContent>
        </Card>

        {/* Inventory Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="size-4" /> Inventory Alerts
            </CardTitle>
            <CardDescription>Threshold values for stock level warnings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Low Stock Threshold</Label>
                <Input type="number" min={1} value={lowStockThreshold} onChange={(e) => setLowStockThreshold(Number(e.target.value))} />
                <p className="text-xs text-muted-foreground">Yellow warning when stock falls below this</p>
              </div>
              <div className="space-y-2">
                <Label>Critical Stock Threshold</Label>
                <Input type="number" min={0} value={criticalStockThreshold} onChange={(e) => setCriticalStockThreshold(Number(e.target.value))} />
                <p className="text-xs text-muted-foreground">Red alert when stock falls below this</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Separator />

        <div className="flex items-center justify-end gap-3">
          {saved && (
            <span className="flex items-center gap-1 text-sm text-emerald-600">
              <CheckCircle2 className="size-4" /> Settings saved
            </span>
          )}
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
            Save Settings
          </Button>
        </div>
      </form>
    </div>
  )
}
