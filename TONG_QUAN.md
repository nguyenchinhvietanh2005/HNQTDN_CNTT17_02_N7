# Odoo Code Summary - Tổng Hợp Cấu Trúc Các Module

Tài liệu này tổng hợp toàn bộ cấu trúc và mã nguồn của 3 module Odoo trong dự án: **nhan_su** (Nhân sự), **quanly_khachhang** (Quản lý Khách hàng - CRM), và **quanly_congviec** (Quản lý Công việc - Task).

---

## 1. Module `nhan_su` (Nhân sự)

### 1.1. File `__manifest__.py`
* **Tên Module:** nhan_su
* **Danh sách phụ thuộc (depends):** `['base', 'sales_team']`
* **Mã nguồn manifest:**
```python
# -*- coding: utf-8 -*-
{
    'name': "nhan_su",
    'summary': """
        Short (1 phrase/line) summary of the module's purpose, used as
        subtitle on modules listing or apps.openerp.com""",
    'description': """
        Long description of module's purpose
    """,
    'author': "My Company",
    'website': "http://www.yourcompany.com",
    'category': 'Uncategorized',
    'version': '0.1',
    'depends': ['base', 'sales_team'],
    'data': [
        'security/ir.model.access.csv',
        'views/chuc_vu.xml',
        'views/don_vi.xml',
        'views/nhan_vien.xml',
        'views/lich_su_cong_tac.xml',
        'views/chung_chi_bang_cap.xml',
        'views/danh_sach_chung_chi_bang_cap.xml',
        'views/menu.xml',
    ],
    'demo': [],
}
```

### 1.2. Cấu trúc Dữ liệu (Thư mục `models/`)

#### 1.2.1. Model `chuc_vu` (Chức vụ)
* **Tên Class:** `ChucVu`
* **Đại diện bản ghi (`_rec_name`):** `ten_chuc_vu`
* **Mã nguồn:**
```python
from odoo import models, fields, api


class ChucVu(models.Model):
    _name = 'chuc_vu'
    _description = 'Bảng chứa thông tin chức vụ'
    _rec_name = 'ten_chuc_vu'

    ma_chuc_vu = fields.Char("Mã chức vụ", required=True)
    ten_chuc_vu = fields.Char("Tên chức vụ", required=True)
```

#### 1.2.2. Model `don_vi` (Đơn vị)
* **Tên Class:** `DonVi`
* **Đại diện bản ghi (`_rec_name`):** `ten_don_vi`
* **Mã nguồn:**
```python
from odoo import models, fields, api


class DonVi(models.Model):
    _name = 'don_vi'
    _description = 'Bảng chứa thông tin đơn vị'
    _rec_name = 'ten_don_vi'

    ma_don_vi = fields.Char("Mã đơn vị", required=True)
    ten_don_vi = fields.Char("Tên đơn vị", required=True)
```

#### 1.2.3. Model `chung_chi_bang_cap` (Chứng chỉ bằng cấp)
* **Tên Class:** `ChungChiBangCap`
* **Đại diện bản ghi (`_rec_name`):** `ten_chung_chi_bang_cap`
* **Mã nguồn:**
```python
from odoo import models, fields, api


class ChungChiBangCap(models.Model):
    _name = 'chung_chi_bang_cap'
    _description = 'Bảng chứa thông tin chứng chỉ bằng cấp'
    _rec_name = 'ten_chung_chi_bang_cap'

    ma_chung_chi_bang_cap = fields.Char("Mã chức chỉ, bằng cấp", required=True)
    ten_chung_chi_bang_cap = fields.Char("Tên chức chỉ, bằng cấp", required=True)
```

#### 1.2.4. Model `danh_sach_chung_chi_bang_cap` (Danh sách chứng chỉ bằng cấp của nhân viên)
* **Tên Class:** `DanhSachChungChiBangCap`
* **Mã nguồn:**
```python
from odoo import models, fields, api


class DanhSachChungChiBangCap(models.Model):
    _name = 'danh_sach_chung_chi_bang_cap'
    _description = 'Bảng danh sách chứng chỉ bằng cấp'

    # Các trường quan hệ (Many2one)
    chung_chi_bang_cap_id = fields.Many2one("chung_chi_bang_cap", string="Chứng chỉ bằng cấp", required=True)
    nhan_vien_id = fields.Many2one("nhan_vien", string="Nhân viên", required=True)
    
    ghi_chu = fields.Char("Ghi chú")
    
    # Các trường Related Fields
    ma_dinh_danh = fields.Char("Mã định danh", related='nhan_vien_id.ma_dinh_danh')
    tuoi = fields.Integer("Tuổi", related='nhan_vien_id.tuoi')
```

#### 1.2.5. Model `lich_su_cong_tac` (Lịch sử công tác)
* **Tên Class:** `LichSuCongTac`
* **Mã nguồn:**
```python
from odoo import models, fields, api


class LichSuCongTac(models.Model):
    _name = 'lich_su_cong_tac'
    _description = 'Bảng chứa thông tin lịch sử công tác'

    # Các trường quan hệ (Many2one)
    chuc_vu_id = fields.Many2one("chuc_vu", string="Chức vụ")
    don_vi_id = fields.Many2one("don_vi", string="Đơn vị")
    nhan_vien_id = fields.Many2one("nhan_vien", string="Nhân viên")
    
    # Trường Selection
    loai_chuc_vu = fields.Selection(
        [
            ("Chính", "Chính"), 
            ("Kiêm nhiệm", "Kiêm nhiệm")
        ], 
        string="Loại chức vụ", default="Chính"
    )
```

#### 1.2.6. Model `nhan_vien` (Nhân viên)
* **Tên Class:** `NhanVien`
* **Đại diện bản ghi (`_rec_name`):** `ho_va_ten`
* **Sắp xếp (`_order`):** `ten asc, tuoi desc`
* **Ràng buộc cơ sở dữ liệu (`_sql_constraints`):** `ma_dinh_danh` phải là duy nhất.
* **Mã nguồn:**
```python
from odoo import models, fields, api
from datetime import date
from odoo.exceptions import ValidationError

class NhanVien(models.Model):
    _name = 'nhan_vien'
    _description = 'Bảng chứa thông tin nhân viên'
    _rec_name = 'ho_va_ten'
    _order = 'ten asc, tuoi desc'

    ma_dinh_danh = fields.Char("Mã định danh", required=True)
    ho_ten_dem = fields.Char("Họ tên đệm", required=True)
    ten = fields.Char("Tên", required=True)
    ho_va_ten = fields.Char("Họ và tên", compute="_compute_ho_va_ten", store=True)
    
    ngay_sinh = fields.Date("Ngày sinh")
    que_quan = fields.Char("Quê quán")
    email = fields.Char("Email")
    so_dien_thoai = fields.Char("Số điện thoại")
    tuoi = fields.Integer("Tuổi", compute="_compute_tuoi", store=True)
    anh = fields.Binary("Ảnh")
    
    # Các trường quan hệ One2many
    lich_su_cong_tac_ids = fields.One2many(
        "lich_su_cong_tac", 
        inverse_name="nhan_vien_id", 
        string = "Danh sách lịch sử công tác")
    danh_sach_chung_chi_bang_cap_ids = fields.One2many(
        "danh_sach_chung_chi_bang_cap", 
        inverse_name="nhan_vien_id", 
        string = "Danh sách chứng chỉ bằng cấp")
        
    so_nguoi_bang_tuoi = fields.Integer("Số người bằng tuổi", 
                                        compute="_compute_so_nguoi_bang_tuoi",
                                        store=True)

    # Các trường quan hệ Many2one
    don_vi_id = fields.Many2one(
        comodel_name='don_vi',
        string='Đơn vị',
        ondelete='set null',
    )
    chuc_vu_id = fields.Many2one(
        comodel_name='chuc_vu',
        string='Chức vụ',
        ondelete='set null',
    )
    doi_nhom_id = fields.Many2one(
        comodel_name='crm.team',
        string='Thuộc đội nhóm',
        ondelete='set null',
    )
    tai_khoan_id = fields.Many2one(
        comodel_name='res.users',
        string='Tài khoản đăng nhập',
        ondelete='set null',
    )

    # Các trường thống kê KPI (Compute liên kết chéo với module quanly_congviec)
    so_cong_viec_da_xong = fields.Integer(
        string='Số việc đã xong',
        compute='_compute_kpi_cong_viec'
    )
    so_cong_viec_chua_xong = fields.Integer(
        string='Số việc chưa xong',
        compute='_compute_kpi_cong_viec'
    )
    ty_le_hoan_thanh = fields.Float(
        string='Tỷ lệ hoàn thành (%)',
        compute='_compute_kpi_cong_viec'
    )

    # --- SQL Constraint ---
    _sql_constraints = [
        ('ma_dinh_danh_unique', 'unique(ma_dinh_danh)', 'Mã định danh phải là duy nhất')
    ]

    # --- Methods, Compute, Onchange, Constraints ---
    @api.depends("tuoi")
    def _compute_so_nguoi_bang_tuoi(self):
        for record in self:
            if record.tuoi:
                records = self.env['nhan_vien'].search(
                    [
                        ('tuoi', '=', record.tuoi),
                        ('ma_dinh_danh', '!=', record.ma_dinh_danh)
                    ]
                )
                record.so_nguoi_bang_tuoi = len(records)
            else:
                record.so_nguoi_bang_tuoi = 0

    @api.depends("ho_ten_dem", "ten")
    def _compute_ho_va_ten(self):
        for record in self:
            if record.ho_ten_dem and record.ten:
                record.ho_va_ten = record.ho_ten_dem + ' ' + record.ten
            else:
                record.ho_va_ten = ""
                    
    @api.onchange("ten", "ho_ten_dem")
    def _default_ma_dinh_danh(self):
        for record in self:
            if record.ho_ten_dem and record.ten:
                chu_cai_dau = ''.join([tu[0][0] for tu in record.ho_ten_dem.lower().split()])
                record.ma_dinh_danh = record.ten.lower() + chu_cai_dau
    
    @api.depends("ngay_sinh")
    def _compute_tuoi(self):
        for record in self:
            if record.ngay_sinh:
                year_now = date.today().year
                record.tuoi = year_now - record.ngay_sinh.year
            else:
                record.tuoi = 0

    @api.constrains('tuoi', 'ngay_sinh')
    def _check_tuoi(self):
        for record in self:
            if record.ngay_sinh and record.tuoi < 18:
                raise ValidationError("Tuổi không được bé hơn 18")

    @api.depends()
    def _compute_kpi_cong_viec(self):
        for rec in self:
            da_xong = 0
            chua_xong = 0

            # Kiểm tra module quanly_congviec có được cài đặt hay không trước khi truy vấn
            if 'quanly_congviec' in self.env:
                da_xong = self.env['quanly_congviec'].search_count([
                    ('nhanvien_id', '=', rec.id),
                    ('state', '=', 'done')
                ])
                chua_xong = self.env['quanly_congviec'].search_count([
                    ('nhanvien_id', '=', rec.id),
                    ('state', 'in', ['todo', 'doing'])
                ])

            rec.so_cong_viec_da_xong = da_xong
            rec.so_cong_viec_chua_xong = chua_xong

            total = da_xong + chua_xong
            rec.ty_le_hoan_thanh = (da_xong / total * 100) if total > 0 else 0.0
```

### 1.3. Giao diện (Thư mục `views/`)

#### 1.3.1. Cấu trúc Menus & Actions (`menu.xml`)
Cung cấp menu chính `QLNS` và các menu con dẫn đến danh sách nhân viên, lịch sử công tác, chứng chỉ bằng cấp, và danh mục đơn vị/chức vụ.
```xml
<odoo>
    <data>
        <!-- Root Menu -->
        <menuitem id="menu_root" name="QLNS" sequence="0"/>
          
        <!-- Danh mục Nhân viên -->
        <menuitem name="Quản lý nhân viên" id="menu_nhan_vien" parent="menu_root" sequence="1" action="action_nhan_vien"/>

        <!-- Nhóm Danh mục chung -->
        <menuitem name="Danh mục chung" id="menu_danh_muc_chung" parent="menu_root" sequence="1"/>
        <menuitem name="Danh mục đơn vị" id="menu_don_vi" parent="menu_danh_muc_chung" sequence="1" action="action_don_vi"/>
        <menuitem name="Danh mục chức vụ" id="menu_chuc_vu" parent="menu_danh_muc_chung" sequence="2" action="action_chuc_vu"/>
        <menuitem name="Danh mục chứng chỉ, bằng cấp" id="menu_chung_chi_bang_cap" parent="menu_danh_muc_chung" sequence="3" action="action_chung_chi_bang_cap"/>

        <!-- Nghiệp vụ liên kết -->
        <menuitem name="Lịch sử công tác" id="menu_lich_su_cong_tac" parent="menu_root" sequence="4" action="action_lich_su_cong_tac"/>
        <menuitem name="Danh sách chứng chỉ, bằng cấp" id="menu_danh_sach_chung_chi_bang_cap" parent="menu_root" sequence="4" action="action_danh_sach_chung_chi_bang_cap"/>
    </data>
</odoo>
```

#### 1.3.2. Khung View chính: Nhân viên (`nhan_vien.xml`)
```xml
<odoo>
    <data>
        <!-- Form View -->
        <record id="view_nhan_vien_form" model="ir.ui.view">
            <field name="model">nhan_vien</field>
            <field name="arch" type="xml">
                <form>
                    <sheet>
                        <div class="oe_read_only" style="font-size:25px">Nhân viên</div>
                        <group col="4" string="Thông tin chung">
                            <field name="ho_ten_dem"/>
                            <field name="ten"/>
                            <field name="ho_va_ten"/>
                            <field name="ma_dinh_danh"/>
                            <field name="ngay_sinh"/>
                            <field name="tuoi"/>
                            <field name="so_nguoi_bang_tuoi"/>
                            <field name="que_quan"/>
                            <field name="email"/>
                            <field name="anh" widget="image"/>
                            <field name="don_vi_id"/>
                            <field name="chuc_vu_id"/>
                            <field name="doi_nhom_id"/>
                            <field name="tai_khoan_id"/>
                        </group>
                        <notebook>
                            <page string="Danh sách lịch sử công tác">
                                <field name="lich_su_cong_tac_ids"/>
                            </page>
                            <page string="Danh sách chứng chỉ bằng cấp">
                                <field name="danh_sach_chung_chi_bang_cap_ids"/>
                            </page>
                        </notebook>
                        <group string="Thống kê KPI">
                            <field name="so_cong_viec_da_xong"/>
                            <field name="so_cong_viec_chua_xong"/>
                            <field name="ty_le_hoan_thanh" widget="percentage"/>
                        </group>
                    </sheet>
                </form>
            </field>
        </record>

        <!-- Tree View -->
        <record id="view_nhan_vien_tree" model="ir.ui.view">
            <field name="model">nhan_vien</field>
            <field name="arch" type="xml">
                <tree>
                    <field name="ma_dinh_danh"/>
                    <field name="ho_va_ten"/>
                    <field name="ngay_sinh"/>
                    <field name="tuoi"/>
                    <field name="don_vi_id"/>
                    <field name="chuc_vu_id"/>
                    <field name="so_cong_viec_da_xong"/>
                    <field name="so_cong_viec_chua_xong"/>
                    <field name="ty_le_hoan_thanh"/>
                </tree>
            </field>
        </record>

        <!-- Action -->
        <record id="action_nhan_vien" model="ir.actions.act_window">
            <field name="name">Nhân viên</field>
            <field name="res_model">nhan_vien</field>
            <field name="view_mode">tree,form</field>
        </record>
    </data>
</odoo>
```

#### 1.3.3. Khung View chính: Đơn vị (`don_vi.xml`)
```xml
<odoo>
    <data>
        <record id="view_don_vi_form" model="ir.ui.view">
            <field name="model">don_vi</field>
            <field name="arch" type="xml">
                <form>
                    <sheet>
                        <group col="4" string="Thông tin chung">
                            <field name="ma_don_vi"/>
                            <field name="ten_don_vi"/>
                        </group>
                    </sheet>
                </form>
            </field>
        </record>
        <record id="view_don_vi_tree" model="ir.ui.view">
            <field name="model">don_vi</field>
            <field name="arch" type="xml">
                <tree>
                    <field name="ma_don_vi"/>
                    <field name="ten_don_vi"/>
                </tree>
            </field>
        </record>
    </data>
</odoo>
```

#### 1.3.4. Khung View chính: Chức vụ (`chuc_vu.xml`)
```xml
<odoo>
    <data>
        <record id="view_chuc_vu_form" model="ir.ui.view">
            <field name="model">chuc_vu</field>
            <field name="arch" type="xml">
                <form>
                    <sheet>
                        <group col="4" string="Thông tin chung">
                            <field name="ma_chuc_vu"/>
                            <field name="ten_chuc_vu"/>
                        </group>
                    </sheet>
                </form>
            </field>
        </record>
        <record id="view_chuc_vu_tree" model="ir.ui.view">
            <field name="model">chuc_vu</field>
            <field name="arch" type="xml">
                <tree>
                    <field name="ma_chuc_vu"/>
                    <field name="ten_chuc_vu"/>
                </tree>
            </field>
        </record>
    </data>
</odoo>
```

*(Các view của `lich_su_cong_tac`, `chung_chi_bang_cap`, và `danh_sach_chung_chi_bang_cap` có cấu trúc tương tự, liên kết trực tiếp các trường Many2one vào layout tree/form chuẩn).*

### 1.4. Phân quyền (Thư mục `security/`)
Phân quyền cơ bản qua file `ir.model.access.csv`. Toàn bộ quyền đọc/ghi/tạo/xóa trên các model được cấp cho nhóm người dùng hệ thống (`base.group_user`).
```
id,name,model_id:id,group_id:id,perm_read,perm_write,perm_create,perm_unlink
access_nhan_vien,nhan_vien.nhan_vien,model_nhan_vien,base.group_user,1,1,1,1
access_don_vi,don_vi.don_vi,model_don_vi,base.group_user,1,1,1,1
access_chuc_vu,chuc_vu.chuc_vu,model_chuc_vu,base.group_user,1,1,1,1
access_lich_su_cong_tac,lich_su_cong_tac.lich_su_cong_tac,model_lich_su_cong_tac,base.group_user,1,1,1,1
access_chung_chi_bang_cap,chung_chi_bang_cap.chung_chi_bang_cap,model_chung_chi_bang_cap,base.group_user,1,1,1,1
access_danh_sach_chung_chi_bang_cap,danh_sach_chung_chi_bang_cap.danh_sach_chung_chi_bang_cap,model_danh_sach_chung_chi_bang_cap,base.group_user,1,1,1,1
```

---

## 2. Module `quanly_khachhang` (Quản lý Khách hàng - CRM)

### 2.1. File `__manifest__.py`
* **Tên Module:** Quản lý Khách hàng (CRM)
* **Danh sách phụ thuộc (depends):** `['base', 'nhan_su']`
* **Mã nguồn manifest:**
```python
# -*- coding: utf-8 -*-
{
    'name': "Quản lý Khách hàng (CRM)",
    'summary': "Quản lý danh sách khách hàng và cơ hội kinh doanh",
    'description': """
        Module quản lý khách hàng tích hợp với module Nhân sự.
        Cho phép theo dõi trạng thái tiếp cận khách hàng và phân công nhân viên phụ trách.
    """,
    'author': "FIT-DNU",
    'website': "https://ttdn1501.aiotlabdnu.xyz/web",
    'category': 'Sales',
    'version': '1.0',
    'depends': ['base', 'nhan_su'],
    'data': [
        'security/ir.model.access.csv',
        'views/khachhang.xml',
        'views/menu.xml',
    ],
    'demo': [],
    'installable': True,
    'application': True,
    'auto_install': False,
}
```

### 2.2. Cấu trúc Dữ liệu (Thư mục `models/`)

#### 2.2.1. Model `quanly_khachhang` (Khách hàng)
* **Tên Class:** `QuanLyKhachHang`
* **Đại diện bản ghi (`_rec_name`):** `name`
* **Sắp xếp (`_order`):** `name asc`
* **Hành vi tự động:** Khi điền thông tin tương tác vào `ghi_nhan_tuong_tac` và lưu lại, Odoo sẽ tự động gọi phương thức sinh công việc ở module `quanly_congviec` và làm trống trường tương tác này.
* **Mã nguồn:**
```python
# -*- coding: utf-8 -*-
from odoo import models, fields, api


class QuanLyKhachHang(models.Model):
    _name = 'quanly_khachhang'
    _description = 'Quản lý Khách hàng / Cơ hội CRM'
    _rec_name = 'name'
    _order = 'name asc'

    name = fields.Char(
        string='Tên khách hàng / Cơ hội',
        required=True,
    )
    phone = fields.Char(
        string='Số điện thoại',
    )
    email = fields.Char(
        string='Email',
    )
    
    # Trường Selection trạng thái
    status = fields.Selection(
        selection=[
            ('new', 'Mới tiếp cận'),
            ('hot', 'Tiềm năng lớn'),
            ('won', 'Đã chốt hợp đồng'),
            ('lost', 'Thất bại'),
        ],
        string='Trạng thái',
        default='new',
        required=True,
    )
    
    # Trường quan hệ (Many2one tới nhân sự phụ trách)
    nhanvien_id = fields.Many2one(
        comodel_name='nhan_vien',
        string='Nhân viên phụ trách',
        required=True,
        ondelete='restrict',
    )

    # Cổng nhập để tự động sinh công việc
    ghi_nhan_tuong_tac = fields.Char(string='Ghi nhận tương tác')
    mo_ta_chi_tiet = fields.Text(string='Mô tả chi tiết')

    # --- Methods, Tự động hóa ---
    def _trigger_create_task_and_clear(self):
        """Hành vi ngầm: Đọc giá trị → Xóa trắng → Sinh Task"""
        for rec in self:
            if not rec.ghi_nhan_tuong_tac:
                continue

            # Bước A: Lưu các giá trị vào biến cục bộ trước
            ten_tuong_tac = rec.ghi_nhan_tuong_tac
            mo_ta = rec.mo_ta_chi_tiet or ''

            # Bước B: Xóa trắng trường tương tác tránh bị đệ quy
            rec.with_context(skip_task_creation=True).write({
                'ghi_nhan_tuong_tac': False,
                'mo_ta_chi_tiet': False,
            })

            # Bước C: Tạo bản ghi Task tại module quanly_congviec
            if 'quanly_congviec' in self.env:
                self.env['quanly_congviec'].sudo().create({
                    'name': ten_tuong_tac,
                    'description': mo_ta,
                    'khachhang_id': rec.id,
                    # Tự động gán nhân viên phụ trách khách hàng này thực hiện công việc đó
                    'nhanvien_id': rec.nhanvien_id.id, 
                })

    @api.model
    def create(self, vals):
        rec = super(QuanLyKhachHang, self).create(vals)
        if vals.get('ghi_nhan_tuong_tac') and not self.env.context.get('skip_task_creation'):
            rec._trigger_create_task_and_clear()
        return rec

    def write(self, vals):
        res = super(QuanLyKhachHang, self).write(vals)
        if vals.get('ghi_nhan_tuong_tac') and not self.env.context.get('skip_task_creation'):
            self._trigger_create_task_and_clear()
        return res
```

### 2.3. Giao diện (Thư mục `views/`)

#### 2.3.1. Cấu trúc Menus & Actions (`menu.xml`)
```xml
<odoo>
    <data>
        <!-- Root Menu -->
        <menuitem id="menu_quanly_khachhang_root" name="Quản lý Khách hàng" sequence="15"/>

        <!-- Sub-menu cấp 2 -->
        <menuitem id="menu_quanly_khachhang_sub" name="Nghiệp vụ CRM" parent="menu_quanly_khachhang_root" sequence="10"/>

        <!-- Leaf Menu liên kết Action -->
        <menuitem id="menu_quanly_khachhang_list" name="Danh sách khách hàng" parent="menu_quanly_khachhang_sub" sequence="1" action="action_quanly_khachhang"/>
    </data>
</odoo>
```

#### 2.3.2. Khung View chính: Khách hàng (`khachhang.xml`)
```xml
<odoo>
    <data>
        <!-- Form View -->
        <record id="view_quanly_khachhang_form" model="ir.ui.view">
            <field name="model">quanly_khachhang</field>
            <field name="arch" type="xml">
                <form string="Khách hàng / Cơ hội">
                    <sheet>
                        <div class="oe_title">
                            <h1>
                                <field name="name" placeholder="Tên khách hàng hoặc cơ hội..."/>
                            </h1>
                        </div>
                        <group col="2" string="Thông tin liên hệ">
                            <field name="phone"/>
                            <field name="email"/>
                        </group>
                        <group col="2" string="Phân công &amp; Trạng thái">
                            <field name="nhanvien_id"/>
                            <field name="status"/>
                        </group>
                        <!-- Cổng tương tác nhanh để kích hoạt sinh việc -->
                        <group string="Khu vực B: Cổng nhập tương tác" style="background-color: #f8f9fa; padding: 10px; border-radius: 5px;">
                            <field name="ghi_nhan_tuong_tac" placeholder="Nhập tên tương tác hoặc hành động..."/>
                            <field name="mo_ta_chi_tiet" placeholder="Nhập chi tiết nội dung trao đổi..."/>
                        </group>
                    </sheet>
                </form>
            </field>
        </record>

        <!-- Tree (List) View -->
        <record id="view_quanly_khachhang_tree" model="ir.ui.view">
            <field name="model">quanly_khachhang</field>
            <field name="arch" type="xml">
                <tree string="Danh sách Khách hàng">
                    <field name="name"/>
                    <field name="phone"/>
                    <field name="email"/>
                    <field name="nhanvien_id"/>
                    <field name="status" decoration-info="status == 'new'" decoration-warning="status == 'hot'" decoration-success="status == 'won'" decoration-danger="status == 'lost'"/>
                </tree>
            </field>
        </record>

        <!-- Search View -->
        <record id="view_quanly_khachhang_search" model="ir.ui.view">
            <field name="model">quanly_khachhang</field>
            <field name="arch" type="xml">
                <search string="Tìm kiếm Khách hàng">
                    <field name="name" string="Tên khách hàng / Cơ hội"/>
                    <field name="phone" string="Số điện thoại"/>
                    <field name="email" string="Email"/>
                    <field name="nhanvien_id" string="Nhân viên phụ trách"/>
                    <filter name="filter_new" string="Mới tiếp cận" domain="[('status','=','new')]"/>
                    <filter name="filter_hot" string="Tiềm năng lớn" domain="[('status','=','hot')]"/>
                    <filter name="filter_won" string="Đã chốt hợp đồng" domain="[('status','=','won')]"/>
                    <filter name="filter_lost" string="Thất bại" domain="[('status','=','lost')]"/>
                    <group expand="0" string="Nhóm theo">
                        <filter name="group_by_status" string="Trạng thái" context="{'group_by': 'status'}"/>
                        <filter name="group_by_nhanvien" string="Nhân viên phụ trách" context="{'group_by': 'nhanvien_id'}"/>
                    </group>
                </search>
            </field>
        </record>

        <!-- Action -->
        <record id="action_quanly_khachhang" model="ir.actions.act_window">
            <field name="name">Danh sách Khách hàng</field>
            <field name="res_model">quanly_khachhang</field>
            <field name="view_mode">tree,form</field>
        </record>
    </data>
</odoo>
```

### 2.4. Phân quyền (Thư mục `security/`)
Phân quyền cơ bản cho phép nhóm người dùng (`base.group_user`) tương tác hoàn toàn:
```
id,name,model_id:id,group_id:id,perm_read,perm_write,perm_create,perm_unlink
access_quanly_khachhang,quanly_khachhang.quanly_khachhang,model_quanly_khachhang,base.group_user,1,1,1,1
```

---

## 3. Module `quanly_congviec` (Quản lý Công việc - Task)

### 3.1. File `__manifest__.py`
* **Tên Module:** Quản lý Công việc (Task)
* **Danh sách phụ thuộc (depends):** `['base', 'nhan_su', 'quanly_khachhang']`
* **Mã nguồn manifest:**
```python
# -*- coding: utf-8 -*-
{
    'name': "Quản lý Công việc (Task)",
    'summary': "Quản lý các đầu việc chăm sóc khách hàng theo nhân viên phụ trách",
    'description': """
        Module quản lý công việc CRM, cầu nối giữa module Nhân sự và module Khách hàng.
        Cho phép giao việc chăm sóc khách hàng cho từng nhân viên và theo dõi tiến độ.
    """,
    'author': "Lò Thanh Bình",
    'website': "https://ttdn1501.aiotlabdnu.xyz/web",
    'category': 'Project',
    'version': '1.0',
    'depends': ['base', 'nhan_su', 'quanly_khachhang'],
    'data': [
        'security/ir.model.access.csv',
        'views/congviec.xml',
        'views/menu.xml',
    ],
    'demo': [],
    'installable': True,
    'application': True,
    'auto_install': False,
}
```

### 3.2. Cấu trúc Dữ liệu (Thư mục `models/`)

#### 3.2.1. Model `quanly_congviec` (Công việc)
* **Tên Class:** `QuanLyCongViec`
* **Đại diện bản ghi (`_rec_name`):** `name`
* **Sắp xếp (`_order`):** `deadline asc, name asc`
* **Mã nguồn:**
```python
# -*- coding: utf-8 -*-
from odoo import models, fields, api


class QuanLyCongViec(models.Model):
    _name = 'quanly_congviec'
    _description = 'Bảng quản lý các đầu việc chăm sóc khách hàng'
    _rec_name = 'name'
    _order = 'deadline asc, name asc'

    name = fields.Char(
        string='Tên đầu việc',
        required=True,
    )
    description = fields.Text(
        string='Mô tả chi tiết công việc',
    )
    deadline = fields.Date(
        string='Hạn chốt',
    )
    
    # Trường Selection thể hiện trạng thái xử lý
    state = fields.Selection(
        selection=[
            ('todo', 'Chờ làm'),
            ('doing', 'Đang thực hiện'),
            ('done', 'Đã hoàn thành'),
        ],
        string='Trạng thái',
        default='todo',
        required=True,
    )
    
    # Mối quan hệ Many2one liên kết chéo với Khách hàng và Nhân sự
    khachhang_id = fields.Many2one(
        comodel_name='quanly_khachhang',
        string='Thuộc khách hàng',
        ondelete='cascade',
    )
    nhanvien_id = fields.Many2one(
        comodel_name='nhan_vien',
        string='Người thực hiện',
        required=True,
        ondelete='restrict',
    )
```

### 3.3. Giao diện (Thư mục `views/`)

#### 3.3.1. Cấu trúc Menus & Actions (`menu.xml`)
```xml
<odoo>
    <data>
        <!-- Root Menu -->
        <menuitem id="menu_quanly_congviec_root" name="Quản lý Công việc" sequence="20"/>

        <!-- Sub-menu cấp 2 -->
        <menuitem id="menu_quanly_congviec_sub" name="Tiến độ &amp; Task" parent="menu_quanly_congviec_root" sequence="10"/>

        <!-- Leaf Menu liên kết Action -->
        <menuitem id="menu_quanly_congviec_list" name="Việc cần làm" parent="menu_quanly_congviec_sub" sequence="1" action="action_quanly_congviec"/>
    </data>
</odoo>
```

#### 3.3.2. Khung View chính: Công việc (`congviec.xml`)
```xml
<odoo>
    <data>
        <!-- Form View -->
        <record id="view_quanly_congviec_form" model="ir.ui.view">
            <field name="model">quanly_congviec</field>
            <field name="arch" type="xml">
                <form string="Công việc / Task">
                    <sheet>
                        <div class="oe_title">
                            <h1>
                                <field name="name" placeholder="Nhập tên đầu việc..."/>
                            </h1>
                        </div>
                        <group col="2">
                            <group string="Thông tin công việc">
                                <field name="state"/>
                                <field name="deadline"/>
                            </group>
                            <group string="Phân công">
                                <field name="nhanvien_id"/>
                                <field name="khachhang_id"/>
                            </group>
                        </group>
                        <notebook>
                            <page string="Mô tả chi tiết">
                                <field name="description" placeholder="Nhập mô tả chi tiết công việc..."/>
                            </page>
                        </notebook>
                    </sheet>
                </form>
            </field>
        </record>

        <!-- Tree (List) View -->
        <record id="view_quanly_congviec_tree" model="ir.ui.view">
            <field name="model">quanly_congviec</field>
            <field name="arch" type="xml">
                <tree string="Danh sách Công việc" decoration-muted="state == 'done'" decoration-warning="state == 'todo'" decoration-info="state == 'doing'">
                    <field name="name"/>
                    <field name="khachhang_id"/>
                    <field name="nhanvien_id"/>
                    <field name="deadline"/>
                    <field name="state"/>
                </tree>
            </field>
        </record>

        <!-- Search View -->
        <record id="view_quanly_congviec_search" model="ir.ui.view">
            <field name="model">quanly_congviec</field>
            <field name="arch" type="xml">
                <search string="Tìm kiếm Công việc">
                    <field name="name" string="Tên đầu việc"/>
                    <field name="nhanvien_id" string="Người thực hiện"/>
                    <field name="khachhang_id" string="Khách hàng"/>
                    <filter name="filter_todo" string="Chờ làm" domain="[('state','=','todo')]"/>
                    <filter name="filter_doing" string="Đang thực hiện" domain="[('state','=','doing')]"/>
                    <filter name="filter_done" string="Đã hoàn thành" domain="[('state','=','done')]"/>
                    <group expand="0" string="Nhóm theo">
                        <filter name="group_by_state" string="Trạng thái" context="{'group_by': 'state'}"/>
                        <filter name="group_by_nhanvien" string="Người thực hiện" context="{'group_by': 'nhanvien_id'}"/>
                        <filter name="group_by_khachhang" string="Khách hàng" context="{'group_by': 'khachhang_id'}"/>
                    </group>
                </search>
            </field>
        </record>

        <!-- Action -->
        <record id="action_quanly_congviec" model="ir.actions.act_window">
            <field name="name">Việc cần làm</field>
            <field name="res_model">quanly_congviec</field>
            <field name="view_mode">tree,form</field>
        </record>
    </data>
</odoo>
```

### 3.4. Phân quyền (Thư mục `security/`)
Phân quyền cơ bản cho phép nhóm người dùng (`base.group_user`) tương tác hoàn toàn:
```
id,name,model_id:id,group_id:id,perm_read,perm_write,perm_create,perm_unlink
access_quanly_congviec,quanly_congviec.quanly_congviec,model_quanly_congviec,base.group_user,1,1,1,1
```
