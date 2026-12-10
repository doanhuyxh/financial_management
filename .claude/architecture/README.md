# Architecture — mục lục

Tài liệu kỹ thuật chung của Money Manager (Next.js 16 + React 19 + MongoDB/Mongoose, frontend và API chung một app). Nghiệp vụ theo domain: [../business/README.md](../business/README.md).
Chỉ mở file cần cho task; mỗi file ≤ ~8 KB.

| File | Nội dung |
| --- | --- |
| [commands.md](commands.md) | Chạy, build, lint, test, env, script một lần, deploy, MCP, shadcn CLI |
| [structure.md](structure.md) | Stack, cây thư mục, mô hình render SPA, ranh giới client/server |
| [data-flow.md](data-flow.md) | Luồng request, response chuẩn, cache React Query + bảng invalidate, checklist CRUD mới, ảnh khởi động iOS |
| [conventions.md](conventions.md) | Component, feature module, hook, hằng số / key, TypeScript, git |
| [ui.md](ui.md) | Ngôn ngữ, định dạng tiền / ngày, màu và số tiền, nút, modal, ô số tiền |
| [pages.md](pages.md) | URL → feature, query param, menu, điều hướng mobile |
| [database.md](database.md) | Kết nối Mongo, collections, trường chính, index |
| [database-writes.md](database-writes.md) | Quy tắc ghi số dư (bắt buộc), migration (backfill lười, script một lần) |
