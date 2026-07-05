# Báo cáo Thống kê & Phân tích Mã nguồn Hệ thống (3 Modules)

Dưới đây là bản thống kê rà soát chi tiết cấu trúc của 3 module `nhan_su`, `quanly_khachhang` và `quanly_congviec`. Dựa trên việc phân tích luồng liên kết giữa Manifest, Python Models, XML Views và Access Rights, tôi đã tìm ra lý do khiến menu của bạn bị ẩn.

---

## 1. Module: `nhan_su`
- **File `__manifest__.py`:**
  - `depends`: `['base', 'sales_team']`
  - `data`: 11 files (bao gồm 3 file security và 8 file views).
- **Cấu trúc Model (Python):**
  - Khai báo biến `_name`: Có 7 model chính (`nhan_vien`, `lich_su_cong_tac`, `chuc_vu`, `don_vi`, `nhan_su.nhom`, `chung_chi_bang_cap`, `danh_sach_chung_chi_bang_cap`).
  - Khai báo `_inherit`: Không sử dụng.
  - Khởi tạo `__init__.py`: Đã import đầy đủ và chuẩn xác các model.
- **Giao diện & Action (XML):**
  - Số lượng file `.xml`: 8 files view + 1 file menu.
  - Root Menu: `menu_root` (Quản lý nhân sự) và `menu_thongtin_canhan_root` (Thông tin cá nhân).
  - Khớp nối `res_model`: Đã khớp hoàn toàn (VD: `res_model="nhan_vien"` trong `action_nhan_vien`).
- **Phân quyền (Security):**
  - `ir.model.access.csv`: Có tồn tại.
  - Phân quyền: Cấp quyền (1,1,1,1) cho nhóm mặc định `base.group_user`.

---

## 2. Module: `quanly_khachhang`
- **File `__manifest__.py`:**
  - `depends`: `['base', 'nhan_su']`
  - `data`: 5 files (sequence, 2 security, 2 views).
- **Cấu trúc Model (Python):**
  - Khai báo biến `_name`: `quanly_khachhang`.
  - Khai báo `_inherit`: Không sử dụng.
  - Khởi tạo `__init__.py`: Đã import đầy đủ.
- **Giao diện & Action (XML):**
  - Số lượng file `.xml`: 2 files (`khachhang.xml`, `menu.xml`).
  - Root Menu: `menu_quanly_khachhang_root` (Quản lý Khách hàng).
  - Khớp nối `res_model`: Khớp chuẩn xác với `quanly_khachhang`.
- **Phân quyền (Security):**
  - `ir.model.access.csv`: Có tồn tại.
  - Phân quyền: Cấp quyền (1,1,1,1) cho nhóm `base.group_user`.

---

## 3. Module: `quanly_congviec`
- **File `__manifest__.py`:**
  - `depends`: `['base', 'nhan_su', 'quanly_khachhang']`
  - `data`: 5 files (sequence, 1 security, 3 views).
- **Cấu trúc Model (Python):**
  - Khai báo biến `_name`: `quanly_congviec`.
  - Khai báo `_inherit`: CÓ SỬ DỤNG (Kế thừa ngược lại `quanly_khachhang` để chèn thêm One2many `congviec_ids`).
  - Khởi tạo `__init__.py`: Đã import đầy đủ.
- **Giao diện & Action (XML):**
  - Số lượng file `.xml`: 3 files (`congviec.xml`, `dashboard.xml`, `menu.xml`).
  - Root Menu: `menu_quanly_congviec_root` (Quản lý Công việc) & `menu_ceo_dashboard_root` (Báo cáo Tổng hợp).
  - Khớp nối `res_model`: Khớp chuẩn xác với `quanly_congviec`.
- **Phân quyền (Security):**
  - `ir.model.access.csv`: Có tồn tại.
  - Phân quyền: Cấp quyền (1,1,1,1) cho nhóm `base.group_user`.

---

## 🛑 PHẦN KẾT LUẬN CHUNG (Điểm bất thường khiến Menu bị ẩn)

Dựa trên bảng thống kê, tôi khẳng định hệ thống của bạn **cài đặt thành công vì logic code Python, XML và khai báo Manifest hoàn toàn không có lỗi**. 

**Nguyên nhân 100% khiến Menu bị ẩn nằm ở Cơ chế Phân quyền (Security Groups):**

1. Bạn kiểm tra các file `menu.xml`, tất cả các Root Menu đều bị gắn chặt với thuộc tính `groups`.
   - Ví dụ: `groups="nhan_su.group_btl_admin"`
2. Bạn đã tạo ra các group này trong file `nhan_su/security/security_groups.xml`, **NHƯNG lại quên tự động gán tài khoản Admin mặc định vào nhóm này.** (Thiếu thẻ `<field name="users">` khi định nghĩa record group).
3. Hậu quả là: Trong thế giới Odoo, cho dù bạn là Administrator tối cao, nếu bạn không nằm trong cái `group_btl_admin` mà Menu yêu cầu, hệ thống sẽ tự động giấu biến Menu đó đi để bảo vệ UI.

### ✅ Cách khắc phục nhanh nhất (Không cần code):
Bạn không cần phải sửa code. Chỉ cần làm theo 3 bước sau trên giao diện Odoo:
1. Đăng nhập với tài khoản Admin, bật **Developer Mode**.
2. Chuyển tới menu **Settings (Thiết lập) -> Users & Companies (Người dùng) -> Users**.
3. Chọn tài khoản đang đăng nhập (Mitchell Admin). Kéo xuống phần **"Phân quyền BTL"**, tích chọn vào ô **"Quản trị viên (Admin)"** và nhấn Lưu (Save).
4. **F5 tải lại trang**, toàn bộ 3 Menu của bạn sẽ xuất hiện đầy đủ!
