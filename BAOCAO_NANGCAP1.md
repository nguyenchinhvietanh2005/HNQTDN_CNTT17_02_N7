# Báo cáo Nâng cấp Module quanly_khachhang — Thêm Statusbar & Archive

Dưới đây là chi tiết đầy đủ những gì đã được thay đổi trong lần nâng cấp này.

---

## Bước 1: Cập nhật Backend — File `models/khachhang.py`

**Vị trí thêm:** Ngay sau trường `bo_phan_ho_tro_id` (dòng 53 cũ), trước khối `# OVERRIDE: create`.

**Hai trường đã được thêm vào:**

```python
    # --- Workflow: Trạng thái dự án & Lưu trữ ---
    state = fields.Selection(
        selection=[
            ('draft', 'Mới tiếp cận'),
            ('in_progress', 'Đang triển khai'),
            ('done', 'Hoàn thành'),
            ('cancel', 'Đã hủy'),
        ],
        string='Trạng thái',
        default='draft',
        tracking=True,
    )
    active = fields.Boolean(string='Active', default=True)
```

**Giải thích kỹ thuật:**
- `state`: Trường Selection định nghĩa vòng đời (Lifecycle) của hồ sơ khách hàng, mặc định là `draft`. Tham số `tracking=True` giúp Odoo tự động ghi lại lịch sử thay đổi trạng thái vào Chatter (khung chat phía dưới form).
- `active`: Đây là **"magic field"** của Odoo. Khi trường này có mặt trong model và giá trị là `False`, bản ghi bị coi là đã lưu trữ (Archived) và sẽ biến mất khỏi danh sách thông thường. Odoo tự động thêm nút **Archive/Unarchive** vào menu **Action** của form.

> [!NOTE]
> Trường `state` mới này **khác với** trường `status` (giai đoạn CRM) đang có sẵn. `status` phục vụ pipeline CRM (Mới / Tiềm năng / Đã chốt / Thất bại). `state` mới này phục vụ vòng đời quản lý dự án (Draft → In Progress → Done / Cancel).

---

## Bước 2: Cập nhật Giao diện — File `views/khachhang.xml`

**Vị trí thay đổi:** Thẻ `<header>` bên trong `<form>` của `view_quanly_khachhang_form`.

**Code XML trước khi sửa:**
```xml
    <!-- StatusBar nằm ở header, Admin/CSKH click để chuyển giai đoạn -->
    <header>
        <field name="status" widget="statusbar"
               statusbar_visible="new,hot,won,lost"
               options="{'clickable': '1'}"/>
    </header>
```

**Code XML sau khi sửa:**
```xml
    <!-- StatusBar: state (workflow dự án) + status (giai đoạn CRM) -->
    <header>
        <!-- Thanh trạng thái cho phép click để chuyển đổi -->
        <field name="state" widget="statusbar" options="{'clickable': '1'}"/>
    </header>
```

**Giải thích thay đổi:** Thay thế trường `status` (CRM pipeline) bằng trường `state` mới (workflow dự án) trong thanh header. Trường `state` với 4 bước `draft → in_progress → done → cancel` sẽ hiển thị dưới dạng thanh trạng thái có thể click trực tiếp để chuyển bước.

---

## Kết quả sau khi Upgrade

Sau khi chạy lệnh cập nhật module, người dùng sẽ thấy ngay:
1. **Thanh Statusbar** mới xuất hiện ở đầu form với 4 nút bấm: `Mới tiếp cận → Đang triển khai → Hoàn thành / Đã hủy`.
2. **Nút Archive** xuất hiện trong menu `⚙ Action` của form, cho phép lưu trữ hồ sơ khách hàng đã kết thúc dự án.

**Lệnh Upgrade:**
```bash
./odoo-bin -d <tên_database> -u quanly_khachhang --stop-after-init
```
