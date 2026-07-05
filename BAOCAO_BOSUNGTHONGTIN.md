# BÁO CÁO BỔ SUNG CHỨC NĂNG "THÔNG TIN CÁ NHÂN"

## Danh sách file đã tạo mới / đã sửa

### 1. `addons/nhan_su/security/security_rules.xml` — **File mới**

**Mục đích:** Bổ sung Record Rules để nhóm CSKH và Kỹ thuật có quyền đọc hồ sơ nhân sự của chính họ. Nếu không có rule này, khi click vào menu "Thông tin cá nhân", Odoo sẽ báo lỗi `AccessError` vì menu `menu_root` QLNS đã bị giới hạn chỉ cho Admin.

**Nội dung:**
- Rule `rule_nhan_vien_cskh_doc_ho_so_ban_than`: Áp dụng cho `group_btl_cskh`, domain `[('tai_khoan_id', '=', user.id)]`, chỉ cấp `perm_read=True`, các quyền còn lại = `False`.
- Rule `rule_nhan_vien_kythuat_doc_ho_so_ban_than`: Áp dụng cho `group_btl_kythuat`, cùng domain và quyền như trên.
- Rule `rule_nhan_vien_admin_doc_tat_ca`: Áp dụng cho `group_btl_admin`, domain `[(1, '=', 1)]` (xem toàn bộ), cấp đủ 4 quyền `perm_read/write/create/unlink=True`.

---

### 2. `addons/nhan_su/views/menu.xml` — **File sửa**

**Nội dung thêm:**

- **Server Action** `action_my_profile_dashboard` (`ir.actions.server`):
  - Trỏ `model_id` đến `nhan_su.model_nhan_vien`.
  - Code Python: Tìm bản ghi `nhan_vien` có `tai_khoan_id == env.user.id`.
  - Nếu tìm thấy → trả về `ir.actions.act_window` mở thẳng form `res_id` của bản ghi đó.
  - Nếu không thấy → trả về action mở giao diện form rỗng (nhắc user chưa có hồ sơ nhân sự).

- **Menu mới** `menu_thongtin_canhan_root`:
  - `name="Thông tin cá nhân"`, `sequence="1"` (nằm đầu tiên bên trái).
  - `groups="nhan_su.group_btl_admin,nhan_su.group_btl_cskh,nhan_su.group_btl_kythuat"` → cả 3 vai trò đều thấy.
  - Gắn với `action="action_my_profile_dashboard"`.

---

### 3. `addons/nhan_su/__manifest__.py` — **File sửa**

**Nội dung thêm:** Khai báo `'security/security_rules.xml'` vào mục `data`, đặt **sau** `security_groups.xml` và `ir.model.access.csv` để đảm bảo các group được load trước khi rules được khởi tạo (tránh lỗi `ref` không tìm thấy).

---

## Trạng thái kết quả cho từng mục yêu cầu

| Mục | Nội dung | Kết quả |
|-----|----------|---------|
| 1 | Tạo Server Action + Menu "Thông tin cá nhân" trong `views/menu.xml` | ✅ Thành công |
| 2 | Tạo Record Rules trong `security/security_rules.xml` cho CSKH & KT đọc hồ sơ bản thân | ✅ Thành công |
| 3 | Khai báo `security_rules.xml` vào `__manifest__.py` | ✅ Thành công |
| 4 | Tạo file báo cáo xác minh | ✅ Thành công |

## Lưu ý triển khai

> ⚠️ Cần **Restart Odoo** và **Upgrade module `nhan_su`** để các thay đổi về security rules và menu có hiệu lực trên database.

> ℹ️ Do `ir.model.access.csv` vẫn đang gắn quyền với `base.group_user` (tất cả user nội bộ), nhóm CSKH và Kỹ thuật vẫn có quyền truy cập model ở tầng ACL. Record Rules ở trên chỉ giới hạn thêm ở tầng dữ liệu (row-level), đảm bảo họ chỉ thấy hồ sơ của chính mình.
