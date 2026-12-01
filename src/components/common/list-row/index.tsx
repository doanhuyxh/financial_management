import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/libs/shadcn/utils";

interface IListRowProps {
    /** Ô icon bên trái (VD icon danh mục `size-9 rounded-lg`) */
    icon?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    /** Giá trị bên phải, thường là `Money` */
    trailing?: ReactNode;
    /** Dòng phụ dưới giá trị bên phải (VD hạn trả) */
    trailingSub?: ReactNode;
    /** Menu "⋯" (`ActionMenu`) — nằm ngoài vùng bấm của dòng */
    menu?: ReactNode;
    href?: string;
    onClick?: () => void;
    className?: string;
}

/**
 * Một dòng danh sách chuẩn (plan 25): icon · tiêu đề/phụ đề · giá trị · menu. Cao tối thiểu 56px,
 * cả dòng là vùng bấm khi có `href` / `onClick`. Dùng trong `SectionCard flush`.
 */
export default function ListRow({
    icon,
    title,
    subtitle,
    trailing,
    trailingSub,
    menu,
    href,
    onClick,
    className,
}: IListRowProps) {
    const body = (
        <>
            {icon ? <span className="flex shrink-0 items-center">{icon}</span> : null}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-body font-medium">{title}</span>
                {subtitle ? <span className="truncate text-caption text-muted-foreground">{subtitle}</span> : null}
            </span>
            {trailing || trailingSub ? (
                <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                    {trailing ? <span className="text-body font-semibold tabular-nums">{trailing}</span> : null}
                    {trailingSub ? <span className="text-caption text-muted-foreground">{trailingSub}</span> : null}
                </span>
            ) : null}
        </>
    );

    const mainClass = cn(
        "flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-left",
        (href || onClick) && "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 outline-none",
    );

    let main: ReactNode;
    if (href) {
        main = (
            <Link href={href} className={mainClass}>
                {body}
            </Link>
        );
    } else if (onClick) {
        main = (
            <button type="button" onClick={onClick} className={mainClass}>
                {body}
            </button>
        );
    } else {
        main = <div className={mainClass}>{body}</div>;
    }

    return (
        <div className={cn("flex min-w-0 items-center border-b border-border last:border-b-0", className)}>
            {main}
            {menu ? <div className="shrink-0 pr-2">{menu}</div> : null}
        </div>
    );
}
