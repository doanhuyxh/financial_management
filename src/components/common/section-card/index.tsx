import type { ReactNode } from "react";
import { cn } from "@/libs/shadcn/utils";

interface ISectionCardProps {
    title?: ReactNode;
    description?: ReactNode;
    /** Hành động ở góc phải tiêu đề, VD nút "Xem tất cả" (`variant="ghost" size="sm"`) */
    action?: ReactNode;
    /** `flush`: nội dung sát mép thẻ (danh sách `ListRow` tự có padding) */
    flush?: boolean;
    className?: string;
    contentClassName?: string;
    children?: ReactNode;
    "aria-label"?: string;
}

/**
 * Khối nội dung dạng thẻ có tiêu đề (plan 25): nền `bg-card`, viền, bo `rounded-xl`, đệm `p-4`.
 * Tối đa một nút đặc mỗi khối (plan 21).
 */
export default function SectionCard({
    title,
    description,
    action,
    flush,
    className,
    contentClassName,
    children,
    "aria-label": ariaLabel,
}: ISectionCardProps) {
    const hasHeader = Boolean(title || description || action);
    return (
        <section
            aria-label={ariaLabel}
            className={cn(
                "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card",
                flush ? "py-4" : "p-4",
                className,
            )}
        >
            {hasHeader ? (
                // flex-wrap: hành động rộng (Segmented, nhiều nút) tự xuống dòng dưới tiêu đề trên màn hẹp
                <div className={cn("flex flex-wrap items-start justify-between gap-x-3 gap-y-2", flush && "px-4")}>
                    <div className="flex min-w-0 flex-[1_1_12rem] flex-col gap-0.5">
                        {title ? <h2 className="text-title">{title}</h2> : null}
                        {description ? (
                            <p className="text-caption text-muted-foreground">{description}</p>
                        ) : null}
                    </div>
                    {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
                </div>
            ) : null}
            <div className={cn("flex min-w-0 flex-col gap-3", flush && "gap-0", contentClassName)}>{children}</div>
        </section>
    );
}
