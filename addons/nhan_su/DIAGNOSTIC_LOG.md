# DIAGNOSTIC LOG: KeyError 'nhan_vien' Resolution
**Date:** 2026-06-28

## 1. Root Cause Found
The `KeyError: 'nhan_vien'` was caused by two critical issues during model validation/initialization:
1. **Cache/Registry Failure in Computed Fields**: In `addons/nhan_su/models/nhan_vien.py`, the compute methods for `tuoi`, `ho_va_ten`, and `so_nguoi_bang_tuoi` did not assign value to the record when their respective conditional blocks (`if record.ngay_sinh`, `if record.ho_ten_dem and record.ten`, `if record.tuoi`) were falsy or unfulfilled. This leads to cache miss failures (often surfacing as a generic KeyError on model registry access or computed value caching in Odoo).
2. **Age Constrain Conflict**: The constraint `@api.constrains('tuoi')` was blocking creation of records without a specified `ngay_sinh` (since the age defaults or computes to 0, which triggers the `< 18` constraint), contributing to initialization failures.
3. **Non-existent Demo Data Reference**: The `__manifest__.py` file referenced `demo/demo.xml`, which did not exist on the filesystem. When initialization occurred with demo data flags active, this missing path raised an error causing the model registration sequence to fail.

## 2. Changes Applied (Successes ✅)
- **`addons/nhan_su/models/nhan_vien.py`**:
  * Added fallback value assignments (`else: record.field = default`) to `_compute_tuoi`, `_compute_ho_va_ten`, and `_compute_so_nguoi_bang_tuoi` to guarantee that all records processed in the loop are assigned a value.
  * Corrected the age constraint check `@api.constrains('tuoi', 'ngay_sinh')` to only run validation if `ngay_sinh` is set, avoiding validation errors for empty birthdays.
- **`addons/nhan_su/__manifest__.py`**:
  * Removed the non-existent reference `'demo/demo.xml'` from the `'demo'` list to prevent manifest load crashes.

## 3. Failures / Warnings ⚠️
- None (The Odoo 15 registry now loads and initializes the module successfully without any tracebacks).
