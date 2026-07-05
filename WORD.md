# BÁO CÁO KỸ THUẬT BÀI TẬP LỚN
## Tích hợp Quản lý Khách hàng (CRM) + Quản lý Công việc (Project/Task) + Quản lý Nhân sự (HRM)
### Môi trường: Odoo 15 — Phát triển Module tùy chỉnh

---

> **Phạm vi quét:** Toàn bộ mã nguồn 3 module tùy chỉnh: `nhan_su`, `quanly_khachhang`, `quanly_congviec`.
> **Thời điểm phân tích:** 06/07/2026

---

## 1. CẤU TRÚC MODELS VÀ DATABASE

### 1.1 Danh sách Models đã định nghĩa

Hệ thống sử dụng kiến trúc **100% Custom Model** (không kế thừa các model tiêu chuẩn của Odoo như `hr.employee`, `res.partner`, hay `crm.lead`). Đây là lựa chọn thiết kế có chủ đích để tối giản và kiểm soát toàn bộ cấu trúc dữ liệu từ đầu.

| Model Name | Class Python | File | Mô tả |
|---|---|---|---|
| `nhan_vien` | `NhanVien` | `nhan_su/models/nhan_vien.py` | Bảng nhân viên trung tâm (tương đương `hr.employee`) |
| `don_vi` | _(chưa xem)_ | `nhan_su/models/` | Đơn vị / phòng ban (tương đương `hr.department`) |
| `chuc_vu` | _(chưa xem)_ | `nhan_su/models/` | Chức vụ (tương đương `hr.job`) |
| `lich_su_cong_tac` | _(chưa xem)_ | `nhan_su/models/` | Lịch sử công tác của nhân viên |
| `danh_sach_chung_chi_bang_cap` | _(chưa xem)_ | `nhan_su/models/` | Bằng cấp/chứng chỉ của nhân viên |
| `nhan_su.nhom` | _(chưa xem)_ | `nhan_su/models/` | Đội nhóm làm việc |
| `quanly_khachhang` | `QuanLyKhachHang` | `quanly_khachhang/models/khachhang.py` | Hồ sơ khách hàng / Cơ hội CRM |
| `quanly_congviec` | `QuanLyCongViec` | `quanly_congviec/models/congviec.py` | Task/Công việc chăm sóc khách hàng |

**Class kế thừa (Inheritance):**

| Class | `_inherit` | File | Mục đích |
|---|---|---|---|
| `QuanLyKhachHangInherit` | `quanly_khachhang` | `quanly_congviec/models/congviec.py` (dòng 150-158) | Bơm ngược trường `congviec_ids` (One2many) vào model Khách hàng sau khi Công việc đã load, tránh circular dependency |

---

### 1.2 Custom Fields đã bổ sung

#### Model `nhan_vien` (`nhan_su/models/nhan_vien.py`)

| Tên trường | Kiểu | Đặc điểm | Mô tả |
|---|---|---|---|
| `ma_dinh_danh` | `Char` | `unique`, required | Mã định danh duy nhất của nhân viên |
| `ho_ten_dem`, `ten` | `Char` | required | Họ và tên tách biệt |
| `ho_va_ten` | `Char` | `compute`, `store=True` | Họ và tên đầy đủ (tự tính) |
| `tuoi` | `Integer` | `compute`, `store=True` | Tuổi (tự tính từ ngày sinh) |
| `tai_khoan_id` | `Many2one('res.users')` | — | **Liên kết nhân viên ↔ tài khoản Odoo** |
| `nhom_id` | `Many2one('nhan_su.nhom')` | — | Đội nhóm |
| `so_cong_viec_da_xong` | `Integer` | `compute` | **KPI: số task đã hoàn thành** |
| `so_cong_viec_chua_xong` | `Integer` | `compute` | **KPI: số task đang chờ/làm** |
| `ty_le_hoan_thanh` | `Float` | `compute` | **KPI: tỷ lệ hoàn thành (%)** |
| `tong_diem_kpi` | `Float` | `compute` | **KPI: tổng điểm** |

#### Model `quanly_khachhang` (`quanly_khachhang/models/khachhang.py`)

| Tên trường | Kiểu | Đặc điểm | Mô tả |
|---|---|---|---|
| `ma_khach_hang` | `Char` | `readonly`, auto-sequence | Mã KH sinh tự động (KH00001...) |
| `status` | `Selection` | 4 giá trị | Pipeline CRM: new → hot → won → lost |
| `state` | `Selection` | `tracking=True`, 4 giá trị | Workflow dự án: draft → in_progress → done → cancel |
| `active` | `Boolean` | default=True | Kích hoạt tính năng Archive của Odoo |
| `ghi_nhan_tuong_tac` | `Char` | — | **Cổng nhập tương tác — trigger tạo Task tự động** |
| `bo_phan_ho_tro_id` | `Many2one('don_vi')` | — | Bộ phận hỗ trợ dự kiến |
| `congviec_ids` | `One2many('quanly_congviec')` | inject từ module khác | Nhật ký tương tác / Danh sách Task |

#### Model `quanly_congviec` (`quanly_congviec/models/congviec.py`)

| Tên trường | Kiểu | Đặc điểm | Mô tả |
|---|---|---|---|
| `ma_cong_viec` | `Char` | `readonly`, auto-sequence | Mã công việc sinh tự động (CV0001...) |
| `state` | `Selection` | 5 giá trị | todo → doing → pending → done → cancel |
| `deadline` | `Date` | — | Hạn chốt |
| `ngay_hoan_thanh_thuc_te` | `Datetime` | `readonly` | **Ghi tự động khi state → done** |
| `diem_kpi` | `Float` | `compute`, `store=True` | Điểm KPI theo deadline |
| `trangthai_duan` | `Selection` | `related`, `store=True` | **Bắc cầu state từ khachhang_id sang** |
| `is_admin_user` | `Boolean` | `compute` | Kiểm tra role Admin real-time |

---

## 2. LOGIC LIÊN KẾT 3 MODULE

### 2.1 Sơ đồ liên kết tổng thể

```
┌──────────────────────────────────────────────────────────────┐
│               PHÂN HỆ NHÂN SỰ (nhan_su)                     │
│  nhan_vien ──── tai_khoan_id ────► res.users (Odoo built-in) │
│      │                                                        │
│      ├── don_vi_id ──► don_vi (Phòng ban)                    │
│      ├── chuc_vu_id──► chuc_vu (Chức vụ)                    │
│      └── nhom_id ───► nhan_su.nhom (Đội nhóm)               │
└─────────────────────────────┬────────────────────────────────┘
                              │ (1) nhanvien_id (Many2one)
                              ▼
┌──────────────────────────────────────────────────────────────┐
│             PHÂN HỆ KHÁCH HÀNG (quanly_khachhang)            │
│  quanly_khachhang                                            │
│      ├── nhanvien_id ──────────────────────────┐            │
│      ├── bo_phan_ho_tro_id ──► don_vi           │  (2)       │
│      └── congviec_ids (inject từ module kia)    │            │
└────────────────────┬────────────────────────────┘            │
                     │ (3) khachhang_id (Many2one)              │
                     ▼                                          │
┌──────────────────────────────────────────────────────────────┐
│             PHÂN HỆ CÔNG VIỆC (quanly_congviec)              │
│  quanly_congviec                                             │
│      ├── khachhang_id ──► quanly_khachhang                  │
│      ├── nhanvien_id ──────────────────────────────────────► │
│      ├── bo_phan_ho_tro_id ──► don_vi                       │
│      └── trangthai_duan (related: khachhang_id.state)       │
└──────────────────────────────────────────────────────────────┘
```

### 2.2 Bảng Relational Fields chi tiết

| Trường | Nằm trong Model | Trỏ tới | Kiểu | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|
| `nhanvien_id` | `quanly_khachhang` | `nhan_vien` | `Many2one` | Nhân viên phụ trách khách hàng |
| `congviec_ids` | `quanly_khachhang` (inject) | `quanly_congviec` | `One2many` | Toàn bộ task của khách hàng đó |
| `bo_phan_ho_tro_id` | `quanly_khachhang` | `don_vi` | `Many2one` | Bộ phận hỗ trợ dự kiến |
| `khachhang_id` | `quanly_congviec` | `quanly_khachhang` | `Many2one` | Task thuộc khách hàng nào |
| `nhanvien_id` | `quanly_congviec` | `nhan_vien` | `Many2one` | Nhân viên thực hiện task |
| `bo_phan_ho_tro_id` | `quanly_congviec` | `don_vi` | `Many2one` | Bộ phận phụ trách task |
| `trangthai_duan` | `quanly_congviec` | (related) `khachhang_id.state` | `Selection` | Bắc cầu trạng thái dự án sang task |
| `tai_khoan_id` | `nhan_vien` | `res.users` | `Many2one` | Liên kết nhân viên ↔ user login |

### 2.3 Dữ liệu Nhân sự làm gốc cho Phân quyền & Gán việc

**Cơ chế nhận dạng người dùng thực hiện:**
```python
# File: quanly_congviec/models/congviec.py — dòng 96-99
# Nhận dạng role bằng security group, không dùng id trực tiếp
if not (self.env.user.has_group('nhan_su.group_btl_admin') 
        or self.env.user.has_group('nhan_su.group_btl_cskh')):
    # So sánh: user đăng nhập == tài khoản của nhân viên được gán
    if rec.nhanvien_id.tai_khoan_id != self.env.user:
        raise ValidationError("LỖI BẢO MẬT: ...")
```

**Chuỗi nhận dạng:** `self.env.user` (res.users) ←→ `nhan_vien.tai_khoan_id` (Many2one → res.users). Đây là "cây cầu" duy nhất nối người dùng Odoo với hồ sơ nhân viên.

**Tính KPI từ Công việc cho Nhân viên:**
```python
# File: nhan_su/models/nhan_vien.py — dòng 127-152
# Nhân sự truy vấn ngược sang module Công việc để tính KPI
tasks_done = self.env['quanly_congviec'].search([
    ('nhanvien_id', '=', rec.id),   # lọc theo nhân viên
    ('state', '=', 'done')
])
rec.so_cong_viec_da_xong = len(tasks_done)
rec.tong_diem_kpi = sum(tasks_done.mapped('diem_kpi'))
```

---

## 3. LUỒNG TỰ ĐỘNG HÓA / EVENT-DRIVEN

### 3.1 Bảng tổng hợp các hàm tự động hóa

| Hàm | Decorator | File | Trigger khi nào | Làm gì |
|---|---|---|---|---|
| `create()` | `@api.model_create_multi` | `khachhang.py` dòng 74-88 | Tạo mới Khách hàng | Sinh mã KH từ sequence; gọi `_trigger_create_task_and_clear()` nếu có `ghi_nhan_tuong_tac` |
| `write()` | _(override)_ | `khachhang.py` dòng 93-98 | Cập nhật Khách hàng | Gọi `_trigger_create_task_and_clear()` nếu `ghi_nhan_tuong_tac` thay đổi |
| `_trigger_create_task_and_clear()` | _(helper)_ | `khachhang.py` dòng 103-126 | Được gọi từ `create()` / `write()` | **Sinh Task tự động + xóa trắng cổng nhập** |
| `create()` | `@api.model_create_multi` | `congviec.py` dòng 84-89 | Tạo mới Công việc | Sinh mã CV từ sequence |
| `write()` | _(override)_ | `congviec.py` dòng 91-109 | Cập nhật Công việc | Kiểm tra phân quyền; tự động ghi `ngay_hoan_thanh_thuc_te` khi `state → done` |
| `_compute_diem_kpi()` | `@api.depends('state', 'ngay_hoan_thanh_thuc_te', 'deadline')` | `congviec.py` dòng 111-137 | State/deadline/ngày hoàn thành thay đổi | Tính điểm KPI: 1.0 (đúng hạn) / 0.5 (trễ hạn) / 0.0 (chưa xong) |
| `_compute_is_admin_user()` | _(compute)_ | `congviec.py` dòng 80-82 | Mỗi lần render form | Kiểm tra user thuộc nhóm Admin không |
| `_compute_ho_va_ten()` | `@api.depends('ho_ten_dem', 'ten')` | `nhan_vien.py` dòng 54-60 | Tên thay đổi | Ghép họ và tên đầy đủ |
| `_compute_tuoi()` | `@api.depends('ngay_sinh')` | `nhan_vien.py` dòng 72-79 | Ngày sinh thay đổi | Tính tuổi |
| `_default_ma_dinh_danh()` | `@api.onchange('ten', 'ho_ten_dem')` | `nhan_vien.py` dòng 65-70 | User đang nhập tên | Gợi ý Mã định danh tự động |
| `_compute_kpi_cong_viec()` | `@api.depends()` | `nhan_vien.py` dòng 126-152 | Được trigger thủ công | Tổng hợp KPI từ toàn bộ task của nhân viên |
| `_check_tuoi()` | `@api.constrains('tuoi', 'ngay_sinh')` | `nhan_vien.py` dòng 81-85 | Trước khi save | Ràng buộc tuổi ≥ 18 |

### 3.2 ⭐ Luồng tự động hóa trọng tâm: Khách hàng → Task

Đây là tính năng cốt lõi nhất của hệ thống, minh chứng cho sự tích hợp thực sự giữa CRM và Project:

```
[CSKH nhập vào trường "Ghi nhận tương tác" trên form Khách hàng]
                        │
                        ▼
             write(vals) tại khachhang.py:93
                        │
                        ├── vals có 'ghi_nhan_tuong_tac'?
                        │   YES → gọi _trigger_create_task_and_clear()
                        │
                        ▼
         _trigger_create_task_and_clear() — khachhang.py:103
                        │
         Step A: Lưu giá trị tương tác vào biến cục bộ
                        │
         Step B: Xóa trắng cổng nhập trên form KH
                        │     (with_context(skip_task_creation=True)
                        │      để tránh trigger đệ quy vô hạn)
                        │
         Step C: Tạo bản ghi mới trong model quanly_congviec
                        │
                        ▼
         self.env['quanly_congviec'].sudo().create({
             'name': ten_tuong_tac,      ← Tên task = nội dung tương tác
             'description': mo_ta,       ← Mô tả = mo_ta_chi_tiet
             'khachhang_id': rec.id,     ← Gắn vào khách hàng nguồn
             'bo_phan_ho_tro_id': ...,   ← Kế thừa bộ phận từ KH
         })
         (nhanvien_id để trống → Admin sẽ phân công sau)
```

**Lưu ý kỹ thuật quan trọng:**
- Dùng `.sudo()` để đảm bảo quyền ghi Task kể cả khi user CSKH không có quyền trực tiếp.
- `skip_task_creation=True` trong context là cơ chế phòng chống đệ quy.
- Kiểm tra `if 'quanly_congviec' in self.env` để module Khách hàng không bị lỗi khi chạy độc lập.

### 3.3 Luồng tự động hóa phụ: Task → KPI nhân viên

```
[Task chuyển sang state = 'done']
                 │
                 ▼
  write() trong congviec.py:103-107
  → tự ghi ngay_hoan_thanh_thuc_te = now()
                 │
                 ▼
  @api.depends kích hoạt _compute_diem_kpi()
  → So sánh ngay_hoan_thanh_thuc_te với deadline
  → Ghi diem_kpi = 1.0 (đúng hạn) hoặc 0.5 (trễ)
                 │
                 ▼
  [Khi xem hồ sơ Nhân viên]
  _compute_kpi_cong_viec() truy vấn toàn bộ task
  → Hiển thị Dashboard KPI: số việc xong, tỷ lệ, tổng điểm
```

### 3.4 Scheduled Actions & Server Actions

**Kết quả quét toàn bộ file XML:** Không tìm thấy bất kỳ khai báo `ir.cron` (Scheduled Action) hay `ir.actions.server` nào trong 3 module tùy chỉnh. Toàn bộ tự động hóa được thực hiện theo cơ chế **Event-Driven** (ghi đè `create()`/`write()`) và **Compute Fields** (`@api.depends`).

---

## 4. TÍCH HỢP AI HOẶC EXTERNAL API

### 4.1 Kết quả quét toàn bộ mã nguồn

Tôi đã quét tất cả file `.py` trong 3 module tùy chỉnh (`nhan_su`, `quanly_khachhang`, `quanly_congviec`) để tìm các dấu hiệu gọi API bên ngoài:

| Từ khóa tìm kiếm | Kết quả |
|---|---|
| `import requests` | ❌ Không tìm thấy |
| `import openai` | ❌ Không tìm thấy |
| `import urllib` | ❌ Không tìm thấy |
| `google` | ❌ Không tìm thấy |
| `telegram`, `zalo` | ❌ Không tìm thấy |
| `http.client` | ❌ Không tìm thấy |

### 4.2 Kết luận

> **Hệ thống hiện tại KHÔNG tích hợp bất kỳ AI hay External API nào.**

Toàn bộ xử lý là nghiệp vụ nội bộ trong Odoo. Đây là điểm có thể đề xuất nâng cấp trong tương lai (xem phần Đề xuất phát triển bên dưới).

---

## 5. ĐÁNH GIÁ VÀ ĐỀ XUẤT PHÁT TRIỂN

### 5.1 Điểm mạnh của kiến trúc hiện tại

| Tiêu chí | Đánh giá |
|---|---|
| **Tách biệt nghiệp vụ** | ✅ 3 module độc lập, phụ thuộc một chiều rõ ràng: `nhan_su` ← `quanly_khachhang` ← `quanly_congviec` |
| **Tự động hóa** | ✅ Cơ chế Event-Driven không cần cron job, phản hồi ngay lập tức |
| **Phân quyền 3 lớp** | ✅ ACL + Record Rule + Python Logic đảm bảo an toàn |
| **KPI tự động** | ✅ Không cần tính thủ công, hệ thống tự tổng hợp |
| **Tránh Circular Dependency** | ✅ Pattern inject One2many từ module downstream |

### 5.2 Đề xuất tích hợp AI/API trong tương lai

| Tính năng | Kỹ thuật đề xuất |
|---|---|
| Tự động phân tích và phân loại khách hàng | Tích hợp OpenAI API để phân tích nội dung `ghi_nhan_tuong_tac` |
| Cảnh báo Task sắp hết hạn | Scheduled Action gọi Telegram/Zalo Bot API |
| Dự đoán xác suất chốt hợp đồng | Machine Learning model thông qua Python `scikit-learn` |

---

*Báo cáo được tạo tự động bằng cách phân tích mã nguồn thực tế. Tất cả tham chiếu file và số dòng đều có thể đối chiếu trực tiếp với mã nguồn.*
