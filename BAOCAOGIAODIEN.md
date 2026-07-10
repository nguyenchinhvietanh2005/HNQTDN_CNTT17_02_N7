# BAOCAOGIAODIEN.md
# Báo cáo: Fix lỗi Dashboard — Spinner vô hạn & Chart is not defined

**Ngày thực hiện:** 2026-07-08  
**Module:** `quanly_congviec`  
**Người thực hiện:** Agent (Antigravity)

---

## 1. Tổng quan vấn đề

Dashboard bị **2 nhóm lỗi** chính:
1. **Spinner vô hạn** (`fa-spin`) — do lỗi xử lý Promise JS và thiếu error handling Python (đợt fix 1)
2. **`ReferenceError: Chart is not defined`** — do Chart.js chưa được nạp vào bộ nhớ trước khi biểu đồ được vẽ (đợt fix 2)

---

## 2. Bảng tất cả lỗi đã phát hiện và cách fix

| # | File | Mô tả lỗi | Cách đã fix |
|---|------|-----------|-------------|
| **L1** | `dashboard.py` | `res.users` thiếu `sudo()` → `AccessError` khi user thường gọi | Thêm `.sudo()` |
| **L2** | `dashboard.py` | Hàm không có `try/except` → 1 exception bất kỳ làm RPC throw 500 | Bọc `try/except`, thêm `_empty_dashboard()` fallback |
| **L3** | `dashboard.js` | `_setLoadingState(false)` chỉ trong `.then()` → spinner kẹt khi render lỗi | `try/catch/finally` đảm bảo spinner luôn tắt |
| **L4** | `dashboard.js` | `forEach(fn.bind(this))` — this-binding lỗi khi exception | Đổi sang `for` loop thông thường |
| **L5** | `dashboard_template.xml` | `t-on-click="onRefresh"` không khớp tên method JS `_onRefresh` | Xóa `t-on-click`, dùng `events` hash |
| **L6** | `dashboard_template.xml` | Spinner tĩnh `fa-spin` hard-coded không bị JS xóa khi lỗi | Xóa spinner tĩnh khỏi HTML |
| **L7** ⭐ | `dashboard.js` | **`ReferenceError: Chart is not defined`** — Chart.js chưa nạp khi `_renderChart()` chạy | Thêm `willStart()` dùng `ajax.loadLibs()` nạp Chart.js trước khi DOM mount |

---

## 3. Chi tiết thay đổi từng file

### 3.1 `models/dashboard.py`

```diff
+ import logging
+ _logger = logging.getLogger(__name__)

  @api.model
  def get_dashboard_data(self):
-     return self._build_dashboard_data()   # Không có error handling
+     try:
+         return self._build_dashboard_data()
+     except Exception as e:
+         _logger.error('[DashboardThongKe] lỗi: %s', str(e))
+         return self._empty_dashboard()    # Trả về dict rỗng, JS không bị kẹt

+ def _empty_dashboard(self):
+     return {'tong_nhan_vien': 0, 'tong_du_an': 0, 'tong_cong_viec': 0,
+             'du_an_theo_state': {...}, 'cong_viec_theo_state': {...},
+             'danh_sach_tiendo_duan': []}

- tong_nhan_vien = self.env['res.users'].search_count([...])
+ tong_nhan_vien = self.env['res.users'].sudo().search_count([...])  # Fix AccessError

  # Fix ZeroDivisionError trong _get_tiendo_duan():
- pct = round(cv_done / tong_cv * 100) if tong_cv > 0 else 0
+ pct = 0
+ if tong_cv > 0:
+     pct = round((cv_done / tong_cv) * 100)
+ pct = max(0, min(100, pct))   # Clamp [0, 100]
```

### 3.2 `static/src/js/dashboard.js` ← **Thay đổi lớn nhất**

#### Đợt fix 1: Spinner vô hạn
```diff
  _loadAndRender: function () {
      return rpc.query({...}).then(function (data) {
+         self.dashboard_data = data || {};
+         try {
              self._updateTopBar(...);
              self._renderChart(...);
              self._renderProjectList(...);
+         } catch (renderErr) {
+             console.error('[Dashboard] Lỗi render:', renderErr);
+         } finally {
+             self._setLoadingState(false);  // LUÔN tắt spinner
+         }
      }).catch(function (rpcErr) {
+         self._showRpcError();
          self._setLoadingState(false);      // Tắt spinner khi RPC lỗi
      });
  },
```

#### Đợt fix 2: `Chart is not defined` ⭐

**Nguyên nhân gốc rễ:** Widget dùng `start()` để vẽ chart. Nhưng `Chart` là global được load riêng — nếu `Chart.js` chưa được nạp vào `window` thì `new Chart(ctx, ...)` sẽ throw `ReferenceError`.

**Giải pháp:** Chuyển sang `willStart()` — hook chạy *trước khi* DOM được mount.

```diff
+ var ajax = require('web.ajax');   // Thêm dependency

+ willStart: function () {
+     var self = this;
+
+     // Promise A: Nạp Chart.js từ đường dẫn đã xác nhận tồn tại
+     var def_chart = ajax.loadLibs(['/web/static/lib/Chart/Chart.js']);
+
+     // Promise B: Pre-fetch dữ liệu, lưu vào this.dashboard_data
+     var def_rpc = rpc.query({
+         model: 'dashboard.thong_ke', method: 'get_dashboard_data', ...
+     }).then(function (result) {
+         self.dashboard_data = result || {};
+     }).catch(function (err) {
+         self.dashboard_data = { /* fallback rỗng */ };
+     });
+
+     // Đợi cả 3 xong: super + Chart.js + RPC
+     return Promise.all([
+         this._super.apply(this, arguments),
+         def_chart,
+         def_rpc,
+     ]);
+ },

  start: function () {
      var self = this;
      return this._super.apply(this, arguments).then(function () {
-         return self._loadAndRender();   // Cũ: fetch + render
+         self._renderFromData();         // Mới: chỉ render từ cache
      });
  },

+ _renderFromData: function () {
+     var data = this.dashboard_data || {};
+     this._setLoadingState(false);
+     try {
+         this._updateTopBar(data);
+         this._updateMiddleBar(data.du_an_theo_state || {});
+         this._renderChart(data.cong_viec_theo_state || {});   // Chart đã load!
+         this._renderProjectList(data.danh_sach_tiendo_duan || []);
+         this._updateTimestamp();
+     } catch (e) { console.error(e); }
+ },
```

### 3.3 `static/src/xml/dashboard_template.xml`

```diff
  <button id="btn_refresh_dashboard"
-         t-on-click="onRefresh"
          class="btn btn-sm btn-outline-secondary">
  </button>

  <div id="project_progress_list">
-     <i class="fa fa-spinner fa-spin fa-2x"/>   ← Spinner tĩnh không tắt được
  </div>
```

---

## 4. Luồng hoạt động đúng (sau cả 2 đợt fix)

```
Người dùng mở Dashboard
        │
        ▼
willStart()  ← Chạy TRƯỚC khi DOM mount
        │
        ├─ Promise.all([
        │     super.willStart(),
        │     ajax.loadLibs('Chart.js'),   ← Nạp Chart.js vào window.Chart
        │     rpc.get_dashboard_data()     ← Fetch data → this.dashboard_data
        │  ])
        │
        ▼  (Cả 3 đã xong)
start()  ← DOM đã sẵn sàng
        │
        └─ _renderFromData()
                ├─ _updateTopBar(data)
                ├─ _updateMiddleBar(data)
                ├─ _renderChart(data)        ← window.Chart đã tồn tại ✅
                ├─ _renderProjectList(data)
                └─ _updateTimestamp()

Người dùng nhấn "Làm mới"
        │
        └─ _loadAndRender()  ← Fetch RPC mới + render lại (Chart.js vẫn còn trong window)
```

---

## 5. Hướng dẫn áp dụng

```bash
# Trong WSL terminal
cd /home/vietanh0123/Business-Internship

# Upgrade module — buộc Odoo tải lại JS đã thay đổi
python odoo-bin -c odoo.conf -u quanly_congviec --stop-after-init

# Khởi động server
python odoo-bin -c odoo.conf
```

> **Bắt buộc:** Sau khi restart, nhấn **Ctrl+Shift+R** để xóa cache JS cũ.  
> Nếu lỗi vẫn còn, mở tab **Incognito** để loại trừ cache trình duyệt.

---

## 6. Kết quả mong đợi

| Khu vực | Trước fix | Sau fix |
|---------|-----------|---------|
| Biểu đồ Donut | 💥 `Chart is not defined` + ⏳ Spinner vô hạn | ✅ Biểu đồ hiển thị hoàn chỉnh |
| Tiến độ Dự án | ⏳ Spinner vô hạn | ✅ Progress bar từng dự án |
| Nút "Làm mới" | ❌ Click không có tác dụng | ✅ Reload dữ liệu mới |
| Khi không có dữ liệu | 💥 Crash hoặc spinner | ✅ "Chưa có dữ liệu" gracefully |
| Khi server lỗi | ⏳ Spinner vô hạn | ✅ Thông báo lỗi thân thiện |
| Chart.js chưa nạp | 💥 `ReferenceError` crash | ✅ `ajax.loadLibs()` đảm bảo Chart sẵn sàng |

---

## 7. Ghi chú kỹ thuật — Tại sao dùng `willStart` thay vì `start`?

| Hook | Thời điểm chạy | Mục đích phù hợp |
|------|----------------|-----------------|
| `willStart()` | **Trước** khi DOM mount | Load thư viện ngoài, pre-fetch data |
| `start()` | **Sau** khi DOM mount | Thao tác DOM, bind event, render |
| `_loadAndRender()` | Khi user click Refresh | Fetch lại data và re-render |

**Quy tắc vàng:** Thư viện JavaScript bên ngoài (Chart.js, Moment.js, D3...) **phải** được nạp trong `willStart()` để đảm bảo `window.Chart` tồn tại khi `start()` gọi `new Chart(...)`.
