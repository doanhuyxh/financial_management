"use client"

import Link from "next/link"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/shadcn/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/shadcn/ui/sidebar"
import { useAppSelector } from "@/libs/redux/redux"
import { selectPathname } from "@/libs/redux/navigationSlice"
import { ChevronRightIcon } from "lucide-react"

export function NavMain({
  items,
}: {
  items: {
    title: string
    group?: string
    url: string
    icon?: React.ReactNode
    isActive?: boolean
    childPages?: {
      title: string
      url: string
    }[]
    items?: {
      title: string
      url: string
    }[]
  }[]
}) {
  const pathname = useAppSelector(selectPathname)
  const { isMobile, setOpenMobile } = useSidebar()

  const isPathActive = (url: string) => {
    if (!url || url === "#") {
      return false
    }

    return pathname === url || pathname.startsWith(`${url}/`)
  }

  const closeMobileSidebar = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  // Gom mục liền nhau cùng `group` thành một SidebarGroup có nhãn (plan 25 P11)
  const groups: { label?: string; items: typeof items }[] = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last.label === item.group) last.items.push(item)
    else groups.push({ label: item.group, items: [item] })
  }

  const renderItem = (item: (typeof items)[number]) => {
          const hasSubItems = Boolean(item.items?.length)
          const hasActiveSubItem = Boolean(item.items?.some((subItem) => isPathActive(subItem.url)))
          const hasActiveChildPage = Boolean(item.childPages?.some((page) => isPathActive(page.url)))
          const isItemActive = hasActiveSubItem || hasActiveChildPage || isPathActive(item.url)

          if (!hasSubItems) {
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild tooltip={item.title} isActive={isItemActive}>
                  <Link href={item.url} onClick={closeMobileSidebar}>
                    {item.icon}
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          }

          return (
            <Collapsible
              key={`${item.title}-${pathname}`}
              asChild
              defaultOpen={isItemActive}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip={item.title} isActive={isItemActive} className="cursor-pointer">
                    {item.icon}
                    <span>{item.title}</span>
                    <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.title}>
                        <SidebarMenuSubButton asChild isActive={isPathActive(subItem.url)}>
                          <Link href={subItem.url} onClick={closeMobileSidebar}>
                            <span>{subItem.title}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          )
  }

  return (
    <>
      {groups.map((group, index) => (
        <SidebarGroup key={group.label ?? index} className={index > 0 ? "pt-0" : undefined}>
          {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
          <SidebarMenu>{group.items.map(renderItem)}</SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  )
}
