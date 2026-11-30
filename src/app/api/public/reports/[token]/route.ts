import type { NextRequest } from "next/server";
import { errorResponseWithStatusCode, noStore } from "@/server/utils/responseServer";
import { MonthlyReportShareService } from "@/server/services/monthly-report-share.service";

/** Public: không cần đăng nhập, proxy bỏ qua /api/public. */
export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ token: string }> },
) {
    try {
        const { token } = await params;
        return await MonthlyReportShareService.getPublicReport(token);
    } catch (error: unknown) {
        console.error("Public report share failed", error);
        return noStore(errorResponseWithStatusCode("Something went wrong"));
    }
}
