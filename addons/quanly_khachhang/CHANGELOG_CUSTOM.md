# CHANGELOG_CUSTOM.md — Module `quanly_khachhang`

**Module Name:** Quản lý Khách hàng (CRM)  
**Technical Name:** `quanly_khachhang`  
**Version:** 1.0  
**Target Odoo Version:** 15.0  
**Created:** 2026-06-26  
**Author:** AI Architect Agent  

---


# CHANGELOG_CUSTOM.md — Module `quanly_khachhang`
**Module Name:** Quản lý Khách hàng (CRM)  
**Technical Name:** `quanly_khachhang`  
**Version:** 1.0  
**Target Odoo Version:** 15.0  
**Created:** 2026-06-26  
**Author:** AI Architect Agent  
---
## 1. Mục tiêu Module
Module `quanly_khachhang` được xây dựng để quản lý danh sách khách hàng tiềm năng và cơ hội kinh doanh, tích hợp trực tiếp với module nhân sự tùy chỉnh `nhan_su` thông qua liên kết Many2one đến mô hình `nhan_vien`.
---
## 2. Danh sách file & thư mục được tạo mới
```
addons/quanly_khachhang/
├── __init__.py
├── __manifest__.py
├── CHANGELOG_CUSTOM.md             ← File này
├── models/
│   ├── __init__.py
│   └── khachhang.py
├── security/
│   └── ir.model.access.csv
└── views/
    ├── khachhang.xml
    └── menu.xml
```
| File | Mô tả |
|------|-------|
| `__init__.py` | Import package `models` |
| `__manifest__.py` | Metadata, dependencies, thứ tự tải dữ liệu |
| `models/__init__.py` | Import model `khachhang` |
| `models/khachhang.py` | Định nghĩa class `QuanLyKhachHang` với toàn bộ fields |
| `security/ir.model.access.csv` | Quyền truy cập CRUD cho `base.group_user` |
| `views/khachhang.xml` | Form View, Tree View, Search View, Window Action |
| `views/menu.xml` | Cấu trúc menu 3 cấp |
---
## 3. Schema cơ sở dữ liệu — Model `quanly_khachhang`
**Tên kỹ thuật (technical name):** `quanly_khachhang`  
**Bảng PostgreSQL:** `quanly_khachhang`  
**_rec_name:** `name`  
**_order:** `name asc`  
| Tên trường | Kiểu dữ liệu | Bắt buộc | Giá trị mặc định | Mô tả |
|-----------|-------------|----------|-----------------|-------|
| `name` | `Char` | ✅ Yes | — | Tên khách hàng hoặc tên cơ hội kinh doanh |
| `phone` | `Char` | ❌ No | — | Số điện thoại liên hệ |
| `email` | `Char` | ❌ No | — | Địa chỉ email liên hệ |
| `status` | `Selection` | ✅ Yes | `'new'` | Trạng thái tiến trình CRM |
| `nhanvien_id` | `Many2one → nhan_vien` | ✅ Yes | — | FK liên kết nhân viên phụ trách |
### Các giá trị của trường `status` (Selection):
| Key | Label | Màu decoration trong list view |
|-----|-------|-------------------------------|
| `new` | Mới tiếp cận | 🔵 `decoration-info` |
| `hot` | Tiềm năng lớn | 🟡 `decoration-warning` |
| `won` | Đã chốt hợp đồng | 🟢 `decoration-success` |
| `lost` | Thất bại | 🔴 `decoration-danger` |
---
## 4. Cơ chế liên kết với module `nhan_su`
Module `quanly_khachhang` liên kết với module `nhan_su` theo các cơ chế sau:
### 4.1 Dependency khai báo trong `__manifest__.py`
```python
'depends': ['base', 'nhan_su'],
```
Odoo đảm bảo `nhan_su` được cài đặt và tải vào cơ sở dữ liệu **trước** khi `quanly_khachhang` được khởi tạo. Điều này đảm bảo model `nhan_vien` đã tồn tại khi Odoo ORM xây dựng bảng `quanly_khachhang`.
### 4.2 Many2one Foreign Key trong `models/khachhang.py`
```python
nhanvien_id = fields.Many2one(
    comodel_name='nhan_vien',     # Trỏ đến model nhan_vien của module nhan_su
    string='Nhân viên phụ trách',
    required=True,
    ondelete='restrict',          # Ngăn xóa nhân viên nếu còn khách hàng phụ trách
)
```
- Odoo ORM tự động tạo cột `nhanvien_id` kiểu `INTEGER` trong bảng PostgreSQL `quanly_khachhang`.
- Khi người dùng chọn nhân viên trong form, Odoo hiển thị giá trị `ho_va_ten` (trường `_rec_name` của model `nhan_vien`) thay vì technical ID.
- Thuộc tính `ondelete='restrict'` đảm bảo toàn vẹn tham chiếu: không thể xóa nhân viên nếu vẫn còn bản ghi khách hàng liên kết đến họ.
### 4.3 Hiển thị `ho_va_ten` trong UI
Vì model `nhan_vien` khai báo `_rec_name = 'ho_va_ten'`, Odoo tự động sử dụng trường tính toán này làm nhãn hiển thị trong tất cả các widget `Many2one`, dropdown, và breadcrumb trỏ đến `nhan_vien` — không cần bất kỳ cấu hình thêm nào.
---
## 5. Cấu trúc View & Menu
### 5.1 Views
- **Form View** (`view_quanly_khachhang_form`): Bố cục chia thành 2 nhóm rõ ràng — "Thông tin liên hệ" và "Phân công & Trạng thái". Tiêu đề sử dụng `oe_title` chuẩn Odoo.
- **Tree View** (`view_quanly_khachhang_tree`): Hiển thị 5 cột chính với color-coded decoration cho cột `status`.
- **Search View** (`view_quanly_khachhang_search`): Hỗ trợ tìm kiếm theo tên, SĐT, email, nhân viên; cùng các bộ lọc nhanh theo trạng thái và nhóm theo nhân viên/trạng thái.
### 5.2 Menu hierarchy
```
Quản lý Khách hàng          (sequence=15, root app menu)
└── Nghiệp vụ CRM           (sequence=10, category submenu)
    └── Danh sách khách hàng (sequence=1, action leaf → action_quanly_khachhang)
```
---
## 6. Phân quyền truy cập
| ID | Model | Nhóm | Đọc | Ghi | Tạo | Xóa |
|----|-------|------|-----|-----|-----|-----|
| `access_quanly_khachhang` | `quanly_khachhang` | `base.group_user` | ✅ | ✅ | ✅ | ✅ |
> ⚠️ **Khuyến nghị bảo mật:** Theo báo cáo đánh giá hệ thống (`DANH_GIA_HE_THONG.txt`), nên bổ sung nhóm phân quyền chuyên biệt (Sales Manager / Sales User) và thu hồi quyền xóa đối với nhóm người dùng thông thường trong môi trường production.
---
## 7. Ghi chú kỹ thuật
- Toàn bộ file sử dụng encoding `UTF-8`.
- Tên Selection key sử dụng tiếng Anh viết thường (`'new'`, `'hot'`, `'won'`, `'lost'`) theo chuẩn Odoo để tránh lỗi encoding và hỗ trợ đa ngôn ngữ.
- Module không chứa controller HTTP (không cần thiết cho CRM backend-only).
- File `demo/demo.xml` **không được khai báo** trong `__manifest__.py` để tránh lỗi file không tồn tại (bài học từ module `nhan_su`).



## 8. CHỈNH SỬA TỪ REQUEST
## ✅ SUCCESSFUL CREATIONS

| Exact File Path | Creation Status | Summary |
| :--- | :--- | :--- |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\__init__.py` | SUCCESS | Module root `__init__.py` importing models subpackage. |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\__manifest__.py` | SUCCESS | Module manifest defining metadata, dependencies (`base`, `nhan_su`), and data load order. |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\models\__init__.py` | SUCCESS | Models subpackage `__init__.py` importing the `khachhang` model. |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\models\khachhang.py` | SUCCESS | Core model class `quanly_khachhang` with all specified fields and `Many2one` linking to `nhan_vien`. |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\security\ir.model.access.csv` | SUCCESS | Security rules granting full CRUD permissions (1,1,1,1) for `quanly_khachhang` to `base.group_user`. |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\views\khachhang.xml` | SUCCESS | XML file containing Form, Tree, and Search views, plus the Window Action for the model. |
| `\\wsl.localhost\Ubuntu-22.04\home\vietanh0123\Business-Internship\addons\quanly_khachhang\views\menu.xml` | SUCCESS | XML file configuring the 3-level menu hierarchy linking to the defined window action. |

---

## ❌ ERRORS & FAILURES

No files failed to create during this session. All requested files were initialized successfully.

---

## Database Schemas & Infrastructure Binding

- **Custom Fields Injected**:
  - `name`: `Char`, required.
  - `phone`: `Char`.
  - `email`: `Char`.
  - `status`: `Selection` (`new`, `hot`, `won`, `lost`), default `'new'`, required.
  - `nhanvien_id`: `Many2one` pointing to `nhan_vien`, required.

- **Binding to `nhan_su` Infrastructure**:
  The `quanly_khachhang` module successfully binds to the existing `nhan_su` module by depending on it in `__manifest__.py` and establishing a `Many2one` relationship to the `nhan_vien` model via the `nhanvien_id` field. The target model uses the `ho_va_ten` compute field as its `_rec_name`, which is automatically respected by Odoo in relational widgets.
