# BÁO CÁO VÁ LỖ HỔNG PHÂN QUYỀN USER

## Danh sách file đã tạo mới / đã sửa

- `addons/quanly_congviec/models/congviec.py` (File sửa)
  - Đã import thư viện `ValidationError` từ `odoo.exceptions`.
  - Bổ sung logic kiểm tra quyền trong hàm `write`: Đã chèn đoạn code chặn việc chỉnh sửa/kéo thả task của người khác. Cụ thể:
    - Nếu người dùng hiện tại không thuộc nhóm Quản trị viên (`nhan_su.group_btl_admin`).
    - Và tài khoản đang thao tác không khớp với người được phân công (`nhanvien_id.tai_khoan_id`).
    - Thì sẽ trả về thông báo lỗi "LỖI BẢO MẬT: Bạn không có quyền kéo thả hoặc chỉnh sửa công việc của người khác!".

## Trạng thái kết quả cho từng mục yêu cầu

- **Sửa file congviec.py để chặn ở tầng Backend:** ✅ Thành công
- **Tạo báo cáo xác minh:** ✅ Thành công
