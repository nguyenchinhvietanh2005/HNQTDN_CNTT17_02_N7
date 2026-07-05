# Báo cáo Audit Mã nguồn Module Quản lý Khách hàng

## 1. Trạng thái tổng quan
**Lỗi Nghiêm Trọng (Lỗi Cấu trúc Kế thừa & Phụ thuộc Module)** - Không phải lỗi Typo.

## 2. Chi tiết lỗi phát hiện (Nguyên nhân gốc rễ)
Sau khi rà soát toàn bộ cấu trúc (Tên Model, Import, Cú pháp Python, XML, và Access Rights), mã nguồn của module `quanly_khachhang` hoàn toàn **sạch sẽ và không có bất kỳ điểm mù typo nào**. 

Tuy nhiên, lỗi `TypeError: Model 'quanly_khachhang' does not exist in registry` lại xuất phát từ một **sai lầm chí mạng trong việc đảo ngược Dependencies (Phụ thuộc)** giữa 2 module `quanly_khachhang` và `quanly_congviec`.

**Diễn biến lỗi như sau:**
1. Trong file `quanly_khachhang/__manifest__.py`, bạn đã thêm `'quanly_congviec'` vào danh sách `depends`.
2. Ngược lại, trong `quanly_congviec/__manifest__.py`, bạn lại xóa `'quanly_khachhang'` đi.
3. Điều này khiến Odoo hiểu rằng: `quanly_congviec` là module gốc, và nó sẽ **ưu tiên cài đặt module `quanly_congviec` trước**.
4. Khi load mã nguồn của `quanly_congviec` (cụ thể tại file `quanly_congviec/models/congviec.py` dòng 136), có một đoạn code: `_inherit = 'quanly_khachhang'`.
5. Odoo cố gắng kế thừa (inherit) model `quanly_khachhang` nhưng tại thời điểm này, module `quanly_khachhang` chưa hề được load vào hệ thống (do nó bị xếp lịch cài đặt sau). Do đó, Odoo báo lỗi: **Model 'quanly_khachhang' does not exist in registry**.

## 3. Hướng dẫn sửa code (Actionable Fixes)

Để khắc phục, bạn cần trả lại đúng trình tự logic: "Công việc thuộc về Khách hàng, nên module Công việc phải phụ thuộc vào module Khách hàng". 

### File 1: `addons/quanly_khachhang/__manifest__.py`
**Code đang sai:**
```python
    'depends': ['base', 'nhan_su', 'quanly_congviec'],
```
**Code thay thế (Copy/Paste):**
```python
    'depends': ['base', 'nhan_su'],
```

### File 2: `addons/quanly_congviec/__manifest__.py`
**Code đang sai:**
```python
    'depends': ['base', 'nhan_su'],
```
**Code thay thế (Copy/Paste):**
```python
    'depends': ['base', 'nhan_su', 'quanly_khachhang'],
```

*(Lưu ý: Sau khi sửa file Manifest, hãy khởi động lại server Odoo và tiến hành Upgrade module `quanly_congviec` trước).*

## 4. Check-list đã rà soát
Tôi đã kiểm tra kỹ càng các yếu tố sau và xác nhận chúng hoàn toàn chính xác:
- [x] **Tính nhất quán Tên Model:** Biến `_name = 'quanly_khachhang'` khớp hoàn toàn với `res_model` trong `action_quanly_khachhang` và file `ir.model.access.csv`.
- [x] **Khởi tạo file (Init Imports):** Root `__init__.py` đã import `models`, và `models/__init__.py` đã import `khachhang`.
- [x] **Cú pháp Python cơ bản:** File `khachhang.py` viết đúng chuẩn Odoo ORM, decorator `@api.model_create_multi` và logic override `write` hoạt động tốt.
- [x] **Giao diện XML:** File `khachhang.xml` hoàn toàn hợp lệ, các thẻ cấu trúc view chuẩn xác. Đoạn action gom nhóm bạn mới thêm vào đang được comment `<!-- -->` nên không gây ảnh hưởng.
