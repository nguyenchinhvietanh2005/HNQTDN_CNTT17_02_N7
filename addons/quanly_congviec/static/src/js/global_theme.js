odoo.define('quanly_congviec.global_theme', function (require) {
    "use strict";

    var session = require('web.session');

    // Chạy ngay khi file JS được nạp, kiểm tra phân quyền và gắn class vào body
    session.user_has_group('nhan_su.group_btl_admin').then(function (has_admin) {
        if (has_admin) {
            document.body.classList.add('theme-role-admin');
        } else {
            session.user_has_group('nhan_su.group_btl_cskh').then(function (has_leader) {
                if (has_leader) {
                    document.body.classList.add('theme-role-leader');
                }
            });
        }
    });
});
