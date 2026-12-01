"use client";

import Link from "next/link";
import { ArrowLeftRight, ChartLine, RefreshCw } from "lucide-react";
import { Button } from "@/components/shadcn/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/shadcn/ui/tooltip";
import { MENU_KEY } from "@/libs/constants/menuKey";
import { ACCENT_BUTTON_CLASS } from "@/libs/constants/buttonStyles";
import { useDashboardContext } from "@/components/features/dashboard/context";
import type { IAttentionItem } from "@/components/features/dashboard/utils";
import { cn } from "@/libs/shadcn/utils";
import { useState } from "react";
import ResponsiveModal from "@/components/common/responsive-modal";
import { useIsMobile } from "@/libs/hooks/use-mobile";

/** Plan 21 H: nền nhạt theo mức độ thay cho chấm đỏ + viền; chữ giữ màu thường để đọc dịu */
const CHIP_CLASS: Record<IAttentionItem["tone"], string> = {
    debt: "border-debt/25 bg-debt-soft",
    warn: "border-warn/25 bg-warn-soft",
};

/**
 * Hàng "Cần chú ý" đầu dashboard, dạng chip gọn một hàng: hạn trả thẻ, chi dự kiến thiếu tiền,
 * phí sắp tính, tài sản ròng âm.
 * Mô tả chi tiết nằm trong tooltip của chip. Không có gì thì ẩn. Nút trong chip đều là nút viền
 * (nút đặc duy nhất của header là "Ghi giao dịch").
 */
export default function AttentionStrip() {
    const { attentionItems, handlePayCard, openRollover } = useDashboardContext();
    const isMobile = useIsMobile();
    const [listOpen, setListOpen] = useState(false);

    if (attentionItems.length === 0) return null;

    /**
     * block: chip rộng hết hàng (mobile, trong drawer). Bấm nút trong chip thì đóng drawer trước để
     * modal thanh toán / đáo hạn không mở chồng lên drawer.
     */
    const renderChip = (item: IAttentionItem, block = false) => {
                const hasAction = Boolean(
                    item.payCard || item.rolloverCard || item.journeyCard || item.fundSource,
                );
                return (
                    <div
                        key={item.key}
                        className={cn(
                            // Chip không rộng quá màn hình: tiêu đề dài thì xuống dòng, nút luôn thấy đủ
                            "flex max-w-full shrink-0 items-center gap-2 rounded-full border py-1 pl-3 text-xs",
                            CHIP_CLASS[item.tone],
                            block && "w-full justify-between rounded-2xl py-1.5",
                            hasAction ? "pr-1" : "pr-3",
                        )}
                    >
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span className="min-w-0 font-medium md:whitespace-nowrap">{item.title}</span>
                            </TooltipTrigger>
                            <TooltipContent className="money-value">{item.description}</TooltipContent>
                        </Tooltip>
                        {item.payCard ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                className="rounded-full bg-card"
                                onClick={() => {
                                    setListOpen(false);
                                    handlePayCard(item.payCard!._id, item.payCard!.amount);
                                }}
                            >
                                <ArrowLeftRight data-icon="inline-start" />
                                Thanh toán
                            </Button>
                        ) : null}
                        {item.fundSource ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                className="rounded-full bg-card"
                                onClick={() => {
                                    setListOpen(false);
                                    handlePayCard(item.fundSource!._id, item.fundSource!.amount);
                                }}
                            >
                                <ArrowLeftRight data-icon="inline-start" />
                                Chuyển tiền vào
                            </Button>
                        ) : null}
                        {item.rolloverCard ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                className={cn("rounded-full", ACCENT_BUTTON_CLASS)}
                                onClick={() => {
                                    setListOpen(false);
                                    openRollover(item.rolloverCard!._id);
                                }}
                            >
                                <RefreshCw data-icon="inline-start" />
                                Đáo hạn
                            </Button>
                        ) : null}
                        {item.journeyCard ? (
                            <Button
                                variant="outline"
                                size="xs"
                                className={cn("rounded-full", ACCENT_BUTTON_CLASS)}
                                asChild
                            >
                                <Link href={`${MENU_KEY.ROLLOVER_JOURNEY}?cardId=${item.journeyCard._id}`}>
                                    <ChartLine data-icon="inline-start" />
                                    Phân tích
                                </Link>
                            </Button>
                        ) : null}
                    </div>
                );
    };

    if (isMobile) {
        // Mobile (plan 25 P5): một mục khẩn nhất rộng hết hàng + "và N mục khác" mở drawer, thay cho
        // hàng chip cuộn ngang bị cắt mép
        const [first, ...rest] = attentionItems;
        return (
            <section aria-label="Cần chú ý" className="flex flex-col gap-1.5">
                {renderChip(first, true)}
                {rest.length > 0 ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="self-start text-muted-foreground"
                        onClick={() => setListOpen(true)}
                    >
                        và {rest.length} mục khác cần chú ý
                    </Button>
                ) : null}
                <ResponsiveModal
                    open={listOpen}
                    title="Cần chú ý"
                    footer={null}
                    onCancel={() => setListOpen(false)}
                >
                    <div className="flex flex-col gap-2 pb-2">
                        {attentionItems.map((item) => (
                            <div key={item.key} className="flex flex-col gap-1">
                                {renderChip(item, true)}
                                <p className="money-value px-3 text-xs text-muted-foreground">{item.description}</p>
                            </div>
                        ))}
                    </div>
                </ResponsiveModal>
            </section>
        );
    }

    return (
        <section aria-label="Cần chú ý" className="flex flex-wrap gap-2">
            {attentionItems.map((item) => renderChip(item))}
        </section>
    );
}
