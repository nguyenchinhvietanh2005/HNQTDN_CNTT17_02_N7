# BAOCAO_PHAN_QUYEN_GIAO_VIEC.md - Báo cáo Thiết lập Quyền giao việc (Mô hình Quản trị tập trung)

Tôi đã hoàn tất việc tinh chỉnh quyền truy cập tại Form View của module Quản lý công việc (`quanly_congviec`) nhằm đáp ứng chính xác kịch bản Demo theo mô hình "Quản trị tập trung".

## 1. Phương pháp kỹ thuật (Backend kết hợp Frontend)

Để đáp ứng được yêu cầu khóa trường dữ liệu dựa theo "nhóm quyền" (Groups) ngay trên giao diện mà không làm ảnh hưởng đến cấu trúc Database, tôi đã triển khai kỹ thuật như sau:

**Tại Backend (File `congviec.py`):**
Tạo thêm một trường tính toán ảo `is_admin_user`. Mỗi khi hệ thống load một Task lên màn hình, hàm `_compute_is_admin_user` sẽ chạy ngầm và kiểm tra xem người dùng hiện tại có thuộc nhóm Admin (`nhan_su.group_btl_admin`) hay không. Nếu có, nó trả về giá trị `True`.

**Tại Frontend (File `congviec.xml`):**
Chèn trường ảo này vào Form View nhưng đặt `invisible="1"` (ẩn đi). Sau đó, gắn thuộc tính `attrs` cho trường `nhanvien_id` (Người thực hiện):
`attrs="{'readonly': [('is_admin_user', '=', False)]}"`
Cơ chế này ép Frontend khóa cứng trường Nhập liệu (chuyển sang dạng Read-only) nếu hệ thống phát hiện `is_admin_user` mang giá trị `False` (Tức người đang thao tác là NV CSKH hoặc Kỹ thuật).

## 2. Giải pháp này phục vụ "Quản trị tập trung" như thế nào?

Trong mô hình **Quản trị tập trung**, việc phân bổ nguồn lực (nhân sự) luôn là đặc quyền tối cao của cấp Quản lý (Admin) nhằm tránh tình trạng:
- Nhân viên tự đùn đẩy công việc cho nhau.
- Nhân viên tự gỡ bỏ tên mình khỏi một Task đang chậm trễ.
- Sai lệch sổ sách KPIs.

Bằng cấu hình này, một **Nhân viên CSKH/Kỹ thuật** khi click vào công việc bất kỳ (kể cả việc của mình) sẽ chỉ thấy tên người thực hiện bị "xám đi" (không thể chọn hoặc sửa đổi). Qua đó, các Task sinh ra đều phải được **Admin** xét duyệt và chỉ định đích danh người thực hiện, đảm bảo sự kiểm soát gắt gao tuyệt đối của tổ chức.

---
Hãy cập nhật hệ thống để trải nghiệm thay đổi này:
```bash
./odoo-bin -d <tên_database> -u quanly_congviec --stop-after-init
```
