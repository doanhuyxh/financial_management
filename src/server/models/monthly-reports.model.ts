import { Schema, model, models, type Document, type Types } from "mongoose";
import { modelUserName } from "./users.model";
import type { IReportReflection, IReportSnapshot } from "@/libs/interfaces/monthlyReportsData";

/**
 * Báo cáo tài chính tháng đã chốt: snapshot số liệu tại lúc chốt (không tính lại khi xem).
 * Nghiệp vụ: business/monthly-report.md.
 */
export interface IMonthlyReport extends Document {
    userId: Types.ObjectId;
    year: number;
    month: number;
    snapshot: IReportSnapshot;
    reflection: IReportReflection;
    /** Tăng mỗi lần chốt lại */
    revision: number;
    firstClosedAt: Date;
    closedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const monthlyReportsSchema = new Schema<IMonthlyReport>(
    {
        userId: { type: Schema.Types.ObjectId, ref: modelUserName, required: true },
        year: { type: Number, required: true },
        month: { type: Number, required: true, min: 1, max: 12 },
        snapshot: { type: Schema.Types.Mixed, required: true },
        reflection: {
            type: Schema.Types.Mixed,
            default: () => ({ note: "", answers: [] }),
        },
        revision: { type: Number, default: 1 },
        firstClosedAt: { type: Date, required: true },
        closedAt: { type: Date, required: true },
    },
    { timestamps: true, minimize: false },
);

monthlyReportsSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

export const modelMonthlyReportsName = "monthlyReports";
const MonthlyReportsModel =
    models[modelMonthlyReportsName] ||
    model<IMonthlyReport>(modelMonthlyReportsName, monthlyReportsSchema);

export default MonthlyReportsModel;
