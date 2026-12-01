"use client";

import { useState } from "react";
import SectionCard from "@/components/common/section-card";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, ChevronDown, Ellipsis, RefreshCw } from "lucide-react";
import ActionMenu, { type IActionMenuItem } from "@/components/common/action-menu";
import { useIsMobile } from "@/libs/hooks/use-mobile";
import Money from "@/components/common/money";
import VisibilitySettings from "@/components/common/visibility-settings";
import { Button } from "@/components/shadcn/ui/button";
import { ACCENT_BUTTON_CLASS } from "@/libs/constants/buttonStyles";
import { Progress } from "@/components/shadcn/ui/progress";
import { useDashboardContext } from "@/components/features/dashboard/context";
import ParagraphSkeleton from "@/components/common/paragraph-skeleton";
import type {
    CreditDueStatus,
    HeadlineTone,
    ICreditCardOverviewItem,
} from "@/components/features/dashboard/utils";
import FeeDetails, {
    FEE_SECTIONS,
} from "@/components/features/dashboard/components/credit-cards-panel/components/fee-details";
import useLocalStorage from "@/libs/hooks/useLocalStorage";
import { configLocalStorageKey } from "@/libs/constants/configKey";
import { MENU_KEY } from "@/libs/constants/menuKey";
import { cn } from "@/libs/shadcn/utils";
import { formatMoney } from "@/libs/utils/formatMoney";

const DUE_PILL_CLASS: Record<CreditDueStatus, string> = {
    today: "bg-debt-soft text-debt",
    urgent: "bg-debt-soft text-debt",
    soon: "bg-warn-soft text-warn",
    normal: "bg-muted text-muted-foreground",
    "no-due-date": "bg-muted text-muted-foreground",
};

const HEADLINE_CLASS: Record<HeadlineTone, string> = {
    warn: "text-warn",
    in: "text-money-in",
    neutral: "text-muted-foreground",
};

// Cột cuối đủ cho "Trả nợ" + "Đáo hạn" + nút mở rộng (10rem cũ làm nút đè lên cột phí)
const ROW_GRID =
    "md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1.8fr)_13.5rem] md:items-center md:gap-4";

/**
 * Dư nợ chỉ tô đỏ khi cần chú ý (plan 21 D): dùng ≥ 90% hạn mức hoặc hạn trả hôm nay / rất gần.
 * Còn lại là màu chữ thường — có nợ thẻ là chuyện bình thường.
 */
function isDebtAlert(card: ICreditCardOverviewItem, usedPercent: number) {
    return usedPercent >= 90 || card.status === "today" || card.status === "urgent";
}

function DueCell({ card }: { card: ICreditCardOverviewItem }) {
    if (card.currentDebt <= 0) return <span className="text-sm text-muted-foreground">—</span>;
    if (!card.nextDueDate) {
        return <span className="text-xs text-muted-foreground">Chưa đặt ngày đến hạn</span>;
    }
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm tabular-nums">{card.nextDueDate.format("DD/MM")}</span>
            <span
                className={cn(
                    "rounded-full px-2 py-px text-xs font-medium whitespace-nowrap",
                    DUE_PILL_CLASS[card.status],
                )}
            >
                {card.daysLeft === 0 ? "hôm nay" : `còn ${card.daysLeft} ngày`}
            </span>
        </div>
    );
}

function CardRow({
    card,
    expanded,
    onToggle,
    hiddenKeys,
}: {
    card: ICreditCardOverviewItem;
    expanded: boolean;
    onToggle: () => void;
    hiddenKeys: string[];
}) {
    const { handlePayCard, openRollover } = useDashboardContext();
    const usedPercent = card.creditLimit
        ? Math.round((card.currentDebt / card.creditLimit) * 100)
        : 0;
    const hasDebt = card.currentDebt > 0;
    const debtKind = isDebtAlert(card, usedPercent) ? "debt" : "neutral";
    // Plan 21 G: "Trả nợ" chỉ là nút đặc khi sắp tới hạn; còn lại nút viền
    const payUrgent = card.status === "today" || card.status === "urgent" || card.status === "soon";
    const isMobile = useIsMobile();

    // Mobile (plan 25 P6): chỉ "Trả nợ" khi sắp tới hạn là nút lộ ra; còn lại vào menu "⋯"
    const menuItems: IActionMenuItem[] = [
        ...(hasDebt && !payUrgent
            ? [{ key: "pay", label: "Trả nợ", icon: <ArrowLeftRight /> }]
            : []),
        ...(hasDebt ? [{ key: "rollover", label: "Ghi đáo hạn", icon: <RefreshCw /> }] : []),
        ...(card.fee
            ? [{ key: "fee", label: expanded ? "Ẩn chi tiết phí" : "Xem chi tiết phí", icon: <ChevronDown /> }]
            : []),
    ];
    const handleMenu = (key: string) => {
        if (key === "pay") handlePayCard(card._id, card.currentDebt);
        else if (key === "rollover") openRollover(card._id);
        else if (key === "fee") onToggle();
    };
    const mobileActions = isMobile ? (
        <div className="flex shrink-0 items-center gap-1">
            {hasDebt && payUrgent ? (
                <Button type="button" size="sm" onClick={() => handlePayCard(card._id, card.currentDebt)}>
                    Trả nợ
                </Button>
            ) : null}
            {menuItems.length > 0 ? (
                <ActionMenu items={menuItems} onClick={handleMenu}>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Thao tác thẻ ${card.name}`}>
                        <Ellipsis />
                    </Button>
                </ActionMenu>
            ) : null}
        </div>
    ) : null;

    return (
        <li className="border-t border-border py-3 first:border-t-0">
            <div className={cn("flex flex-col gap-2", ROW_GRID)}>
                {/* Tên + (mobile) tóm tắt */}
                <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="truncate font-semibold">{card.name}</p>
                        <p className="text-xs text-muted-foreground md:hidden">
                            {hasDebt ? (
                                <>
                                    <Money value={card.currentDebt} kind={debtKind} />
                                    {card.nextDueDate
                                        ? ` · hạn ${card.nextDueDate.format("DD/MM")}${
                                              card.daysLeft != null && card.daysLeft <= 7
                                                  ? ` (còn ${card.daysLeft} ngày)`
                                                  : ""
                                          }`
                                        : ""}
                                </>
                            ) : (
                                "Không dư nợ"
                            )}
                        </p>
                    </div>
                    {mobileActions}
                </div>

                {/* Dư nợ / hạn mức */}
                <div className="hidden md:block">
                    <Money
                        value={card.currentDebt}
                        kind={debtKind}
                        mutedZero
                        className="text-sm font-semibold"
                    />
                    <Progress
                        value={usedPercent}
                        aria-label="Dư nợ / hạn mức"
                        className={cn(
                            "my-1.5 h-1.5",
                            usedPercent >= 90
                                ? "*:data-[slot=progress-indicator]:bg-debt"
                                : "*:data-[slot=progress-indicator]:bg-credit",
                        )}
                    />
                    <p className="money-value text-xs text-muted-foreground tabular-nums">
                        {usedPercent}% của {formatMoney(card.creditLimit)}
                    </p>
                </div>

                <div className="hidden md:block">
                    <DueCell card={card} />
                </div>

                <div className="min-w-0">
                    <p className={cn("text-xs md:text-sm", HEADLINE_CLASS[card.headline.tone])}>
                        {card.headline.text}
                    </p>
                    {card.headline.detail ? (
                        <p className="money-value mt-0.5 text-xs text-muted-foreground">
                            {card.headline.detail}
                        </p>
                    ) : null}
                </div>

                <div className={cn("flex items-center gap-2 md:justify-end", isMobile && "hidden")}>
                    {hasDebt ? (
                        <>
                            <Button
                                type="button"
                                size="sm"
                                variant={payUrgent ? "default" : "outline"}
                                onClick={() => handlePayCard(card._id, card.currentDebt)}
                            >
                                <ArrowLeftRight data-icon="inline-start" />
                                Trả nợ
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className={ACCENT_BUTTON_CLASS}
                                title="Ghi lần dùng dịch vụ đáo hạn thẻ"
                                onClick={() => openRollover(card._id)}
                            >
                                <RefreshCw data-icon="inline-start" />
                                Đáo hạn
                            </Button>
                        </>
                    ) : null}
                    {card.fee ? (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-expanded={expanded}
                            aria-label={expanded ? "Ẩn chi tiết phí" : "Xem chi tiết phí"}
                            onClick={onToggle}
                            // Desktop chỉ còn icon → nút vuông; mobile có chữ "Chi tiết phí"
                            className="md:w-7 md:px-0"
                        >
                            <ChevronDown
                                className={cn("size-4 transition-transform", expanded && "rotate-180")}
                            />
                            <span className="md:hidden">Chi tiết phí</span>
                        </Button>
                    ) : null}
                </div>
            </div>
            {expanded && card.fee ? (
                <div className="mt-3">
                    <FeeDetails item={card.fee} hiddenKeys={hiddenKeys} />
                </div>
            ) : null}
        </li>
    );
}

/** Mọi thẻ tín dụng trong một danh sách: dư nợ, hạn trả, phí sắp tới; bấm mở rộng để xem chi tiết phí. */
export default function CreditCardsPanel() {
    const { creditCards, isSourcesLoading } = useDashboardContext();
    const [expandedIds, setExpandedIds] = useState<string[]>([]);
    const [showAll, setShowAll] = useState(false);
    const isMobile = useIsMobile();
    const [hiddenKeys, setHiddenKeys] = useLocalStorage<string[]>(
        configLocalStorageKey.DASHBOARD_CARD_FEE_HIDDEN_COLUMNS,
        [],
    );

    if (!isSourcesLoading && creditCards.length === 0) return null;

    // Mobile (plan 25 P6): 3 thẻ đầu (thẻ còn nợ đã xếp trước), còn lại bấm "Xem tất cả"
    const MOBILE_LIMIT = 3;
    const visibleCards = isMobile && !showAll ? creditCards.slice(0, MOBILE_LIMIT) : creditCards;
    const hiddenCount = creditCards.length - visibleCards.length;

    const toggle = (id: string) =>
        setExpandedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );

    return (
        <SectionCard
            title="Thẻ tín dụng"
            description="Dư nợ, hạn trả và phí sắp tới · thẻ còn nợ lên trước"
            contentClassName="gap-0"
            action={
                <>
                    <VisibilitySettings
                        options={FEE_SECTIONS}
                        hiddenKeys={hiddenKeys}
                        onChange={setHiddenKeys}
                        buttonLabel="Mục phí"
                        title="Chọn mục phí hiển thị khi mở rộng"
                    />
                    <Button variant="outline" size="sm" className={ACCENT_BUTTON_CLASS} asChild>
                        <Link href={MENU_KEY.CREDIT_CARD_COMPARE}>
                            So sánh thẻ
                            <ArrowRight data-icon="inline-end" />
                        </Link>
                    </Button>
                </>
            }
        >

            <div
                className={cn(
                    "hidden border-b border-border pb-2 text-xs text-muted-foreground",
                    ROW_GRID,
                )}
            >
                <span>Thẻ</span>
                <span>Dư nợ / hạn mức</span>
                <span>Hạn trả</span>
                <span>Phí sắp tới</span>
                <span />
            </div>

            {isSourcesLoading ? (
                <ParagraphSkeleton rows={3} />
            ) : (
                <ul>
                    {visibleCards.map((card) => (
                        <CardRow
                            key={card._id}
                            card={card}
                            expanded={expandedIds.includes(card._id)}
                            onToggle={() => toggle(card._id)}
                            hiddenKeys={hiddenKeys}
                        />
                    ))}
                </ul>
            )}
            {isMobile && creditCards.length > MOBILE_LIMIT ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-1 w-full text-muted-foreground"
                    onClick={() => setShowAll((value) => !value)}
                >
                    {showAll ? "Thu gọn" : `Xem tất cả ${creditCards.length} thẻ (+${hiddenCount})`}
                </Button>
            ) : null}
        </SectionCard>
    );
}
