"use client";

import { useId, useState } from "react";
import { CircleCheck, Copy, Link2Off } from "lucide-react";
import Combobox from "@/components/common/combobox";
import EmptyState from "@/components/common/empty-state";
import FormField from "@/components/common/form-field";
import LoadingOverlay from "@/components/common/loading-overlay";
import ResponsiveModal from "@/components/common/responsive-modal";
import Tag from "@/components/common/tag";
import { Alert, AlertDescription, AlertTitle } from "@/components/shadcn/ui/alert";
import { Button } from "@/components/shadcn/ui/button";
import { Checkbox } from "@/components/shadcn/ui/checkbox";
import { Input } from "@/components/shadcn/ui/input";
import { Spinner } from "@/components/shadcn/ui/spinner";
import {
    useCreateReportShare,
    useGetReportShares,
    useRevokeReportShare,
} from "@/libs/hooks/customHooks/useMonthlyReports";
import { useAppFeedback } from "@/libs/hooks/useAppFeedback";
import { useCommon } from "@/libs/hooks/useCommon";
import {
    DEFAULT_REPORT_SHARE_EXPIRY_DAYS,
    REPORT_SECTION_OPTIONS,
    REPORT_SHARE_EXPIRY_OPTIONS,
    buildReportShareUrl,
    type ICreatedMonthlyReportShareLinkData,
    type ReportSectionKey,
    type ReportShareExpiryDays,
} from "@/libs/interfaces/monthlyReportsData";
import type { SelectOption } from "@/libs/interfaces/selectOption";
import { formatDate } from "@/libs/utils/formatDate";

const EXPIRY_OPTIONS: SelectOption[] = REPORT_SHARE_EXPIRY_OPTIONS.map((option) => ({
    value: String(option.value),
    label: option.label,
}));

const DEFAULT_SECTIONS = REPORT_SECTION_OPTIONS.filter((option) => option.defaultShared).map((option) => option.key);

interface IReportShareModalProps {
    reportId: string;
    open: boolean;
    onClose: () => void;
}

/** Tạo / thu hồi link public của một báo cáo tháng: bắt buộc có hạn 7 hoặc 30 ngày, chọn khối được xem. */
export default function ReportShareModal({ reportId, open, onClose }: IReportShareModalProps) {
    const { notification, modal } = useAppFeedback();
    const { copiedToClipboard } = useCommon();
    const labelId = useId();
    const [label, setLabel] = useState("");
    const [expiry, setExpiry] = useState(String(DEFAULT_REPORT_SHARE_EXPIRY_DAYS));
    const [sections, setSections] = useState<ReportSectionKey[]>(DEFAULT_SECTIONS);
    const [created, setCreated] = useState<ICreatedMonthlyReportShareLinkData | null>(null);

    const { data, isLoading } = useGetReportShares(reportId, open);
    const { mutateAsync: createShare, isPending: isCreating } = useCreateReportShare(reportId);
    const { mutateAsync: revokeShare } = useRevokeReportShare(reportId);
    const links = data?.data ?? [];

    const toggleSection = (key: ReportSectionKey, checked: boolean) => {
        setSections((current) => (checked ? [...new Set([...current, key])] : current.filter((item) => item !== key)));
    };

    const handleClose = () => {
        setCreated(null);
        setLabel("");
        onClose();
    };

    const handleCreate = async () => {
        try {
            const response = await createShare({
                label: label.trim() || undefined,
                expiresInDays: Number(expiry) as ReportShareExpiryDays,
                sections,
            });
            setCreated(response.data ?? null);
        } catch (error) {
            const message = error && typeof error === "object" && "message" in error ? String((error as { message?: string }).message) : "Tạo link thất bại";
            notification.error({ title: message });
        }
    };

    const handleRevoke = (shareId: string) => {
        modal.confirm({
            title: "Thu hồi link này?",
            content: "Người đang giữ link sẽ không xem được nữa. Không hoàn tác được.",
            okText: "Thu hồi",
            okType: "danger",
            onOk: async () => {
                await revokeShare(shareId);
                notification.success({ title: "Đã thu hồi link" });
            },
        });
    };

    const createdUrl =
        created && typeof window !== "undefined" ? buildReportShareUrl(window.location.origin, created.token) : null;

    return (
        <ResponsiveModal title="Chia sẻ báo cáo" open={open} onCancel={handleClose} footer={null} destroyOnHidden width={560}>
            <p className="mb-3 text-xs text-muted-foreground">
                Ai có link đều xem được, không cần đăng nhập, đến khi link hết hạn hoặc bị thu hồi. Chỉ các khối bạn
                chọn mới được gửi đi; ghi chú từng giao dịch luôn bị ẩn.
            </p>

            {createdUrl ? (
                <Alert className="mb-4 border-money-in/30 bg-money-in-soft text-money-in">
                    <CircleCheck />
                    <AlertTitle className="text-foreground">Đã tạo link. Hãy sao chép ngay: link chỉ hiện một lần.</AlertTitle>
                    <AlertDescription>
                        <div className="flex w-full items-start gap-2">
                            <p className="min-w-0 flex-1 text-foreground break-all">{createdUrl}</p>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Sao chép link"
                                title="Sao chép link"
                                onClick={() => copiedToClipboard(createdUrl)}
                            >
                                <Copy className="size-4" />
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            ) : null}

            <div className="flex flex-col gap-4">
                <FormField label="Tên link (để bạn tự nhận biết)" htmlFor={labelId}>
                    <Input
                        id={labelId}
                        value={label}
                        maxLength={100}
                        placeholder="Ví dụ: Gửi vợ/chồng"
                        onChange={(event) => setLabel(event.target.value)}
                    />
                </FormField>
                <FormField label="Hạn dùng (bắt buộc)">
                    <Combobox
                        options={EXPIRY_OPTIONS}
                        value={expiry}
                        onChange={(value) => {
                            if (value) setExpiry(value);
                        }}
                    />
                </FormField>
                <FormField label="Khối được xem">
                    <div className="flex flex-col gap-2">
                        {REPORT_SECTION_OPTIONS.map((option) => (
                            <label key={option.key} className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={sections.includes(option.key)}
                                    onCheckedChange={(checked) => toggleSection(option.key, checked === true)}
                                />
                                {option.label}
                                {option.defaultShared ? null : <Tag color="warning">Nhạy cảm</Tag>}
                            </label>
                        ))}
                    </div>
                </FormField>
                <Button type="button" className="w-full" disabled={isCreating || sections.length === 0} onClick={handleCreate}>
                    {isCreating ? <Spinner data-icon="inline-start" /> : null}
                    Tạo link
                </Button>
            </div>

            <h4 className="mt-5 mb-2 text-sm font-semibold">Link đang hoạt động</h4>
            <LoadingOverlay loading={isLoading}>
                {links.length === 0 ? (
                    <EmptyState description="Chưa có link nào" />
                ) : (
                    <div className="flex flex-col gap-2">
                        {links.map((link) => (
                            <div key={link._id} className="flex items-start justify-between gap-3 rounded-md border px-3 py-2">
                                <div className="flex min-w-0 flex-col gap-0.5 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1 text-sm font-medium text-foreground">
                                        <span className="truncate">{link.label || "Link không tên"}</span>
                                        {link.isExpired ? <Tag color="default">Hết hạn</Tag> : null}
                                    </span>
                                    <span>Hết hạn {formatDate(link.expiresAt, "DD/MM/YYYY HH:mm")}</span>
                                    <span>
                                        {link.sections.length} khối · {link.viewCount} lượt xem
                                    </span>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    aria-label="Thu hồi link"
                                    title="Thu hồi link"
                                    onClick={() => handleRevoke(link._id)}
                                >
                                    <Link2Off className="size-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </LoadingOverlay>
        </ResponsiveModal>
    );
}
