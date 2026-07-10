# -*- coding: utf-8 -*-

from odoo import models, fields, api
from odoo.exceptions import ValidationError
from datetime import datetime


class QuanLyCongViec(models.Model):
    _name = 'quanly_congviec'
    _description = 'Bảng quản lý các đầu việc chăm sóc khách hàng'
    _rec_name = 'name'
    _order = 'deadline asc, name asc'

    ma_cong_viec = fields.Char(
        string='Mã công việc',
        required=True,
        copy=False,
        readonly=True,
        index=True,
        default=lambda self: 'New',
    )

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
    state = fields.Selection(
        selection=[
            ('todo', 'Chờ làm'),
            ('doing', 'Đang thực hiện'),
            ('pending', 'Chờ phản hồi'),
            ('done', 'Đã hoàn thành'),
            ('cancel', 'Đã hủy'),
        ],
        string='Trạng thái',
        default='todo',
        required=True,
    )
    is_overdue = fields.Boolean(
        string='Quá hạn',
        compute='_compute_is_overdue',
    )
    khachhang_id = fields.Many2one(
        comodel_name='quanly_khachhang',
        string='Thuộc khách hàng',
        ondelete='cascade',
    )
    nhanvien_id = fields.Many2one(
        comodel_name='nhan_vien',
        string='Người thực hiện',
        required=False,
        ondelete='restrict',
    )

    @api.constrains('nhanvien_id')
    def _check_nhanvien_id_permission(self):
        is_truong_nhom = self.env.user.has_group('nhan_su.group_btl_cskh')
        is_admin_user = self.env.user.has_group('nhan_su.group_btl_admin')
        for record in self:
            if not is_truong_nhom and not is_admin_user:
                if record.nhanvien_id and record.nhanvien_id.tai_khoan_id != self.env.user:
                    raise ValidationError("Bạn chỉ được chọn chính mình làm người thực hiện.")
            elif is_truong_nhom and not is_admin_user:
                if record.nhanvien_id and record.nhanvien_id.tai_khoan_id.has_group('nhan_su.group_btl_admin'):
                    raise ValidationError("Trưởng phòng không được phép chọn người thực hiện là Admin.")

    @api.depends('deadline', 'state')
    def _compute_is_overdue(self):
        today = fields.Date.today()
        for record in self:
            if record.deadline and record.state not in ['done', 'cancel'] and record.deadline < today:
                record.is_overdue = True
            else:
                record.is_overdue = False

    bo_phan_ho_tro_id = fields.Many2one(
        comodel_name='don_vi',
        string='Bộ phận hỗ trợ',
        ondelete='set null',
    )
    ngay_hoan_thanh_thuc_te = fields.Datetime(
        string='Ngày hoàn thành',
        readonly=True,
    )
    diem_kpi = fields.Float(
        string='Điểm KPI',
        compute='_compute_diem_kpi',
        store=True,
    )
    is_admin_user = fields.Boolean(
        compute='_compute_is_admin_user',
        string="Là Admin",
    )
    trangthai_duan = fields.Selection(
        related='khachhang_id.state',
        string='Trạng thái Dự án',
        store=True,
    )

    def _compute_is_admin_user(self):
        for rec in self:
            rec.is_admin_user = self.env.user.has_group('nhan_su.group_btl_admin')

    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            if vals.get('ma_cong_viec', 'New') == 'New':
                vals['ma_cong_viec'] = self.env['ir.sequence'].next_by_code('quanly_congviec') or 'New'
        return super(QuanLyCongViec, self).create(vals_list)

    def write(self, vals):
        """Ghi đè write: tự động ghi nhận ngày hoàn thành khi Task chuyển sang 'done'."""
        # 1. KIỂM TRA QUYỀN TRUY CẬP (BẢO MẬT)
        for rec in self:
            # Kiểm tra nếu người dùng hiện tại KHÔNG thuộc nhóm Quản trị viên (Admin) HOẶC Trưởng phòng CSKH
            if not (self.env.user.has_group('nhan_su.group_btl_admin') or self.env.user.has_group('nhan_su.group_btl_cskh')):
                # Nếu Task này chưa có người nhận, HOẶC người đang đăng nhập không phải là người được phân công
                if rec.nhanvien_id.tai_khoan_id != self.env.user:
                    raise ValidationError("LỖI BẢO MẬT: Bạn không có quyền kéo thả hoặc chỉnh sửa công việc của người khác!")
                    
        # 2. XỬ LÝ LƯU DỮ LIỆU & TỰ ĐỘNG GHI NGÀY HOÀN THÀNH (Giữ nguyên code cũ)
        # Xác định các record sắp chuyển sang 'done' nhưng chưa có ngày hoàn thành
        if vals.get('state') == 'done':
            for rec in self:
                if rec.state != 'done' and not vals.get('ngay_hoan_thanh_thuc_te'):
                    vals['ngay_hoan_thanh_thuc_te'] = fields.Datetime.now()
                    break
        res = super(QuanLyCongViec, self).write(vals)
        return res

    @api.depends('state', 'ngay_hoan_thanh_thuc_te', 'deadline')
    def _compute_diem_kpi(self):
        """Tính điểm KPI dựa trên việc hoàn thành đúng hạn hay không.
        - done + đúng/trước hạn  → 1.0
        - done + quá hạn         → 0.5
        - chưa done              → 0.0
        """
        for rec in self:
            if rec.state != 'done' or not rec.ngay_hoan_thanh_thuc_te:
                rec.diem_kpi = 0.0
                continue

            if not rec.deadline:
                # Không có hạn chốt → coi như đúng hạn
                rec.diem_kpi = 1.0
                continue

            # So sánh ngày hoàn thành với deadline (convert deadline → datetime cuối ngày)
            deadline_dt = datetime.combine(rec.deadline, datetime.max.time())

            # ngay_hoan_thanh_thuc_te lưu UTC; so sánh trực tiếp theo giá trị ngày
            hoan_thanh_date = rec.ngay_hoan_thanh_thuc_te.date()

            if hoan_thanh_date <= rec.deadline:
                rec.diem_kpi = 1.0
            else:
                rec.diem_kpi = 0.5


# =============================================================================
# INHERIT: Bơm ngược trường congviec_ids vào model quanly_khachhang
#
# Lý do dùng pattern này:
#   - quanly_khachhang KHÔNG thể khai báo One2many('quanly_congviec', ...)
#     vì quanly_congviec chưa được load tại thời điểm đó → lỗi circular dependency.
#   - Giải pháp: module quanly_congviec (đã phụ thuộc vào quanly_khachhang
#     nên được load SAU) dùng _inherit để mở rộng model quanly_khachhang,
#     thêm trường One2many sau khi model quanly_congviec đã tồn tại.
# =============================================================================
class QuanLyKhachHangInherit(models.Model):
    _inherit = 'quanly_khachhang'

    congviec_ids = fields.One2many(
        comodel_name='quanly_congviec',
        inverse_name='khachhang_id',
        string='Nhật ký tương tác',
        readonly=True,
    )
