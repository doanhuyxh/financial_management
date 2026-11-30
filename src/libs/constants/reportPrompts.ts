/**
 * Câu hỏi gợi ý cho phần ghi chú báo cáo tháng. Bản đầu để trống: ghi chú là ô tự viết.
 * Sau này thêm `{ key, question }` vào đây và render khối gợi ý; không cần đổi schema
 * (`reflection.answers` chỉ nhận key có trong danh sách này).
 */
export interface IReportPrompt {
    key: string;
    question: string;
}

export const REPORT_PROMPTS: IReportPrompt[] = [];
