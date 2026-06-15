# Project Oracle Engine

Project Oracle là một công cụ quản lý tác vụ (task management engine) tự động hóa nhằm thực thi các quy trình phát triển phần mềm chặt chẽ và độc lập (atomic). Nó đóng vai trò là một người điều phối (Radar + Auto-Pilot) để đảm bảo rằng các AI agent (Claude, GPT, v.v.) chỉ làm việc trên những gì chúng được giao, tránh tình trạng code bị sai lệch (drift), AI tự bịa đặt (hallucinations), và các thay đổi nằm ngoài phạm vi.

## 🚀 Triết Lý Cốt Lõi

Khi xây dựng các dự án phức tạp với AI, ngữ cảnh (context) thường trở nên lộn xộn. Project Oracle giải quyết vấn đề này bằng cách:
1. **Cô lập Độc lập (Atomic Isolation)**: Nó giới hạn "tầm nhìn" của AI chỉ ở tác vụ hiện tại bằng cách sử dụng file `.gemini/rules.md`.
2. **Không Sai Lệch (Zero Drift)**: Nó kiểm tra nghiêm ngặt các thay đổi của file so với phạm vi của tác vụ hiện tại.
3. **Lái Tự Động (Auto-Pilot)**: Nó xử lý việc chuyển đổi giữa các tác vụ, bao gồm tự động tạo các bản ghi Git (snapshot) để hoàn tác (undo) và bàn giao bộ nhớ (context) từ tác vụ này sang tác vụ tiếp theo.

## 📦 Cách Sử Dụng Project Oracle

### Giai đoạn 1: Thiết Lập (Radar)
Bắt đầu với một thư mục trống hoặc một kho lưu trữ (repository) hiện có.

1. **Gõ `/oracle`** trong khung chat của IDE.
2. Chọn **`Init project (Khởi tạo engine)`**.
   - Oracle tự động thiết lập kho lưu trữ Git và tạo file `.engine/manifest.yaml` để theo dõi tiến độ.
   - Oracle tạo `.gemini/rules.md` để khóa AI vào tác vụ đầu tiên.
3. Yêu cầu AI (hoặc tự viết) một kế hoạch triển khai chi tiết từng bước.
4. **Gõ `/oracle` -> Chọn `Modify plan`** và dán kế hoạch của bạn vào để tải nó vào hệ thống theo dõi của engine.

### Giai đoạn 2: Thực Thi (Do Subagent Thực Hiện)
Đối với mỗi tác vụ, hãy làm theo vòng lặp sau:

1. **Subagent Viết Code**: Bạn (hoặc Auto-Pilot) gọi một AI subagent để viết code cho tác vụ hiện tại (ví dụ: Task 1.1). Nhờ có `.gemini/rules.md`, AI chỉ biết về Task 1.1.
2. **Kiểm Tra**: **Gõ `/oracle` -> Chọn `Check status`**.
   - Oracle quét tất cả các file đã bị thay đổi trong không gian làm việc (workspace).
   - Nếu subagent sửa đổi các file ngoài phạm vi của Task 1.1, Oracle sẽ đưa ra **CẢNH BÁO (ALERT)**.
   - Nếu có cảnh báo, bạn có thể **Gõ `/oracle` -> Chọn `Revert task`** để hoàn tác các thay đổi sai lệch đó.
3. **Chuyển Bước**: Nếu code đã hoàn hảo, **Gõ `/oracle` -> Chọn `Advance task`**.
   - Oracle đánh dấu Task 1.1 là ĐÃ XONG (DONE).
   - Oracle tự động chạy `git commit` để lưu một bản sao (snapshot) an toàn.
   - Oracle yêu cầu bạn tóm tắt nhanh những gì đã làm (Bàn giao Context).
   - Oracle kích hoạt Task 1.2, cập nhật các quy tắc (rules) để subagent tiếp theo biết phải làm gì.

### Giai đoạn 3: Auto-Pilot (Chế độ Rảnh Tay)
Nếu bạn muốn ngồi lại và xem phép thuật xảy ra:

1. **Gõ `/oracle` -> Chọn `Auto-Pilot`**.
2. AI sẽ đảm nhận vai trò của một **Quản Lý Dự Án (Project Manager)**.
3. Nó sẽ tự động đọc manifest, gọi một subagent viết code, gọi `check_status`, và gọi `advance_task` trong một vòng lặp vô hạn cho đến khi toàn bộ dự án hoàn thành.

## 🧠 Cấu trúc 5 Tầng Tối Thượng (Master Framework)
Để xây dựng các ứng dụng đạt chuẩn Production, Oracle bắt buộc tuân theo quy trình 5 bước:
1. **SPEC.md (Nghiệp vụ & UX)**: Sinh ra từ quá trình phỏng vấn. Định nghĩa *Làm cái gì* và *Tại sao*.
2. **ARCHITECTURE.md (Kiến trúc & Data)**: Sơ đồ DB, hợp đồng API, và Tech Stack.
3. **ENVIRONMENT (Môi trường)**: Quản lý biến `.env` và bảo vệ code bằng Git.
4. **PLAN (manifest.yaml & tasks)**: Băm nhỏ dự án thành các tác vụ độc lập (Atomic Tasks).
5. **QA (check_status)**: Quản lý chất lượng, chặn sai lệch scope.

## ⚡ Bộ nhớ Xuyên Phiên (Catchup tốn 0 token)
Bạn chán ngán cảnh phải copy/paste lại hàng tá yêu cầu khi mở lại dự án vào hôm sau?
Oracle tự động thu thập trạng thái dự án (từ `SPEC.md`, `ARCHITECTURE.md` và tóm tắt task) nhồi thẳng vào file hệ thống `.gemini/rules.md`.
**Ngay khi bạn mở một phiên chat mới, AI (tôi) ngay lập tức bắt nhịp toàn bộ dự án mà không hề "cắn" hàng ngàn token bộ nhớ.**

## 📁 Kiến Trúc Hệ Thống

- `.engine/SPEC.md`: Chứa các quy tắc nghiệp vụ lõi.
- `.engine/ARCHITECTURE.md`: Chứa Tech Stack và Cấu trúc dữ liệu.
- `.engine/manifest.yaml`: Nguồn dữ liệu trung tâm duy nhất cho tất cả các tác vụ và trạng thái hiện tại.
- `.engine/tasks/`: Chứa các hướng dẫn chi tiết cho từng tác vụ.
- `.engine/context.md`: File "Bộ nhớ". Tóm tắt của các tác vụ đã hoàn thành được nối thêm vào đây để các subagent trong tương lai hiểu được lịch sử.
- `.gemini/rules.md`: Nơi tiêm (inject) prompt đang hoạt động. Nó kết hợp hướng dẫn tác vụ hiện tại + lịch sử ngữ cảnh.
- `STATUS.md`: Một bảng điều khiển trực tiếp (live dashboard) được tạo ở thư mục gốc của không gian làm việc, hiển thị tiến độ tổng thể.

## 🛠️ Công cụ MCP (MCP Tools)

Oracle cung cấp các công cụ này cho AI thông qua Giao thức Ngữ cảnh Mô hình (Model Context Protocol - MCP):
- `init_project`: Khởi tạo các cấu trúc theo dõi.
- `check_status`: Kiểm tra Git diff so với tác vụ hiện tại.
- `revert_task`: Thực hiện `git checkout` để khôi phục không gian làm việc về trạng thái an toàn.
- `modify_plan`: Cập nhật `manifest.yaml` với các yêu cầu mới.
- `advance_task`: Hoàn thành tác vụ hiện tại, commit lên Git, và kích hoạt tác vụ tiếp theo.
