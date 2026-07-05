# BAOCAO_TACHCHUCNANG_QLCV.md — Báo cáo thay đổi "Tách chức năng Quản lý công việc"

> **Ngày thực hiện:** 2026-07-01  
> **Module nâng cấp:** `quanly_congviec`

---

## 1. Danh sách file đã tạo mới / đã sửa

| File | Trạng thái | Nội dung thay đổi |
|------|-----------|------------------|
| `addons/quanly_congviec/data/sequence.xml` | 🆕 Mới | Tạo sequence `quanly_congviec` với prefix `CV`, padding `4` và `noupdate="1"`. |
| `addons/quanly_congviec/__manifest__.py` | ✏️ Sửa | Bổ sung file `data/sequence.xml` vào danh sách `data`. |
| `addons/quanly_congviec/models/congviec.py` | ✏️ Sửa | Thêm trường `ma_cong_viec` (readonly, mặc định 'New'). Ghi đè `create` (`@api.model_create_multi`) để gọi `ir.sequence` sinh mã tự động. |
| `addons/quanly_congviec/views/congviec.xml` | ✏️ Sửa | - **Tree**: Bổ sung `ma_cong_viec` (đầu tiên), `write_date`. Thêm `decoration-danger="deadline &lt; current_date and state != 'done'"`.<br>- **Form/Kanban**: Chèn `ma_cong_viec`.<br>- **Action**: Sửa `action_quanly_congviec` thành `kanban,tree,form`. Tạo mới `action_quanly_congviec_list` thành `tree,kanban,form`. |
| `addons/quanly_congviec/views/menu.xml` | ✏️ Sửa | Tổ chức lại menu: tạo Sub-menu "Danh sách công việc" (sequence=5) trỏ về Action mới. Đổi menu cũ "Tiến độ & Task" thành sequence=10 để xếp phía sau. |

---

## 2. Trạng thái kết quả

| # | Yêu cầu | Trạng thái | Ghi chú |
|---|---------|-----------|---------|
| 1 | Tạo Mã Công Việc tự sinh (Sequence) | ✅ Thành công | Đã tạo file `data/sequence.xml`. |
| 1 | Bổ sung file sequence vào `__manifest__.py` | ✅ Thành công | Load đầu tiên trong block data. |
| 2 | Cập nhật Model (`models/congviec.py`) | ✅ Thành công | Đã thêm trường `ma_cong_viec` và override `@api.model_create_multi def create`. |
| 3 | Tách Menu và Action | ✅ Thành công | Action `action_quanly_congviec_list` mặc định là Tree, action cũ mặc định là Kanban. Đã sửa lại `menu.xml` theo đúng sequence. |
| 4 | Cập nhật Giao diện (Thêm cột, cảnh báo đỏ) | ✅ Thành công | `<tree>` đã có `decoration-danger` cho deadline quá hạn, thêm `ma_cong_viec` và `write_date`. `<form>` và `<kanban>` cũng đã hiển thị `ma_cong_viec`. |

---

## 3. Checklist xác minh cần làm thủ công

> [!CAUTION]
> **Nhớ cập nhật module để áp dụng các thay đổi Schema và XML!**
> ```bash
> ./odoo-bin -c odoo.conf -u quanly_congviec --stop-after-init
> ```

- [ ] **Kiểm tra dữ liệu cũ**: Các bản ghi cũ (nếu có) sẽ có mã `ma_cong_viec` là `New`. Nếu cần đánh lại mã, có thể chạy shell script.
- [ ] **Tạo công việc mới**: Thử tạo một task mới từ menu Danh sách, kiểm tra mã tự sinh có dạng `CV0001` không.
- [ ] **Cảnh báo đỏ**: Chỉnh `deadline` của một task chưa `done` về ngày hôm qua (hoặc tuần trước). Ra màn hình Tree xem dòng đó có bị bôi đỏ không.
- [ ] **Menu điều hướng**:
  - Bấm `Danh sách công việc` → `Tất cả công việc`: Phải ra màn hình Tree.
  - Bấm `Tiến độ & Task` → `Bảng tiến độ`: Phải ra màn hình Kanban.
