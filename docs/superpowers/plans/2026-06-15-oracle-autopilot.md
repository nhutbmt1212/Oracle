# Auto-Pilot & Senior Workflow Implementation Plan

## Goal
Hoàn thiện vòng lặp Auto-Pilot cho Project Oracle, bổ sung các mảnh ghép còn thiếu của một "Senior Engineer" thực thụ: Quản lý Snapshot (Git), Bàn giao Context (Memory), và Chuyển số (Advance Task).

## Những điểm thiếu hụt đã được bổ sung
1. **Git Snapshotting (Chốt sổ an toàn)**: `advance_task` không chỉ đổi status trong file YAML, mà PHẢI tự động tạo Git Commit. Nếu không commit, lệnh `revert_task` (vốn dùng git reset) sẽ vô dụng.
2. **Context Handover (Bàn giao trí nhớ)**: Khi đóng Task 1 chuyển sang Task 2, AI của Task 2 cần biết Task 1 đã làm cụ thể cái gì. Cần ghi lại `summary` vào một file `.engine/context.md` để bơm kèm vào rules.
3. **Live Dashboard**: Tự động render một file báo cáo tiến độ (vd: `STATUS.md`) mỗi lần advance, để user luôn thấy bức tranh tổng thể.

## Proposed Changes

### 1. Engine Core (`src/controller.ts`)
- Thêm method `advanceTask(summary: string)`:
  - Kiểm tra xem task hiện tại đã thỏa mãn chưa.
  - Tự động chạy `git add .` và `git commit -m "oracle: complete task <id> - <name>"`. (Tạo snapshot cho `revert_task`).
  - Append `summary` vào `.engine/context.md`.
  - Update `manifest.yaml` (đổi PENDING -> DONE, tìm task tiếp theo).
  - Update `meta.currentTaskId`.
  - Gọi `rulesManager.updateActiveTaskRules()` (kèm theo nội dung của `context.md` để AI task mới có bộ nhớ).

### 2. File System / Context Manager
- Thêm logic xử lý `.engine/context.md` vào `RulesManager` hoặc `FileSystem` để nối (append) các tóm tắt sau mỗi task.

### 3. MCP Server (`oracle-mcp/tools.ts` & `handler.ts`)
- Đăng ký tool mới: `advance_task` với schema yêu cầu tham số `summary`.

### 4. Oracle Skill (`SKILL.md`)
- Thêm option: `Auto-Pilot`.
- Dạy AI prompt vòng lặp:
  > "Khi chạy Auto-Pilot: Đọc manifest -> Gọi subagent viết code -> Gọi `check_status` -> Nếu pass, tóm tắt những gì đã làm và gọi `advance_task(summary)` -> Lặp lại đến hết dự án."

## Verification Plan
1. **Automated Tests**:
   - Mock Git để đảm bảo `advanceTask` có gọi commit.
   - Kiểm tra `manifest.yaml` và `context.md` được update đúng.
2. **Manual Test**: Chạy thử luồng: Init -> Sửa code -> Check status -> Advance (kiểm tra git log có commit không) -> Kiểm tra rules.md của task mới có chứa context cũ không.

## User Review Required
- Bạn có đồng ý với việc Oracle sẽ **tự động tạo Git commit** mỗi khi Advance Task không? (Đây là bắt buộc để `revert_task` hoạt động đúng chức năng).
