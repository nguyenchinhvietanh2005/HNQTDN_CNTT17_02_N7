# BAOCAO_THEM_TAICONGVIEC.md - Báo cáo Nâng cấp Kiểm soát Tải công việc (CEO Dashboard)

Tôi đã bổ sung thành công chức năng "Kiểm soát Tải công việc" vào hệ thống CEO Dashboard dành riêng cho Admin, giúp theo dõi và đánh giá mức độ bận rộn của từng nhân viên dựa trên số lượng công việc chưa hoàn thành.

## 1. Chi tiết các thành phần XML đã bổ sung

Các View và Action sau đã được tích hợp vào `addons/quanly_congviec/views/dashboard.xml`:

```xml
    <!-- ================================================================
         PHAN 5: KIEM SOAT TAI CONG VIEC
         Model: quanly_congviec
    ================================================================ -->

    <!-- Graph View: Bieu do COT - Kiem soat tai cong viec -->
    <record id="view_congviec_workload_graph" model="ir.ui.view">
        <field name="name">quanly_congviec.workload.graph</field>
        <field name="model">quanly_congviec</field>
        <field name="arch" type="xml">
            <graph string="Tải công việc Nhân viên" type="bar" stacked="True">
                <field name="nhanvien_id" type="row"/>
                <field name="state" type="col"/>
            </graph>
        </field>
    </record>

    <!-- Pivot View: Phan tich tai cong viec -->
    <record id="view_congviec_workload_pivot" model="ir.ui.view">
        <field name="name">quanly_congviec.workload.pivot</field>
        <field name="model">quanly_congviec</field>
        <field name="arch" type="xml">
            <pivot string="Phân tích Tải công việc" disable_linking="True">
                <field name="nhanvien_id" type="row"/>
                <field name="state" type="col"/>
            </pivot>
        </field>
    </record>

    <!-- Window Action: Kiem soat tai cong viec (CEO Dashboard) -->
    <record id="action_ceo_workload_control" model="ir.actions.act_window">
        <field name="name">Tải công việc Nhân viên</field>
        <field name="res_model">quanly_congviec</field>
        <field name="view_mode">graph,pivot,tree</field>
        <field name="domain">[('state', 'in', ['todo', 'doing', 'pending'])]</field>
        <field name="view_ids" eval="[
            (5, 0, 0),
            (0, 0, {'view_mode': 'graph', 'view_id': ref('view_congviec_workload_graph')}),
            (0, 0, {'view_mode': 'pivot', 'view_id': ref('view_congviec_workload_pivot')}),
            (0, 0, {'view_mode': 'tree',  'view_id': ref('view_congviec_tree_dashboard')}),
        ]"/>
        <field name="context">{}</field>
        <field name="help" type="html">
            <p class="o_view_nocontent_smiling_face">
                Không có công việc nào đang chiếm dụng thời gian!
            </p>
        </field>
    </record>

    <!-- Sub-menu 4: Tai cong viec Nhan vien (sequence=4) -->
    <menuitem
        id="menu_ceo_workload_control"
        name="Tải công việc Nhân viên"
        parent="menu_ceo_dashboard_root"
        action="action_ceo_workload_control"
        sequence="4"
        groups="nhan_su.group_btl_admin"/>
```

## 2. Giải thích cơ chế hoạt động

- **Biểu đồ Cột chồng (Stacked Bar Chart):** Cung cấp góc nhìn tổng quan xem ai đang gánh nhiều việc nhất. Biểu đồ nhóm theo `nhanvien_id` ở trục X và dùng màu sắc xếp chồng để phân tách theo `state` (todo, doing, pending).
- **Lọc thông minh (Domain):** Window Action được cấu hình với Domain `[('state', 'in', ['todo', 'doing', 'pending'])]` nhằm loại bỏ hoàn toàn các Task đã có trạng thái `done`. Mục đích là để đếm số lượng công việc *thực sự đang chiếm dụng thời gian* (Workload), thay vì đếm số việc đã kết thúc trong quá khứ.
- **Không sử dụng Measure tùy chỉnh:** Bảng Pivot được cấu hình tự nhiên, không ép buộc đếm theo `diem_kpi`. Nhờ đó, Odoo sẽ kích hoạt cơ chế đếm dòng (Count) mặc định, phản ánh đúng số lượng Task.
- **Phân quyền (Groups):** Menu được gán `groups="nhan_su.group_btl_admin"`, kết hợp với parent menu CEO Dashboard, đảm bảo thông tin này chỉ nằm trong tầm soát của các Quản trị viên cấp cao.

## Lệnh cập nhật
Chạy lệnh sau để hệ thống thiết lập tính năng mới:
```bash
./odoo-bin -d <tên_database> -u quanly_congviec --stop-after-init
```
