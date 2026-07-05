# TRALOI.md — Trả lời chi tiết 4 câu hỏi chuyên sâu về mã nguồn

> Kết quả quét mã nguồn thực tế, đối chiếu từng file Python và XML.

---

## CÂU 1: Phân hệ Nhân sự — Cấu trúc vệ tinh

### 1.1 Các model "vệ tinh" xung quanh `nhan_vien`

#### Model `don_vi` — (`nhan_su/models/don_vi.py`)

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `ma_don_vi` | `Char` | ✅ | Mã đơn vị |
| `ten_don_vi` | `Char` | ✅ | Tên đơn vị |

**Kết luận:** Model này cực kỳ tối giản — **chỉ có 2 trường, không có trưởng đơn vị (không có trường `truong_phong_id`)**. Không có bất kỳ liên kết ngược One2many sang `nhan_vien` được khai báo trong chính model này. Liên kết chiều ngược (`don_vi` → danh sách nhân viên) thực tế phải truy vấn thông qua `nhan_vien.don_vi_id`.

#### Model `chuc_vu` — (`nhan_su/models/chuc_vu.py`)

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `ma_chuc_vu` | `Char` | ✅ | Mã chức vụ |
| `ten_chuc_vu` | `Char` | ✅ | Tên chức vụ |

**Kết luận:** Tương tự `don_vi` — đây là **danh mục thuần túy**, không có quan hệ đặc biệt nào. Chức vụ chỉ là nhãn phân loại.

#### Model `nhan_su.nhom` — (`nhan_su/models/nhom.py`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `ma_nhom` | `Char` | Mã nhóm |
| `name` | `Char` | Tên nhóm (required) |
| `nhanvien_ids` | `One2many('nhan_vien', inverse='nhom_id')` | **Danh sách thành viên (có khai báo chiều ngược)** |

**Kết luận:** Đây là model duy nhất trong nhóm vệ tinh có **khai báo One2many trực tiếp** — nghĩa là từ màn hình Nhóm, Admin có thể nhìn thấy toàn bộ thành viên của nhóm đó. Tuy nhiên cũng **không có trường trưởng nhóm** (không có `truong_nhom_id`).

#### Model `lich_su_cong_tac` — (`nhan_su/models/lich_su_cong_tac.py`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `chuc_vu_id` | `Many2one('chuc_vu')` | Chức vụ tại thời điểm đó |
| `don_vi_id` | `Many2one('don_vi')` | Đơn vị công tác |
| `loai_chuc_vu` | `Selection` | `Chính` / `Kiêm nhiệm` |
| `nhan_vien_id` | `Many2one('nhan_vien')` | Liên kết về nhân viên |

**Đây là model quan trọng nhất về mặt HR:** Nó ghi lại lịch sử thuyên chuyển của nhân viên — một nhân viên có thể từng giữ chức vụ Chính ở phòng A, kiêm nhiệm ở phòng B. **Hỗ trợ tình huống "Chức vụ Kiêm nhiệm"** mà model đơn giản không làm được.

### 1.2 Tóm tắt sơ đồ vệ tinh

```
don_vi ◄──── nhan_vien.don_vi_id (Many2one)
              nhan_vien.chuc_vu_id ────► chuc_vu
              nhan_vien.nhom_id ─────► nhan_su.nhom ◄──── nhanvien_ids (One2many)
              nhan_vien.lich_su_cong_tac_ids ────► lich_su_cong_tac
                                                       ├── chuc_vu_id
                                                       └── don_vi_id
```

> ⚠️ **Không có trường "Trưởng phòng"** trong bất kỳ model nào. Khái niệm phân cấp quản lý được thể hiện **gián tiếp qua nhóm bảo mật** (`group_btl_cskh` = Trưởng phòng), không phải qua quan hệ dữ liệu.

---

### 1.3 KPI có lưu theo tháng không?

**Trả lời trực tiếp: KHÔNG.**

Bằng chứng từ code (`nhan_vien.py` dòng 126-152):
```python
@api.depends()
def _compute_kpi_cong_viec(self):
    tasks_done = self.env['quanly_congviec'].search([
        ('nhanvien_id', '=', rec.id),
        ('state', '=', 'done')        ← Không có điều kiện lọc theo tháng/năm
    ])
    rec.so_cong_viec_da_xong = len(tasks_done)
    rec.tong_diem_kpi = sum(tasks_done.mapped('diem_kpi'))
```

- **Cơ chế:** Mỗi lần gọi hàm, hệ thống `search()` toàn bộ bảng `quanly_congviec` từ trước đến nay, không lọc theo tháng hay năm.
- **Hệ quả:** KPI là **số cộng dồn từ ngày đầu tiên sử dụng hệ thống đến hiện tại**. Không có bảng lưu trữ snapshot KPI theo kỳ.
- **Điểm cần lưu ý cho báo cáo:** Đây là thiết kế phù hợp cho demo, nhưng trong môi trường sản xuất cần bổ sung thêm bộ lọc theo `date_range` hoặc tạo bảng `kpi_snapshot` để theo dõi theo tháng.

---

## CÂU 2: Phân hệ Khách hàng — Trường thông tin & Hai trường trạng thái

### 2.1 Thông tin cơ bản lưu trữ trong `quanly_khachhang`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `ma_khach_hang` | `Char` | Auto-gen | Mã KH tự sinh từ Sequence (KH00001...) |
| `name` | `Char` | ✅ | Tên khách hàng / Cơ hội |
| `phone` | `Char` | ❌ | Số điện thoại |
| `email` | `Char` | ❌ | Email |
| `nhanvien_id` | `Many2one('nhan_vien')` | ✅ | Nhân viên phụ trách |
| `bo_phan_ho_tro_id` | `Many2one('don_vi')` | ❌ | Bộ phận hỗ trợ dự kiến |
| `ghi_nhan_tuong_tac` | `Char` | ❌ | Cổng nhập tương tác (trigger tạo Task) |
| `mo_ta_chi_tiet` | `Text` | ❌ | Mô tả chi tiết / ghi chú |
| `status` | `Selection` | ✅ | Giai đoạn CRM pipeline |
| `state` | `Selection` | ❌ | Trạng thái vòng đời dự án |
| `active` | `Boolean` | — | Kích hoạt tính năng Archive |

> ❌ **Không có trường:** Mã số thuế, Địa chỉ, Quốc gia, Website — những trường này thường có trong `res.partner` (Odoo chuẩn) nhưng hệ thống này dùng custom model nên không kế thừa.

> ❌ **Không có `_sql_constraints`** nào cho `phone` hay `email`. **Số điện thoại và Email hoàn toàn được phép trùng nhau** — hệ thống không ngăn chặn nhập trùng.

---

### 2.2 Sự khác biệt giữa `status` và `state`

Đây là câu hỏi thiết kế quan trọng nhất. Hai trường này phục vụ **hai mục đích hoàn toàn khác nhau**:

| Tiêu chí | `status` (CRM Pipeline) | `state` (Vòng đời Dự án) |
|---|---|---|
| **Câu hỏi trả lời** | "Cơ hội này ở đâu trong phễu bán hàng?" | "Dự án/hợp đồng này đang ở giai đoạn nào?" |
| **Giá trị** | `new` → `hot` → `won` / `lost` | `draft` → `in_progress` → `done` / `cancel` |
| **Người dùng chính** | CSKH, Nhân viên kinh doanh | Admin/Trưởng phòng theo dõi tổng thể |
| **Hiển thị trên UI** | Kanban Board (kéo thả theo cột) | Statusbar (nút bấm ở đầu form) |
| **Có `tracking=True`?** | ❌ Không | ✅ Có (ghi lịch sử thay đổi vào Chatter) |
| **Ảnh hưởng đến Task?** | ❌ Không | ✅ Có — `trangthai_duan` trong Task dùng `related` trỏ về đây |
| **Kích hoạt Archive?** | ❌ Không | ❌ (field `active` làm việc này) |

**Lý do cần cả 2 trường (giải thích nghiệp vụ):**

```
[Cơ hội tiềm năng xuất hiện]
        │
        ▼ status = 'new'
[CSKH tiếp cận → Đánh giá → Nóng lên]
        │
        ▼ status = 'hot'     ←── Đây là "phễu CRM" truyền thống
[Ký hợp đồng thành công]
        │
        ▼ status = 'won'
        │
        │  ← Tại đây, Khách hàng từ "Cơ hội" chuyển thành "Dự án"
        ▼
[Bắt đầu triển khai dự án]
        │
        ▼ state = 'in_progress'  ←── Đây là vòng đời dự án
[Dự án hoàn thành]
        │
        ▼ state = 'done'
```

**Tóm lại:** `status` theo dõi **quá trình thuyết phục và chốt cơ hội**. `state` theo dõi **quá trình thực thi dự án sau khi đã chốt**. Một khách hàng có thể có `status = 'won'` (đã ký HĐ) nhưng `state = 'in_progress'` (đang làm dự án) hoặc `state = 'cancel'` (dự án bị hủy dù đã ký HĐ).

---

## CÂU 3: Phân hệ Công việc — Trường lưu tương tác & Công thức KPI

### 3.1 Dữ liệu từ `ghi_nhan_tuong_tac` được ánh xạ thế nào?

Đọc trực tiếp từ `khachhang.py` dòng 109-125:

```python
ten_tuong_tac = rec.ghi_nhan_tuong_tac  # Nội dung tương tác
mo_ta = rec.mo_ta_chi_tiet or ''

self.env['quanly_congviec'].sudo().create({
    'name': ten_tuong_tac,         ← Ánh xạ vào trường NAME (Tên đầu việc)
    'description': mo_ta,          ← Ánh xạ vào trường DESCRIPTION (Mô tả)
    'khachhang_id': rec.id,
    'bo_phan_ho_tro_id': rec.bo_phan_ho_tro_id.id,
})
```

| Trường KH nguồn | → | Trường Task đích | Ghi chú |
|---|---|---|---|
| `ghi_nhan_tuong_tac` | → | `name` | **Tên Task = Nội dung tương tác** |
| `mo_ta_chi_tiet` | → | `description` | Mô tả chi tiết |
| `rec.id` | → | `khachhang_id` | Liên kết về KH nguồn |
| `bo_phan_ho_tro_id` | → | `bo_phan_ho_tro_id` | Kế thừa bộ phận |
| _(để trống)_ | → | `nhanvien_id` | Admin phân công sau |

**Đính kèm file/hình ảnh báo giá:** Hệ thống **không có trường Binary hay Many2many liên kết với `ir.attachment`** được khai báo trong Form View. Tuy nhiên, Odoo có cơ chế đính kèm file mặc định thông qua **Chatter** (khung chat phía dưới form) — người dùng vẫn có thể đính kèm file qua Chatter dù không có nút đính kèm riêng biệt trên form.

---

### 3.2 Công thức tính `diem_kpi` — chi tiết đầy đủ

Nguồn: `congviec.py` dòng 111-137 (`@api.depends('state', 'ngay_hoan_thanh_thuc_te', 'deadline')`):

```
┌─────────────────────────────────────────────────────────────────┐
│                    BẢNG ĐIỂM KPI                                │
├─────────────────────────┬───────────────────────────────────────┤
│ Điều kiện               │ Điểm KPI                              │
├─────────────────────────┼───────────────────────────────────────┤
│ state != 'done'         │ 0.0 (chưa hoàn thành, kể cả cancel)  │
│ state == 'done'         │                                       │
│   + không có deadline   │ 1.0 (coi như đúng hạn)               │
│   + hoàn thành ≤ hạn    │ 1.0 (đúng hạn hoặc trước hạn)       │
│   + hoàn thành > hạn    │ 0.5 (trễ hạn)                        │
└─────────────────────────┴───────────────────────────────────────┘
```

**Trả lời cụ thể các tình huống:**

| Tình huống | Điểm KPI |
|---|---|
| Hoàn thành **trước** deadline | **1.0** |
| Hoàn thành **đúng ngày** deadline | **1.0** |
| Hoàn thành **sau** deadline | **0.5** |
| Trạng thái `cancel` (hủy) | **0.0** (không bị trừ thêm, chỉ là 0) |
| Trạng thái `todo`, `doing`, `pending` | **0.0** |
| Task `done` nhưng không có deadline | **1.0** (mặc định đúng hạn) |

> **Lưu ý quan trọng:** `ngay_hoan_thanh_thuc_te` được **tự động ghi bởi hệ thống** khi Admin kéo Task sang `done` (xem `write()` dòng 103-106). Người dùng **không thể tự nhập tay** vì trường này có thuộc tính `readonly=True`.

---

## CÂU 4: Giao diện người dùng — Kanban có không?

### Trả lời: CÓ — Cả 2 phân hệ đều có Kanban View.

#### Kanban View Khách hàng (`quanly_khachhang/views/khachhang.xml`)

**Có** — Được định nghĩa tại `view_quanly_khachhang_kanban`.

| Thuộc tính | Giá trị |
|---|---|
| `default_group_by` | `status` → **Tự động gom 4 cột: Mới / Tiềm năng / Đã chốt / Thất bại** |
| `quick_create` | `false` → Không cho tạo nhanh từ Kanban, bắt buộc vào form |
| Thông tin hiển thị trên thẻ | Tên KH, Mã KH, Nhân viên phụ trách, Số điện thoại |
| Kéo thả | ✅ Kéo từ cột `new` → `hot` → `won` / `lost` |

#### Kanban View Công việc (`quanly_congviec/views/congviec.xml`)

**Có** — Được định nghĩa tại `view_quanly_congviec_kanban`.

| Thuộc tính | Giá trị |
|---|---|
| `default_group_by` | `state` → **Tự động gom 5 cột: Chờ làm / Đang thực hiện / Chờ phản hồi / Đã hoàn thành / Đã hủy** |
| `quick_create` | `false` → Không cho tạo nhanh từ Kanban |
| Thông tin hiển thị trên thẻ | Tên Task, Mã CV, Khách hàng, Người thực hiện, Bộ phận, Deadline |
| Badge KPI | ✅ Hiển thị badge xanh "KPI: 1.0" ngay trên thẻ khi task `done` |
| Kéo thả | ✅ Kéo từ `todo` → `doing` → `pending` → `done` |

#### Tổng hợp tất cả View Types được định nghĩa

| Module | Form | Tree | Kanban | Search | Inherit |
|---|---|---|---|---|---|
| `quanly_khachhang` | ✅ | ✅ | ✅ | ✅ | — |
| `quanly_congviec` | ✅ | ✅ | ✅ | ✅ | ✅ (inject vào form KH) |

#### Tính năng đặc biệt — Khu vực C (Inject View)

Tại `congviec.xml` dòng 198-224, module Công việc **inject thêm một Tab** vào Form View của Khách hàng thông qua `xpath`:

```xml
<record id="view_khachhang_form_inherit_congviec" model="ir.ui.view">
    <field name="inherit_id" ref="quanly_khachhang.view_quanly_khachhang_form"/>
    <xpath expr="//sheet" position="inside">
        <notebook>
            <page string="Nhật ký tương tác (Khu vực C)">
                <!-- Hiển thị toàn bộ Task của KH này (readonly) -->
                <field name="congviec_ids" readonly="1">
                    <tree>
                        <field name="create_date"/>
                        <field name="name" string="Hành động / Tên việc"/>
                        <field name="nhanvien_id"/>
                        <field name="state"/>
                        <field name="diem_kpi"/>
                    </tree>
                </field>
            </page>
        </notebook>
    </xpath>
</record>
```

**Kết quả:** Khi Admin mở form một Khách hàng, ở cuối trang sẽ có Tab "Nhật ký tương tác" hiển thị toàn bộ lịch sử Task đã được tạo cho khách hàng đó — **mà không cần chuyển sang phân hệ Công việc**. Đây là kỹ thuật cross-module view inheritance rất tiêu biểu của Odoo.

---

*Tất cả câu trả lời đều được xác minh bằng cách đọc trực tiếp mã nguồn, không phỏng đoán.*
