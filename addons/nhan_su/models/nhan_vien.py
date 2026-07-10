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
    lich_su_cong_tac_ids = fields.One2many(
        "lich_su_cong_tac", 
        inverse_name="nhan_vien_id", 
        string = "Danh sách lịch sử công tác")
    tuoi = fields.Integer("Tuổi", compute="_compute_tuoi", store=True)
    anh = fields.Binary("Ảnh")
    danh_sach_chung_chi_bang_cap_ids = fields.One2many(
        "danh_sach_chung_chi_bang_cap", 
        inverse_name="nhan_vien_id", 
        string = "Danh sách chứng chỉ bằng cấp")
    so_nguoi_bang_tuoi = fields.Integer("Số người bằng tuổi", 
                                        compute="_compute_so_nguoi_bang_tuoi",
                                        store=True
                                        )
    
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
    _sql_constraints = [
        ('ma_dinh_danh_unique', 'unique(ma_dinh_danh)', 'Mã định danh phải là duy nhất')
    ]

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

    # --- Relational Fields (Many2one) ---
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
    nhom_id = fields.Many2one(
        comodel_name='nhan_su.nhom',
        string='Thuộc đội nhóm',
        ondelete='set null',
    )
    tai_khoan_id = fields.Many2one(
        comodel_name='res.users',
        string='Tài khoản đăng nhập',
        ondelete='set null',
    )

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
    so_khach_hang_chot = fields.Integer(
        string='Số Dự án/KH chốt',
        compute='_compute_kpi_cong_viec'
    )
    tong_diem_kpi = fields.Float(
        string='Tổng điểm KPI',
        compute='_compute_kpi_cong_viec'
    )

    @api.depends()
    def _compute_kpi_cong_viec(self):
        for rec in self:
            da_xong = 0
            chua_xong = 0
            tong_diem_tasks = 0.0
            kh_done = 0
            diem_thuong_kh = 0.0

            if 'quanly_congviec' in self.env:
                # Dùng search() để lấy các record đã hoàn thành và tính tổng KPI
                tasks_done = self.env['quanly_congviec'].search([
                    ('nhanvien_id', '=', rec.id),
                    ('state', '=', 'done')
                ])
                da_xong = len(tasks_done)
                tong_diem_tasks = sum(tasks_done.mapped('diem_kpi'))

                chua_xong = self.env['quanly_congviec'].search_count([
                    ('nhanvien_id', '=', rec.id),
                    ('state', 'in', ['todo', 'doing', 'pending'])
                ])

            if 'quanly_khachhang' in self.env:
                kh_done = self.env['quanly_khachhang'].search_count([
                    ('nhanvien_id', '=', rec.id),
                    ('state', '=', 'done')
                ])
                diem_thuong_kh = kh_done * 5.0  # Mỗi dự án hoàn thành được cộng 5.0 điểm

            rec.so_cong_viec_da_xong = da_xong
            rec.so_cong_viec_chua_xong = chua_xong
            rec.so_khach_hang_chot = kh_done
            rec.tong_diem_kpi = tong_diem_tasks + diem_thuong_kh

            total = da_xong + chua_xong
            rec.ty_le_hoan_thanh = (da_xong / total * 100) if total > 0 else 0.0

