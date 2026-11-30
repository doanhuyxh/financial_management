import type { NextRequest } from "next/server";
import { errorResponseWithStatusCode } from "@/server/utils/responseServer";
import { withIdempotency } from "@/server/utils/idempotency";
import { MonthlyReportService } from "@/server/services/monthly-report.service";

export async function GET() {
    try {
        return await MonthlyReportService.list();
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        return errorResponseWithStatusCode(message);
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        return await withIdempotency(req, "monthly-report.close", body, () =>
            MonthlyReportService.close(body),
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        return errorResponseWithStatusCode(message);
    }
}
