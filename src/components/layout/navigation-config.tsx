import type { ReactNode } from "react"
import {
    CreditCardIcon,
    LandmarkIcon,
    LayoutGridIcon,
    PiggyBankIcon,
    FileTextIcon,
    ReceiptIcon,
    ScanQrCodeIcon,
    RefreshCwIcon,
    SettingsIcon,
    TagsIcon,
    WalletIcon,
} from "lucide-react"
import { MENU_KEY } from "@/libs/constants/menuKey"
export type SidebarTeam = {
    name: string
    logo: ReactNode
}

export type SidebarNavMainItem = {
    title: string
    /** Nhóm trong menu (plan 25 P11); các mục cùng nhóm phải đứng liền nhau trong `navMain` */
    group?: string
    url: string
    icon: ReactNode
    isActive?: boolean
    /** Trang con không nằm dưới `url` nhưng vẫn thuộc mục này (tô sáng menu, breadcrumb) */
    childPages?: {
        title: string
        url: string
    }[]
    items?: {
        title: string
        url: string
    }[]
}

export type SidebarConfig = {
    teams: SidebarTeam
    navMain: SidebarNavMainItem[]
}

export const sidebarConfig: SidebarConfig = {
    teams: {
        name: "Money Manager",
        logo: <WalletIcon />,
    },
    navMain: [
        {
            title: "Tổng quan",
            group: "Chính",
            url: MENU_KEY.DASHBOARD,
            icon: <LayoutGridIcon />,
        },
        {
            title: "Giao dịch",
            group: "Chính",
            url: MENU_KEY.TRANSACTIONS,
            icon: <ReceiptIcon />,
        },
        {
            title: "Nguồn tiền",
            group: "Chính",
            url: MENU_KEY.SOURCES_OF_MONEY,
            icon: <LandmarkIcon />,
            childPages: [{ title: "Lịch sử giao dịch", url: MENU_KEY.SOURCE_HISTORY }],
        },
        {
            title: "Báo cáo tháng",
            group: "Sổ sách",
            url: MENU_KEY.REPORTS,
            icon: <FileTextIcon />,
        },
        {
            title: "Danh mục",
            group: "Sổ sách",
            url: MENU_KEY.CATEGORIES,
            icon: <TagsIcon />,
        },
        {
            title: "Quét QR trả tiền",
            group: "Công cụ",
            url: MENU_KEY.SCAN_PAY,
            icon: <ScanQrCodeIcon />,
        },
        {
            title: "Thẻ tín dụng",
            group: "Công cụ",
            url: MENU_KEY.CREDIT_CARD_COMPARE,
            icon: <CreditCardIcon />,
        },
        {
            title: "Lãi suất",
            group: "Công cụ",
            url: MENU_KEY.DEPOSIT_RATE_COMPARE,
            icon: <PiggyBankIcon />,
        },
        {
            title: "Đáo hạn",
            group: "Công cụ",
            url: MENU_KEY.ROLLOVER_JOURNEY,
            icon: <RefreshCwIcon />,
        },
        {
            title: "Cài đặt",
            group: "Hệ thống",
            url: MENU_KEY.SETTINGS,
            icon: <SettingsIcon />,
        },
    ],
}
