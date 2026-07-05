# Báo cáo Nâng cấp — Màu sắc cảnh báo & Bắc cầu Trạng thái Dự án

Thực hiện đầy đủ 3 bước nâng cấp: thêm trường `related`, tô màu tree view công việc và tô màu tree view khách hàng.

---

## Bước 1: Backend — `addons/quanly_congviec/models/congviec.py`

**Thêm trường `trangthai_duan` vào class `QuanLyCongViec`:**

```python
    trangthai_duan = fields.Selection(
        related='khachhang_id.state',
        string='Trạng thái Dự án',
        store=True,
    )
```

**Giải thích kỹ thuật:**
- `related='khachhang_id.state'`: Odoo tự động kéo giá trị của trường `state` từ bản ghi `khachhang_id` liên kết sang. Không cần viết hàm compute thủ công.
- `store=True`: Lưu giá trị vào database (thay vì tính lại mỗi lần đọc). Điều này BẮT BUỘC phải có để dùng được trong thuộc tính `decoration-*` của Tree View, vì Odoo cần đọc giá trị này trong SQL query.

---

## Bước 2: Frontend — `addons/quanly_congviec/views/congviec.xml` (Tree View)

**Sửa thẻ `<tree>` — thêm decoration theo `trangthai_duan`:**

```xml
<tree string="Danh sách Công việc"
      decoration-success="trangthai_duan == 'done'"
      decoration-danger="trangthai_duan == 'cancel'"
      decoration-info="trangthai_duan == 'draft'">
```

| Màu | Điều kiện | Ý nghĩa |
|-----|-----------|---------|
| 🟢 Xanh lá (success) | `trangthai_duan == 'done'` | Dự án đã hoàn thành |
| 🔴 Đỏ (danger) | `trangthai_duan == 'cancel'` | Dự án đã hủy |
| 🔵 Xanh dương (info) | `trangthai_duan == 'draft'` | Dự án mới tiếp cận |

**Thêm cột Badge `trangthai_duan` cạnh cột Khách hàng:**

```xml
<field name="khachhang_id"/>
<field name="trangthai_duan" widget="badge"
       decoration-success="trangthai_duan == 'done'"
       decoration-danger="trangthai_duan == 'cancel'"/>
```

> [!NOTE]
> Widget `badge` hiển thị giá trị dưới dạng huy hiệu nhỏ có màu nền, trực quan hơn so với text thường.

---

## Bước 3: Frontend — `addons/quanly_khachhang/views/khachhang.xml` (Tree View)

**Sửa thẻ `<tree>` — thêm decoration theo `state`:**

```xml
<tree string="Danh sách Khách hàng"
      decoration-success="state == 'done'"
      decoration-danger="state == 'cancel'"
      decoration-info="state == 'draft'">
```

**Thêm cột Badge `state` (workflow) vào danh sách, giữ nguyên cột `status` (CRM pipeline):**

```xml
<field name="state" widget="badge"
       decoration-success="state == 'done'"
       decoration-danger="state == 'cancel'"
       decoration-info="state == 'draft'"/>
<field name="status"
       decoration-info="status == 'new'"
       decoration-warning="status == 'hot'"
       decoration-success="status == 'won'"
       decoration-danger="status == 'lost'"/>
```

---

## Kết quả tổng thể

Sau khi Upgrade, giao diện danh sách của cả 2 module sẽ hiển thị:
- **Màu toàn dòng** phản ánh trạng thái dự án: xanh = hoàn thành, đỏ = hủy, xanh nhạt = mới.
- **Badge nhỏ có màu** tại cột trạng thái để người dùng nhận biết ngay lập tức không cần đọc chữ.

**Lệnh Upgrade:**
```bash
./odoo-bin -d <tên_database> -u quanly_khachhang,quanly_congviec --stop-after-init
```
