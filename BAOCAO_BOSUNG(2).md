# Báo cáo Bổ sung (2) — Đổi tên Nhóm quyền & Gỡ lỗi Phân công Công việc

---

## Phân tích hệ thống trước khi sửa

Sau khi kiểm tra toàn bộ 3 lớp bảo mật (ACL → Record Rule → Python Logic), tôi xác định:

| Lớp bảo mật | Trạng thái |
|---|---|
| `security_groups.xml` — Tên nhóm | ⚠️ Cần đổi tên |
| `ir.model.access.csv` (quanly_congviec) — ACL | ✅ Đã có `perm_write=1` cho CSKH |
| `security_rules.xml` — Record Rule | ✅ Domain đã là `[(1, '=', 1)]` |
| `congviec.py` — Python `write()` | ✅ Đã bypass cho `group_btl_cskh` |

Chỉ cần can thiệp vào **Bước 1** (đổi tên) và **cập nhật comment** cho đồng bộ. Toàn bộ quyền kỹ thuật đã ở trạng thái đúng.

---

## Bước 1: Đổi tên nhóm — `addons/nhan_su/security/security_groups.xml`

**Nguyên tắc quan trọng:** Chỉ thay đổi giá trị `<field name="name">`, **KHÔNG đổi** `id` của `<record>` để tránh đứt toàn bộ chuỗi tham chiếu.

| Trường | Trước | Sau |
|---|---|---|
| `group_btl_kythuat` — `name` | `Nhân viên Kỹ thuật` | **`Nhân viên`** |
| `group_btl_cskh` — `name` | `Nhân viên CSKH` | **`Trưởng phòng`** |

**Code sau khi sửa:**
```xml
        <record id="group_btl_kythuat" model="res.groups">
            <field name="name">Nhân viên</field>
            <field name="category_id" ref="nhan_su.module_category_btl"/>
        </record>

        <record id="group_btl_cskh" model="res.groups">
            <field name="name">Trưởng phòng</field>
            <field name="category_id" ref="nhan_su.module_category_btl"/>
        </record>
```

---

## Bước 2: ACL — `addons/quanly_congviec/security/ir.model.access.csv`

**Không cần sửa** — Quyền `perm_write=1` đã được cấp đầy đủ từ lần sửa trước:

```csv
id,name,model_id:id,group_id:id,perm_read,perm_write,perm_create,perm_unlink
access_quanly_congviec_user,quanly_congviec.quanly_congviec.user,model_quanly_congviec,base.group_user,1,1,1,1
access_quanly_congviec_cskh,quanly_congviec.quanly_congviec.cskh,model_quanly_congviec,nhan_su.group_btl_cskh,1,1,1,1
```

---

## Bước 3: Record Rule — `addons/quanly_khachhang/security/security_rules.xml`

**Không cần sửa thêm logic** — Domain đã là `[(1, '=', 1)]` (không giới hạn). Tôi chỉ cập nhật **tên và comment** trong file để đồng bộ với tên nhóm mới:

```xml
        <!-- Rule 1 — Trưởng phòng (group_btl_cskh): Xem và thao tác toàn bộ khách hàng. -->
        <record id="rule_khachhang_nhan_vien" model="ir.rule">
            <field name="name">Khách hàng: Xem toàn bộ (Trưởng phòng)</field>
            <field name="model_id" ref="model_quanly_khachhang"/>
            <field name="groups" eval="[(4, ref('nhan_su.group_btl_cskh'))]"/>
            <field name="domain_force">[(1, '=', 1)]</field>
            ...
        </record>
```

---

## Gỡ lỗi Phân công Công việc — `addons/quanly_congviec/models/congviec.py`

**Không cần sửa** — Logic trong hàm `write()` đã bypass cho `group_btl_cskh` (Trưởng phòng) từ lần trước. Rào chắn chỉ áp dụng cho nhóm Nhân viên thông thường (không thuộc Admin hoặc Trưởng phòng):

```python
        for rec in self:
            if not (self.env.user.has_group('nhan_su.group_btl_admin') 
                    or self.env.user.has_group('nhan_su.group_btl_cskh')):
                if rec.nhanvien_id.tai_khoan_id != self.env.user:
                    raise ValidationError("LỖI BẢO MẬT: ...")
```

> [!NOTE]
> **Tóm tắt luồng quyền hiện tại:**
> - **Admin (`group_btl_admin`)**: Toàn quyền, thấy tất cả.
> - **Trưởng phòng (`group_btl_cskh`)**: Đọc/Sửa/Tạo toàn bộ KH và Công việc, có thể phân công cho người khác.
> - **Nhân viên (`group_btl_kythuat`)**: Chỉ sửa được Task của chính mình.

---

**Lệnh Upgrade:**
```bash
./odoo-bin -d <tên_database> -u nhan_su,quanly_khachhang,quanly_congviec --stop-after-init
```
