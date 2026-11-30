import RouteLoading from "@/components/common/route-loading"
import ReportsComponent from "@/components/features/reports"
import { Suspense } from "react"

export const metadata = {
  title: "Báo cáo tháng",
  description: "Báo cáo tài chính các tháng đã chốt",
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<RouteLoading variant="list" />}>
      <ReportsComponent />
    </Suspense>
  )
}
