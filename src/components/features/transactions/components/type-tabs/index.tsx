"use client";

import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { useTransactionType } from "@/components/features/transactions/hooks/useTransactionType";
import { buildTransactionsUrl, type TransactionType } from "@/libs/utils/transactionsUrl";
import { cn } from "@/libs/shadcn/utils";

const TABS: {
    value: TransactionType;
    label: string;
    icon: LucideIcon;
    /** Class khi đang chọn: chi trung tính (plan 21, chi tiêu không tô đỏ), thu xanh, chuyển tiền màu nhấn */
    activeClass: string;
    iconClass: string;
}[] = [
    {
        value: "expense",
        label: "Chi tiêu",
        icon: ArrowUpRight,
        activeClass: "border-foreground/25 bg-secondary text-foreground",
        iconClass: "bg-foreground text-background",
    },
    {
        value: "income",
        label: "Thu nhập",
        icon: ArrowDownLeft,
        activeClass: "border-money-in/50 bg-money-in-soft text-money-in",
        iconClass: "bg-money-in text-white",
    },
    {
        value: "transfer",
        label: "Chuyển tiền",
        icon: ArrowLeftRight,
        activeClass: "border-primary/50 bg-primary-soft text-accent-text",
        iconClass: "bg-primary text-primary-foreground",
    },
];

/**
 * Chọn loại giao dịch (tab lớn có icon + màu theo loại). Đổi tab = thay `?type=` và bỏ các tham số
 * khác (bộ lọc, action=create...).
 */
export default function TypeTabs() {
    const router = useRouter();
    const type = useTransactionType();

    return (
        <div role="tablist" aria-label="Loại giao dịch" className="grid grid-cols-3 gap-2 sm:flex">
            {TABS.map((tab) => {
                const active = tab.value === type;
                const Icon = tab.icon;
                return (
                    <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => !active && router.replace(buildTransactionsUrl(tab.value))}
                        className={cn(
                            // Mobile (plan 25 P7): 1 hàng cao 44px, icon nhỏ cạnh chữ; từ sm là tab lớn có ô icon
                            "flex h-11 min-w-0 cursor-pointer flex-row items-center justify-center gap-1.5 rounded-xl border px-1.5 text-[13px] font-semibold transition-colors sm:h-auto sm:min-w-40 sm:justify-start sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm",
                            active
                                ? tab.activeClass
                                : "border-border bg-card text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                        )}
                    >
                        <span
                            aria-hidden
                            className={cn(
                                "flex shrink-0 items-center justify-center transition-colors sm:size-7 sm:rounded-lg",
                                active ? tab.iconClass : "bg-muted text-muted-foreground",
                                // Mobile: chỉ icon, màu theo chữ của tab (bỏ ô nền); máy < 390px ẩn icon để
                                // "Chuyển tiền" không bị cắt chữ
                                "max-sm:bg-transparent! max-sm:text-current! max-[389px]:hidden",
                            )}
                        >
                            <Icon className="size-4" />
                        </span>
                        <span className="truncate">{tab.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
