# Money Manager — Claude Code

@AGENTS.md

## Dành riêng cho Claude Code

Luật ở `AGENTS.md` (import bên trên) là bắt buộc; tài liệu thật nằm trong `.claude/architecture/` (kỹ thuật chung) và `.claude/business/` (nghiệp vụ theo domain).
Phần còn lại của `.claude/` là công cụ cho Claude (luật tự nạp, hook, lệnh, skill, subagent) — không ghi tài liệu dự án vào đó.

- **Luật tự nạp theo đường dẫn** (`.claude/rules/`): `server.md` (`src/server`, `src/app/api`, `scripts`), `frontend.md` (component, libs, trang),
  `docs.md` (`.claude/architecture/` + `.claude/business/`, giới hạn 8 KB, tài liệu lệch code), `markdown.md` (mọi `.md`, chuẩn `.markdownlint.jsonc`).
- **Hook** `.claude/hooks/format-on-edit.mjs` (sau mỗi Edit/Write): `eslint --fix` cho `src/` + `scripts/` và báo lỗi còn lại;
  sửa bảng markdown về kiểu compact; báo file tài liệu trong `.claude/architecture/` + `.claude/business/` vượt 8 KB.
- **Quyền** (`.claude/settings.json`): cấm đọc / sửa `.env*`, `rm -rf`, force push; hỏi trước khi commit, push, checkout, cài / gỡ package, chạy script `--apply`.

## Quy trình làm việc

1. **Hiểu trước, code sau.** Việc lớn hơn sửa 1–2 file: đọc file `.claude/architecture/` + `.claude/business/` liên quan + code, đưa kế hoạch ngắn (file nào, thay đổi gì, test gì) và chờ duyệt.
2. Nghiệp vụ chưa rõ trong `.claude/business/` → hỏi người dùng, không tự bịa.
3. Tính năng full-stack → skill `/new-feature` (model → service + test → route → networkApi/hook → component).
4. **Xong việc = `/verify` pass** (lint, test, build). Không báo "xong" khi chưa chạy.
5. Thay đổi lớn → chạy subagent `reviewer` trước khi giao, sửa mục "Phải sửa".
6. Task đổi nghiệp vụ / API → hỏi người dùng có cập nhật Sổ tay OfficeHub (dự án `WEB`, nhánh "SRS Money Manager" + "API Money Manager") không;
   đồng ý → `/wiki update <module>` (subagent `wiki-docs`), không tự viết tay vào sổ tay. Đối soát định kỳ: `/wiki audit <module | tất cả>`.

## Lệnh, skill, subagent

- Lệnh: `/commit` (kiểm + commit, không push) · `/business <domain>` (tra nghiệp vụ) · `/wiki audit|update <module>` (đối soát / cập nhật SRS + API trên Sổ tay OfficeHub).
- Skill: `/verify`, `/new-feature`, `/add-env-var`, `/data-migration`; skill thiết kế (`design`, `ui-ux-pro-max`, `ui-styling`, `slides`…) chỉ lưu kết quả vào `plan_all/` (luật 7).
- Subagent: `reviewer` (soát trước khi giao, chỉ đọc) · `wiki-docs` (đối soát / cập nhật Sổ tay dự án `WEB`; ghi sổ tay chỉ khi người dùng đồng ý).

## Không được làm

- Không đọc / in / sửa `.env*`. Biến mới → skill `/add-env-var`.
- Không thêm package khi chưa hỏi. Không tự chạy script với `--apply` trên DB thật.
- Không commit / push thẳng lên `main` (push `main` = deploy). Làm trên `developer`; push chỉ khi người dùng yêu cầu.
- Không sửa / skip / xoá test để cho pass; không `eslint-disable` / `@ts-ignore` khi chưa hỏi.

## Ghi nhớ

Khi người dùng sửa lại một lỗi lặp lại của bạn, đề xuất thêm 1 dòng luật vào `AGENTS.md` hoặc file `.claude/rules/` phù hợp.
