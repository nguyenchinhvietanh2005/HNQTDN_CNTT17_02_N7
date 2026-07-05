# BAOCAO_THAYDOI.md — Fix Circular Dependency: `congviec_ids` trong `quanly_khachhang`

> **Ngày thực hiện:** 2026-07-01  
> **Vấn đề:** `Unknown comodel_name 'quanly_congviec'` tại trường `congviec_ids` của `quanly_khachhang`  
> **Nguyên nhân gốc:** Lỗi Loading Order — `quanly_khachhang` load trước `quanly_congviec`, nhưng lại tham chiếu đến `quanly_congviec` trong trường `One2many`, dẫn đến Odoo không tìm thấy model tại thời điểm đăng ký field.  
> **Giải pháp:** Áp dụng pattern **Reverse Injection via `_inherit`** — để module con (`quanly_congviec`) bơm ngược trường vào model của module cha (`quanly_khachhang`) sau khi cả hai đã được load.

---

## 1. Danh sách file đã sửa

| File | Trạng thái | Nội dung thay đổi |
|------|-----------|------------------|
| `addons/quanly_khachhang/models/khachhang.py` | ✏️ Sửa | **Xóa** toàn bộ trường `congviec_ids = fields.One2many(...)` (7 dòng) khỏi class `QuanLyKhachHang`. |
| `addons/quanly_khachhang/views/khachhang.xml` | ✏️ Sửa | **Xóa** toàn bộ khối `<notebook>` chứa `<page string="Nhật ký tương tác (Khu vực C)">` và `<field name="congviec_ids">` bên trong Form View. |
| `addons/quanly_congviec/models/congviec.py` | ✏️ Sửa | **Thêm** class mới `QuanLyKhachHangInherit` ở cuối file, dùng `_inherit = 'quanly_khachhang'` để khai báo `congviec_ids = fields.One2many('quanly_congviec', ...)` một cách an toàn sau khi cả 2 model đã tồn tại. |
| `addons/quanly_congviec/views/congviec.xml` | ✏️ Sửa | **Thêm** Inherit View `view_khachhang_form_inherit_congviec` ở cuối file, dùng `<inherit_id ref="quanly_khachhang.view_quanly_khachhang_form"/>` + `<xpath expr="//sheet" position="inside">` để chèn notebook Khu vực C ngược vào form của Khách hàng. |
| `addons/nhan_su/__manifest__.py` | ✏️ Sửa | **Thêm** `'license': 'LGPL-3'` để tắt cảnh báo màu vàng trên Terminal. |
| `addons/quanly_khachhang/__manifest__.py` | ✏️ Sửa | **Thêm** `'license': 'LGPL-3'` để tắt cảnh báo màu vàng trên Terminal. |
| `addons/quanly_congviec/__manifest__.py` | ✏️ Sửa | **Thêm** `'license': 'LGPL-3'` để tắt cảnh báo màu vàng trên Terminal. |

---

## 2. Trạng thái kết quả

| # | Mục yêu cầu | Trạng thái | Ghi chú |
|---|-------------|-----------|---------|
| **1** | Xóa `congviec_ids` khỏi `quanly_khachhang/models/khachhang.py` | ✅ Thành công | Toàn bộ block `One2many` đã bị xóa |
| **1** | Xóa khối `<notebook>` Khu vực C khỏi `views/khachhang.xml` | ✅ Thành công | Form View giờ chỉ còn Khu vực A và B |
| **2** | Thêm class `QuanLyKhachHangInherit` vào `quanly_congviec/models/congviec.py` | ✅ Thành công | Class dùng `_inherit = 'quanly_khachhang'`, khai báo `congviec_ids` đúng chuẩn |
| **2** | Thêm Inherit View vào `quanly_congviec/views/congviec.xml` | ✅ Thành công | `xpath expr="//sheet" position="inside"` — chèn notebook vào cuối sheet |
| **3** | Thêm `'license': 'LGPL-3'` vào `nhan_su/__manifest__.py` | ✅ Thành công | — |
| **3** | Thêm `'license': 'LGPL-3'` vào `quanly_khachhang/__manifest__.py` | ✅ Thành công | — |
| **3** | Thêm `'license': 'LGPL-3'` vào `quanly_congviec/__manifest__.py` | ✅ Thành công | — |

---

## 3. Giải thích kỹ thuật — Tại sao Pattern `_inherit` giải quyết được lỗi?

```
Thứ tự load của Odoo (theo depends chain):
  base → nhan_su → quanly_khachhang → quanly_congviec

Vấn đề cũ:
  quanly_khachhang load → cố đăng ký One2many('quanly_congviec', ...) 
  → quanly_congviec CHƯA tồn tại → LỖI: Unknown comodel_name

Giải pháp mới:
  quanly_khachhang load → KHÔNG có One2many nào ✓
  quanly_congviec load → model 'quanly_congviec' đã tồn tại ✓
    → class QuanLyKhachHangInherit(_inherit='quanly_khachhang') đăng ký 
       One2many('quanly_congviec', ...) → CẢ HAI model đều tồn tại → THÀNH CÔNG ✓
    → Inherit View inject notebook Khu vực C vào form của quanly_khachhang ✓
```

---

## 4. Lệnh cập nhật module

```bash
# Cập nhật cả 3 module để Odoo nhận diện thay đổi
./odoo-bin -c odoo.conf -u nhan_su,quanly_khachhang,quanly_congviec --stop-after-init
```

> [!IMPORTANT]
> Phải cập nhật **cả 3 module cùng lúc** trong một lệnh `-u` để Odoo tính toán lại thứ tự load đúng. Nếu chỉ update `quanly_khachhang` mà không update `quanly_congviec`, Inherit View và class `_inherit` chưa được áp dụng.

---

## 5. Checklist xác minh sau khi cập nhật

- [ ] Odoo khởi động **không có lỗi đỏ** liên quan đến `quanly_congviec` hoặc `comodel_name`.
- [ ] **Cảnh báo vàng `license`** không còn xuất hiện trên Terminal cho cả 3 module.
- [ ] Mở Form View của một **Khách hàng** → Tab **"Nhật ký tương tác (Khu vực C)"** xuất hiện ở cuối form.
- [ ] Nhập "Ghi nhận tương tác" trên form Khách hàng → Lưu → Tab Khu vực C hiện thị đúng dòng Task mới sinh ra với các cột: `Ngày tạo`, `Hành động / Tên việc`, `Người thực hiện`, `Trạng thái việc`, `Điểm KPI`.
- [ ] Mở trực tiếp Form View của một **Công việc** → tất cả các trường vẫn hiển thị bình thường (không bị ảnh hưởng bởi class `_inherit`).
