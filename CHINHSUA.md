# CHINHSUA.md - Báo cáo Chỉnh sửa Dependencies

Tôi đã thực hiện thay đổi cấu hình `depends` trong 2 file `__manifest__.py` của hệ thống để khắc phục triệt để lỗi "Model does not exist in registry" do cấu hình vòng lặp phụ thuộc bị ngược.

## 1. Module `quanly_khachhang`
**File:** `addons/quanly_khachhang/__manifest__.py`
**Thay đổi:** Loại bỏ `quanly_congviec` khỏi mảng `depends`.
**Code hiện tại:**
```python
    'depends': ['base', 'nhan_su'],
```
**Lý do:** Khách hàng là thực thể độc lập. Module này không được phép phụ thuộc ngược lại vào module Công việc.

## 2. Module `quanly_congviec`
**File:** `addons/quanly_congviec/__manifest__.py`
**Thay đổi:** Bổ sung `quanly_khachhang` vào mảng `depends`.
**Code hiện tại:**
```python
    'depends': ['base', 'nhan_su', 'quanly_khachhang'],
```
**Lý do:** Công việc được sinh ra để phục vụ Khách hàng (có trường `khachhang_id`), do đó nó BẮT BUỘC phải cài đặt sau module Khách hàng để kế thừa (inherit) và mapping dữ liệu.

---
**Hướng dẫn tiếp theo dành cho bạn:**
Bạn vui lòng chạy lại server Odoo và thực hiện Update cả 2 module để cấu hình mới có hiệu lực. Hệ thống sẽ nhận diện và nạp model `quanly_khachhang` đúng thứ tự!
