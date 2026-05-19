"use client"

import { useState } from "react"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet"
import { Sidebar } from "@/components/layout/sidebar"

export function MobileNav() {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* The hamburger button — only visible on mobile (parent hides it on lg:) */}
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <Menu className="size-5" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>

      {/* The slide-out panel */}
      <SheetContent side="left" className="w-72 p-0 bg-sidebar border-sidebar-border" showCloseButton={false}>
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        {/* Reuse the exact same Sidebar component */}
        <Sidebar onLinkClick={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}