/**
 * ============================================================================
 * GOOGLE APPS SCRIPT: TỰ ĐỘNG ĐỒNG BỘ 2 CHIỀU KHOVẬN WMS <-> GOOGLE SHEETS / APPSHEET
 * ============================================================================
 * 
 * Hướng dẫn cài đặt nhanh:
 * 1. Mở Google Sheets chứa 4 tab: Vat_Tu_SKU, Ton_Kho_Lo_FIFO, Khach_Hang, Don_Hang_WMS.
 * 2. Vào Menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Dán toàn bộ nội dung mã này vào file `Code.gs` và nhấn Save (Lưu).
 * 4. Tải lại trang Google Sheets, một menu mới "📦 BatchFlow WMS" sẽ xuất hiện trên thanh công cụ!
 */

// Cấu hình Cloud WMS Endpoint
const WMS_CONFIG = {
  BASE_URL: "https://batchflow-wms-production.up.railway.app",
  WEBHOOK_SECRET: "wms-zalo-main-secret",
  AUTH_USERNAME: "admin",
  AUTH_PASSWORD: "admin123"
};

/**
 * Tạo Menu tương tác trực tiếp trên Google Sheets
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu("📦 BatchFlow WMS")
    .addItem("🔄 Đồng bộ tồn kho từ Cloud WMS", "syncFromWms")
    .addItem("📤 Đẩy đơn hàng AppSheet sang WMS", "pushOrdersToWms")
    .addSeparator()
    .addItem("⏰ Bật tự động đồng bộ ngầm (2 phút/lần)", "setupAutoSyncTrigger")
    .addItem("⚡ Kiểm tra kết nối Webhook", "testConnection")
    .addToUi();
}

/**
 * Đăng nhập lấy Token Bearer
 */
function getWmsAuthToken() {
  const url = `${WMS_CONFIG.BASE_URL}/api/auth/login`;
  const options = {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({
      username: WMS_CONFIG.AUTH_USERNAME,
      password: WMS_CONFIG.AUTH_PASSWORD
    }),
    muteHttpExceptions: true
  };
  const resp = UrlFetchApp.fetch(url, options);
  if (resp.getResponseCode() === 200) {
    const data = JSON.parse(resp.getContentText());
    return data.token;
  }
  throw new Error(`Đăng nhập WMS thất bại: ${resp.getContentText()}`);
}

/**
 * Đồng bộ tồn kho từ Cloud WMS về Google Sheets (Cập nhật tab Vat_Tu_SKU và Ton_Kho_Lo_FIFO)
 */
function syncFromWms() {
  const token = getWmsAuthToken();
  const url = `${WMS_CONFIG.BASE_URL}/api/warehouse`;
  const options = {
    method: "get",
    headers: { "Authorization": `Bearer ${token}` },
    muteHttpExceptions: true
  };
  
  const resp = UrlFetchApp.fetch(url, options);
  if (resp.getResponseCode() !== 200) {
    SpreadsheetApp.getUi().alert(`Lỗi đồng bộ: ${resp.getContentText()}`);
    return;
  }
  
  const wmsData = JSON.parse(resp.getContentText());
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Cập nhật tab Vat_Tu_SKU
  const skuSheet = ss.getSheetByName("Vat_Tu_SKU");
  if (skuSheet && wmsData.inventory) {
    const rows = [
      ["Ma_SKU", "Ten_Hang", "SKU_Hien_Thi", "Nhom_Hang", "Ke", "Tang", "Vi_Tri", "Don_Vi",
       "Phan_Loai_Trong_Luong", "Tan_Suat", "Lead_Time_Ngay", "Nhu_Cau_Ngay",
       "Ton_An_Toan", "Diem_Dat_Lai_Min", "Ton_Kha_Dung", "Can_Nhap_Them"]
    ];
    wmsData.inventory.forEach(r => {
      const display = `${r.sku} - ${r.product_name}`;
      rows.push([
        r.sku, r.product_name, display, r.category, r.rack, r.level, r.slot, r.unit,
        r.weight_class, r.turnover, r.lead_time_days, r.daily_demand,
        r.safety_stock, r.min_stock, r.stock, r.suggested_restock_qty
      ]);
    });
    skuSheet.clearContents();
    skuSheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  }

  // 2. Cập nhật tab Ton_Kho_Lo_FIFO
  const lotSheet = ss.getSheetByName("Ton_Kho_Lo_FIFO");
  if (lotSheet && wmsData.lots) {
    const lotRows = [
      ["Lot_ID", "Ma_SKU", "Ten_Hang", "Lo", "Thu_Tu_FIFO", "Han_SuDung",
       "Trang_Thai_HSD", "Ton_Ban_Dau", "Ton_Con_Lai", "Ngay_Nhap", "Nha_Cung_Cap"]
    ];
    wmsData.lots.forEach(l => {
      lotRows.push([
        l.id, l.sku, l.product_name, l.lot, l.fifo_order, l.expiry,
        l.expiry_status, l.initial_qty, l.quantity, l.received_at || "Đầu kỳ", l.supplier
      ]);
    });
    lotSheet.clearContents();
    lotSheet.getRange(1, 1, lotRows.length, lotRows[0].length).setValues(lotRows);
  }

  // 3. Cập nhật tab Don_Hang_WMS & Chi_Tiet_Don_Hang
  const ordSheet = ss.getSheetByName("Don_Hang_WMS");
  const detailSheet = ss.getSheetByName("Chi_Tiet_Don_Hang");

  if (ordSheet && wmsData.orders) {
    const ordRows = [[
      "Ma_Don", "Nguon", "Khach_Hang", "Trang_Thai", "Nguoi_Xu_Ly", "Ngay_Tao", "Bat_Dau_Picking",
      "Hoan_Tat", "Deadline", "Thieu_Hang", "Ma_Hoa_Don", "Chi_Tiet_Mat_Hang"
    ]];
    const detailRows = [[
      "ID_Dong", "Ma_Don", "Ma_SKU", "Ten_Hang", "So_Luong", "Don_Vi"
    ]];

    wmsData.orders.forEach(o => {
      const detail = (o.lines || []).map(l => `${l.sku} x${l.requested_qty} ${l.unit || ""}`).join("; ");
      ordRows.push([
        o.id,
        o.source || "WEB",
        o.customer_name || "Khách hàng",
        o.status,
        o.assigned_to || "",
        o.created_at ? o.created_at.replace("T", " ") : "",
        o.picking_started_at ? o.picking_started_at.replace("T", " ") : "",
        o.completed_at ? o.completed_at.replace("T", " ") : "",
        o.deadline_at ? o.deadline_at.replace("T", " ") : "",
        o.shortage_flag ? "Có" : "Không",
        o.invoice_id || "",
        detail
      ]);

      (o.lines || []).forEach(l => {
        detailRows.push([
          `${o.id}-${l.line_no}`,
          o.id,
          l.sku,
          l.product_name || "",
          l.requested_qty,
          l.unit || ""
        ]);
      });
    });

    ordSheet.clearContents();
    ordSheet.getRange(1, 1, ordRows.length, ordRows[0].length).setValues(ordRows);

    if (detailSheet) {
      detailSheet.clearContents();
      detailSheet.getRange(1, 1, detailRows.length, detailRows[0].length).setValues(detailRows);
    }
  }

  SpreadsheetApp.getUi().alert(`✅ Đồng bộ thành công!\n- ${wmsData.inventory.length} SKU sản phẩm\n- ${wmsData.lots.length} lô hàng FIFO\n- ${(wmsData.orders || []).length} đơn hàng.`);
}

/**
 * Đẩy đơn hàng mới từ Google Sheets/AppSheet sang WMS Webhook
 */
function pushOrdersToWms() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ordSheet = ss.getSheetByName("Don_Hang_WMS");
  if (!ordSheet) {
    SpreadsheetApp.getUi().alert("Không tìm thấy tab Don_Hang_WMS");
    return;
  }
  
  const data = ordSheet.getDataRange().getValues();
  if (data.length <= 1) {
    SpreadsheetApp.getUi().alert("Không có đơn hàng nào.");
    return;
  }

  let pushed = 0;
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const maDon = row[0];
    const nguon = row[1];
    const khach = row[2];
    const trangThai = row[3];
    const chiTiet = row[10];

    // Chỉ gửi những đơn AppSheet ở trạng thái NEW
    if (trangThai === "NEW" && String(nguon).toUpperCase() === "APPSHEET") {
      const payload = {
        customer_name: khach,
        source: "APPSHEET",
        notes: `Đơn ${maDon}: ${chiTiet}`
      };
      
      const options = {
        method: "post",
        contentType: "application/json",
        headers: { "X-Webhook-Secret": WMS_CONFIG.WEBHOOK_SECRET },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      };
      
      const resp = UrlFetchApp.fetch(`${WMS_CONFIG.BASE_URL}/api/webhook/appsheet`, options);
      if (resp.getResponseCode() === 200) {
        ordSheet.getRange(i + 1, 4).setValue("CONFIRMED"); // Đổi sang CONFIRMED
        pushed++;
      }
    }
  }

  SpreadsheetApp.getUi().alert(`✅ Đã đồng bộ ${pushed} đơn hàng sang Cloud WMS!`);
}

/**
 * Kiểm tra kết nối Webhook
 */
function testConnection() {
  try {
    const token = getWmsAuthToken();
    SpreadsheetApp.getUi().alert(`✅ Kết nối thành công tới ${WMS_CONFIG.BASE_URL}!\nToken hợp lệ: ${token.substring(0, 10)}...`);
  } catch (e) {
    SpreadsheetApp.getUi().alert(`❌ Kết nối thất bại: ${e.message}`);
  }
}

/**
 * Đồng bộ ngầm không hiển thị alert popup (dành cho Trigger định kỳ)
 */
function syncFromWmsSilent() {
  try {
    const token = getWmsAuthToken();
    const url = `${WMS_CONFIG.BASE_URL}/api/warehouse`;
    const options = {
      method: "get",
      headers: { "Authorization": `Bearer ${token}` },
      muteHttpExceptions: true
    };
    const resp = UrlFetchApp.fetch(url, options);
    if (resp.getResponseCode() !== 200) return;
    const wmsData = JSON.parse(resp.getContentText());
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. Vat_Tu_SKU
    const skuSheet = ss.getSheetByName("Vat_Tu_SKU");
    if (skuSheet && wmsData.inventory) {
      const rows = [
        ["Ma_SKU", "Ten_Hang", "Nhom_Hang", "Ke", "Tang", "Vi_Tri", "Don_Vi",
         "Phan_Loai_Trong_Luong", "Tan_Suat", "Lead_Time_Ngay", "Nhu_Cau_Ngay",
         "Ton_An_Toan", "Diem_Dat_Lai_Min", "Ton_Kha_Dung", "Can_Nhap_Them"]
      ];
      wmsData.inventory.forEach(r => {
        rows.push([
          r.sku, r.product_name, r.category, r.rack, r.level, r.slot, r.unit,
          r.weight_class, r.turnover, r.lead_time_days, r.daily_demand,
          r.safety_stock, r.min_stock, r.stock, r.suggested_restock_qty
        ]);
      });
      skuSheet.clearContents();
      skuSheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
    }

    // 2. Ton_Kho_Lo_FIFO
    const lotSheet = ss.getSheetByName("Ton_Kho_Lo_FIFO");
    if (lotSheet && wmsData.lots) {
      const lotRows = [
        ["Lot_ID", "Ma_SKU", "Ten_Hang", "Lo", "Thu_Tu_FIFO", "Han_SuDung",
         "Trang_Thai_HSD", "Ton_Ban_Dau", "Ton_Con_Lai", "Ngay_Nhap", "Nha_Cung_Cap"]
      ];
      wmsData.lots.forEach(l => {
        lotRows.push([
          l.id, l.sku, l.product_name, l.lot, l.fifo_order, l.expiry,
          l.expiry_status, l.initial_qty, l.quantity, l.received_at || "Đầu kỳ", l.supplier
        ]);
      });
      lotSheet.clearContents();
      lotSheet.getRange(1, 1, lotRows.length, lotRows[0].length).setValues(lotRows);
    }

    // 3. Don_Hang_WMS
    const ordSheet = ss.getSheetByName("Don_Hang_WMS");
    if (ordSheet && wmsData.orders) {
      const ordRows = [[
        "Ma_Don", "Nguon", "Khach_Hang", "Trang_Thai", "Ngay_Tao", "Bat_Dau_Picking",
        "Hoan_Tat", "Deadline", "Thieu_Hang", "Ma_Hoa_Don", "Chi_Tiet_Mat_Hang"
      ]];
      wmsData.orders.forEach(o => {
        const detail = (o.lines || []).map(l => `${l.sku} x${l.requested_qty} ${l.unit || ""}`).join("; ");
        ordRows.push([
          o.id,
          o.source || "WEB",
          o.customer_name || "Khách hàng",
          o.status,
          o.created_at ? o.created_at.replace("T", " ") : "",
          o.picking_started_at ? o.picking_started_at.replace("T", " ") : "",
          o.completed_at ? o.completed_at.replace("T", " ") : "",
          o.deadline_at ? o.deadline_at.replace("T", " ") : "",
          o.shortage_flag ? "Có" : "Không",
          o.invoice_id || "",
          detail
        ]);
      });
      ordSheet.clearContents();
      ordSheet.getRange(1, 1, ordRows.length, ordRows[0].length).setValues(ordRows);
    }
  } catch (err) {
    Logger.log("Lỗi đồng bộ ngầm: " + err);
  }
}

/**
 * Cài đặt Trigger đồng bộ ngầm mỗi 2 phút
 */
function setupAutoSyncTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("syncFromWmsSilent")
    .timeBased()
    .everyMinutes(2)
    .create();
  SpreadsheetApp.getUi().alert("✅ Đã bật tự động đồng bộ ngầm mỗi 2 phút!\nTừ giờ đơn hàng và tồn kho từ Cloud WMS sẽ tự động kéo về Google Sheets/AppSheet.");
}
