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
