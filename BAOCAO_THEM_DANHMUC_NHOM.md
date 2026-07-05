# BAOCAO_THEM_DANHMUC_NHOM.md — Báo cáo thêm Danh mục nhóm

Báo cáo này ghi nhận toàn bộ các chỉnh sửa và cập nhật mã nguồn để hỗ trợ quản lý **Danh mục đội nhóm** trong hệ thống Odoo 15 thuộc module `nhan_su`.

---

## 📂 1. Chi tiết các file được cập nhật và tạo mới

### 🆕 File tạo mới: `addons/nhan_su/models/nhom.py`
Định nghĩa model `nhan_su.nhom` với cấu trúc quản lý đội nhóm:
```python
# -*- coding: utf-8 -*-
from odoo import models, fields

class NhanSuNhom(models.Model):
    _name = 'nhan_su.nhom'
    _description = 'Danh mục đội nhóm'
    _order = 'ma_nhom asc, name asc'

    ma_nhom = fields.Char(string='Mã nhóm')
    name = fields.Char(string='Tên nhóm', required=True)
    nhanvien_ids = fields.One2many(
        comodel_name='nhan_vien',
        inverse_name='nhom_id',
        string='Các thành viên'
    )
```

---

### 🆕 File tạo mới: `addons/nhan_su/views/nhom.xml`
Thiết lập giao diện Tree, Form (kèm danh sách thành viên thuộc nhóm) và Window Action:
```xml
<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <data>
        <record id="view_nhan_su_nhom_form" model="ir.ui.view">
            <field name="name">nhan_su.nhom.form</field>
            <field name="model">nhan_su.nhom</field>
            <field name="arch" type="xml">
                <form>
                    <sheet>
                        <group string="Thông tin Đội nhóm">
                            <field name="ma_nhom"/>
                            <field name="name"/>
                        </group>
                        <notebook>
                            <page string="Danh sách thành viên">
                                <field name="nhanvien_ids" readonly="1">
                                    <tree>
                                        <field name="ho_va_ten" string="Họ và tên"/>
                                        <field name="chuc_vu_id" string="Chức vụ"/>
                                    </tree>
                                </field>
                            </page>
                        </notebook>
                    </sheet>
                </form>
            </field>
        </record>

        <record id="view_nhan_su_nhom_tree" model="ir.ui.view">
            <field name="name">nhan_su.nhom.tree</field>
            <field name="model">nhan_su.nhom</field>
            <field name="arch" type="xml">
                <tree>
                    <field name="ma_nhom"/>
                    <field name="name"/>
                </tree>
            </field>
        </record>

        <record id="action_danh_muc_nhom" model="ir.actions.act_window">
            <field name="name">Danh mục Đội nhóm</field>
            <field name="res_model">nhan_su.nhom</field>
            <field name="view_mode">tree,form</field>
            <field name="help" type="html">
                <p class="o_view_nocontent_smiling_face">
                    Chưa có đội nhóm nào. Hãy tạo nhóm đầu tiên!
                </p>
            </field>
        </record>
    </data>
</odoo>
```

---

### ✏️ File chỉnh sửa: `addons/nhan_su/models/nhan_vien.py`
Thay thế trường liên kết đội nhóm cũ sang liên kết tới model `nhan_su.nhom`:
```python
    nhom_id = fields.Many2one(
        comodel_name='nhan_su.nhom',
        string='Thuộc đội nhóm',
        ondelete='set null',
    )
```

---

### ✏️ File chỉnh sửa: `addons/nhan_su/views/nhan_vien.xml`
Cập nhật trường hiển thị từ `doi_nhom_id` thành `nhom_id` trên cả hai view Tree và Form của Nhân viên:
```xml
<!-- Trong Form View -->
<field name="nhom_id"/>

<!-- Trong Tree View -->
<field name="nhom_id"/>
```

---

### ✏️ File chỉnh sửa: `addons/nhan_su/models/__init__.py`
Import model `nhom` để Odoo có thể khởi tạo model trong cơ sở dữ liệu:
```python
from . import nhom
```

---

### ✏️ File chỉnh sửa: `addons/nhan_su/views/menu.xml`
Thêm menu con "Danh mục đội nhóm" vào bên trong menu "Danh mục chung":
```xml
        <menuitem name="Danh mục đội nhóm" 
            id="menu_nhan_su_nhom" 
            parent="menu_danh_muc_chung" 
            sequence="4"
            action="action_danh_muc_nhom"
        />
```

---

### ✏️ File chỉnh sửa: `addons/nhan_su/security/ir.model.access.csv`
Cấp quyền đọc, ghi, tạo, xóa (CRUD) cho người dùng cơ bản đối với model `nhan_su.nhom`:
```csv
access_nhan_su_nhom,nhan_su.nhom,model_nhan_su_nhom,base.group_user,1,1,1,1
```

---

### ✏️ File chỉnh sửa: `addons/nhan_su/__manifest__.py`
Khai báo file view `views/nhom.xml` để Odoo tải tài nguyên giao diện khi chạy:
```python
    'data': [
        'security/security_groups.xml',
        'security/ir.model.access.csv',
        'security/security_rules.xml',
        'views/chuc_vu.xml',
        'views/don_vi.xml',
        'views/nhan_vien.xml',
        'views/nhom.xml',               # <-- THÊM MỚI
        'views/lich_su_cong_tac.xml',
        'views/chung_chi_bang_cap.xml',
        'views/danh_sach_chung_chi_bang_cap.xml',
        'views/menu.xml',
    ],
```

---

## 📈 2. Hướng dẫn cập nhật và nâng cấp hệ thống

Để áp dụng các thay đổi này, hãy khởi động lại Odoo và cập nhật module `nhan_su` bằng cách chạy lệnh sau trên Terminal:

```bash
cd /home/vietanh0123/Business-Internship
./odoo-bin -d <ten_database> -u nhan_su --stop-after-init
```

Hoặc qua giao diện Admin Odoo:
1. Truy cập vào giao diện quản trị Odoo.
2. Bật chế độ nhà phát triển (Developer Mode).
3. Vào danh mục **Apps (Ứng dụng)** -> Chọn **Update Apps List (Cập nhật danh sách ứng dụng)**.
4. Tìm kiếm ứng dụng `nhan_su` -> Click **Upgrade (Nâng cấp)**.
