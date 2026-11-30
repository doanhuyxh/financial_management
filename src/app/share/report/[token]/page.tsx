import LoadingComponent from "@/components/common/loading"
import PublicReportComponent from "@/components/features/public-report"
import { Suspense } from "react"

export const metadata = {
  title: "Báo cáo tài chính",
  description: "Báo cáo tài chính được chia sẻ",
  referrer: "no-referrer",
}

// Token đọc phía client (useParams): page không await params để không SSR theo request
export default function PublicReportPage() {
  return (
    <Suspense fallback={<LoadingComponent />}>
      <PublicReportComponent />
    </Suspense>
  )
}
