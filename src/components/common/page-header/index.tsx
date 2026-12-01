import type { ReactNode } from "react";
import { cn } from "@/libs/shadcn/utils";

interface IPageHeaderProps {
    title: ReactNode;
    /** Một câu giải thích trang dùng để làm gì (tuỳ chọn) */
    description?: ReactNode;
    /** Nút hành động bên phải (desktop); mobile xuống dòng dưới mô tả */
    actions?: ReactNode;
    className?: string;
}

/**
 * Tiêu đề trang dùng chung (plan 25). Mobile: header của app đã hiện tên trang nên tiêu đề chỉ còn
 * cho trình đọc màn hình (`sr-only`), giữ mô tả và hành động. Desktop: hiện đủ.
 */
export default function PageHeader({ title, description, actions, className }: IPageHeaderProps) {
    return (
        <div
            className={cn(
                "flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-4",
                className,
            )}
        >
            <div className="flex min-w-0 flex-col gap-1">
                <h1 className="max-md:sr-only text-title">{title}</h1>
                {description ? <p className="text-label text-muted-foreground">{description}</p> : null}
            </div>
            {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
    );
}
