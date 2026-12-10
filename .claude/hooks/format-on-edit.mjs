// Sau mỗi lần Claude sửa file:
//  - .ts/.tsx/.js/.mjs trong src/ hoặc scripts/ → eslint --fix; còn lỗi thì báo lại cho Claude (exit 2)
//  - .md (trừ node_modules, .claude/skills của bên thứ ba) → sửa bảng về kiểu compact (| --- |, markdownlint MD060)
//  - .md trong .claude/architecture/ hoặc .claude/business/ → báo nếu vượt ~8 KB (AGENTS.md: vượt thì tách theo domain con)
// Chưa có node_modules thì bỏ qua, không chặn công việc.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

let input = {}
try { input = JSON.parse(readFileSync(0, 'utf8')) } catch { process.exit(0) }

const file = input?.tool_input?.file_path
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd()
if (!file || !existsSync(file)) process.exit(0)

const rel = path.relative(root, path.resolve(file)).split(path.sep).join('/')
if (rel.startsWith('..')) process.exit(0) // file ngoài repo

function run(cmd, args, cwd) {
  try {
    execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' })
    return { ok: true }
  } catch (e) {
    if (e.code === 'ENOENT') return { ok: true } // công cụ chưa cài → bỏ qua
    return { ok: false, out: `${e.stdout ?? ''}${e.stderr ?? ''}`.trim() }
  }
}

// Bảng Markdown kiểu "compact" (markdownlint MD060): |a|b| / |---|---| → | a | b | / | --- | --- |
// Tách ô theo `|` không nằm trong `code` và không bị thoát (\|). Bỏ qua khối code rào.
function splitCells(row) {
  const cells = []
  let cur = ''
  let tick = 0
  for (let i = 0; i < row.length; i++) {
    const ch = row[i]
    if (ch === '\\' && row[i + 1] === '|') { cur += '\\|'; i++; continue }
    if (ch === '`') {
      let n = 1
      while (row[i + n] === '`') n++
      tick = tick === 0 ? n : tick === n ? 0 : tick
      cur += '`'.repeat(n); i += n - 1; continue
    }
    if (ch === '|' && tick === 0) { cells.push(cur.trim()); cur = ''; continue }
    cur += ch
  }
  cells.push(cur.trim())
  return cells
}

if (rel.endsWith('.md')) {
  if (!rel.includes('node_modules/') && !rel.startsWith('.claude/skills/')) {
    const src = readFileSync(file, 'utf8')
    let inFence = false
    const fixed = src.split('\n').map((line) => {
      if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; return line }
      const t = line.trim()
      if (inFence || t.length < 3 || !t.startsWith('|') || !t.endsWith('|') || t.endsWith('\\|')) return line
      const cells = splitCells(t.slice(1, -1))
      return `${line.match(/^\s*/)[0]}| ${cells.join(' | ')} |`
    }).join('\n')
    if (fixed !== src) writeFileSync(file, fixed)
  }

  const DOC_MAX_BYTES = 8 * 1024
  if (rel.startsWith('.claude/architecture/') || rel.startsWith('.claude/business/')) {
    const size = statSync(file).size
    if (size > DOC_MAX_BYTES) {
      process.stderr.write(
        `${rel} dài ${(size / 1024).toFixed(1)} KB, vượt giới hạn ~8 KB của tài liệu agent. ` +
        `Tách theo domain con (xem .claude/rules/docs.md), thêm dòng vào bảng định tuyến trong AGENTS.md và README.md mục lục, sửa liên kết cũ.\n`)
      process.exit(2)
    }
  }
  process.exit(0)
}

if (/^(src|scripts)\/.*\.(tsx?|mjs|js)$/.test(rel)) {
  if (!existsSync(path.join(root, 'node_modules'))) process.exit(0)
  const r = run('bunx', ['eslint', '--fix', rel], root)
  if (!r.ok && r.out) {
    process.stderr.write(`ESLint còn lỗi ở ${rel} — sửa trước khi tiếp tục (không thêm eslint-disable):\n${r.out.slice(0, 4000)}\n`)
    process.exit(2)
  }
}
process.exit(0)
