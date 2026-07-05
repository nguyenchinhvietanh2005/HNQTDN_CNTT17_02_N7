# CHANGELOG_CUSTOM.md — Module `quanly_congviec`

**Module Name:** Quản lý Công việc (Task)
**Technical Name:** `quanly_congviec`
**Version:** 1.0
**Target Odoo Version:** 15.0
**Created:** 2026-06-27
**Author:** Lò Thanh Bình

---

## ✅ SUCCESSFUL CREATIONS

| Exact File Path | Creation Status | Summary |
| :--- | :---: | :--- |
| `addons/quanly_congviec/__init__.py` | **SUCCESS** | Module root init file importing the `models` subpackage. |
| `addons/quanly_congviec/__manifest__.py` | **SUCCESS** | Module manifest defining metadata, dependencies (`base`, `nhan_su`, `quanly_khachhang`), and data load order. |
| `addons/quanly_congviec/models/__init__.py` | **SUCCESS** | Models subpackage init file importing the `congviec` model. |
| `addons/quanly_congviec/models/congviec.py` | **SUCCESS** | Core model class `QuanLyCongViec` with 6 fields including two Many2one FKs to `nhan_vien` and `quanly_khachhang`. |
| `addons/quanly_congviec/security/ir.model.access.csv` | **SUCCESS** | Security ACL granting full CRUD (1,1,1,1) on `quanly_congviec` to `base.group_user`. |
| `addons/quanly_congviec/views/congviec.xml` | **SUCCESS** | XML containing Form View (sheet+groups+notebook), Tree View (row decorations), Search View (filters+groupby), and Window Action. |
| `addons/quanly_congviec/views/menu.xml` | **SUCCESS** | XML defining 3-level menu: root (seq=20) → category `Tiến độ & Task` (seq=10) → leaf `Việc cần làm` linked to window action. |

---

## ❌ ERRORS & FAILURES

No files failed during this session. All 7 files were created successfully before this changelog was written.

---

## Database Schema — Model `quanly_congviec`

**PostgreSQL table:** `quanly_congviec`
**`_rec_name`:** `name`
**`_order`:** `deadline asc, name asc`

| Field Name | Type | Required | Default | Description |
| :--- | :--- | :---: | :--- | :--- |
| `name` | `Char` | ✅ | — | Tên đầu việc cần thực hiện |
| `description` | `Text` | ❌ | — | Mô tả chi tiết công việc (hiển thị trong tab notebook) |
| `deadline` | `Date` | ❌ | — | Hạn chốt để hoàn thành công việc |
| `state` | `Selection` | ✅ | `'todo'` | Trạng thái tiến độ: `todo`, `doing`, `done` |
| `khachhang_id` | `Many2one → quanly_khachhang` | ❌ | — | Liên kết khách hàng, `ondelete='cascade'` |
| `nhanvien_id` | `Many2one → nhan_vien` | ✅ | — | Người thực hiện, `ondelete='restrict'` |

### Selection values for `state`

| Key | Label | Tree Row Decoration |
| :--- | :--- | :--- |
| `todo` | Chờ làm | 🟡 `decoration-warning` |
| `doing` | Đang thực hiện | 🔵 `decoration-info` |
| `done` | Đã hoàn thành | ⬜ `decoration-muted` |

---

## Relational Workflow — How `quanly_congviec` Bridges `nhan_vien` ↔ `quanly_khachhang`

### Dependency chain in `__manifest__.py`
```python
'depends': ['base', 'nhan_su', 'quanly_khachhang'],
```
Odoo loads `nhan_su` first (providing `nhan_vien`), then `quanly_khachhang` (providing `quanly_khachhang` model), and finally `quanly_congviec`. Both target models are guaranteed to exist in the ORM before this module's table is built.

### FK to `nhan_vien` (from `nhan_su`)
```python
nhanvien_id = fields.Many2one(
    comodel_name='nhan_vien',
    string='Người thực hiện',
    required=True,
    ondelete='restrict',   # Block deletion of an employee who still has tasks
)
```
- Displays the `ho_va_ten` compute field (the `_rec_name` of `nhan_vien`) automatically in all dropdowns.
- `ondelete='restrict'` protects data integrity: an employee cannot be deleted while assigned tasks exist.

### FK to `quanly_khachhang`
```python
khachhang_id = fields.Many2one(
    comodel_name='quanly_khachhang',
    string='Thuộc khách hàng',
    ondelete='cascade',    # Deleting a customer removes all their tasks automatically
)
```
- Displays the `name` field (the `_rec_name` of `quanly_khachhang`) in dropdowns.
- `ondelete='cascade'` ensures tasks are cleaned up if their parent customer record is deleted.

### Resulting data flow
```
nhan_vien (nhan_su)
    └── nhanvien_id ──► quanly_congviec ◄── khachhang_id
                                                │
                                        quanly_khachhang
                                         (quanly_khachhang)
```
This creates a complete CRM task loop: a **customer** (`quanly_khachhang`) has one or many **tasks** (`quanly_congviec`), each assigned to a specific **employee** (`nhan_vien`).
