import { Schema, model, models, type Document, type Types } from "mongoose";
import { modelUserName } from "./users.model";
import { modelSourcesOfMoneyName } from "./sources-of-money.model";
import type { ReportSectionKey } from "@/libs/interfaces/monthlyReportsData";

export enum ShareLinkKind {
    SOURCE = "SOURCE",
    MONTHLY_REPORT = "MONTHLY_REPORT",
}

/**
 * Link public (không cần đăng nhập): xem lịch sử giao dịch của một nguồn tiền (`SOURCE`, mặc định)
 * hoặc một báo cáo tháng đã chốt (`MONTHLY_REPORT`, luôn có hạn).
 */
export interface IShareLink extends Document {
    userId: Types.ObjectId;
    /** Link cũ không có trường này: coi là SOURCE */
    kind?: ShareLinkKind;
    sourceOfMoneyId?: Types.ObjectId;
    monthlyReportId?: Types.ObjectId;
    /** Chỉ cho MONTHLY_REPORT: các khối được hiện */
    sections?: ReportSectionKey[];
    /** SHA-256 của token; token gốc chỉ trả về một lần lúc tạo. */
    tokenHash: string;
    label?: string;
    /** YYYY-MM-DD, giờ VN */
    from?: string | null;
    to?: string | null;
    expiresAt?: Date | null;
    revokedAt?: Date | null;
    viewCount: number;
    lastViewedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

const shareLinksSchema = new Schema<IShareLink>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: modelUserName,
            required: true,
        },
        kind: {
            type: String,
            enum: Object.values(ShareLinkKind),
            default: ShareLinkKind.SOURCE,
        },
        sourceOfMoneyId: {
            type: Schema.Types.ObjectId,
            ref: modelSourcesOfMoneyName,
            required: function (this: IShareLink) {
                return (this.kind ?? ShareLinkKind.SOURCE) === ShareLinkKind.SOURCE;
            },
        },
        monthlyReportId: { type: Schema.Types.ObjectId },
        sections: { type: [String], default: undefined },
        tokenHash: {
            type: String,
            required: true,
            unique: true,
        },
        label: {
            type: String,
            trim: true,
            default: "",
        },
        from: { type: String, default: null },
        to: { type: String, default: null },
        expiresAt: { type: Date, default: null },
        revokedAt: { type: Date, default: null },
        viewCount: { type: Number, default: 0 },
        lastViewedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

shareLinksSchema.index({ userId: 1, sourceOfMoneyId: 1, createdAt: -1 });
shareLinksSchema.index({ userId: 1, monthlyReportId: 1, createdAt: -1 });

export const modelShareLinksName = "shareLinks";
const ShareLinksModel =
    models[modelShareLinksName] || model<IShareLink>(modelShareLinksName, shareLinksSchema);

export default ShareLinksModel;
