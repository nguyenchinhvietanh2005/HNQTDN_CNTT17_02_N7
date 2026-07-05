# CHANGELOG: Relational Fields Injection
**Date:** 2026-06-28

## 1. Discovery Results
- Employee Model Name found: `nhan_vien`
- Department Model Name found: `don_vi`
- Job Position Model Name found: `chuc_vu`

## 2. Successes ✅
- `addons/nhan_su/models/nhan_vien.py`: Appended `don_vi_id`, `chuc_vu_id`, `doi_nhom_id`, and `tai_khoan_id` `Many2one` fields to the `NhanVien` class.
- `addons/nhan_su/views/nhan_vien.xml`: Inserted `<field name="don_vi_id"/>`, `<field name="chuc_vu_id"/>`, `<field name="doi_nhom_id"/>`, and `<field name="tai_khoan_id"/>` tags into the `<tree>` view and the `<form>` view.
- Manifest dependencies updated: Yes (`sales_team` was added to `addons/nhan_su/__manifest__.py`).

## 3. Failures / Warnings ⚠️
- None
