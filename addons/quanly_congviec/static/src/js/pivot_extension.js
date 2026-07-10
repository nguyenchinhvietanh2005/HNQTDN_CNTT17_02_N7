odoo.define('quanly_congviec.pivot_extension', function (require) {
    "use strict";

    console.log("🚀 [Pivot Extension] Đã nạp thành công module bổ sung giao diện Pivot.");
    var rpc = require('web.rpc');

    /**
     * Thay vì kế thừa PivotRenderer (bị lỗi thời do Odoo chuyển sang OWL),
     * chúng ta dùng MutationObserver để theo dõi DOM và tiêm giao diện vào
     * khi màn hình "Tổng hợp Công việc Dự án" (Pivot) xuất hiện.
     */
    var observer = new MutationObserver(function (mutations) {
        // Tìm vùng nội dung chính của Odoo
        var $content = $('.o_content');
        if ($content.length === 0) return;

        // Chỉ chạy nếu đang ở màn hình Pivot
        var $pivotView = $content.find('.o_pivot_view');
        if ($pivotView.length === 0) {
            // Nếu rời khỏi màn hình pivot, xóa widget cũ đi
            $('#pivot_custom_progress_widget').remove();
            return;
        }

        // Thay vì check breadcrumb, check URL cho chuẩn xác nhất
        var hash = window.location.hash;
        var isTargetView = hash.includes('model=quanly_congviec') && hash.includes('view_type=pivot');
        if (!isTargetView) {
            $('#pivot_custom_progress_widget').remove();
            return;
        }

        // Nếu widget đã tồn tại trong màn hình này thì bỏ qua
        if ($content.find('#pivot_custom_progress_widget').length > 0) return;

        // TIẾN HÀNH RENDER VÀ CHÈN WIDGET VÀO CUỐI $content
        var $widget = $('<div id="pivot_custom_progress_widget" class="mt-4 p-4 bg-white rounded shadow-sm border mb-4" style="margin: 20px; flex-shrink: 0;"/>');
        $widget.append('<h5 class="mb-3" style="color: #2563eb; font-weight: bold;"><i class="fa fa-list-ol mr-2"></i> Tiến độ Dự án / Khách hàng</h5>');
        $widget.append('<p class="text-muted" style="font-size: 0.9rem;">Tỷ lệ hoàn thành công việc theo từng dự án (ưu tiên đang triển khai)</p>');
        
        var $container = $('<div id="pivot_project_progress_list" style="max-height: 400px; overflow-y: auto; padding-right: 10px;"/>');
        $container.html('<div class="text-center py-3"><i class="fa fa-spinner fa-spin fa-2x text-muted"></i></div>');
        $widget.append($container);
        
        // Sửa lỗi CSS quan trọng của Odoo:
        // Mặc định .o_content ẩn thanh cuộn và .o_pivot_view chiếm 100% chiều cao khiến widget bị đẩy ra ngoài màn hình
        $content.css('overflow-y', 'auto');
        $pivotView.css({
            'flex': '0 0 auto',
            'height': 'auto',
            'min-height': '350px',
            'margin-bottom': '20px'
        });

        // Chèn vào cuối .o_content (bên dưới bảng Pivot)
        $content.append($widget);

        // Fetch API lấy dữ liệu
        rpc.query({
            model: 'dashboard.thong_ke',
            method: 'get_dashboard_data',
            args: [],
            kwargs: {},
        }).then(function (data) {
            var projectList = (data && data.danh_sach_tiendo_duan) ? data.danh_sach_tiendo_duan : [];
            _renderProjectListHtml($container, projectList);
        }).catch(function (err) {
            $container.html('<div class="text-danger text-center">Lỗi khi tải dữ liệu tiến độ.</div>');
        });
    });

    // Bắt đầu theo dõi sự thay đổi của DOM (body)
    $(document).ready(function () {
        observer.observe(document.body, { childList: true, subtree: true });
    });

    function _renderProjectListHtml($container, projectList) {
        $container.empty();

        var STATE_COLOR = {
            'in_progress': 'bg-primary',
            'draft':       'bg-warning',
            'done':        'bg-success',
            'cancel':      'bg-danger',
        };
        var STATE_LABEL = {
            'in_progress': 'Đang TK',
            'draft':       'Mới',
            'done':        'Hoàn thành',
            'cancel':      'Đã hủy',
        };

        if (!Array.isArray(projectList) || projectList.length === 0) {
            $container.html('<div class="text-center text-muted py-2">Chưa có dữ liệu dự án</div>');
            return;
        }

        projectList.forEach(function (proj) {
            var barClass   = STATE_COLOR[proj.state] || 'bg-secondary';
            var stateLabel = STATE_LABEL[proj.state] || (proj.state || '?');
            var pct        = Math.min(100, Math.max(0, parseInt(proj.pct) || 0));
            var displayName = (proj.name || 'Không tên');
            if (proj.ma) { displayName += ' (' + proj.ma + ')'; }

            var $item = $('<div class="mb-4 px-1"/>');

            var $header = $('<div class="d-flex align-items-center justify-content-between mb-1"/>');
            $header.append(
                $('<span class="text-truncate mr-2"/>')
                    .css({ 'font-size': '1rem', 'font-weight': '600', 'color': '#2d3748', 'max-width': '65%', 'display': 'inline-block' })
                    .text(displayName)
            );
            var $right = $('<span class="d-flex align-items-center"/>');
            $right.append(
                $('<span class="badge mr-2 p-1 px-2"/>')
                    .addClass(barClass.replace('bg-', 'badge-'))
                    .css({ 'font-size': '0.75rem', 'border-radius': '6px' })
                    .text(stateLabel)
            );
            $right.append(
                $('<span/>')
                    .css({ 'font-size': '0.9rem', 'font-weight': '700', 'color': '#4a5568' })
                    .text(pct + '%')
            );
            $header.append($right);

            var $progressWrap = $('<div class="progress shadow-sm"/>').css({ 'height': '10px', 'border-radius': '10px' });
            var $bar = $('<div class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar"/>')
                .addClass(barClass)
                .css('width', pct + '%')
                .attr({ 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 });
            $progressWrap.append($bar);

            var cvDone = parseInt(proj.cv_done) || 0;
            var tongCv = parseInt(proj.tong_cv) || 0;
            var $sub   = $('<div class="mt-1"/>')
                .css({ 'font-size': '0.85rem', 'color': '#a0aec0' })
                .text(cvDone + '/' + tongCv + ' công việc hoàn thành');

            $item.append($header).append($progressWrap).append($sub);
            $container.append($item);
        });
    }
});
