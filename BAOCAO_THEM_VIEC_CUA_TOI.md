# BAOCAO_THEM_VIEC_CUA_TOI.md - Báo cáo thêm tính năng "Việc của tôi (Sắp tới hạn)"

Tôi đã hoàn thiện việc bổ sung tính năng "Việc của tôi (Sắp tới hạn)" vào module `quanly_congviec`. Chức năng này được tối ưu để hoạt động như một dashboard nhỏ nhắc việc cho Nhân viên Kỹ thuật và Chăm sóc Khách hàng (CSKH), giúp họ dễ dàng tập trung vào nhiệm vụ cá nhân mà không bị phân tâm.

## 1. Danh sách code XML đã bổ sung

Đoạn mã sau đã được thêm vào file `addons/quanly_congviec/views/menu.xml`:

```xml
        <!-- ==============================================
             VIỆC CỦA TÔI (SẮP TỚI HẠN)
             ============================================== -->
        <record id="action_my_upcoming_tasks" model="ir.actions.act_window">
            <field name="name">Việc của tôi (Sắp tới hạn)</field>
            <field name="res_model">quanly_congviec</field>
            <field name="view_mode">kanban,tree,form</field>
            <field name="domain">[('nhanvien_id.tai_khoan_id', '=', uid), ('state', '!=', 'done')]</field>
        </record>

        <menuitem
            id="menu_my_upcoming_tasks"
            name="Việc của tôi (Sắp tới hạn)"
            parent="menu_quanly_congviec_root"
            action="action_my_upcoming_tasks"
            sequence="1"
            groups="nhan_su.group_btl_cskh,nhan_su.group_btl_kythuat"/>
```

## 2. Mục đích tính năng & Cơ chế lọc tự động

Để đảm bảo mỗi người dùng chỉ nhìn thấy công việc của riêng mình, Action Window được cấu hình với Domain sau:
`[('nhanvien_id.tai_khoan_id', '=', uid), ('state', '!=', 'done')]`

- **`('nhanvien_id.tai_khoan_id', '=', uid)`**: Hệ thống tự động so khớp `tai_khoan_id` của Nhân viên được gán với `uid` (ID của tài khoản đang đăng nhập trong Odoo). Nhờ vậy, NV CSKH A sẽ không bao giờ nhìn thấy việc của NV CSKH B.
- **`('state', '!=', 'done')`**: Điều kiện này tự động loại bỏ các công việc đã có trạng thái "Hoàn thành" (`done`), giúp giao diện gọn gàng và chỉ hiển thị các việc cấp bách (sắp tới hạn hoặc đang thực hiện).

## 3. Cơ chế ẩn đối với Admin

Menu này được gắn thuộc tính phân quyền: 
`groups="nhan_su.group_btl_cskh,nhan_su.group_btl_kythuat"`

**Cách hoạt động:** Trong Odoo, thuộc tính `groups` sẽ quy định menu này chỉ xuất hiện trên giao diện của những user được gán vào 1 trong 2 nhóm kể trên. Vì **Quản trị viên (Admin)** thuộc nhóm `nhan_su.group_btl_admin` và không được liệt kê tại đây, Odoo sẽ hoàn toàn cô lập và ẩn menu này khỏi tầm mắt của Admin. Admin vẫn sẽ xem tổng quan mọi công việc qua menu "Tất cả công việc" có sẵn.

## 4. Lệnh cập nhật hệ thống

Để áp dụng và đẩy giao diện Menu mới này lên hệ thống, vui lòng chạy lệnh nâng cấp (upgrade) module `quanly_congviec` bằng Terminal:

```bash
cd /home/vietanh0123/Business-Internship
./odoo-bin -d <tên_database> -u quanly_congviec --stop-after-init
```
