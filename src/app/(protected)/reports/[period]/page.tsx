import RouteLoading from "@/components/common/route-loading"
import ReportDetailComponent from "@/components/features/report-detail"
import { Suspense } from "react"

export const metadata = {
  title: "Báo cáo tháng",
  description: "Chi tiết báo cáo tài chính một tháng",
}

// Kỳ (yyyy-mm) đọc phía client (useParams): page không await params để không SSR theo request
export default function ReportDetailPage() {
  return (
    <Suspense fallback={<RouteLoading variant="list" />}>
      <ReportDetailComponent />
    </Suspense>
  )
}
