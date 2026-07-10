# -*- coding: utf-8 -*-
"""
Dashboard model — cung cấp dữ liệu thống kê cho Client Action Dashboard.

Cấu trúc dữ liệu trả về từ get_dashboard_data():
{
    'tong_nhan_vien': int,
    'tong_du_an':     int,
    'tong_cong_viec': int,
    'du_an_theo_state': {
        'draft':       int,  # Mới tiếp cận
        'in_progress': int,  # Đang triển khai
        'done':        int,  # Hoàn thành
        'cancel':      int,  # Đã hủy
    },
    'cong_viec_theo_state': {
        'todo':    int,  # Chờ làm
        'doing':   int,  # Đang thực hiện
        'pending': int,  # Chờ phản hồi
        'done':    int,  # Đã hoàn thành
        'cancel':  int,  # Đã hủy
    },
    'danh_sach_tiendo_duan': [
        {
            'name':    str,  # Tên khách hàng / dự án
            'ma':      str,  # Mã khách hàng
            'state':   str,  # draft / in_progress / done / cancel
            'pct':     int,  # Phần trăm hoàn thành (0-100)
            'tong_cv': int,  # Tổng công việc
            'cv_done': int,  # Số CV đã hoàn thành
        },
        ...
    ],
}
"""

import logging
from odoo import models, api

_logger = logging.getLogger(__name__)


class DashboardThongKe(models.TransientModel):
    _name = 'dashboard.thong_ke'
    _description = 'Dashboard Báo cáo Thống kê'

    # ------------------------------------------------------------------
    # PUBLIC API — được gọi từ JS qua rpc('/web/dataset/call_kw')
    # ------------------------------------------------------------------

    @api.model
    def get_dashboard_data(self):
        """
        Trả về dict chứa toàn bộ số liệu thống kê cho Dashboard.
        Bọc toàn bộ trong try/except để KHÔNG bao giờ trả về lỗi 500
        (tránh JS rơi vào trạng thái loading vô hạn).
        """
        try:
            return self._build_dashboard_data()
        except Exception as e:
            # Ghi log để debug nhưng vẫn trả về dict an toàn cho JS
            _logger.error('[DashboardThongKe] get_dashboard_data lỗi: %s', str(e))
            return self._empty_dashboard()

    # ------------------------------------------------------------------
    # PRIVATE — logic chính
    # ------------------------------------------------------------------

    def _build_dashboard_data(self):
        """Xây dựng toàn bộ dict dữ liệu dashboard."""

        # 1. Tổng số nhân viên nội bộ (res.users active, không phải portal/share)
        # FIX: dùng sudo() để tránh AccessError khi user không có quyền đọc res.users
        tong_nhan_vien = self.env['res.users'].sudo().search_count([
            ('active', '=', True),
            ('share', '=', False),
        ])

        # 2. Tổng số dự án / khách hàng
        tong_du_an = self.env['quanly_khachhang'].search_count([
            ('active', '=', True),
        ])

        # 3. Tổng số công việc
        tong_cong_viec = self.env['quanly_congviec'].search_count([])

        # 4. Dự án theo state
        du_an_states = ['draft', 'in_progress', 'done', 'cancel']
        du_an_theo_state = {}
        for s in du_an_states:
            du_an_theo_state[s] = self.env['quanly_khachhang'].search_count([
                ('active', '=', True),
                ('state', '=', s),
            ])

        # 5. Công việc theo state
        cv_states = ['todo', 'doing', 'pending', 'done', 'cancel']
        cong_viec_theo_state = {}
        for s in cv_states:
            cong_viec_theo_state[s] = self.env['quanly_congviec'].search_count([
                ('state', '=', s),
            ])

        # 6. Danh sách tiến độ dự án (tối đa 10 bản ghi)
        danh_sach_tiendo_duan = self._get_tiendo_duan(limit=10)

        return {
            'tong_nhan_vien':       tong_nhan_vien,
            'tong_du_an':           tong_du_an,
            'tong_cong_viec':       tong_cong_viec,
            'du_an_theo_state':     du_an_theo_state,
            'cong_viec_theo_state': cong_viec_theo_state,
            'danh_sach_tiendo_duan': danh_sach_tiendo_duan,
        }

    def _empty_dashboard(self):
        """Trả về dict rỗng an toàn khi có lỗi, để JS không bị kẹt spinner."""
        return {
            'tong_nhan_vien':       0,
            'tong_du_an':           0,
            'tong_cong_viec':       0,
            'du_an_theo_state':     {'draft': 0, 'in_progress': 0, 'done': 0, 'cancel': 0},
            'cong_viec_theo_state': {'todo': 0, 'doing': 0, 'pending': 0, 'done': 0, 'cancel': 0},
            'danh_sach_tiendo_duan': [],
        }

    def _get_tiendo_duan(self, limit=10):
        """
        Lấy danh sách dự án kèm tỷ lệ hoàn thành công việc.

        FIX CHÍNH:
          - Dùng if/else rõ ràng thay vì ternary để tránh lỗi ZeroDivisionError
          - Clamp pct vào khoảng [0, 100] để tránh giá trị lạ
          - Bọc từng record trong try/except riêng để 1 record lỗi
            không làm hỏng cả danh sách

        Thứ tự ưu tiên:
          1. in_progress (đang triển khai)
          2. draft       (mới tiếp cận)
          3. done / cancel
        """
        STATE_ORDER = {'in_progress': 0, 'draft': 1, 'done': 2, 'cancel': 3}

        du_an_records = self.env['quanly_khachhang'].search(
            [('active', '=', True)],
            limit=50,
        )

        result = []
        for rec in du_an_records:
            try:
                # Đếm tổng công việc thuộc dự án này
                tong_cv = self.env['quanly_congviec'].search_count([
                    ('khachhang_id', '=', rec.id),
                ])

                # Đếm công việc đã hoàn thành
                cv_done = self.env['quanly_congviec'].search_count([
                    ('khachhang_id', '=', rec.id),
                    ('state', '=', 'done'),
                ])

                # FIX: Tính phần trăm an toàn — tuyệt đối tránh ZeroDivisionError
                pct = 0
                if tong_cv > 0:
                    pct = round((cv_done / tong_cv) * 100)
                # Clamp vào [0, 100] phòng trường hợp dữ liệu bất thường
                pct = max(0, min(100, pct))

                result.append({
                    'name':      rec.name or '',
                    'ma':        rec.ma_khach_hang or '',
                    'state':     rec.state or 'draft',
                    'pct':       pct,
                    'tong_cv':   tong_cv,
                    'cv_done':   cv_done,
                    '_sort_key': (STATE_ORDER.get(rec.state, 9), -pct),
                })
            except Exception as e:
                # 1 record lỗi không làm hỏng toàn bộ list
                _logger.warning(
                    '[DashboardThongKe] Bỏ qua record id=%s khi tính tiến độ: %s',
                    rec.id, str(e)
                )
                continue

        # Sắp xếp: in_progress trước, rồi pct thấp (còn nhiều việc đang làm)
        result.sort(key=lambda x: x['_sort_key'])

        # Xóa key nội bộ trước khi serialise
        for item in result:
            del item['_sort_key']

        return result[:limit]
