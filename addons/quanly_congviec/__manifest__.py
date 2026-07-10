# -*- coding: utf-8 -*-
{
    'name': "Quản lý Công việc (Task)",
    'summary': "Quản lý các đầu việc chăm sóc khách hàng theo nhân viên phụ trách",
    'description': """
        Module quản lý công việc CRM, cầu nối giữa module Nhân sự và module Khách hàng.
        Cho phép giao việc chăm sóc khách hàng cho từng nhân viên và theo dõi tiến độ.
    """,
    'author': "Nhóm 07 - FIT DNU",
    'website': "https://ttdn1501.aiotlabdnu.xyz/web",
    'category': 'Project',
    'version': '1.0',
    'license': 'LGPL-3',
    'depends': ['base', 'nhan_su', 'quanly_khachhang', 'web'],
    'data': [
        'data/sequence.xml',
        'security/ir.model.access.csv',
        'views/congviec.xml',
        'views/menu.xml',
        'views/dashboard.xml',
        'views/dashboard_thong_ke_action.xml',  # Client Action + Menuitem mới
    ],
    'assets': {
        'web.assets_backend': [
            'quanly_congviec/static/src/css/dashboard.css',
            'quanly_congviec/static/src/js/dashboard.js',
            'quanly_congviec/static/src/js/global_theme.js',
            'quanly_congviec/static/src/js/pivot_extension.js',
            'quanly_congviec/static/src/scss/modern_theme.scss',
        ],
        'web.assets_qweb': [
            'quanly_congviec/static/src/xml/dashboard_template.xml',
        ],
    },
    'demo': [],
    'installable': True,
    'application': True,
    'auto_install': False,
}
