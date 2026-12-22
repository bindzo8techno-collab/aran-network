"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandMark from "@/public/ARAN_NETWORK_logo.png";
import { buttonVariants } from "@/components/ui/button";
import {
  ArrowUpRight,
  FileText,
  Folders,
  LayoutDashboard,
  Plus,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";

const blogLinks = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Posts", href: "/dashboard/posts", icon: FileText },
  { title: "Categories", href: "/dashboard/categories", icon: Folders },
];

export function AppSidebar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-4 px-3 pt-4 pb-3 group-data-[collapsible=icon]:px-1">
        <Link
          href="/dashboard"
          className="flex min-h-12 items-center gap-3 rounded-lg px-1 transition-opacity hover:opacity-80 group-data-[collapsible=icon]:justify-center"
          aria-label="Aran Network blog dashboard"
        >
          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white shadow-sm">
            <Image
              src={BrandMark}
              alt=""
              className="size-full origin-top scale-[1.35] object-cover object-top"
              preload
            />
          </span>
          <span className="grid min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold tracking-tight">
              Aran Network
            </span>
            <span className="truncate text-xs text-muted-foreground">
              Blog Studio
            </span>
          </span>
        </Link>
        <Link
          href="/dashboard/posts/new"
          aria-label="Create a new post"
          title="Create a new post"
          className={buttonVariants({
            variant: "default",
            size: "lg",
            className:
              "w-full justify-start shadow-sm group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2",
          })}
        >
          <Plus aria-hidden="true" data-icon="inline-start" />
          <span className="group-data-[collapsible=icon]:hidden">New post</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Manage content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {blogLinks.map(({ title, href, icon: Icon }) => {
                const isActive =
                  pathname === href ||
                  (href !== "/dashboard" && pathname.startsWith(`${href}/`));

                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      render={<Link href={href} />}
                      size="lg"
                      isActive={isActive}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={title}
                      tooltip={title}
                    >
                      <Icon aria-hidden="true" />
                      <span className="group-data-[collapsible=icon]:hidden">
                        {title}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarSeparator />
        <div className="flex min-w-0 items-center gap-2 rounded-xl border bg-background p-2 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold uppercase text-muted-foreground">
            {user.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("") || "A"}
          </span>
          <span className="grid min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-medium">{user.name}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
          <SignOutButton />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/" />} size="lg" aria-label="Visit website" tooltip="Visit website">
              <ArrowUpRight aria-hidden="true" />
              <span className="group-data-[collapsible=icon]:hidden">Visit website</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
