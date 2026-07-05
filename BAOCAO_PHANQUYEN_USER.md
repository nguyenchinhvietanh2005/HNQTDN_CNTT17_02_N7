# BÁO CÁO PHÂN QUYỀN USER

## Danh sách file đã tạo mới / đã sửa

- `addons/nhan_su/security/security_groups.xml` (File mới)
  - Tạo category "Phân quyền BTL".
  - Tạo 3 group: Nhân viên Kỹ thuật (`group_btl_kythuat`), Nhân viên CSKH (`group_btl_cskh`), Quản trị viên (`group_btl_admin`).
  - Cấu hình cho group Admin kế thừa quyền từ group CSKH và Kỹ thuật thông qua `implied_ids`.
- `addons/nhan_su/__manifest__.py` (File sửa)
  - Khai báo file `security/security_groups.xml` vào mục `data`, nằm trước file `access.csv`.
- `addons/nhan_su/views/menu.xml` (File sửa)
  - Thêm thuộc tính `groups="nhan_su.group_btl_admin"` vào thẻ `<menuitem id="menu_root"...>` (Chỉ Admin mới thấy module Nhân sự).
- `addons/quanly_khachhang/views/menu.xml` (File sửa)
  - Thêm thuộc tính `groups="nhan_su.group_btl_admin,nhan_su.group_btl_cskh"` vào thẻ `<menuitem id="menu_quanly_khachhang_root"...>` (Nhân viên KT sẽ không nhìn thấy module Khách hàng).
- `addons/quanly_khachhang/security/security_rules.xml` (File sửa)
  - Tại rule của Nhân viên, đổi từ `base.group_user` sang `nhan_su.group_btl_cskh`.
  - Tại rule của Admin, đổi từ `base.group_erp_manager` sang `nhan_su.group_btl_admin`.
- `addons/quanly_congviec/views/menu.xml` (File sửa)
  - Thêm thuộc tính `groups="nhan_su.group_btl_admin,nhan_su.group_btl_cskh,nhan_su.group_btl_kythuat"` vào thẻ `<menuitem id="menu_quanly_congviec_root"...>` (Cả 3 vai trò đều thấy module này).

## Trạng thái kết quả cho từng mục yêu cầu

- **Mục 1 (Module nhan_su):** ✅ Thành công
- **Mục 2 (Module quanly_khachhang):** ✅ Thành công
- **Mục 3 (Module quanly_congviec):** ✅ Thành công
- **Mục 4 (Báo cáo):** ✅ Thành công
