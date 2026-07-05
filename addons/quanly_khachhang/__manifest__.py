# -*- coding: utf-8 -*-
{
    'name': "Quản lý Khách hàng (CRM)",
    'summary': "Quản lý danh sách khách hàng và cơ hội kinh doanh",
    'description': """
        Module quản lý khách hàng tích hợp với module Nhân sự.
        Cho phép theo dõi trạng thái tiếp cận khách hàng và phân công nhân viên phụ trách.
    """,
    'author': "Nhóm 07 - FIT DNU",
    'website': "https://ttdn1501.aiotlabdnu.xyz/web",
    'category': 'Sales',
    'version': '1.1',
    'license': 'LGPL-3',
    'depends': ['base', 'nhan_su'],
    'data': [
        # 1. Sequence phải load trước khi model cần dùng (trước views)
        'data/sequence.xml',
        # 2. Security: access rights trước, record rules sau
        'security/ir.model.access.csv',
        'security/security_rules.xml',
        # 3. Views
        'views/khachhang.xml',
        'views/menu.xml',
    ],
    'demo': [],
    'installable': True,
    'application': True,
    'auto_install': False,
}

