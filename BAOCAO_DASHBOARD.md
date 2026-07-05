# Báo cáo chuẩn hóa thứ tự Root Menus

Chúng tôi đã thực hiện chuẩn hóa thành công tên hiển thị và thứ tự sắp xếp của các Menu gốc (Root Menus) trên giao diện Odoo theo đúng yêu cầu:

1. **Báo cáo Tổng hợp** (CEO Dashboard) -> `sequence="1"`
2. **Quản lý nhân sự** (đổi tên từ QLNS) -> `sequence="2"`
3. **Quản lý Khách hàng** -> `sequence="3"`
4. **Quản lý Công việc** -> `sequence="4"`
5. **Thông tin cá nhân** -> `sequence="5"`

---

## 🛠️ Chi tiết các file được cập nhật XML

### 1. Tại module `quanly_congviec` (File [dashboard.xml](file:///home/vietanh0123/Business-Internship/addons/quanly_congviec/views/dashboard.xml))
Cập nhật menu gốc của CEO Dashboard thành tiếng Việt có dấu và đổi sequence thành `1`:
```xml
<menuitem
    id="menu_ceo_dashboard_root"
    name="Báo cáo Tổng hợp"
    sequence="1"
    groups="nhan_su.group_btl_admin"/>
```

### 2. Tại module `nhan_su` (File [menu.xml](file:///home/vietanh0123/Business-Internship/addons/nhan_su/views/menu.xml))
Đổi tên menu gốc nhân sự từ "QLNS" thành "Quản lý nhân sự" và đặt sequence thành `2`. Đồng thời chuyển menu "Thông tin cá nhân" xuống sequence `5`:
```xml
<menuitem
    id="menu_root"
    name="Quản lý nhân sự"
    sequence="2"
    groups="nhan_su.group_btl_admin"/>

<menuitem
    id="menu_thongtin_canhan_root"
    name="Thông tin cá nhân"
    action="action_my_profile_dashboard"
    sequence="5"
    groups="nhan_su.group_btl_admin,nhan_su.group_btl_cskh,nhan_su.group_btl_kythuat"/>
```

### 3. Tại module `quanly_khachhang` (File [menu.xml](file:///home/vietanh0123/Business-Internship/addons/quanly_khachhang/views/menu.xml))
Cập nhật sequence của "Quản lý Khách hàng" thành `3`:
```xml
<menuitem
    id="menu_quanly_khachhang_root"
    name="Quản lý Khách hàng"
    sequence="3"
    groups="nhan_su.group_btl_admin,nhan_su.group_btl_cskh"
    web_icon="quanly_khachhang,static/description/icon.png"/>
```

### 4. Tại module `quanly_congviec` (File [menu.xml](file:///home/vietanh0123/Business-Internship/addons/quanly_congviec/views/menu.xml))
Cập nhật sequence của "Quản lý Công việc" thành `4`:
```xml
<menuitem
    id="menu_quanly_congviec_root"
    name="Quản lý Công việc"
    sequence="4"
    groups="nhan_su.group_btl_admin,nhan_su.group_btl_cskh,nhan_su.group_btl_kythuat"/>
```

---

## 📈 Hướng dẫn nâng cấp áp dụng thay đổi
Để Odoo cập nhật lại menu và áp dụng thứ tự sequence mới trên database, vui lòng chạy lệnh upgrade các module:
```bash
./odoo-bin -d <ten_database> -u nhan_su quanly_khachhang quanly_congviec --stop-after-init
```
Hoặc nâng cấp trực tiếp qua giao diện **Apps** trong chế độ debug của Odoo.
