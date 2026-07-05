# Báo cáo Bổ sung - Cập nhật Điều kiện Màu sắc Tree View Công việc

Tôi đã tiến hành cập nhật giao diện Tree View của danh sách công việc để đảm bảo màu sắc phản ánh chính xác trạng thái thực tế của cả Dự án (Khách hàng) và của chính Công việc (Task).

## Chi tiết chỉnh sửa

**File áp dụng:** `addons/quanly_congviec/views/congviec.xml`
**Vị trí:** Khai báo `<tree>` của `view_quanly_congviec_tree`

**Logic mới:**
- Một dòng sẽ hiển thị màu **Xanh lá (Success)** nếu Trạng thái dự án là `done` HOẶC Trạng thái công việc là `done`.
- Một dòng sẽ hiển thị màu **Đỏ (Danger)** nếu Trạng thái dự án là `cancel` HOẶC Trạng thái công việc là `cancel`.

**Đoạn code đã cập nhật:**
```xml
                <tree string="Danh sách Công việc"
                      decoration-success="trangthai_duan == 'done' or state == 'done'"
                      decoration-danger="trangthai_duan == 'cancel' or state == 'cancel'"
                      decoration-info="trangthai_duan == 'draft'">
                    <!-- Các cột (fields) bên trong giữ nguyên -->
                    <field name="ma_cong_viec"/>
                    <field name="name"/>
                    ...
                </tree>
```

> [!TIP]
> Việc dùng toán tử `or` giúp ưu tiên trạng thái nào quan trọng hơn. Nếu Dự án bị hủy, toàn bộ các Task bên trong (dù đang `todo` hay `doing`) cũng sẽ bị bôi đỏ để cảnh báo. Tương tự, một Task đã xong sẽ được bôi xanh dù Dự án tổng thể vẫn đang chạy.

**Lệnh Upgrade:**
Để áp dụng thay đổi hiển thị, bạn vui lòng chạy lệnh:
```bash
./odoo-bin -d <tên_database> -u quanly_congviec --stop-after-init
```
