/**
 * Dashboard Báo cáo Thống kê — JavaScript Widget
 * Module : quanly_congviec
 * File   : static/src/js/dashboard.js
 *
 * Kiến trúc: Legacy Widget (AbstractAction) — Odoo 14/15
 *   - willStart(): nạp Chart.js (local path) + pre-fetch RPC song song
 *   - start():     render từ cache this.dashboard_data (không gọi RPC lần nữa)
 *   - _loadAndRender(): dùng cho nút "Làm mới" — fetch mới + render
 *
 * DEBUG: Mở F12 Console để xem các log [Dashboard] theo từng bước.
 *        Tìm key "=== RENDER CHART ===" để trace vấn đề Chart.js.
 */

odoo.define('quanly_congviec.Dashboard', function (require) {
    'use strict';

    // ── Core Odoo dependencies ──────────────────────────────────────────────
    var AbstractAction = require('web.AbstractAction');
    var core           = require('web.core');
    var rpc            = require('web.rpc');
    var ajax           = require('web.ajax');

    // ── Nhãn tiếng Việt cho trạng thái Công việc ───────────────────────────
    var TRANG_THAI_CV = {
        todo:    'Chờ làm',
        doing:   'Đang thực hiện',
        pending: 'Chờ phản hồi',
        done:    'Đã hoàn thành',
        cancel:  'Đã hủy',
    };

    // ── Màu sắc theo trạng thái CV ──────────────────────────────────────────
    var MAUSAC_CV = {
        todo:    '#f6832e',
        doing:   '#2563eb',
        pending: '#d97706',
        done:    '#059669',
        cancel:  '#dc2626',
    };

    // ── Path Chart.js — đã xác nhận tồn tại trong addons/web/ ──────────────
    // KHÔNG dùng CDN vì ajax.loadLibs() chỉ hỗ trợ path nội bộ Odoo
    var CHARTJS_PATH = '/web/static/lib/Chart/Chart.js';

    // ==========================================================================
    // Widget chính
    // ==========================================================================
    var DashboardThongKe = AbstractAction.extend({

        template: 'DashboardThongKe',

        events: {
            'click #btn_refresh_dashboard': '_onRefresh',
        },

        // -----------------------------------------------------------------------
        // LIFECYCLE
        // -----------------------------------------------------------------------

        /**
         * willStart — chạy TRƯỚC khi DOM được mount.
         *
         * Thực hiện song song 2 việc:
         *   A) Nạp Chart.js vào window.Chart  (local path, đã kiểm tra)
         *   B) Fetch dữ liệu từ backend, lưu vào this.dashboard_data
         *
         * [DEBUG LOG] sẽ in ra Console khi bắt đầu và hoàn thành.
         */
        willStart: function () {
            var self = this;

            console.log('[Dashboard] ▶ willStart() bắt đầu — nạp Chart.js + fetch RPC...');

            // --- Promise A: Nạp Chart.js (local, đã xác nhận path) ---
            var def_chart = ajax.loadLibs([CHARTJS_PATH]).then(function () {
                console.log('[Dashboard] ✅ Chart.js đã nạp xong. typeof Chart =', typeof Chart);
            }).catch(function (err) {
                console.error('[Dashboard] ❌ Nạp Chart.js THẤT BẠI:', err);
                console.warn('[Dashboard] Path đang dùng:', CHARTJS_PATH);
            });

            // --- Promise B: Fetch dữ liệu từ model dashboard.thong_ke ---
            var def_rpc = rpc.query({
                model:  'dashboard.thong_ke',
                method: 'get_dashboard_data',
                args:   [],
                kwargs: {},
            }).then(function (result) {
                self.dashboard_data = result || {};
                console.log('[Dashboard] ✅ RPC thành công. Dữ liệu nhận được:', self.dashboard_data);
                console.log('[Dashboard]    ↳ cong_viec_theo_state:', self.dashboard_data.cong_viec_theo_state);
                console.log('[Dashboard]    ↳ danh_sach_tiendo_duan (', (self.dashboard_data.danh_sach_tiendo_duan || []).length, 'bản ghi):', self.dashboard_data.danh_sach_tiendo_duan);
            }).catch(function (err) {
                console.error('[Dashboard] ❌ RPC get_dashboard_data THẤT BẠI:', err);
                // Fallback rỗng — đảm bảo start() không crash
                self.dashboard_data = {
                    tong_nhan_vien:        0,
                    tong_du_an:            0,
                    tong_cong_viec:        0,
                    du_an_theo_state:      { draft: 0, in_progress: 0, done: 0, cancel: 0 },
                    cong_viec_theo_state:  { todo: 0, doing: 0, pending: 0, done: 0, cancel: 0 },
                    danh_sach_tiendo_duan: [],
                };
            });

            // Đợi cả 3: super + Chart.js + RPC — SAU ĐÓ mới cho start() chạy
            return Promise.all([
                this._super.apply(this, arguments),
                def_chart,
                def_rpc,
            ]).then(function () {
                console.log('[Dashboard] ✅ willStart() HOÀN THÀNH — sẵn sàng mount DOM');
            });
        },

        /**
         * start — chạy SAU khi DOM đã được mount.
         *
         * Tại đây: Chart.js đã nạp, data đã có trong this.dashboard_data.
         * Chỉ cần gọi _renderFromData().
         *
         * [DEBUG LOG] in ra trước và sau khi render.
         */
        start: function () {
            var self = this;
            console.log('[Dashboard] ▶ start() — DOM đã mount, bắt đầu render...');
            return this._super.apply(this, arguments).then(function () {
                console.log('[Dashboard]    ↳ this.el (root element):', self.el);
                console.log('[Dashboard]    ↳ #chart_congviec trong DOM:', self.$('#chart_congviec').length > 0 ? '✅ tìm thấy' : '❌ KHÔNG TÌM THẤY');
                console.log('[Dashboard]    ↳ #project_progress_list trong DOM:', self.$('#project_progress_list').length > 0 ? '✅ tìm thấy' : '❌ KHÔNG TÌM THẤY');
                self._renderFromData();
                console.log('[Dashboard] ✅ start() hoàn thành');
            });
        },

        // -----------------------------------------------------------------------
        // RENDER METHODS
        // -----------------------------------------------------------------------

        /**
         * Render toàn bộ dashboard từ this.dashboard_data.
         * Được gọi bởi start() — dữ liệu và Chart.js đã sẵn sàng.
         */
        _renderFromData: function () {
            var data = this.dashboard_data || {};
            console.log('[Dashboard] ▶ _renderFromData() với data:', data);
            this._setLoadingState(false);
            try {
                this._updateTopBar(data);
                this._updateMiddleBar(data.du_an_theo_state || {});
                this._renderChart(data.cong_viec_theo_state || {});
                this._renderProjectList(data.danh_sach_tiendo_duan || []);
                this._updateTimestamp();
                console.log('[Dashboard] ✅ _renderFromData() hoàn thành');
            } catch (e) {
                console.error('[Dashboard] ❌ _renderFromData() bị lỗi:', e);
            }
        },

        /**
         * Fetch RPC mới và render lại — dùng cho nút "Làm mới".
         */
        _loadAndRender: function () {
            var self = this;
            console.log('[Dashboard] ▶ _loadAndRender() — đang tải dữ liệu mới...');
            self._setLoadingState(true);

            return rpc.query({
                model:  'dashboard.thong_ke',
                method: 'get_dashboard_data',
                args:   [],
                kwargs: {},
            }).then(function (data) {
                self.dashboard_data = data || {};
                console.log('[Dashboard] ✅ Refresh RPC thành công:', self.dashboard_data);
                try {
                    self._updateTopBar(self.dashboard_data);
                    self._updateMiddleBar(self.dashboard_data.du_an_theo_state || {});
                    self._renderChart(self.dashboard_data.cong_viec_theo_state || {});
                    self._renderProjectList(self.dashboard_data.danh_sach_tiendo_duan || []);
                    self._updateTimestamp();
                } catch (renderErr) {
                    console.error('[Dashboard] ❌ Lỗi render sau refresh:', renderErr);
                } finally {
                    self._setLoadingState(false);
                }
            }).catch(function (rpcErr) {
                console.error('[Dashboard] ❌ Refresh RPC thất bại:', rpcErr);
                self._showRpcError();
                self._setLoadingState(false);
            });
        },

        // -----------------------------------------------------------------------
        // DOM Update Methods
        // -----------------------------------------------------------------------

        _updateTopBar: function (data) {
            this.$('#val_tong_nhanvien').text(parseInt(data.tong_nhan_vien) || 0);
            this.$('#val_tong_duan').text(parseInt(data.tong_du_an) || 0);
            this.$('#val_tong_congviec').text(parseInt(data.tong_cong_viec) || 0);
        },

        _updateMiddleBar: function (st) {
            this.$('#val_duan_done').text(parseInt(st.done) || 0);
            this.$('#val_duan_inprogress').text(parseInt(st.in_progress) || 0);
            this.$('#val_duan_draft').text(parseInt(st.draft) || 0);
            this.$('#val_duan_cancel').text(parseInt(st.cancel) || 0);
        },

        // -----------------------------------------------------------------------
        // Chart Rendering
        // -----------------------------------------------------------------------

        /**
         * Vẽ biểu đồ Donut cho trạng thái Công việc.
         *
         * FIX QUAN TRỌNG:
         *   - Lấy DOM element đúng cách: canvasEl[0].getContext('2d')
         *   - Không bail sớm khi total=0 — thay vào đó vẽ chart với 1 slice mờ
         *     để tránh Chart.js throw khi dataset rỗng hoàn toàn
         */
        _renderChart: function (cv_state) {
            console.log('[Dashboard] === RENDER CHART === cv_state nhận được:', cv_state);
            console.log('[Dashboard]    ↳ typeof Chart:', typeof Chart);

            // --- FIX P2: Lấy DOM element đúng cách (không dùng [0] trực tiếp) ---
            var canvasEl = this.$('#chart_congviec');
            console.log('[Dashboard]    ↳ canvas jQuery object length:', canvasEl.length);

            if (!canvasEl || canvasEl.length === 0) {
                console.error('[Dashboard] ❌ Không tìm thấy #chart_congviec trong DOM!');
                console.log('[Dashboard]    ↳ Nội dung this.el:', this.el ? this.el.innerHTML.substring(0, 300) : 'null');
                return;
            }

            // Kiểm tra Chart.js đã load chưa
            if (typeof Chart === 'undefined') {
                console.error('[Dashboard] ❌ Chart vẫn là undefined dù đã loadLibs!');
                console.log('[Dashboard]    ↳ Thử path khác: /web/static/src/lib/Chart/Chart.js');
                return;
            }

            // Lấy native DOM element để getContext('2d')
            var domCanvas = canvasEl[0];
            var ctx = domCanvas.getContext('2d');
            console.log('[Dashboard]    ↳ ctx 2D:', ctx ? '✅ OK' : '❌ null');

            // Build data arrays
            var labels = [];
            var values = [];
            var colors = [];
            var order  = ['todo', 'doing', 'pending', 'done', 'cancel'];

            order.forEach(function (key) {
                labels.push(TRANG_THAI_CV[key]);
                values.push(parseInt(cv_state[key]) || 0);
                colors.push(MAUSAC_CV[key]);
            });

            var total = values.reduce(function (a, b) { return a + b; }, 0);
            console.log('[Dashboard]    ↳ labels:', labels);
            console.log('[Dashboard]    ↳ values:', values, '  total:', total);

            // Destroy chart cũ nếu có
            if (this._chartInstance) {
                console.log('[Dashboard]    ↳ Destroy chart instance cũ');
                this._chartInstance.destroy();
                this._chartInstance = null;
            }

            // --- FIX P2: Khi total=0, vẽ 1 slice mờ thay vì bail sớm ---
            // Chart.js sẽ lỗi nếu toàn bộ values=0 với type doughnut
            var chartValues = values;
            var chartColors = colors.slice();
            if (total === 0) {
                console.warn('[Dashboard]    ↳ Tất cả data = 0, dùng placeholder slice mờ');
                chartValues = [1];
                chartColors = ['#e2e8f0'];
                labels      = ['Chưa có dữ liệu'];
            }

            /* global Chart */
            try {
                this._chartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: ['Chờ làm', 'Đang thực hiện', 'Chờ phản hồi', 'Đã hoàn thành', 'Đã hủy'],
                        datasets: [{
                            label: 'Số lượng công việc',
                            data: [
                                cv_state.todo || 0, 
                                cv_state.doing || 0, 
                                cv_state.pending || 0, 
                                cv_state.done || 0, 
                                cv_state.cancel || 0
                            ],
                            backgroundColor: [
                                '#fd7e14', // Cam (Chờ làm)
                                '#0d6efd', // Xanh dương (Đang làm)
                                '#ffc107', // Vàng (Chờ phản hồi)
                                '#198754', // Xanh lá (Hoàn thành)
                                '#dc3545'  // Đỏ (Đã hủy)
                            ],
                            borderWidth: 0,
                            borderRadius: 4 // Bo góc nhẹ cho các cột nhìn hiện đại hơn
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false, // Ép biểu đồ khít với thẻ div bên ngoài
                        legend: {
                            display: false // Ẩn chú thích vì màu sắc đã tự giải thích
                        },
                        scales: {
                            yAxes: [{
                                ticks: {
                                    beginAtZero: true,
                                    stepSize: 1 // Chỉ hiển thị số nguyên (1, 2, 3...)
                                },
                                gridLines: {
                                    borderDash: [5, 5] // Kẻ vạch ngang nét đứt cho thanh thoát
                                }
                            }],
                            xAxes: [{
                                gridLines: {
                                    display: false // Ẩn vạch dọc
                                }
                            }]
                        }
                    }
                });
                console.log('[Dashboard] ✅ Chart instance tạo thành công:', this._chartInstance);
            } catch (chartErr) {
                console.error('[Dashboard] ❌ new Chart() throw lỗi:', chartErr);
            }

            // Render legend (dùng data gốc, không dùng placeholder)
            this._renderLegend(
                total === 0 ? ['Chưa có dữ liệu'] : labels.slice(0, 5),
                total === 0 ? [0, 0, 0, 0, 0]     : values,
                total === 0 ? ['#e2e8f0']           : colors
            );
        },

        /**
         * Render legend HTML bên dưới biểu đồ — 2 cột.
         */
        _renderLegend: function (labels, values, colors) {
            var $legend = this.$('#chart_legend_congviec');
            if (!$legend.length) {
                console.warn('[Dashboard] Không tìm thấy #chart_legend_congviec');
                return;
            }
            $legend.empty();

            var total = values.reduce(function (a, b) { return a + b; }, 0);
            var $row  = $('<div class="row"/>');

            labels.forEach(function (label, idx) {
                var pct  = total ? Math.round(values[idx] / total * 100) : 0;
                var $col  = $('<div class="col-6 mb-1"/>');
                var $item = $('<div class="o_legend_item"/>');
                $item.append(
                    $('<div class="o_legend_dot"/>').css('background-color', colors[idx] || '#ccc')
                );
                $item.append($('<span class="o_legend_label"/>').text(label));
                $item.append(
                    $('<span class="o_legend_count"/>').text(values[idx] + ' (' + pct + '%)')
                );
                $col.append($item);
                $row.append($col);
            });
            $legend.append($row);
        },

        // -----------------------------------------------------------------------
        // Project Progress List
        // -----------------------------------------------------------------------

        /**
         * Render danh sách tiến độ dự án với progress bar.
         * @param {Array} projectList — [{name, ma, state, pct, tong_cv, cv_done}]
         */
        _renderProjectList: function (projectList) {
            console.log('[Dashboard] ▶ _renderProjectList() —', (projectList || []).length, 'dự án');

            var $container = this.$('#project_progress_list');
            if (!$container.length) {
                console.error('[Dashboard] ❌ Không tìm thấy #project_progress_list trong DOM!');
                return;
            }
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
                console.warn('[Dashboard]    ↳ Danh sách dự án rỗng hoặc không phải array');
                $container.html(
                    '<div class="text-center text-muted py-4">'
                    + '<i class="fa fa-inbox fa-2x"/><br/>'
                    + '<small>Chưa có dữ liệu dự án</small>'
                    + '</div>'
                );
                return;
            }

            projectList.forEach(function (proj, idx) {
                try {
                    var barClass   = STATE_COLOR[proj.state] || 'bg-secondary';
                    var stateLabel = STATE_LABEL[proj.state] || (proj.state || '?');
                    var pct        = Math.min(100, Math.max(0, parseInt(proj.pct) || 0));
                    var displayName = (proj.name || 'Không tên');
                    if (proj.ma) { displayName += ' (' + proj.ma + ')'; }

                    console.log('[Dashboard]    ↳ [' + idx + ']', displayName, '— state:', proj.state, '— pct:', pct + '%');

                    var $item = $('<div class="mb-3 px-1"/>');

                    // Header: tên + badge + %
                    var $header = $('<div class="d-flex align-items-center justify-content-between mb-1"/>');
                    $header.append(
                        $('<span class="text-truncate mr-2"/>')
                            .css({ 'font-size': '0.84rem', 'font-weight': '600', 'color': '#2d3748',
                                   'max-width': '55%', 'display': 'inline-block' })
                            .attr('title', displayName)
                            .text(displayName)
                    );
                    var $right = $('<span class="d-flex align-items-center"/>');
                    $right.append(
                        $('<span class="badge mr-2"/>')
                            .addClass(barClass.replace('bg-', 'badge-'))
                            .css({ 'font-size': '0.68rem' })
                            .text(stateLabel)
                    );
                    $right.append(
                        $('<span/>')
                            .css({ 'font-size': '0.82rem', 'font-weight': '700', 'color': '#4a5568' })
                            .text(pct + '%')
                    );
                    $header.append($right);

                    // Progress bar
                    var $progressWrap = $('<div class="progress"/>').css('height', '7px');
                    var $bar = $('<div class="progress-bar" role="progressbar"/>')
                        .addClass(barClass)
                        .css('width', pct + '%')
                        .attr({ 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 });
                    $progressWrap.append($bar);

                    // Sub-text
                    var cvDone = parseInt(proj.cv_done) || 0;
                    var tongCv = parseInt(proj.tong_cv) || 0;
                    var $sub   = $('<div class="mt-1"/>')
                        .css({ 'font-size': '0.72rem', 'color': '#a0aec0' })
                        .text(cvDone + '/' + tongCv + ' công việc hoàn thành');

                    $item.append($header).append($progressWrap).append($sub);
                    $container.append($item);
                } catch (itemErr) {
                    console.warn('[Dashboard]    ↳ Bỏ qua item lỗi [' + idx + ']:', itemErr);
                }
            });

            console.log('[Dashboard] ✅ _renderProjectList() hoàn thành');
        },

        // -----------------------------------------------------------------------
        // Utilities
        // -----------------------------------------------------------------------

        _showRpcError: function () {
            var $chartArea = this.$('#chart_congviec').parent();
            if ($chartArea.length) {
                $chartArea.html(
                    '<div class="text-center text-danger py-5">'
                    + '<i class="fa fa-exclamation-triangle fa-2x mb-2"/><br/>'
                    + '<small>Không thể tải dữ liệu. Vui lòng thử lại.</small>'
                    + '</div>'
                );
            }
            this._renderProjectList([]);
        },

        _updateTimestamp: function () {
            var now = new Date();
            var pad = function (n) { return String(n).padStart(2, '0'); };
            var ts  = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds())
                    + '  ' + pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear();
            this.$('#dashboard_updated_at').text(ts);
        },

        _setLoadingState: function (isLoading) {
            var ids = [
                '#val_tong_nhanvien', '#val_tong_duan',    '#val_tong_congviec',
                '#val_duan_done',     '#val_duan_inprogress',
                '#val_duan_draft',    '#val_duan_cancel',
            ];
            var spinnerHtml = '<i class="fa fa-spinner fa-spin" style="font-size:1rem;"/>';
            for (var i = 0; i < ids.length; i++) {
                if (isLoading) {
                    this.$(ids[i]).html(spinnerHtml);
                }
            }
        },

        // -----------------------------------------------------------------------
        // Event Handlers
        // -----------------------------------------------------------------------

        _onRefresh: function (e) {
            e.preventDefault();
            console.log('[Dashboard] ▶ Người dùng nhấn "Làm mới"');
            this._loadAndRender();
        },

        // -----------------------------------------------------------------------
        // Cleanup
        // -----------------------------------------------------------------------

        destroy: function () {
            console.log('[Dashboard] ▶ destroy() — giải phóng Chart instance');
            if (this._chartInstance) {
                this._chartInstance.destroy();
                this._chartInstance = null;
            }
            this._super.apply(this, arguments);
        },
    });

    // Đăng ký với Odoo client action registry
    core.action_registry.add('quanly_congviec.DashboardThongKe', DashboardThongKe);

    return DashboardThongKe;
});
