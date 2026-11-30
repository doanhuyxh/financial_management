import type { ReactNode } from "react";
import BarList from "@/components/common/bar-list";
import Money from "@/components/common/money";
import Tag from "@/components/common/tag";
import type { IReportSnapshot } from "@/libs/interfaces/monthlyReportsData";
import { SourcesOfMoneyType } from "@/libs/interfaces/sourcesOfMoneyData";
import { cn } from "@/libs/shadcn/utils";
import { formatDate } from "@/libs/utils/formatDate";
import { formatMoney, formatPercent } from "@/libs/utils/formatMoney";

interface IMonthlyReportViewProps {
    /** Đủ khối (trang nội bộ) hoặc chỉ khối được chia sẻ (trang public): khối thiếu thì không vẽ */
    snapshot: Partial<IReportSnapshot>;
    note?: string | null;
}

function Block({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
    return (
        <section className={cn("flex flex-col gap-3 rounded-xl border border-border bg-card p-4", className)}>
            <h2 className="text-sm font-semibold">{title}</h2>
            {children}
        </section>
    );
}

/** Dòng "± x% so với tháng trước"; `higherIsBetter` quyết định màu (chỉ tô khi xấu đi). */
function Delta({
    current,
    previous,
    higherIsBetter,
}: {
    current: number;
    previous: number | null | undefined;
    higherIsBetter: boolean;
}) {
    if (previous == null || previous === 0) {
        return <span className="text-xs text-muted-foreground">Chưa có số tháng trước</span>;
    }
    const ratio = (current - previous) / Math.abs(previous);
    const worse = higherIsBetter ? ratio < 0 : ratio > 0;
    return (
        <span className={cn("text-xs", worse ? "text-warn" : "text-muted-foreground")}>
            {ratio >= 0 ? "▲" : "▼"} {formatPercent(Math.abs(ratio))} so với tháng trước
        </span>
    );
}

function Stat({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5 rounded-lg border border-border/60 p-3">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-lg font-semibold tabular-nums">{value}</span>
            {children}
        </div>
    );
}

function Row({ left, right, sub }: { left: ReactNode; right: ReactNode; sub?: ReactNode }) {
    return (
        <li className="flex items-start justify-between gap-3 text-sm">
            <span className="flex min-w-0 flex-col">
                <span className="truncate">{left}</span>
                {sub ? <span className="text-xs text-muted-foreground">{sub}</span> : null}
            </span>
            <span className="shrink-0 text-right tabular-nums">{right}</span>
        </li>
    );
}

function summarySentence(summary: NonNullable<IReportSnapshot["summary"]>) {
    const parts: string[] = [];
    const prev = summary.previous;
    if (prev && prev.expense > 0) {
        const ratio = (summary.expense - prev.expense) / prev.expense;
        parts.push(`Chi ${ratio <= 0 ? "giảm" : "tăng"} ${formatPercent(Math.abs(ratio))}`);
    }
    if (prev && prev.income > 0) {
        const ratio = (summary.income - prev.income) / prev.income;
        parts.push(`thu ${ratio >= 0 ? "tăng" : "giảm"} ${formatPercent(Math.abs(ratio))}`);
    }
    const head = parts.length ? `${parts.join(", ")}. ` : "";
    return summary.net >= 0
        ? `${head}Giữ lại ${formatMoney(summary.net)} trong tháng.`
        : `${head}Chi nhiều hơn thu ${formatMoney(Math.abs(summary.net))}.`;
}

export default function MonthlyReportView({ snapshot, note }: IMonthlyReportViewProps) {
    const { summary, assets, expense, sources, cards, integrity, nextMonth } = snapshot;

    return (
        <div className="flex flex-col gap-4">
            {summary ? (
                <Block title="Tóm tắt tháng">
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                        <Stat label="Thu nhập" value={<Money value={summary.income} kind="in" />}>
                            <Delta current={summary.income} previous={summary.previous?.income} higherIsBetter />
                        </Stat>
                        <Stat label="Chi tiêu" value={<Money value={summary.expense} />}>
                            <Delta current={summary.expense} previous={summary.previous?.expense} higherIsBetter={false} />
                        </Stat>
                        <Stat
                            label="Tiết kiệm được"
                            value={<Money value={summary.net} kind={summary.net < 0 ? "debt" : "neutral"} />}
                        >
                            <Delta current={summary.net} previous={summary.previous?.net} higherIsBetter />
                        </Stat>
                        <Stat
                            label="Tỷ lệ tiết kiệm"
                            value={
                                summary.savingsRate === null ? (
                                    "—"
                                ) : (
                                    <span className={summary.savingsRate < 0 ? "text-warn" : undefined}>
                                        {formatPercent(summary.savingsRate)}
                                    </span>
                                )
                            }
                        >
                            <span className="text-xs text-muted-foreground">
                                {summary.savingsRate === null ? "Chưa có thu nhập trong tháng" : "Tiết kiệm / thu nhập"}
                            </span>
                        </Stat>
                    </div>
                    <p className="text-sm text-muted-foreground">{summarySentence(summary)}</p>
                </Block>
            ) : null}

            {assets ? (
                <Block title="Tài sản">
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                        <Stat label="Tài sản ròng" value={<Money value={assets.netWorth} kind="auto" />}>
                            <span className="text-xs text-muted-foreground">
                                {assets.startNetWorth === null ? (
                                    "Chưa có số đầu tháng"
                                ) : (
                                    <>
                                        Đầu tháng <Money value={assets.startNetWorth} /> ·{" "}
                                        <Money value={assets.netWorth - assets.startNetWorth} signed />
                                    </>
                                )}
                            </span>
                        </Stat>
                        <Stat label="Tiền mặt" value={<Money value={assets.cash} />} />
                        <Stat label="Dư nợ thẻ" value={<Money value={assets.debt} kind={assets.debt > 0 ? "debt" : "neutral"} />} />
                        <Stat label="Tín dụng còn dùng" value={<Money value={assets.availableCredit} kind="credit" />} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Số dư lấy lúc chốt ({formatDate(assets.asOf, "DD/MM/YYYY HH:mm")}).
                        {assets.estimated ? " Chốt sau khi sang tháng mới, số có thể đã lẫn giao dịch tháng sau." : ""}
                    </p>
                    <ul className="flex flex-col gap-2">
                        {assets.bySource
                            .filter((source) => source.amount !== 0)
                            .map((source) => (
                            <Row
                                key={source.sourceId}
                                left={source.name}
                                right={
                                    <Money
                                        value={source.amount}
                                        kind={source.type === SourcesOfMoneyType.CREDIT_CARD && source.amount > 0 ? "debt" : "neutral"}
                                    />
                                }
                                sub={source.type === SourcesOfMoneyType.CREDIT_CARD ? "Dư nợ" : "Số dư"}
                            />
                        ))}
                    </ul>
                </Block>
            ) : null}

            {expense ? (
                <Block title="Chi tiêu">
                    <p className="text-sm text-muted-foreground">
                        Trung bình <Money value={expense.avgPerDay} />/ngày
                        {expense.peakDay ? (
                            <>
                                {" · "}nhiều nhất ngày {expense.peakDay.day} (<Money value={expense.peakDay.total} />)
                            </>
                        ) : null}
                    </p>
                    {expense.byCategory.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Không có chi tiêu trong tháng.</p>
                    ) : (
                        <>
                            <BarList
                                rows={expense.byCategory.map((item) => ({
                                    key: item.categoryId,
                                    name: item.name,
                                    total: item.total,
                                }))}
                                total={summary?.expense ?? expense.byCategory.reduce((sum, item) => sum + item.total, 0)}
                            />
                            <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
                                {expense.byCategory
                                    .filter((item) => item.previousTotal > 0)
                                    .slice(0, 5)
                                    .map((item) => (
                                        <li key={item.categoryId}>
                                            {item.name}: tháng trước <Money value={item.previousTotal} />
                                        </li>
                                    ))}
                            </ul>
                        </>
                    )}
                    {expense.top.length ? (
                        <>
                            <h3 className="text-xs font-medium text-muted-foreground">Khoản chi lớn nhất</h3>
                            <ul className="flex flex-col gap-2">
                                {expense.top.map((item, index) => (
                                    <Row
                                        key={index}
                                        left={item.note || item.categoryName}
                                        right={<Money value={item.amount} />}
                                        sub={`${formatDate(item.date)} · ${item.categoryName} · ${item.sourceName}`}
                                    />
                                ))}
                            </ul>
                        </>
                    ) : null}
                </Block>
            ) : null}

            {sources ? (
                <Block title="Theo nguồn tiền">
                    {sources.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Không có giao dịch trong tháng.</p>
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {sources.map((item) => (
                                <Row
                                    key={item.sourceId}
                                    left={item.name}
                                    right={
                                        <span className="flex flex-col items-end">
                                            {item.expense > 0 ? <Money value={-item.expense} signed kind="out" /> : null}
                                            {item.income > 0 ? <Money value={item.income} signed kind="in" /> : null}
                                        </span>
                                    }
                                />
                            ))}
                        </ul>
                    )}
                </Block>
            ) : null}

            {cards ? (
                <Block title="Thẻ tín dụng">
                    {cards.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Không có thẻ tín dụng.</p>
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {cards.map((card) => (
                                <Row
                                    key={card.sourceId}
                                    left={card.name}
                                    right={<Money value={card.debt} kind={card.debt > 0 ? "debt" : "neutral"} />}
                                    sub={[
                                        `Hạn mức ${formatMoney(card.creditLimit)}`,
                                        card.feeTotal > 0 ? `Phí thẻ ${formatMoney(card.feeTotal)}` : null,
                                        card.rolloverCount > 0
                                            ? `Đáo hạn ${card.rolloverCount} lần, phí ${formatMoney(card.rolloverFee)}`
                                            : null,
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                />
                            ))}
                        </ul>
                    )}
                </Block>
            ) : null}

            {integrity ? (
                <Block title="Độ tin cậy số liệu">
                    {integrity.mismatchCount > 0 ? (
                        <Tag color="error">{integrity.mismatchCount} nguồn lệch sổ cái</Tag>
                    ) : (
                        <Tag color="success">Mọi nguồn khớp sổ cái</Tag>
                    )}
                    {integrity.reconcile
                        .filter((item) => item.diff !== 0)
                        .map((item) => (
                            <p key={item.sourceId} className="text-sm">
                                {item.name}: lưu <Money value={item.stored} />, sổ cái <Money value={item.ledger} />, lệch{" "}
                                <Money value={item.diff} kind="debt" signed />
                            </p>
                        ))}
                    <p className="text-xs text-muted-foreground">
                        Sự cố rollback chưa xử lý: {integrity.openIssues} · Giao dịch đã sửa trong tháng: {integrity.editCount} · đã xóa:{" "}
                        {integrity.deleteCount}
                    </p>
                </Block>
            ) : null}

            {nextMonth ? (
                <Block title="Tháng tới">
                    {nextMonth.dueCards.length === 0 && nextMonth.planned.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Chưa có thẻ nợ đến hạn hay chi dự kiến.</p>
                    ) : null}
                    {nextMonth.dueCards.length ? (
                        <ul className="flex flex-col gap-2">
                            {nextMonth.dueCards.map((card) => (
                                <Row
                                    key={card.sourceId}
                                    left={card.name}
                                    right={<Money value={card.debt} kind="debt" />}
                                    sub={`Hạn trả ${formatDate(card.dueDate)}`}
                                />
                            ))}
                        </ul>
                    ) : null}
                    {nextMonth.planned.length ? (
                        <>
                            <h3 className="text-xs font-medium text-muted-foreground">
                                Chi dự kiến (<Money value={nextMonth.plannedTotal} />)
                            </h3>
                            <ul className="flex flex-col gap-2">
                                {nextMonth.planned.map((item, index) => (
                                    <Row
                                        key={index}
                                        left={item.note || item.categoryName}
                                        right={<Money value={item.amount} />}
                                        sub={`${formatDate(item.plannedAt)} · ${item.categoryName}`}
                                    />
                                ))}
                            </ul>
                        </>
                    ) : null}
                </Block>
            ) : null}

            {note ? (
                <Block title="Ghi chú">
                    <p className="text-sm whitespace-pre-wrap">{note}</p>
                </Block>
            ) : null}
        </div>
    );
}
