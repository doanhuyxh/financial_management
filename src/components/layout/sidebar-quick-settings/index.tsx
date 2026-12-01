"use client";

import { MoonStar, RefreshCw, SunMedium } from "lucide-react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useThemeToggle } from "@/components/layout/theme-toggle";
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/shadcn/ui/sidebar";
import { cn } from "@/libs/shadcn/utils";

/**
 * Mobile: "Làm mới dữ liệu" và đổi giao diện sáng/tối ở chân menu "Thêm", vì header mobile chỉ giữ
 * nút ẩn số dư (plan 25 P1). Desktop đã có hai nút này trên header nên không render.
 */
export default function SidebarQuickSettings() {
    const { isMobile } = useSidebar();
    const queryClient = useQueryClient();
    const fetching = useIsFetching() > 0;
    const { currentTheme, toggleTheme } = useThemeToggle();

    if (!isMobile) return null;

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton
                    disabled={fetching}
                    onClick={() => queryClient.invalidateQueries({ refetchType: "active" })}
                >
                    <RefreshCw className={cn(fetching && "animate-spin")} />
                    <span>{fetching ? "Đang làm mới…" : "Làm mới dữ liệu"}</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
                <SidebarMenuButton aria-pressed={currentTheme === "dark"} onClick={toggleTheme}>
                    {currentTheme === "dark" ? <SunMedium /> : <MoonStar />}
                    <span>{currentTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
