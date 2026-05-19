"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import { AgGridReact } from "ag-grid-react"
import {
  AllCommunityModule,
  type ColDef,
  type GridReadyEvent,
  type ITextFilterParams,
  type INumberFilterParams,
  themeQuartz,
} from "ag-grid-community"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"

// Custom theme that integrates with our design system
const stockGridTheme = themeQuartz.withParams({
  borderRadius: 8,
  headerFontWeight: 600,
  fontSize: 14,
  headerFontSize: 13,
  rowBorder: { color: "oklch(0.922 0.004 286.32)" },
  borderColor: "oklch(0.922 0.004 286.32)",
  headerBackgroundColor: "oklch(0.967 0.003 264.542)",
  oddRowBackgroundColor: "oklch(0.985 0.002 247.858)",
  rowHoverColor: "oklch(0.958 0.009 264.542)",
  accentColor: "oklch(0.488 0.243 264.376)",
})

interface DataGridProps<TData> {
  rowData: TData[]
  columnDefs: ColDef<TData>[]
  // Quick filter (global search across all columns)
  quickFilter?: boolean
  quickFilterPlaceholder?: string
  // Grid height
  height?: number | string
  // Pagination
  pagination?: boolean
  paginationPageSize?: number
  // Row selection
  rowSelection?: "single" | "multiple"
  // Callbacks
  onRowClicked?: (data: TData) => void
  // AG Grid default col definition overrides
  defaultColDef?: ColDef<TData>
}

/**
 * Reusable AG Grid wrapper with our design system theme.
 * Provides: per-column filters, sorting, resizing, pagination, quick search — all free.
 */
export function DataGrid<TData>({
  rowData,
  columnDefs,
  quickFilter = true,
  quickFilterPlaceholder = "Search across all columns...",
  height = 540,
  pagination = true,
  paginationPageSize = 20,
  rowSelection,
  onRowClicked,
  defaultColDef: defaultColDefOverride,
}: DataGridProps<TData>) {
  const gridRef = useRef<AgGridReact<TData>>(null)
  const [quickFilterText, setQuickFilterText] = useState("")

  // Sensible defaults: sortable, resizable, with text filter on each column
  const defaultColDef = useMemo<ColDef<TData>>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      floatingFilter: true, // Shows filter inputs below each column header
      minWidth: 100,
      filterParams: {
        buttons: ["reset"],
        closeOnApply: true,
      } satisfies ITextFilterParams | INumberFilterParams,
      ...defaultColDefOverride,
    }),
    [defaultColDefOverride]
  )

  const onGridReady = useCallback((params: GridReadyEvent<TData>) => {
    // Auto-size columns to fit container on first render
    params.api.sizeColumnsToFit()
  }, [])

  return (
    <div className="space-y-3">
      {/* Quick filter search bar */}
      {quickFilter && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={quickFilterPlaceholder}
            value={quickFilterText}
            onChange={(e) => setQuickFilterText(e.target.value)}
            className="h-10 rounded-lg border-border bg-muted/50 pl-10 text-sm shadow-none focus-visible:bg-background"
          />
        </div>
      )}

      {/* AG Grid */}
      <div
        className="overflow-hidden rounded-xl border shadow-sm"
        style={{ height }}
      >
        <AgGridReact<TData>
          ref={gridRef}
          modules={[AllCommunityModule]}
          theme={stockGridTheme}
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={quickFilterText}
          pagination={pagination}
          paginationPageSize={paginationPageSize}
          paginationPageSizeSelector={[10, 20, 50, 100]}
          rowSelection={rowSelection ? { mode: rowSelection === "single" ? "singleRow" : "multiRow" } : undefined}
          onRowClicked={
            onRowClicked
              ? (event) => {
                  if (event.data) onRowClicked(event.data)
                }
              : undefined
          }
          onGridReady={onGridReady}
          animateRows={true}
          suppressCellFocus={true}
        />
      </div>
    </div>
  )
}
