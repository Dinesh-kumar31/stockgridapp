/**
 * Generates a printable invoice HTML and opens it in a new window for PDF download.
 * Uses the browser's native print dialog (Save as PDF).
 */

interface InvoiceItem {
  product?: { name: string; sku?: string }
  quantity: number
  unitPrice: string | number
  total: string | number
}

interface InvoicePayment {
  amount: string | number
  method: string
  paidAt: string
  user?: { name: string }
}

interface InvoiceData {
  invoiceNumber: string
  createdAt: string
  dueDate?: string | null
  status: string
  customer: {
    name: string
    phone?: string
    email?: string
    address?: string
  }
  order?: {
    orderNumber: string
    items: InvoiceItem[]
    discountAmount?: string | number
    notes?: string
  }
  subtotal: string | number
  taxRate: string | number
  taxAmount: string | number
  total: string | number
  payments?: InvoicePayment[]
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function formatCurrency(value: string | number): string {
  return `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function generateInvoicePDF(invoice: InvoiceData) {
  const totalPaid = (invoice.payments ?? []).reduce(
    (sum, p) => sum + Number(p.amount),
    0
  )
  const balance = Number(invoice.total) - totalPaid
  const discount = Number(invoice.order?.discountAmount ?? 0)

  const statusBadge =
    invoice.status === "PAID"
      ? '<span style="background:#dcfce7;color:#15803d;padding:4px 12px;border-radius:4px;font-weight:600;font-size:12px;">PAID</span>'
      : invoice.status === "PARTIAL"
        ? '<span style="background:#fef3c7;color:#b45309;padding:4px 12px;border-radius:4px;font-weight:600;font-size:12px;">PARTIAL</span>'
        : '<span style="background:#fee2e2;color:#b91c1c;padding:4px 12px;border-radius:4px;font-weight:600;font-size:12px;">UNPAID</span>'

  const itemRows = (invoice.order?.items ?? [])
    .map(
      (item, i) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;">${i + 1}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;">
          <strong>${item.product?.name ?? "Unknown"}</strong>
          ${item.product?.sku ? `<br><span style="color:#6b7280;font-size:11px;">${item.product.sku}</span>` : ""}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;text-align:right;">${formatCurrency(item.unitPrice)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:600;">${formatCurrency(item.total)}</td>
      </tr>`
    )
    .join("")

  const paymentRows = (invoice.payments ?? [])
    .map(
      (p) => `
      <tr>
        <td style="padding:6px 12px;border-bottom:1px solid #f1f5f9;">${formatDate(p.paidAt)}</td>
        <td style="padding:6px 12px;border-bottom:1px solid #f1f5f9;">${p.method}</td>
        <td style="padding:6px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:600;color:#059669;">${formatCurrency(p.amount)}</td>
        <td style="padding:6px 12px;border-bottom:1px solid #f1f5f9;">${p.user?.name ?? "—"}</td>
      </tr>`
    )
    .join("")

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice ${invoice.invoiceNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; padding: 40px; max-width: 800px; margin: 0 auto; }
    @media print {
      body { padding: 20px; }
      .no-print { display: none !important; }
    }
    table { width: 100%; border-collapse: collapse; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .company { font-size: 24px; font-weight: 700; color: #0f172a; }
    .invoice-title { font-size: 28px; font-weight: 700; color: #6366f1; text-align: right; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px; }
    .meta-box h4 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #6b7280; margin-bottom: 6px; }
    .meta-box p { font-size: 13px; line-height: 1.6; }
    .items-table th { background: #f8fafc; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; border-bottom: 2px solid #e2e8f0; }
    .totals { margin-left: auto; width: 280px; margin-top: 20px; }
    .totals tr td { padding: 6px 12px; font-size: 13px; }
    .totals tr.total-row td { border-top: 2px solid #1e293b; padding-top: 10px; font-size: 16px; font-weight: 700; }
    .payments-section { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
    .payments-section h3 { font-size: 14px; font-weight: 600; margin-bottom: 10px; }
    .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8; }
    .print-bar { position: fixed; top: 0; left: 0; right: 0; background: #f8fafc; border-bottom: 1px solid #e2e8f0; padding: 10px 20px; display: flex; align-items: center; justify-content: flex-end; gap: 12px; z-index: 100; }
    .print-btn { background: #6366f1; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; }
    .print-btn:hover { background: #4f46e5; }
    .print-tip { font-size: 12px; color: #64748b; }
    .balance-due { background: #fef2f2; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
    .balance-paid { background: #f0fdf4; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="print-bar no-print">
    <span class="print-tip">💡 Choose "Save as PDF" in print dialog to download</span>
    <button class="print-btn" onclick="window.print()">🖨 Print / Save as PDF</button>
  </div>
  <div style="height:50px;"></div>

  <!-- Header -->
  <div class="header">
    <div>
      <div class="company">StockGrid</div>
      <p style="color:#6b7280;font-size:12px;margin-top:4px;">Business Management System</p>
    </div>
    <div style="text-align:right;">
      <div class="invoice-title">INVOICE</div>
      <p style="font-size:14px;font-weight:600;margin-top:4px;">${invoice.invoiceNumber}</p>
      <div style="margin-top:8px;">${statusBadge}</div>
    </div>
  </div>

  <!-- Meta info -->
  <div class="meta-grid">
    <div class="meta-box">
      <h4>Bill To</h4>
      <p>
        <strong>${invoice.customer.name}</strong><br>
        ${invoice.customer.phone ? `Phone: ${invoice.customer.phone}<br>` : ""}
        ${invoice.customer.email ? `Email: ${invoice.customer.email}<br>` : ""}
        ${invoice.customer.address ? `${invoice.customer.address}` : ""}
      </p>
    </div>
    <div class="meta-box" style="text-align:right;">
      <h4>Invoice Details</h4>
      <p>
        <strong>Date:</strong> ${formatDate(invoice.createdAt)}<br>
        ${invoice.dueDate ? `<strong>Due Date:</strong> ${formatDate(invoice.dueDate)}<br>` : ""}
        ${invoice.order ? `<strong>Order:</strong> ${invoice.order.orderNumber}<br>` : ""}
      </p>
    </div>
  </div>

  <!-- Items table -->
  <table class="items-table">
    <thead>
      <tr>
        <th style="width:40px;">#</th>
        <th>Item</th>
        <th style="text-align:center;width:60px;">Qty</th>
        <th style="text-align:right;width:100px;">Unit Price</th>
        <th style="text-align:right;width:100px;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows || '<tr><td colspan="5" style="padding:20px;text-align:center;color:#94a3b8;">No items</td></tr>'}
    </tbody>
  </table>

  <!-- Totals -->
  <table class="totals">
    <tbody>
      <tr>
        <td>Subtotal</td>
        <td style="text-align:right;">${formatCurrency(invoice.subtotal)}</td>
      </tr>
      ${discount > 0 ? `<tr><td>Discount</td><td style="text-align:right;color:#dc2626;">−${formatCurrency(discount)}</td></tr>` : ""}
      ${Number(invoice.taxAmount) > 0 ? `<tr><td>Tax (${Number(invoice.taxRate).toFixed(1)}%)</td><td style="text-align:right;">${formatCurrency(invoice.taxAmount)}</td></tr>` : ""}
      <tr class="total-row">
        <td>Total</td>
        <td style="text-align:right;">${formatCurrency(invoice.total)}</td>
      </tr>
    </tbody>
  </table>

  <!-- Balance -->
  ${
    invoice.status === "PAID"
      ? `<div class="balance-paid"><span style="font-weight:600;color:#059669;">✓ Fully Paid</span><span style="font-weight:700;color:#059669;">${formatCurrency(invoice.total)}</span></div>`
      : `<div class="balance-due"><span style="font-weight:600;color:#dc2626;">Balance Due</span><span style="font-weight:700;color:#dc2626;font-size:18px;">${formatCurrency(balance)}</span></div>`
  }

  <!-- Payment history -->
  ${
    (invoice.payments ?? []).length > 0
      ? `
    <div class="payments-section">
      <h3>Payment History</h3>
      <table>
        <thead>
          <tr>
            <th style="padding:6px 12px;text-align:left;font-size:11px;color:#64748b;border-bottom:1px solid #e2e8f0;">Date</th>
            <th style="padding:6px 12px;text-align:left;font-size:11px;color:#64748b;border-bottom:1px solid #e2e8f0;">Method</th>
            <th style="padding:6px 12px;text-align:right;font-size:11px;color:#64748b;border-bottom:1px solid #e2e8f0;">Amount</th>
            <th style="padding:6px 12px;text-align:left;font-size:11px;color:#64748b;border-bottom:1px solid #e2e8f0;">Recorded By</th>
          </tr>
        </thead>
        <tbody>${paymentRows}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:8px 12px;font-weight:600;">Total Paid</td>
            <td style="padding:8px 12px;text-align:right;font-weight:700;color:#059669;">${formatCurrency(totalPaid)}</td>
            <td></td>
          </tr>
        </tfoot>
      </table>
    </div>`
      : ""
  }

  <!-- Notes -->
  ${invoice.order?.notes ? `<div style="margin-top:20px;padding:12px 16px;background:#f8fafc;border-radius:8px;font-size:12px;"><strong>Notes:</strong> ${invoice.order.notes}</div>` : ""}

  <!-- Footer -->
  <div class="footer">
    <p>Thank you for your business!</p>
    <p style="margin-top:4px;">Generated by StockGrid · ${formatDate(new Date().toISOString())}</p>
  </div>
</body>
</html>`

  const printWindow = window.open("", "_blank")
  if (printWindow) {
    printWindow.document.write(html)
    printWindow.document.close()
  }
}
