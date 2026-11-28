# Hướng Dẫn Nâng Cấp & Sửa Lỗi AppSheet BatchFlow WMS

Tài liệu này giải quyết triệt để 2 vấn đề nhân viên đang gặp phải trên giao diện AppSheet:
1. **Tự động sinh Mã đơn hàng (`Ma_Don`)**: Nhân viên không cần gõ tay hay suy nghĩ cú pháp, mở form là mã tự sinh chuẩn `DH-YYMMDD-XXXX` và khóa ô nhập lại.
2. **Hiển thị đầy đủ Mã + Tên sản phẩm (`HK001 - Gạo ST25 túi 5kg`)**: Không còn bị hiển thị trơ trụi mỗi mã `HK001` gây nhầm lẫn.
3. **Sửa lỗi chọn Khách hàng**: Trả trường `Khach_Hang` về đúng danh sách Khách hàng (`KH001 - Siêu thị An Bình...`) thay vì chọn nhầm mã hàng kho.
4. **Bảng con nhập Số lượng (`Chi_Tiet_Don_Hang`)**: Bấm `+ Thêm hàng`, chọn sản phẩm và có ô nhập riêng `Số lượng: 10`, tự hiện đơn vị tính.

---

## 📁 1. Cập nhật lại file dữ liệu Google Sheets

Hệ thống đã nâng cấp file mẫu [`Google_Sheets_WMS_AppSheet_Template.xlsx`](./Google_Sheets_WMS_AppSheet_Template.xlsx) lên chuẩn 5 bảng:
- `Vat_Tu_SKU`: Bổ sung cột `SKU_Hien_Thi` (`HK001 - Gạo ST25 túi 5kg`) làm nhãn hiển thị.
- `Ton_Kho_Lo_FIFO`: Chi tiết lô hàng, HSD, số lượng ban đầu, số lượng còn lại.
- `Khach_Hang`: Danh sách khách hàng với số điện thoại, địa chỉ.
- `Don_Hang_WMS`: Điều phối đơn hàng chính.
- `Chi_Tiet_Don_Hang` *(Mới)*: Bảng con chi tiết từng dòng hàng (Mã đơn, Mã SKU, Tên hàng, Số lượng, Đơn vị).

> [!TIP]
> **Cách cập nhật nhanh nhất:**
> - Tải file mới [`Google_Sheets_WMS_AppSheet_Template.xlsx`](./Google_Sheets_WMS_AppSheet_Template.xlsx) lên Google Drive của bạn (hoặc xuất trực tiếp từ web WMS tại `/api/sheets/export.xlsx`).
> - Mở bằng Google Trang tính và Lưu dưới dạng Google Trang tính.

---

## 🛠️ 2. Hướng dẫn sửa trực tiếp trên giao diện quản trị AppSheet (Chỉ mất 2 phút)

Nếu bạn đang mở AppSheet Editor, hãy làm theo các bước đơn giản sau:

### Bước 2.1: Sửa ô Mã Đơn tự động sinh & Khóa không cho sửa
1. Vào menu bên trái: **Data -> Columns -> Chọn bảng `Don_Hang_WMS`**.
2. Tìm dòng cột **`Ma_Don`**, bấm vào biểu tượng chiếc bút chì ✏️ để mở cài đặt cột:
   - **Type**: `Text`
   - **Key**: Tích chọn `Key`
   - **Editable?**: Bỏ dấu tích (hoặc gõ công thức `FALSE`) -> *Nhân viên sẽ không sửa tay được, ô sẽ tự động hiển thị xám*.
   - Mục **Auto Compute -> Initial value**: Dán công thức:
     ```excel
     "DH-" & TEXT(TODAY(), "YYMMDD") & "-" & UPPER(RIGHT(UNIQUEID(), 4))
     ```
   - Bấm **Done**.
3. Khi nhân viên bấm dấu `+` để tạo đơn, mã sẽ tự động xuất hiện dạng: `DH-261124-A1B2`!

---

### Bước 2.2: Sửa cột Khách Hàng (Sửa lỗi hiển thị ở Ảnh 2)
1. Ở bảng `Don_Hang_WMS`, tìm cột **`Khach_Hang`**, bấm vào biểu tượng bút chì ✏️:
   - **Type**: Chọn `Ref`
   - **Source table**: Chọn `Khach_Hang` *(Lưu ý: Không chọn bảng Vat_Tu_SKU)*.
   - Bấm **Done**.
2. Bảng `Khach_Hang` -> Tìm cột **`Ten_Khach_Hang`**: Tích chọn ô **Label** để AppSheet hiển thị tên khách hàng.

---

### Bước 2.3: Hiển thị sản phẩm gồm cả Mã và Tên (`HK001 - Gạo ST25...`)
1. Vào **Data -> Columns -> Chọn bảng `Vat_Tu_SKU`**.
2. Tìm cột **`SKU_Hien_Thi`** (hoặc bấm **+ Add Virtual Column** đặt tên là `SKU_Hien_Thi` nếu dùng sheet cũ):
   - **AppSheet formula**:
     ```excel
     [Ma_SKU] & " - " & [Ten_Hang]
     ```
   - Tích chọn ô **Label** cho cột này (bỏ tích Label ở cột `Ma_SKU` hoặc `Ten_Hang`).
3. **Kết quả:** Từ giờ mọi chỗ chọn sản phẩm trong app sẽ hiện đầy đủ `HK001 - Gạo ST25 túi 5kg`, không bao giờ sợ nhân viên nhớ sai mã!

---

### Bước 2.4: Thêm Bảng con Chi Tiết Mặt Hàng & Ô Nhập Số Lượng
1. Vào **Data -> Tables -> Bấm "+ Add Table"** -> Chọn sheet **`Chi_Tiet_Don_Hang`**.
2. Vào **Data -> Columns -> Bảng `Chi_Tiet_Don_Hang`**:
   - Cột `ID_Dong`: Type `Text`, tích **Key**, Initial value: `UNIQUEID()`.
   - Cột `Ma_Don`: Type `Ref`, Source table: `Don_Hang_WMS`, tích chọn **IsPartOf** *(Rất quan trọng: Giúp bảng con tự lồng vào trong form tạo đơn hàng)*.
   - Cột `Ma_SKU`: Type `Ref`, Source table: `Vat_Tu_SKU`.
   - Cột `Ten_Hang`: Type `Text`, Formula: `[Ma_SKU].[Ten_Hang]`.
   - Cột `So_Luong`: Type `Number`, Initial value: `1` *(Đây chính là ô để nhân viên gõ số lượng ví dụ 10, 20...)*.
   - Cột `Don_Vi`: Type `Text`, Formula: `[Ma_SKU].[Don_Vi]`.
3. Bấm **Save** ở góc trên bên phải AppSheet.

---

### Bước 2.5: Tự động tính Deadline (+4 tiếng)
1. Ở bảng `Don_Hang_WMS`, tìm cột **`Deadline`**, bấm bút chì ✏️:
   - Mục **Auto Compute -> Initial value**:
     ```excel
     NOW() + "004:00:00"
     ```
2. Bấm **Done** và **Save**.

---

## 🎯 Giao diện sau khi sửa xong

Khi nhân viên bấm tạo đơn mới (**Don Hang WMS Form**):
- **Ma_Don**: Tự sinh sẵn `DH-261124-XXXX` (ô bị khóa mờ, nhân viên không cần bận tâm).
- **Khach_Hang**: Dropdown danh sách tên khách hàng kèm địa chỉ/SĐT.
- **Deadline**: Tự gợi ý sau 4 tiếng, có thể bấm đổi nếu muốn.
- **Chọn sản phẩm kèm số lượng cho đơn hàng** *(ẩn `Chi_Tiet_Mat_Hang` trên Form bằng `Show_If: CONTEXT("ViewType") <> "Form"`)*: Bấm nút **`+ Thêm sản phẩm`** (đổi từ System Action/Localization `New`):
  - Chọn sản phẩm: Dropdown hiện `HK001 - Gạo ST25 túi 5kg`, `HK016 - Mì ăn liền vị gà`...
  - Ô số lượng: Gõ `10`
  - Đơn vị: Tự hiện `túi`
  - Thêm bao nhiêu sản phẩm vào đơn cũng được!

---

## 🤖 Webhook Automation (Đồng bộ tức thì về WMS)

Trong AppSheet -> **Automation -> Bots**:
- **Event**: Data Change -> Adds and Updates trên bảng `Don_Hang_WMS`.
- **Run a Task**: *Call a Webhook*.
  - **URL**: `https://batchflow-wms-production.up.railway.app/api/webhook/appsheet`
  - **HTTP Method**: `POST`
  - **HTTP Headers**:
    ```
    Content-Type: application/json
    X-Webhook-Secret: wms-zalo-main-secret
    ```
  - **Body Template**:
    ```json
    {
      "order_id": "<<[Ma_Don]>>",
      "customer_name": "<<[Khach_Hang].[Ten_Khach_Hang]>>",
      "source": "APPSHEET",
      "status": "<<[Trang_Thai]>>",
      "Chi_Tiet_Don_Hang": [
        <<Start: [Related Chi_Tiet_Don_Hangs]>>
        {
          "Ma_SKU": "<<[Ma_SKU]>>",
          "So_Luong": <<[So_Luong]>>
        }<<End>>
      ]
    }
    ```
WMS sẽ tự động nhận đúng `order_id`, bóc tách từng mặt hàng và trừ tồn kho / đặt lịch lấy hàng theo chuẩn FIFO!
