import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { cn } from "cn"
import type { ReactNode } from "react"

type SiteHeaderProps = {
  title: string
  actions?: ReactNode
  className?: string
  sticky?: boolean
}

export function SiteHeader({
  title,
  actions,
  className,
  sticky = true,
}: SiteHeaderProps) {
  return (
    <header
      className={cn(
        "z-40 flex h-12 w-full shrink-0 items-center border-b bg-background",
        sticky && "sticky top-0",
        className
      )}
    >
      <div className="flex h-full w-full min-w-0 items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="truncate text-base font-medium">{title}</h1>
        {actions ? (
          <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  )
}
