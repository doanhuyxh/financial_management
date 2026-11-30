import type { NextRequest } from "next/server";
import { errorResponseWithStatusCode } from "@/server/utils/responseServer";
import { MonthlyReportService } from "@/server/services/monthly-report.service";

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        return await MonthlyReportService.preview({
            year: searchParams.get("year"),
            month: searchParams.get("month"),
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        return errorResponseWithStatusCode(message);
    }
}
