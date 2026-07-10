# -*- coding: utf-8 -*-

from odoo import models, fields, api
from odoo.exceptions import ValidationError

class QuanLyKhachHang(models.Model):
    _name = 'quanly_khachhang'
    _description = 'Quản lý Khách hàng / Cơ hội CRM'
    _rec_name = 'name'
    _order = 'name asc'

    # --- Mã khách hàng tự sinh từ Sequence ---
    ma_khach_hang = fields.Char(
        string='Mã khách hàng',
        required=True,
        copy=False,
        readonly=True,
        index=True,
        default=lambda self: 'New',
    )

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
    nhanvien_id = fields.Many2one(
        comodel_name='nhan_vien',
        string='Nhân viên phụ trách',
        required=True,
        ondelete='restrict',
    )

    @api.constrains('nhanvien_id')
    def _check_nhanvien_id_permission(self):
        is_truong_nhom = self.env.user.has_group('nhan_su.group_btl_cskh')
        is_admin_user = self.env.user.has_group('nhan_su.group_btl_admin')
        
        if is_truong_nhom and not is_admin_user:
            admin_group = self.env.ref('nhan_su.group_btl_admin', raise_if_not_found=False)
            if admin_group:
                for rec in self:
                    if rec.nhanvien_id and rec.nhanvien_id.tai_khoan_id:
                        if rec.nhanvien_id.tai_khoan_id in admin_group.users:
                            raise ValidationError("Trưởng nhóm không được phép chọn người thực hiện là Admin.")

    # --- Khu vực B: Cổng nhập tương tác ---
    ghi_nhan_tuong_tac = fields.Char(string='Ghi nhận tương tác')
    mo_ta_chi_tiet = fields.Text(string='Mô tả chi tiết')
    bo_phan_ho_tro_id = fields.Many2one('don_vi', string='Bộ phận hỗ trợ dự kiến')

    # --- Workflow: Trạng thái dự án & Lưu trữ ---
    state = fields.Selection(
        selection=[
            ('draft', 'Mới tiếp cận'),
            ('in_progress', 'Đang triển khai'),
            ('done', 'Hoàn thành'),
            ('cancel', 'Đã hủy'),
        ],
        string='Trạng thái',
        default='draft',
        tracking=True,
    )
    active = fields.Boolean(string='Active', default=True)

    # =========================================================
    # OVERRIDE: create — tự sinh mã KH từ ir.sequence
    # Hỗ trợ cả create(dict) lẫn create([dict, dict, ...])
    # theo chuẩn Odoo 15/17 (batch create).
    # =========================================================
    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            if vals.get('ma_khach_hang', 'New') == 'New':
                vals['ma_khach_hang'] = self.env['ir.sequence'].next_by_code(
                    'quanly_khachhang'
                ) or 'New'
        records = super(QuanLyKhachHang, self).create(vals_list)

        # Kích hoạt sinh Task nếu có ghi_nhan_tuong_tac khi tạo mới
        for rec in records:
            if rec.ghi_nhan_tuong_tac and \
                    not self.env.context.get('skip_task_creation'):
                rec._trigger_create_task_and_clear()
        return records

    # =========================================================
    # OVERRIDE: write — kích hoạt sinh Task khi cập nhật
    # =========================================================
    def write(self, vals):
        res = super(QuanLyKhachHang, self).write(vals)
        if vals.get('ghi_nhan_tuong_tac') and \
                not self.env.context.get('skip_task_creation'):
            self._trigger_create_task_and_clear()
        return res

    # =========================================================
    # HELPER: sinh Task mới và xóa trắng cổng nhập
    # =========================================================
    def _trigger_create_task_and_clear(self):
        """Hành vi ngầm: Đọc giá trị → Xóa trắng → Sinh Task"""
        for rec in self:
            if not rec.ghi_nhan_tuong_tac:
                continue

            # Step A: Lưu giá trị vào biến cục bộ TRƯỚC
            ten_tuong_tac = rec.ghi_nhan_tuong_tac
            mo_ta = rec.mo_ta_chi_tiet or ''

            # Step B: Xóa trắng cổng nhập (tránh trigger đệ quy)
            rec.with_context(skip_task_creation=True).write({
                'ghi_nhan_tuong_tac': False,
                'mo_ta_chi_tiet': False,
            })

            # Step C: Tạo Task — nhanvien_id để trống, Admin sẽ phân công sau
            if 'quanly_congviec' in self.env:
                self.env['quanly_congviec'].sudo().create({
                    'name': ten_tuong_tac,
                    'description': mo_ta,
                    'khachhang_id': rec.id,
                    'bo_phan_ho_tro_id': rec.bo_phan_ho_tro_id.id,
                })
