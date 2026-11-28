(() => {
  "use strict";

  const state = {
    data: null,
    activeTab: "wms",
    wmsFilter: "ALL",
    activeZaloUid: "zalo_lan_01",
    activeZaloName: "",
    zaloThreadPicked: false,
    sandboxZaloUid: "zalo_lan_01",
    sandboxThreadPicked: false,
    pendingClearUid: "",
    zaloScope: "ALL",
    zaloCustomerFilter: "",
    zaloThreadSearch: "",
    zaloStatusFilter: "ALL",
    fetchCtrl: null,
    wmsDraft: [],
    wmsSelectedOrders: [],
    outDraft: [],
    inDraft: [],
    routeSkus: [],
    routeOrderIds: [],
    routeShowClosed: false,
    routeResult: null,
    editingSku: null,
    bulkPickerMode: null,
    bulkPickerSelected: {},
    lastNotifId: 0,
    notifPollTimer: null,
    assignTargetOid: "",
    demoMode: false,
    theme: "light",
    lang: "vi",
    wmsStageFilter: "",
    wmsWaveView: "ACTIVE",
    wmsSearchQuery: "",
    wmsPage: 1,
    wmsPageSize: 25,
    wavePlan: null,
    wavePickerFilter: "ALL",
    waveCompare: null,
    odEditOrderId: "",
    odEditDraft: null,
    kpiCompletedQuery: "",
    seenOrderIds: new Set(),
    freshOrderIds: new Set(),
  };

  const I18N = {
    vi: {
      login_sub: "Quản lý tồn kho FIFO & Điều phối",
      login_title: "Đăng nhập hệ thống",
      login_user_lbl: "Tên đăng nhập",
      login_user_ph: "Nhập tên đăng nhập",
      login_pass_lbl: "Mật khẩu",
      login_pass_ph: "Nhập mật khẩu",
      login_remember: "Ghi nhớ đăng nhập (30 ngày)",
      login_btn: "Đăng nhập",
      login_demo: "Tài khoản thử nghiệm:",
      pub_track_toggle: "Khách hàng? Tra cứu tiến độ đơn hàng (không cần đăng nhập)",
      pub_order_lbl: "Mã đơn hàng",
      pub_phone_lbl: "SĐT đặt hàng (hoặc 4 số cuối)",
      pub_track_btn: "Kiểm tra tiến độ",
      nav_group_ops: "Vận hành",
      nav_group_wh: "Kho bãi",
      nav_group_sys: "Hệ thống",
      tab_wms: "Điều phối đơn",
      tab_zalo: "Đơn Zalo OA",
      tab_routing: "Sơ đồ & Lộ trình",
      tab_outbound: "Xuất kho",
      tab_inbound: "Nhập kho",
      tab_inventory: "Tồn kho & SKU",
      tab_lots: "Lô hàng & Hóa đơn",
      tab_kpi: "Báo cáo KPI",
      tab_integrations: "Tích hợp & Kết nối",
      mnav_wms: "Đơn hàng",
      mnav_zalo: "Zalo OA",
      mnav_inv: "Tồn kho",
      mnav_route: "Lộ trình",
      mnav_more: "Menu",
      m_tools_lang: "Ngôn ngữ",
      m_tools_theme: "Sáng / Tối",
      boot_loading_title: "Đang kết nối hệ thống",
      boot_loading_sub: "Đang xác thực phiên làm việc và tải dữ liệu kho...",
      boot_offline_title: "Không có kết nối mạng",
      boot_offline_desc: "Thiết bị đang ngoại tuyến. Vui lòng kiểm tra Wi-Fi hoặc dữ liệu di động 4G/5G rồi thử lại.",
      boot_timeout_title: "Kết nối quá thời gian chờ",
      boot_timeout_desc: "Mạng đang chập chờn hoặc máy chủ phản hồi chậm. Vui lòng thử lại.",
      boot_server_title: "Máy chủ tạm thời gián đoạn",
      boot_server_desc: "Không thể tải dữ liệu từ máy chủ vào lúc này. Vui lòng thử lại sau ít phút.",
      net_retry_btn: "Thử lại ngay",
      boot_to_login: "Chuyển tới màn hình đăng nhập",
      net_banner_offline: "Mất kết nối mạng · Dữ liệu đang giữ nguyên, sẽ tự đồng bộ khi có mạng lại.",
      net_banner_server: "Kết nối máy chủ đang gián đoạn · Thao tác mới có thể chưa lưu được.",
      net_back_online: "Đã khôi phục kết nối mạng · Đang đồng bộ dữ liệu...",
      sys_online: "Hệ thống trực tuyến",
      logout_btn: "Đăng xuất",
      refresh_btn: "Làm mới",
      excel_btn: "Xuất Excel / Sheets",
      cancel_btn: "Hủy",
      clear_draft_btn: "Xóa nháp",
      export_csv: "Xuất CSV",
      filter_all: "Tất cả",
      filter_mine: "Đơn của tôi",
      filter_open: "Đang xử lý",
      filter_done: "Hoàn tất",
      lbl_search: "Tìm kiếm",
      lbl_cat: "Nhóm hàng",
      lbl_rack: "Kệ hàng",
      lbl_under_min: "Chỉ hiện dưới Min",
      lbl_sort: "Sắp xếp",
      th_order_id: "Mã đơn",
      th_channel: "Kênh",
      th_customer: "Khách hàng",
      th_details: "Chi tiết",
      th_deadline: "Deadline",
      th_assignee: "Người xử lý",
      th_status: "Trạng thái",
      th_actions: "Thao tác",
      th_item_name: "Tên mặt hàng",
      th_order_cnt: "Số đơn",
      th_total_qty: "Tổng đặt",
      th_avail: "Khả dụng",
      th_shortage: "Thiếu",
      th_items: "Mặt hàng",
      th_out_qty: "SL xuất",
      th_check: "Kiểm tra",
      th_slip_id: "Mã phiếu",
      th_time: "Thời gian",
      th_supplier: "Nhà cung cấp",
      th_qty: "Số lượng",
      th_expiry: "Hạn sử dụng",
      th_sku_item: "SKU / Mặt hàng",
      th_rack_loc: "Vị trí kệ",
      th_min_cmp: "So với Min",
      th_velocity: "Tốc độ bán",
      th_fifo_exp: "Hạn FIFO gần nhất",
      th_type: "Loại",
      th_partner: "Đối tác / Khách",
      th_actor: "Người thực hiện",
      th_lot: "Lô",
      th_received_at: "Ngày nhập",
      th_lot_qty: "Tồn lô",
      th_stocktake: "Kiểm kê",
      th_account: "Tài khoản",
      th_action: "Hành động",
      th_target: "Đối tượng",
      th_detail: "Nội dung",
      th_stock: "Tồn hiện tại",
      th_need_in: "Cần nhập",
      wms_list_title: "Danh sách đơn hàng",
      wms_new_order_btn: "+ Tạo đơn xuất kho",
      wms_batch_route: "Tối ưu lộ trình đơn đã chọn",
      wms_create_title: "Tạo đơn xuất kho",
      wms_cust_lbl: "Khách hàng",
      wms_cust_ph: "Tên cửa hàng / khách hàng",
      wms_src_lbl: "Kênh tiếp nhận",
      src_web: "Trực tiếp (Tại quầy / Web)",
      src_phone: "Điện thoại",
      src_store: "Cửa hàng / Kiosk",
      wms_dl_lbl: "Hạn giao (giờ)",
      wms_items_lbl: "Mặt hàng đặt:",
      wms_pick_btn: "+ Chọn mặt hàng lên đơn",
      wms_save_btn: "Lưu đơn hàng",
      wms_sync_note: "Đơn từ AppSheet Mobile hoặc Zalo OA sẽ tự động đồng bộ tức thì vào danh sách qua Webhook.",
      zalo_chat_title: "Hội thoại Zalo OA",
      zalo_new_btn: "+ Khách mới",
      zalo_clear_btn: "Xóa chat này",
      zalo_sku_ph: "Tra mã sản phẩm nhanh (VD: sữa, mì, cà phê, HK051)...",
      zalo_sim_role_lbl: "Quyền thử nghiệm (RBAC)",
      zalo_role_auto: "Theo tài khoản / Zalo ID",
      zalo_role_cust: "Khách hàng (Customer)",
      zalo_role_staff: "Nhân viên kho (Staff)",
      zalo_role_admin: "Quản lý (Admin)",
      zalo_msg_lbl: "Tin nhắn",
      zalo_msg_ph: "Nhập tin nhắn trả lời khách qua Zalo OA...",
      zalo_samp_order: "Đặt tự nhiên (AI)",
      zalo_samp_sku: "Tra mã SP",
      zalo_samp_track: "Tra tiến độ",
      zalo_samp_kpi: "Hỏi KPI (RBAC)",
      zalo_samp_inj: "Thử Prompt Injection",
      zalo_send_real: "Gửi Zalo",
      zalo_test_btn: "Thử AI Bot",
      zalo_orders_title: "Chi tiết & Tổng hợp đơn Zalo",
      zalo_scope_all: "Tất cả khách",
      zalo_scope_cur: "Khách đang chat",
      zalo_st_all: "Tất cả trạng thái",
      zalo_st_open: "Đang mở",
      zalo_route_btn: "Lập lộ trình gom hàng",
      zalo_each_order: "Chi tiết từng đơn Zalo",
      routing_title: "Sơ đồ kho 6 kệ & Lộ trình lấy hàng",
      route_algo_lbl: "Thuật toán",
      route_view_lbl: "Chế độ xem",
      route_view_3d: "3D Xoay tự do",
      route_view_2d: "Sơ đồ 2D",
      route_view_iso: "3D Isometric",
      route_pick_orders_lbl: "Chọn nhanh theo đơn:",
      route_show_closed: "Hiện đơn đã xong",
      route_sel_all: "Chọn hết đơn mở",
      route_clear: "Bỏ chọn",
      route_add_btn: "+ Thêm mã lẻ",
      route_calc_btn: "Tính lộ trình 3D",
      out_title: "Xuất kho theo đơn & FIFO",
      out_partner_lbl: "Khách hàng / Bộ phận nhận",
      out_order_lbl: "Gắn đơn hàng WMS (tuỳ chọn)",
      out_items_lbl: "Mặt hàng xuất:",
      out_pick_btn: "+ Chọn nhiều mặt hàng để xuất",
      out_detail_title: "Chi tiết phiếu xuất",
      out_submit_btn: "Xác nhận Xuất kho FIFO",
      out_hist_title: "Phiếu xuất kho gần đây",
      in_title: "Nhập kho lô mới (Cập nhật HSD)",
      in_partner_lbl: "Nhà cung cấp",
      in_items_lbl: "Hàng nhập kho:",
      in_pick_btn: "+ Chọn nhiều mặt hàng nhập kho (kèm HSD)",
      in_detail_title: "Chi tiết lô hàng nhập",
      in_submit_btn: "Xác nhận Nhập kho",
      in_hist_title: "Phiếu nhập kho gần đây",
      inv_title: "Danh mục SKU & Tồn kho",
      sku_add_btn: "+ Thêm SKU",
      ph_inv_search: "Mã hoặc tên...",
      lots_hist_title: "Lịch sử phiếu Nhập / Xuất",
      lots_fifo_title: "Danh sách lô FIFO & Kiểm kê",
      lots_csv_btn: "Xuất CSV lô",
      ph_lot_search: "SKU, tên hàng, NCC...",
      exp_ok: "Còn hạn",
      exp_soon: "Cận hạn (<= 14 ngày)",
      exp_expired: "Đã hết hạn",
      sort_fifo: "SKU & thứ tự FIFO",
      sort_exp: "Hạn sử dụng gần nhất",
      sort_qty: "Số lượng tăng dần",
      lots_legend: "Tồn kho và lô hàng tự động trừ trực tiếp sau khi xác nhận Xuất kho FIFO.",
      audit_title: "Nhật ký hệ thống",
      audit_sub: "Theo dõi 30 thao tác gần nhất: đơn hàng, nhập/xuất kho, kiểm kê và cấu hình AI",
      kpi_chart_title: "Thống kê đơn hàng & Kênh tiếp nhận",
      kpi_restock_title: "Đề xuất đặt hàng (Restock)",
      int_title: "Cổng Tích hợp & Kết nối ngoại vi",
      int_sub: "Quản lý các kết nối AppSheet, Google Sheets và Zalo Official Account",
      reset_data_btn: "Đặt lại dữ liệu mẫu",
      ai_ops_title: "Quản trị AI, RAG, Phân quyền, Cache & Eval Model",
      ai_ops_sub: "Giám sát tiết kiệm token (Router + Cache), chống Prompt Injection, cấu hình System Prompt & đánh giá model trước khi cập nhật",
      ai_clear_cache_btn: "Xóa AI Cache",
      ai_prompt_lbl: "System Prompt cho AI (bỏ trống sẽ dùng mặc định hệ thống)",
      ai_admin_ids_lbl: "Zalo ID quyền ADMIN (cách nhau dấu phẩy)",
      ai_staff_ids_lbl: "Zalo ID quyền STAFF (cách nhau dấu phẩy)",
      ai_ttl_lbl: "Cache TTL (giây)",
      ai_add_admin: "+ Gắn ADMIN",
      ai_add_staff: "+ Gắn STAFF",
      ai_save_btn: "Lưu cấu hình AI & Phân quyền",
      ai_eval_title: "Đánh giá Model (Eval Suite · 14 test chuẩn)",
      ai_eval_sub: "So sánh chất lượng hiểu tiếng Việt, RAG, chống Prompt Injection, RBAC và Cache trước khi đổi model",
      ai_eval_fast_btn: "Eval Nhanh (Guardrail/Router)",
      ai_eval_live_btn: "Eval Live LLM (Groq)",
      kpi_avg_proc: "Thời gian xử lý đơn TB",
      kpi_on_time: "Tỷ lệ đúng hạn",
      kpi_avg_pick: "Thời gian Picking TB",
      kpi_shortage: "Tỷ lệ đơn thiếu hàng",
      kpi_restock_cnt: "Cảnh báo Restock",
      kpi_inout_tot: "Tổng xuất / Tổng nhập",
      kpi_chart_stages: "Phân bổ theo công đoạn WMS",
      kpi_chart_sources: "Phân bổ theo kênh tiếp nhận",
      stage_NEW: "Đơn mới",
      stage_CONFIRMED: "Đã tiếp nhận",
      stage_PICKING: "Đang lấy hàng (Picking)",
      stage_STAGING: "Khu tập trung",
      stage_COMPLETED: "Hoàn tất xuất",
      status_NEW: "Mới",
      status_CONFIRMED: "Đã tiếp nhận",
      status_PICKING: "Đang lấy hàng",
      status_STAGING: "Khu tập trung",
      status_COMPLETED: "Hoàn tất xuất",
      status_CANCELLED: "Đã hủy",
      next_NEW: "Tiếp nhận",
      next_CONFIRMED: "Bắt đầu lấy",
      next_PICKING: "Đưa về tập trung",
      next_STAGING: "Hoàn tất",
      unassigned: "Chưa gán",
      shortage_tag: "Thiếu hàng",
      btn_detail: "Chi tiết",
      btn_route_3d: "Lộ trình 3D",
      btn_route_short: "Lộ trình",
      btn_issue_fifo: "Xuất FIFO",
      btn_issue_short: "Xuất",
      empty_orders: "Không có đơn hàng nào khớp bộ lọc.",
      draft_empty: "Chưa có dòng hàng trong đơn nháp.",
      stock_ok: "Đủ",
      short_prefix: "Thiếu",
      zalo_kpi_orders: "Đơn hiển thị",
      zalo_kpi_skus: "Số SKU",
      zalo_kpi_qty: "Tổng SL đặt",
      zalo_scope_prefix: "Khách",
      zalo_scope_filtering: "Đang lọc theo khách ở khung chat bên trái",
      zalo_no_threads: "Chưa có hội thoại nào.",
      zalo_no_msgs: "Chưa có tin nhắn cho khách hàng",
      zalo_agg_empty: "Không có đơn Zalo nào trong phạm vi lọc.",
      zalo_no_orders: "Chưa có đơn hàng nào.",
      zalo_pick_none: "Chưa chọn",
      zalo_clear_empty_title: "Chưa có tin nhắn nào để xóa",
      zalo_clear_title: "Xóa lịch sử hội thoại",
      inv_kpi_skus: "Tổng mã hàng (SKU)",
      inv_kpi_skus_sub: "Nhóm hàng khô",
      inv_kpi_avail: "Tồn khả dụng bán ngay",
      inv_kpi_avail_sub: "Trên kệ thực tế",
      inv_kpi_resv: "Đang giữ cho đơn mở",
      inv_kpi_resv_sub: "Đã trừ khỏi tồn khả dụng",
      inv_kpi_low: "Cần nhập (dưới Min)",
      inv_kpi_low_sub: "Bấm để lọc nhanh",
      inv_exp_soon_frag: "mã lô cận HSD",
      inv_need_in: "Cần nhập",
      inv_near_min: "Sắp chạm Min",
      inv_enough: "Đủ hàng",
      inv_out_of_stock: "Hết hàng",
      inv_cover_days: "Đủ bán",
      inv_stable: "Ổn định",
      inv_days_left: "Còn",
      inv_lots_cnt: "lô",
      inv_no_lot: "Chưa có lô",
      inv_slot_prefix: "Ô",
      inv_weight_prefix: "Loại",
      inv_on_shelf: "Trên kệ",
      inv_reserved_txt: "Giữ đơn",
      inv_min_prefix: "Mức Min",
      inv_vel_prefix: "Bán",
      inv_lead_prefix: "Nhập",
      inv_view_lots: "Xem lô",
      inv_in_btn: "Nhập",
      inv_edit_btn: "Sửa",
      inv_del_btn: "Xóa",
      inv_empty: "Không có mặt hàng nào khớp bộ lọc.",
      lot_opening: "Đầu kỳ",
      lot_stocktake_btn: "Kiểm kê / Hủy",
      hist_cancelled: "Đã hủy",
      hist_active: "Hiệu lực",
      hist_cancel_btn: "Hủy/Trả",
      hist_empty: "Chưa có phiếu nhập/xuất nào.",
      hist_kind_out: "Xuất",
      hist_kind_in: "Nhập",
      unit_min: "phút",
      unit_day: "ngày",
      kpi_chart_stage_NEW: "Mới",
      kpi_chart_stage_CONFIRMED: "Tiếp nhận",
      kpi_chart_stage_PICKING: "Picking",
      kpi_chart_stage_STAGING: "Tập trung",
      kpi_chart_stage_COMPLETED: "Hoàn tất",
      kpi_restock_empty: "Tất cả mặt hàng đều đủ tồn kho theo Lead Time.",
      ep_appsheet: "AppSheet Webhook (Nhận đơn)",
      ep_zalo: "Zalo OA Webhook (AI Agent)",
      ep_sheets: "Xuất dữ liệu Google Sheets (4 Bảng)",
      ai_m_req: "Tổng lượt hỏi AI",
      ai_m_req_sub: "Từ khi khởi động",
      ai_m_zero: "Tiết kiệm 0-Token",
      ai_m_zero_sub: "lượt không tốn token",
      ai_m_tok: "Token dùng / Tiết kiệm",
      ai_m_tok_sub: "Tiết kiệm",
      ai_m_cache: "Cache đang sống",
      ai_m_cache_sub: "lần trùng lặp",
      ai_m_shield: "Chặn Injection / RBAC",
      ai_m_shield_sub: "Bảo vệ quyền & prompt",
      ai_m_lat: "Độ trễ trung bình",
      ai_m_lat_sub: "Thời gian phản hồi",
      ai_prompt_ph: "Nhập System Prompt tùy chỉnh...",
      ai_recent_ph: "-- Chọn người vừa nhắn Bot trên Zalo --",
      ai_eval_empty: "Chưa có lần đánh giá model nào. Hãy bấm Eval để kiểm tra bộ 14 case chuẩn.",
      ai_eval_fast: "Nhanh (Guardrail)",
      ai_eval_live: "Live LLM (Groq)",
      ai_eval_rpt_title: "Kết quả Eval",
      ai_eval_pass: "đạt",
      ai_eval_inj: "Chặn Injection",
      ai_eval_rbac: "Phân quyền",
      close_btn: "Đóng",
      btn_delete: "Xóa",
      btn_edit_order: "Sửa đơn",
      btn_save_changes: "Lưu thay đổi",
      btn_cancel_edit: "Hủy chỉnh sửa",
      zalo_sandbox_title: "Thử AI Bot (Sandbox Dev)",
      zalo_sandbox_sub: "Thử nghiệm hội thoại đa lượt, phân quyền RBAC và Prompt Injection mà không làm rối khung chat CSKH chính.",
      zalo_sandbox_clear: "Xóa chat thử",
      zalo_search_ph: "Tìm khách hàng hoặc Zalo ID...",
      zalo_send_hint: "Enter để gửi · Shift+Enter xuống dòng · Bot AI vẫn tự động hỗ trợ ngoài luồng",
      zalo_lbl_cust: "Khách:",
      zalo_lbl_status: "Trạng thái:",
      zalo_pick_cust_opt: "Chọn khách cụ thể…",
      zalo_need_staff_badge: "Cần NV",
      zalo_handoff_prefix: "Cần nhân viên xử lý:",
      zalo_handoff_paused: "(Bot đang tạm dừng riêng đoạn chat này)",
      zalo_handoff_resolve: "Đã xử lý · Bật lại Bot",
      route_leg_fast: "Hàng nhẹ · tần suất cao (Kệ 1–2)",
      route_leg_mid: "Hàng trung bình (Kệ 3–5)",
      route_leg_heavy: "Hàng nặng · sát cửa xuất (Kệ 6)",
      route_btn_pan: "Toàn cảnh",
      route_btn_top: "Từ trên xuống",
      route_btn_front: "Cửa vào",
      route_btn_auto: "Tự xoay",
      route_summary_empty: "Chưa có lộ trình.",
      webgl_mode_hint: "Chuột trái / 1 ngón: Kéo trượt kho · Chuột phải / 2 ngón: Xoay 360° · Cuộn chuột / Pinch: Thu phóng",
      th_prod_name: "Tên hàng",
      th_pos: "Vị trí",
      th_aisle_side: "Lối & Phía lấy",
      th_fifo_lot: "Lô FIFO",
      route_algo_optimal: "Held-Karp (Tối ưu)",
      out_pick_btn: "+ Chọn mặt hàng xuất kho",
      in_pick_btn: "+ Chọn mặt hàng nhập kho",
      out_draft_empty: "Phiếu xuất nháp đang trống.",
      out_preview_empty: "Chưa có phân bổ lô.",
      out_calculating: "Đang tính phân bổ lô FIFO...",
      out_status_ok: "Hợp lệ",
      out_status_over: "Vượt tồn",
      in_draft_empty: "Chưa có sản phẩm chờ nhập.",
      in_hist_empty: "Chưa có phiếu nhập nào.",
      lots_hist_search_lbl: "Tìm phiếu",
      lots_hist_kind_lbl: "Loại",
      lots_kind_out: "Phiếu Xuất",
      lots_kind_in: "Phiếu Nhập",
      kpi_comp_title: "Lịch sử đơn hàng đã hoàn tất",
      kpi_comp_sub: "Các đơn đã xuất kho hoàn tất được chuyển từ bảng Điều phối đơn về đây để theo dõi và đối soát KPI",
      kpi_comp_search_ph: "Tìm mã đơn, khách hàng, SKU...",
      kpi_th_invoice: "Hóa đơn xuất",
      kpi_th_done_at: "Hoàn tất lúc",
      th_actions: "Thao tác",
      kpi_comp_empty_filter: "Không có đơn hoàn tất nào khớp từ khóa.",
      kpi_comp_empty: "Chưa có đơn hàng nào hoàn tất xuất.",
      ai_eval_col_time: "Thời gian",
      ai_eval_col_mode: "Chế độ",
      ai_eval_col_acc: "Độ chính xác",
      ai_eval_col_inj: "Chặn Injection",
      ai_eval_col_lat: "Token / Trễ TB",
      wms_draft_empty: "Chưa có mặt hàng nào.",
      sku_modal_new: "Thêm mặt hàng (SKU) mới",
      sku_modal_edit: "Cập nhật SKU",
      sku_f_code: "Mã SKU",
      sku_f_name: "Tên mặt hàng",
      sku_f_cat: "Nhóm hàng",
      sku_f_unit: "Đơn vị",
      sku_f_rack: "Kệ",
      sku_f_level: "Tầng",
      sku_f_slot: "Ô",
      sku_f_weight: "Trọng lượng",
      sku_f_lt: "Lead Time (ngày)",
      sku_f_demand: "Nhu cầu / ngày",
      sku_f_safety: "Tồn an toàn",
      sku_f_min: "Định mức Min",
      sku_save_btn: "Lưu SKU",
      w_light: "Nhẹ",
      w_mid: "Trung bình",
      w_heavy: "Nặng",
      skulot_title: "Chi tiết lô hàng FIFO",
      skulot_th_order: "Thứ tự xuất",
      skulot_th_id: "Mã lô",
      skulot_th_status: "Trạng thái HSD",
      skulot_th_supplier: "Nhà cung cấp",
      skulot_th_qty: "Tồn kệ",
      skulot_inbound_btn: "+ Nhập lô cho mã này",
      skulot_avail: "Tồn khả dụng",
      skulot_phys_resv: "Trên kệ / Giữ đơn",
      skulot_velocity: "Tốc độ bán & Dự trữ",
      skulot_empty: "Hiện chưa có lô hàng nào còn tồn trên kệ cho mã này.",
      assign_title: "Tiếp nhận & Gán nhân viên xử lý",
      assign_user_lbl: "Gán cho nhân viên",
      assign_note_lbl: "Ghi chú điều phối (tùy chọn)",
      assign_note_ph: "VD: Ưu tiên soạn kệ 1-2 giao sớm...",
      assign_hint: "Người được gán sẽ nhận thông báo ngay trên chuông Web và qua Zalo Bot (nếu đã gắn Zalo ID).",
      assign_confirm_btn: "Xác nhận tiếp nhận & Gán đơn",
      assign_order_lbl: "Đơn",
      assign_items_lbl: "Mặt hàng:",
      assign_dl_lbl: "Hạn giao:",
      assign_ch_lbl: "Kênh:",
      zc_title: "Xác nhận xóa hội thoại",
      zc_sub: "Hành động này không thể hoàn tác",
      zc_warn: "Lưu ý: Các đơn hàng đã lên hệ thống sẽ vẫn được giữ nguyên; chỉ xóa lịch sử tin nhắn và giỏ tạm của khách.",
      zc_check_lbl: "Tôi hiểu và chắc chắn muốn xóa vĩnh viễn hội thoại này",
      zc_confirm_btn: "Xác nhận xóa chat",
      notif_title: "Thông báo công việc",
      notif_sub: "Các đơn hàng mới được phân công cho tài khoản của bạn",
      notif_mark_all: "Đánh dấu đã đọc",
      lz_title: "Liên kết Zalo nhân viên",
      lz_recent_lbl: "Chọn nhanh người vừa nhắn cho Bot (không cần copy)",
      lz_uid_lbl: "Hoặc nhập/dán Zalo ID (để trống nếu muốn gỡ)",
      lz_gen_desc: "Nhân viên chưa nhắn Bot? Tạo mã 6 số để họ gửi cho Bot:",
      lz_gen_btn: "Lấy mã 6 số",
      lz_save_btn: "Lưu Zalo ID",
      od_title: "Chi tiết đơn hàng",
      od_lines_title: "Danh sách mặt hàng & Dự kiến lô FIFO",
      od_th_qty: "SL đặt",
      od_th_avail: "Khả dụng",
      od_th_fifo: "Phân bổ FIFO dự kiến",
      od_th_actions: "Thao tác",
      od_add_line_btn: "+ Thêm mặt hàng",
      od_cust_lbl: "Khách hàng / Người nhận",
      od_phone_lbl: "Số điện thoại",
      od_addr_lbl: "Địa chỉ / Giao nhận",
      od_created_lbl: "Tạo lúc",
      od_dl_lbl: "Deadline",
      od_assignee_lbl: "Người xử lý",
      od_inv_lbl: "Hóa đơn xuất",
      od_notes_lbl: "Ghi chú",
      od_no_inv: "Chưa xuất",
      od_step_new: "Mới",
      od_step_conf: "Tiếp nhận",
      od_step_pick: "Đang lấy",
      od_step_stage: "Tập trung",
      od_step_done: "Hoàn tất",
      st_title: "Kiểm kê lô hàng",
      st_qty_lbl: "Số lượng thực tế",
      st_reason_lbl: "Lý do",
      st_save_btn: "Cập nhật tồn",
      bp_title_def: "Chọn nhiều mặt hàng hàng loạt",
      bp_sub_def: "Tick chọn các sản phẩm, nhập số lượng và lưu vào phiếu trong một thao tác",
      bp_title_in: "Chọn mặt hàng Nhập kho hàng loạt",
      bp_sub_in: "Tick chọn các sản phẩm nhập, gán HSD và số lượng rồi lưu vào phiếu trong một lần",
      bp_title_out: "Chọn mặt hàng Xuất kho FIFO hàng loạt",
      bp_sub_out: "Tick chọn các sản phẩm xuất, kiểm tra tồn khả dụng và thêm hàng loạt vào phiếu xuất",
      bp_title_wms: "Chọn mặt hàng cho Đơn xuất kho hàng loạt",
      bp_sub_wms: "Tick chọn các mặt hàng cần lên đơn, hệ thống sẽ tự động giữ chỗ kho",
      bp_search_ph: "Tìm theo mã SKU, tên hàng (VD: gạo, sữa, HK051)...",
      bp_sel_all: "Chọn tất cả",
      bp_clr_all: "Bỏ chọn",
      bp_selected_lbl: "Đã chọn:",
      bp_item_unit: "mặt hàng",
      bp_common_exp: "Gán nhanh HSD chung:",
      bp_apply_btn: "Áp dụng",
      bp_th_pos: "Vị trí kệ",
      bp_col_avail: "Tồn khả dụng",
      bp_col_curr: "Tồn hiện tại",
      bp_total_qty_lbl: "Tổng số lượng:",
      bp_confirm_btn: "Lưu vào phiếu",
      prof_title: "Hồ sơ người dùng & Phân quyền",
      prof_sub: "Phân cấp tài khoản và danh sách người dùng trong kho",
      prof_account: "Tài khoản:",
      prof_role: "Vai trò:",
      prof_ws: "Khu vực kho:",
      prof_role_admin: "Quản trị viên (Admin)",
      prof_role_staff: "Nhân viên kho (Staff)",
      prof_role_viewer: "Giám sát viên (Viewer)",
      prof_zalo_sec: "Liên kết Zalo cá nhân (nhận thông báo & quyền Bot)",
      prof_zalo_linked: "Đã gắn Zalo ID:",
      prof_zalo_unlinked: "Chưa gắn Zalo — lấy mã 6 số rồi gửi cho BatchFlow Bot là tự liên kết ngay",
      prof_zalo_change: "Đổi Zalo liên kết",
      prof_zalo_get_code: "Lấy mã liên kết (6 số)",
      prof_perm_sec: "Quyền hạn vai trò",
      prof_pw_sec: "Đổi mật khẩu cá nhân",
      prof_pw_cur: "Mật khẩu hiện tại",
      prof_pw_new: "Mật khẩu mới (≥ 8 ký tự)",
      prof_pw_btn: "Cập nhật mật khẩu",
      prof_users_sec: "Danh sách nhân sự kho",
      prof_th_user: "Tài khoản",
      prof_th_name: "Họ tên",
      prof_th_role: "Vai trò",
      prof_th_open: "Đơn mở",
      prof_th_zalo: "Zalo ID",
      prof_th_status: "Trạng thái",
      prof_th_admin: "Quản trị",
      prof_st_act: "Hoạt động",
      prof_st_locked: "Đã khóa",
      prof_btn_zalo: "Gắn Zalo",
      prof_btn_pw: "Đổi MK",
      prof_btn_lock: "Khóa",
      prof_btn_unlock: "Mở",
      prof_create_sec: "+ Tạo tài khoản nhân viên mới",
      prof_nu_user: "Tên đăng nhập",
      prof_nu_name: "Họ tên",
      prof_nu_pw: "Mật khẩu ban đầu",
      prof_nu_role: "Vai trò",
      prof_nu_zalo: "Zalo ID (tùy chọn)",
      prof_nu_pick: "Chọn nhanh từ người vừa nhắn Bot",
      prof_nu_pick_opt: "-- Chọn người vừa nhắn Bot --",
      prof_nu_phone: "Số điện thoại",
      prof_nu_btn: "Tạo tài khoản",
      prof_backup_btn: "Tải Backup DB (.db)",
      prof_demo_sec: "Chuyển đổi tài khoản (Chế độ Demo)",
      prof_logged_in: "Đang đăng nhập",
      prof_switch_btn: "Chuyển",
      prof_reset_title: "Đặt lại dữ liệu mẫu (Reset Data)",
      prof_reset_sub: "Khôi phục 55 SKU, tồn kho ban đầu và làm sạch các đơn hàng thử nghiệm",
      prof_reset_btn: "Đặt lại dữ liệu",
      prof_perm_a1: "Toàn quyền tạo, duyệt và xóa đơn hàng",
      prof_perm_a2: "Chỉnh sửa và cập nhật danh mục SKU, mức tồn kho",
      prof_perm_a3: "Hoàn tất xuất kho FIFO và tạo phiếu xuất",
      prof_perm_a4: "Quản lý và bật/tắt các cổng tích hợp ngoại vi",
      prof_perm_a5: "Xem và xuất toàn bộ báo cáo KPI và dữ liệu lịch sử",
      prof_perm_s1: "Tạo đơn hàng mới và tiếp nhận đơn",
      prof_perm_s2: "Thực hiện lấy hàng (Picking) theo lộ trình 3D",
      prof_perm_s3: "Hoàn tất xuất kho FIFO và nhập kho hàng mới",
      prof_perm_s4: "Kiểm kê hàng hóa và điều chỉnh tồn thực tế",
      prof_perm_v1: "Xem danh sách đơn hàng và trạng thái điều phối",
      prof_perm_v2: "Xem mô hình 3D lộ trình kho bãi",
      prof_perm_v3: "Tra cứu tồn kho, hạn dùng FIFO và báo cáo KPI",
      prof_perm_v4: "Chỉ xem, không có quyền chỉnh sửa dữ liệu kho",
      inv_all_cats: "Tất cả nhóm hàng",
      wms_bulk_orders_btn: "+ Nạp lô đơn / CSV",
      wms_search_ph: "Tìm mã đơn, khách, SKU...",
      wms_create_wave_btn: "Chia Wave đa Picker",
      route_wave_split_btn: "Chia nhiều Picker",
      route_compare_btn: "So sánh 3 thuật toán",
      th_picker_qty: "Picker · SL",
      bo_title: "Nạp hàng trăm đơn hàng (Batch / CSV)",
      bo_sub: "Tạo nhanh lô 50–500 đơn để kiểm thử Wave Picking đa Picker hoặc import từ file CSV",
      bo_demo_sec: "1. Sinh nhanh lô đơn mẫu (Demo thực tế & Bảo vệ đồ án)",
      bo_count_lbl: "Số lượng đơn muốn tạo",
      bo_replenish_lbl: "Tự động bổ sung lô FIFO nếu kho thiếu hàng (đảm bảo xuất Wave 100%)",
      bo_gen_btn: "Tạo nhanh lô đơn",
      bo_csv_sec: "2. Import hàng loạt từ CSV",
      bo_sample_btn: "Tải file CSV mẫu",
      bo_csv_hint: "Định dạng cột: order_id,customer_name,customer_phone,delivery_address,sku,quantity,source",
      bo_import_btn: "Import danh sách đơn",
      wc_title: "Chia Wave Picking cho nhiều Picker",
      wc_name_lbl: "Tên đợt lấy hàng (Wave)",
      wc_mode_lbl: "Chiến lược chia việc (Kho thực tế)",
      wc_mode_zone: "Zone Picking — Chia theo Khu vực / Kệ (không dẫm chân nhau)",
      wc_mode_batch: "Batch Picking — Chia theo Cụm đơn (mỗi người lấy trọn cụm đơn)",
      wc_algo_lbl: "Thuật toán dẫn đường",
      wc_pickers_lbl: "Chọn các Picker tham gia (tối đa 6 người chạy song song):",
      wc_preview_btn: "Xem trước & So sánh 3 thuật toán",
      wc_submit_btn: "Giao việc cho Picker & Mở 3D",
      wc_seed_pickers_btn: "+ Tạo nhanh 3 Picker mẫu (picker1..3)",
      wc_add_picker_btn: "+ Thêm Picker",
      wc_new_user_ph: "Username (vd: picker4)",
      wc_new_name_ph: "Họ tên (vd: Phạm Văn Dũng)",
    },
    en: {
      login_sub: "FIFO Inventory & Dispatch Control",
      login_title: "Sign in to Workspace",
      login_user_lbl: "Username",
      login_user_ph: "Enter username",
      login_pass_lbl: "Password",
      login_pass_ph: "Enter password",
      login_remember: "Remember me (30 days)",
      login_btn: "Sign in",
      login_demo: "Demo accounts:",
      pub_track_toggle: "Customer? Track your order status (no login required)",
      pub_order_lbl: "Order ID",
      pub_phone_lbl: "Phone (or last 4 digits)",
      pub_track_btn: "Check Status",
      nav_group_ops: "Operations",
      nav_group_wh: "Warehouse",
      nav_group_sys: "Analytics & System",
      tab_wms: "Order Dispatch",
      tab_zalo: "Zalo OA Orders",
      tab_routing: "3D Map & Routing",
      tab_outbound: "Outbound",
      tab_inbound: "Inbound",
      tab_inventory: "Inventory & SKU",
      tab_lots: "FIFO Lots & Invoices",
      tab_kpi: "KPI Reports",
      tab_integrations: "Integrations & AI",
      mnav_wms: "Orders",
      mnav_zalo: "Zalo OA",
      mnav_inv: "Stock",
      mnav_route: "Route",
      mnav_more: "Menu",
      m_tools_lang: "Language",
      m_tools_theme: "Light / Dark",
      boot_loading_title: "Connecting to Workspace",
      boot_loading_sub: "Verifying your session and loading warehouse data...",
      boot_offline_title: "No Internet Connection",
      boot_offline_desc: "Your device appears offline. Please check your Wi-Fi or cellular connection and retry.",
      boot_timeout_title: "Connection Timed Out",
      boot_timeout_desc: "The network is unstable or the server took too long to respond.",
      boot_server_title: "Server Temporarily Unavailable",
      boot_server_desc: "Unable to load data from the server right now. Please try again shortly.",
      net_retry_btn: "Retry Now",
      boot_to_login: "Go to Sign In",
      net_banner_offline: "You are offline · Current view is preserved and will resync automatically once online.",
      net_banner_server: "Server connection interrupted · Recent actions may need to be retried.",
      net_back_online: "Connection restored · Syncing latest warehouse data...",
      sys_online: "System Online",
      logout_btn: "Sign out",
      refresh_btn: "Refresh",
      excel_btn: "Export Excel / Sheets",
      cancel_btn: "Cancel",
      clear_draft_btn: "Clear draft",
      export_csv: "Export CSV",
      filter_all: "All",
      filter_mine: "My orders",
      filter_open: "In progress",
      filter_done: "Completed",
      lbl_search: "Search",
      lbl_cat: "Category",
      lbl_rack: "Rack",
      lbl_under_min: "Below Min only",
      lbl_sort: "Sort by",
      th_order_id: "Order ID",
      th_channel: "Channel",
      th_customer: "Customer",
      th_details: "Items",
      th_deadline: "Deadline",
      th_assignee: "Assignee",
      th_status: "Status",
      th_actions: "Actions",
      th_item_name: "Item Name",
      th_order_cnt: "Orders",
      th_total_qty: "Ordered",
      th_avail: "Available",
      th_shortage: "Shortage",
      th_items: "Items",
      th_out_qty: "Out Qty",
      th_check: "Stock Check",
      th_slip_id: "Slip ID",
      th_time: "Time",
      th_supplier: "Supplier",
      th_qty: "Qty",
      th_expiry: "Expiry",
      th_sku_item: "SKU / Product",
      th_rack_loc: "Location",
      th_min_cmp: "vs Min Stock",
      th_velocity: "Demand Rate",
      th_fifo_exp: "Earliest FIFO Exp",
      th_type: "Type",
      th_partner: "Partner / Customer",
      th_actor: "Operator",
      th_lot: "Lot",
      th_received_at: "Received",
      th_lot_qty: "Lot Qty",
      th_stocktake: "Stocktake",
      th_account: "Account",
      th_action: "Action",
      th_target: "Target",
      th_detail: "Detail",
      th_stock: "Stock",
      th_need_in: "Restock Qty",
      wms_list_title: "Order Queue",
      wms_new_order_btn: "+ Create Order",
      wms_batch_route: "Route Selected Orders",
      wms_create_title: "Create Outbound Order",
      wms_cust_lbl: "Customer",
      wms_cust_ph: "Store or customer name",
      wms_src_lbl: "Channel",
      src_web: "Direct (Counter / Web)",
      src_phone: "Phone",
      src_store: "Store / Kiosk",
      wms_dl_lbl: "Deadline (hrs)",
      wms_items_lbl: "Order items:",
      wms_pick_btn: "+ Select items",
      wms_save_btn: "Save Order",
      wms_sync_note: "Orders from AppSheet Mobile or Zalo OA sync automatically in real time via Webhook.",
      zalo_chat_title: "Zalo OA Conversations",
      zalo_new_btn: "+ New Customer",
      zalo_clear_btn: "Clear Chat",
      zalo_sku_ph: "Quick SKU lookup (e.g. milk, coffee, HK051)...",
      zalo_sim_role_lbl: "Simulate Role (RBAC)",
      zalo_role_auto: "By Account / Zalo ID",
      zalo_role_cust: "Customer",
      zalo_role_staff: "Warehouse Staff",
      zalo_role_admin: "Admin",
      zalo_msg_lbl: "Message",
      zalo_msg_ph: "Reply directly to customer via Zalo OA...",
      zalo_samp_order: "Natural Order (AI)",
      zalo_samp_sku: "Lookup SKU",
      zalo_samp_track: "Check Status",
      zalo_samp_kpi: "Ask KPI (RBAC)",
      zalo_samp_inj: "Test Injection",
      zalo_send_real: "Send Zalo",
      zalo_test_btn: "Test AI Bot",
      zalo_orders_title: "Zalo Order Summary",
      zalo_scope_all: "All Customers",
      zalo_scope_cur: "Current Chat",
      zalo_st_all: "All Statuses",
      zalo_st_open: "Open Only",
      zalo_route_btn: "Batch Pick Route",
      zalo_each_order: "Zalo Order Details",
      routing_title: "6-Rack Layout & Picking Route",
      route_algo_lbl: "Algorithm",
      route_view_lbl: "View Mode",
      route_view_3d: "3D Orbit",
      route_view_2d: "2D Map",
      route_view_iso: "3D Isometric",
      route_pick_orders_lbl: "Select open orders:",
      route_show_closed: "Show completed",
      route_sel_all: "Select all open",
      route_clear: "Clear",
      route_add_btn: "+ Add SKU",
      route_calc_btn: "Calculate 3D Route",
      out_title: "FIFO Order Outbound",
      out_partner_lbl: "Customer / Recipient",
      out_order_lbl: "Link WMS Order (optional)",
      out_items_lbl: "Outbound items:",
      out_pick_btn: "+ Select items to issue",
      out_detail_title: "Outbound Slip Details",
      out_submit_btn: "Confirm FIFO Outbound",
      out_hist_title: "Recent Outbound Slips",
      in_title: "Inbound New Stock Lots (Expiry)",
      in_partner_lbl: "Supplier",
      in_items_lbl: "Inbound items:",
      in_pick_btn: "+ Select inbound items (with expiry)",
      in_detail_title: "Inbound Lot Details",
      in_submit_btn: "Confirm Inbound",
      in_hist_title: "Recent Inbound Slips",
      inv_title: "SKU Catalog & Stock",
      sku_add_btn: "+ Add SKU",
      ph_inv_search: "SKU or product name...",
      lots_hist_title: "Inbound / Outbound Slips",
      lots_fifo_title: "FIFO Lots & Stocktake",
      lots_csv_btn: "Export Lots CSV",
      ph_lot_search: "SKU, product, supplier...",
      exp_ok: "Valid",
      exp_soon: "Expiring Soon (<= 14d)",
      exp_expired: "Expired",
      sort_fifo: "SKU & FIFO Order",
      sort_exp: "Earliest Expiry",
      sort_qty: "Quantity Asc",
      lots_legend: "Inventory and lot balances automatically deduct when confirming FIFO Outbound.",
      audit_title: "System Audit Log",
      audit_sub: "Last 30 operational actions across orders, inventory, stocktake, and AI governance",
      kpi_chart_title: "Orders by Stage & Channel",
      kpi_restock_title: "Restock Recommendations",
      int_title: "Integrations & Webhooks",
      int_sub: "Manage AppSheet, Google Sheets, and Zalo Official Account connectors",
      reset_data_btn: "Reset Demo Data",
      ai_ops_title: "AI Governance, RAG, RBAC, Cache & Eval",
      ai_ops_sub: "Monitor 0-token savings (Router + Cache), Prompt Injection guard, System Prompt & Model Evaluation",
      ai_clear_cache_btn: "Clear AI Cache",
      ai_prompt_lbl: "AI System Prompt (leave blank for default)",
      ai_admin_ids_lbl: "ADMIN Zalo IDs (comma-separated)",
      ai_staff_ids_lbl: "STAFF Zalo IDs (comma-separated)",
      ai_ttl_lbl: "Cache TTL (sec)",
      ai_add_admin: "+ Bind ADMIN",
      ai_add_staff: "+ Bind STAFF",
      ai_save_btn: "Save AI & RBAC Settings",
      ai_eval_title: "Model Evaluation (14-Case Suite)",
      ai_eval_sub: "Benchmark Vietnamese NLU, RAG accuracy, Prompt Injection block, RBAC & Cache",
      ai_eval_fast_btn: "Fast Eval (Guardrail/Router)",
      ai_eval_live_btn: "Live LLM Eval (Groq)",
      kpi_avg_proc: "Avg Processing Time",
      kpi_on_time: "On-time Rate",
      kpi_avg_pick: "Avg Picking Time",
      kpi_shortage: "Shortage Rate",
      kpi_restock_cnt: "Restock Alerts",
      kpi_inout_tot: "Total Out / In Units",
      kpi_chart_stages: "Distribution by WMS Stage",
      kpi_chart_sources: "Distribution by Channel",
      stage_NEW: "New Orders",
      stage_CONFIRMED: "Confirmed",
      stage_PICKING: "Picking",
      stage_STAGING: "Staging",
      stage_COMPLETED: "Completed",
      status_NEW: "New",
      status_CONFIRMED: "Confirmed",
      status_PICKING: "Picking",
      status_STAGING: "Staging",
      status_COMPLETED: "Completed",
      status_CANCELLED: "Cancelled",
      next_NEW: "Accept",
      next_CONFIRMED: "Start Picking",
      next_PICKING: "Move to Staging",
      next_STAGING: "Complete",
      unassigned: "Unassigned",
      shortage_tag: "Shortage",
      btn_detail: "Details",
      btn_route_3d: "3D Route",
      btn_route_short: "Route",
      btn_issue_fifo: "FIFO Out",
      btn_issue_short: "Issue",
      empty_orders: "No orders match the current filter.",
      draft_empty: "No line items added yet.",
      stock_ok: "OK",
      short_prefix: "Short",
      zalo_kpi_orders: "Orders Shown",
      zalo_kpi_skus: "SKU Count",
      zalo_kpi_qty: "Total Units",
      zalo_scope_prefix: "Customer",
      zalo_scope_filtering: "Filtering by active chat customer",
      zalo_no_threads: "No conversations yet.",
      zalo_no_msgs: "No messages yet for",
      zalo_agg_empty: "No Zalo orders in current filter.",
      zalo_no_orders: "No orders found.",
      zalo_pick_none: "None",
      zalo_clear_empty_title: "No messages to clear",
      zalo_clear_title: "Clear conversation history",
      inv_kpi_skus: "Total SKUs",
      inv_kpi_skus_sub: "Dry-goods categories",
      inv_kpi_avail: "Available Stock",
      inv_kpi_avail_sub: "Physical on shelf",
      inv_kpi_resv: "Reserved for Orders",
      inv_kpi_resv_sub: "Deducted from available",
      inv_kpi_low: "Restock Needed (< Min)",
      inv_kpi_low_sub: "Click to filter",
      inv_exp_soon_frag: "near-expiry SKUs",
      inv_need_in: "Need",
      inv_near_min: "Near Min",
      inv_enough: "Healthy",
      inv_out_of_stock: "Out of stock",
      inv_cover_days: "Cover ~",
      inv_stable: "Stable",
      inv_days_left: "Left",
      inv_lots_cnt: "lots",
      inv_no_lot: "No active lot",
      inv_slot_prefix: "Slot",
      inv_weight_prefix: "Class",
      inv_on_shelf: "On shelf",
      inv_reserved_txt: "Reserved",
      inv_min_prefix: "Min",
      inv_vel_prefix: "Demand",
      inv_lead_prefix: "Lead",
      inv_view_lots: "Lots",
      inv_in_btn: "In",
      inv_edit_btn: "Edit",
      inv_del_btn: "Del",
      inv_empty: "No SKUs match your filter.",
      lot_opening: "Opening",
      lot_stocktake_btn: "Stocktake",
      hist_cancelled: "Cancelled",
      hist_active: "Active",
      hist_cancel_btn: "Void",
      hist_empty: "No slips recorded yet.",
      hist_kind_out: "Out",
      hist_kind_in: "In",
      unit_min: "min",
      unit_day: "d",
      kpi_chart_stage_NEW: "New",
      kpi_chart_stage_CONFIRMED: "Confirmed",
      kpi_chart_stage_PICKING: "Picking",
      kpi_chart_stage_STAGING: "Staging",
      kpi_chart_stage_COMPLETED: "Done",
      kpi_restock_empty: "All SKUs have healthy stock covering Lead Time.",
      ep_appsheet: "AppSheet Webhook (Orders)",
      ep_zalo: "Zalo OA Webhook (AI Agent)",
      ep_sheets: "Google Sheets Export (4 Tables)",
      ai_m_req: "Total AI Queries",
      ai_m_req_sub: "Since startup",
      ai_m_zero: "0-Token Savings",
      ai_m_zero_sub: "zero-token hits",
      ai_m_tok: "Tokens Used / Saved",
      ai_m_tok_sub: "Saved",
      ai_m_cache: "Live Cache",
      ai_m_cache_sub: "cache hits",
      ai_m_shield: "Injection / RBAC Guard",
      ai_m_shield_sub: "Security blocks",
      ai_m_lat: "Avg Latency",
      ai_m_lat_sub: "Response time",
      ai_prompt_ph: "Enter custom System Prompt...",
      ai_recent_ph: "-- Select recent Zalo contact --",
      ai_eval_empty: "No eval runs yet. Run Eval to verify all 14 benchmark cases.",
      ai_eval_fast: "Fast (Guardrail)",
      ai_eval_live: "Live LLM (Groq)",
      ai_eval_rpt_title: "Eval Result",
      ai_eval_pass: "passed",
      ai_eval_inj: "Injection Blocked",
      ai_eval_rbac: "RBAC",
      close_btn: "Close",
      btn_delete: "Delete",
      btn_edit_order: "Edit Order",
      btn_save_changes: "Save Changes",
      btn_cancel_edit: "Cancel Edit",
      zalo_sandbox_title: "Test AI Bot (Dev Sandbox)",
      zalo_sandbox_sub: "Test multi-turn ordering, RBAC, and Prompt Injection without cluttering the live CSKH inbox.",
      zalo_sandbox_clear: "Clear Test Chat",
      zalo_search_ph: "Search customer or Zalo ID...",
      zalo_send_hint: "Enter to send · Shift+Enter for new line · AI Bot runs automatically outside staff intervention",
      zalo_lbl_cust: "Customer:",
      zalo_lbl_status: "Status:",
      zalo_pick_cust_opt: "Pick customer…",
      zalo_need_staff_badge: "Staff Req.",
      zalo_handoff_prefix: "Human staff needed:",
      zalo_handoff_paused: "(AI Bot is paused for this chat)",
      zalo_handoff_resolve: "Resolved · Resume Bot",
      route_leg_fast: "Light · fast-moving (Racks 1–2)",
      route_leg_mid: "Medium weight (Racks 3–5)",
      route_leg_heavy: "Heavy · near dispatch gate (Rack 6)",
      route_btn_pan: "Overview",
      route_btn_top: "Top View",
      route_btn_front: "Entrance",
      route_btn_auto: "Auto-spin",
      route_summary_empty: "No route calculated yet.",
      webgl_mode_hint: "Left drag / 1-finger: Pan · Right drag / 2-finger: Orbit 360° · Scroll / Pinch: Zoom",
      th_prod_name: "Product",
      th_pos: "Location",
      th_aisle_side: "Aisle & Side",
      th_fifo_lot: "FIFO Lot",
      route_algo_optimal: "Held-Karp (Optimal)",
      out_pick_btn: "+ Pick Outbound Items",
      in_pick_btn: "+ Pick Inbound Items",
      out_draft_empty: "Outbound draft is empty.",
      out_preview_empty: "No lot allocation yet.",
      out_calculating: "Calculating FIFO lot allocation...",
      out_status_ok: "Valid",
      out_status_over: "Over Stock",
      in_draft_empty: "No inbound items in draft.",
      in_hist_empty: "No inbound receipts yet.",
      lots_hist_search_lbl: "Search Slip",
      lots_hist_kind_lbl: "Type",
      lots_kind_out: "Outbound Slips",
      lots_kind_in: "Inbound Slips",
      kpi_comp_title: "Completed Orders History",
      kpi_comp_sub: "Completed outbound orders moved from Dispatch board for KPI tracking and audit",
      kpi_comp_search_ph: "Search order ID, customer, SKU...",
      kpi_th_invoice: "Invoice",
      kpi_th_done_at: "Completed At",
      th_actions: "Actions",
      kpi_comp_empty_filter: "No completed orders match this search.",
      kpi_comp_empty: "No completed orders yet.",
      ai_eval_col_time: "Time",
      ai_eval_col_mode: "Mode",
      ai_eval_col_acc: "Accuracy",
      ai_eval_col_inj: "Injection Guard",
      ai_eval_col_lat: "Tokens / Avg Lat.",
      wms_draft_empty: "No items added yet.",
      sku_modal_new: "Add New Product (SKU)",
      sku_modal_edit: "Update SKU",
      sku_f_code: "SKU Code",
      sku_f_name: "Product Name",
      sku_f_cat: "Category",
      sku_f_unit: "Unit",
      sku_f_rack: "Rack",
      sku_f_level: "Level",
      sku_f_slot: "Slot",
      sku_f_weight: "Weight Class",
      sku_f_lt: "Lead Time (days)",
      sku_f_demand: "Demand / day",
      sku_f_safety: "Safety Stock",
      sku_f_min: "Min Threshold",
      sku_save_btn: "Save SKU",
      w_light: "Light",
      w_mid: "Medium",
      w_heavy: "Heavy",
      skulot_title: "FIFO Lot Details",
      skulot_th_order: "FIFO Order",
      skulot_th_id: "Lot ID",
      skulot_th_status: "Expiry Status",
      skulot_th_supplier: "Supplier",
      skulot_th_qty: "Rack Qty",
      skulot_inbound_btn: "+ Receive Lot for SKU",
      skulot_avail: "Available Stock",
      skulot_phys_resv: "Physical / Reserved",
      skulot_velocity: "Sales Rate & Coverage",
      skulot_empty: "No remaining stock lots on rack for this SKU.",
      assign_title: "Accept & Assign Staff",
      assign_user_lbl: "Assign to Staff",
      assign_note_lbl: "Dispatch Note (optional)",
      assign_note_ph: "e.g. Prioritize Racks 1-2 for early delivery...",
      assign_hint: "Assignee receives instant Web bell notification and Zalo Bot alert (if Zalo ID is linked).",
      assign_confirm_btn: "Confirm & Assign Order",
      assign_order_lbl: "Order",
      assign_items_lbl: "Items:",
      assign_dl_lbl: "Deadline:",
      assign_ch_lbl: "Channel:",
      zc_title: "Confirm Chat Deletion",
      zc_sub: "This action cannot be undone",
      zc_warn: "Note: Submitted WMS orders will remain intact; only message history and temporary draft will be removed.",
      zc_check_lbl: "I understand and confirm permanent deletion of this chat thread",
      zc_confirm_btn: "Confirm Delete Chat",
      notif_title: "Task Notifications",
      notif_sub: "New orders assigned to your account",
      notif_mark_all: "Mark all as read",
      lz_title: "Link Staff Zalo ID",
      lz_recent_lbl: "Quick-pick recent Bot sender",
      lz_uid_lbl: "Or enter/paste Zalo ID (leave blank to unlink)",
      lz_gen_desc: "Staff hasn't messaged Bot? Generate a 6-char code:",
      lz_gen_btn: "Get 6-char Code",
      lz_save_btn: "Save Zalo ID",
      od_title: "Order Details",
      od_lines_title: "Order Items & Planned FIFO Lots",
      od_th_qty: "Req. Qty",
      od_th_avail: "Available",
      od_th_fifo: "Planned FIFO Lots",
      od_th_actions: "Actions",
      od_add_line_btn: "+ Add Item",
      od_cust_lbl: "Customer / Recipient",
      od_phone_lbl: "Phone Number",
      od_addr_lbl: "Delivery Address",
      od_created_lbl: "Created At",
      od_dl_lbl: "Deadline",
      od_assignee_lbl: "Assignee",
      od_inv_lbl: "Outbound Invoice",
      od_notes_lbl: "Notes",
      od_no_inv: "Not issued",
      od_step_new: "New",
      od_step_conf: "Confirmed",
      od_step_pick: "Picking",
      od_step_stage: "Staging",
      od_step_done: "Completed",
      st_title: "Lot Stocktake",
      st_qty_lbl: "Actual Count",
      st_reason_lbl: "Reason",
      st_save_btn: "Update Stock",
      bp_title_def: "Bulk Item Picker",
      bp_sub_def: "Check products, set quantities, and add them to the slip in one step",
      bp_title_in: "Bulk Inbound Item Picker",
      bp_sub_in: "Check products, assign expiry dates & quantities, and add to receipt",
      bp_title_out: "Bulk FIFO Outbound Picker",
      bp_sub_out: "Check products, verify available stock, and add to outbound slip",
      bp_title_wms: "Bulk Order Item Picker",
      bp_sub_wms: "Check items for this order; stock will be reserved automatically",
      bp_search_ph: "Search SKU or name (e.g. rice, milk, HK051)...",
      bp_sel_all: "Select All",
      bp_clr_all: "Clear All",
      bp_selected_lbl: "Selected:",
      bp_item_unit: "items",
      bp_common_exp: "Batch Expiry Date:",
      bp_apply_btn: "Apply",
      bp_th_pos: "Rack Location",
      bp_col_avail: "Available",
      bp_col_curr: "Current Stock",
      bp_total_qty_lbl: "Total Qty:",
      bp_confirm_btn: "Add to Slip",
      prof_title: "User Profile & Permissions",
      prof_sub: "Role hierarchy and warehouse team directory",
      prof_account: "Account:",
      prof_role: "Role:",
      prof_ws: "Warehouse:",
      prof_role_admin: "Administrator (Admin)",
      prof_role_staff: "Warehouse Staff (Staff)",
      prof_role_viewer: "Supervisor (Viewer)",
      prof_zalo_sec: "Personal Zalo Link (Order Alerts & Bot RBAC)",
      prof_zalo_linked: "Linked Zalo ID:",
      prof_zalo_unlinked: "Not linked yet — generate a 6-char code and send it to BatchFlow Bot",
      prof_zalo_change: "Change Linked Zalo",
      prof_zalo_get_code: "Get Link Code",
      prof_perm_sec: "Role Permissions",
      prof_pw_sec: "Change Password",
      prof_pw_cur: "Current Password",
      prof_pw_new: "New Password (≥ 8 chars)",
      prof_pw_btn: "Update Password",
      prof_users_sec: "Warehouse Staff",
      prof_th_user: "Username",
      prof_th_name: "Full Name",
      prof_th_role: "Role",
      prof_th_open: "Open Orders",
      prof_th_zalo: "Zalo ID",
      prof_th_status: "Status",
      prof_th_admin: "Actions",
      prof_st_act: "Active",
      prof_st_locked: "Locked",
      prof_btn_zalo: "Link Zalo",
      prof_btn_pw: "Reset PW",
      prof_btn_lock: "Lock",
      prof_btn_unlock: "Unlock",
      prof_create_sec: "+ Create New Staff Account",
      prof_nu_user: "Username",
      prof_nu_name: "Full Name",
      prof_nu_pw: "Initial Password",
      prof_nu_role: "Role",
      prof_nu_zalo: "Zalo ID (optional)",
      prof_nu_pick: "Quick-pick from recent Bot senders",
      prof_nu_pick_opt: "-- Pick recent Bot sender --",
      prof_nu_phone: "Phone",
      prof_nu_btn: "Create Account",
      prof_backup_btn: "Download DB Backup (.db)",
      prof_demo_sec: "Account Switcher (Demo Mode)",
      prof_logged_in: "Signed in",
      prof_switch_btn: "Switch",
      prof_reset_title: "Reset Demo Data",
      prof_reset_sub: "Restore 55 SKUs, initial FIFO lots, and clear test orders",
      prof_reset_btn: "Reset Data",
      prof_perm_a1: "Full permissions to create, approve, edit, and cancel orders",
      prof_perm_a2: "Edit and maintain SKU catalog and stock thresholds",
      prof_perm_a3: "Execute FIFO outbound and issue delivery slips",
      prof_perm_a4: "Manage and toggle external Webhook & AI integrations",
      prof_perm_a5: "View and export all KPI reports and audit history",
      prof_perm_s1: "Create, accept, and edit open orders",
      prof_perm_s2: "Pick items following 3D warehouse routing",
      prof_perm_s3: "Complete FIFO outbound and receive new inbound lots",
      prof_perm_s4: "Perform lot stocktakes and adjust physical counts",
      prof_perm_v1: "View orders and dispatch stage status",
      prof_perm_v2: "View 3D warehouse routing twin",
      prof_perm_v3: "Inspect FIFO lots, stock levels, and KPI dashboards",
      prof_perm_v4: "Read-only access; cannot modify warehouse data",
      inv_all_cats: "All categories",
      wms_bulk_orders_btn: "+ Bulk Orders / CSV",
      wms_search_ph: "Search order, customer, SKU...",
      wms_create_wave_btn: "Split Multi-Picker Wave",
      route_wave_split_btn: "Split Multi-Picker",
      route_compare_btn: "Compare 3 Algorithms",
      th_picker_qty: "Picker · Qty",
      bo_title: "Load Hundreds of Orders (Batch / CSV)",
      bo_sub: "Generate 50–500 test orders in one click or import batches from CSV",
      bo_demo_sec: "1. Quick Batch Order Generator (Wave Stress Test)",
      bo_count_lbl: "Number of orders",
      bo_replenish_lbl: "Auto-replenish FIFO lots if stock is low (ensures 100% Wave completion)",
      bo_gen_btn: "Generate Batch Orders",
      bo_csv_sec: "2. Batch CSV Import",
      bo_sample_btn: "Download Sample CSV",
      bo_csv_hint: "Columns: order_id,customer_name,customer_phone,delivery_address,sku,quantity,source",
      bo_import_btn: "Import Order Batch",
      wc_title: "Split Wave Picking Across Pickers",
      wc_name_lbl: "Wave Name",
      wc_mode_lbl: "Splitting Strategy",
      wc_mode_zone: "Zone Picking — Split by Rack Zones (zero overlap)",
      wc_mode_batch: "Batch Picking — Split by Order Clusters (full orders per picker)",
      wc_algo_lbl: "Routing Algorithm",
      wc_pickers_lbl: "Select Participating Pickers (up to 6 parallel pickers):",
      wc_preview_btn: "Preview & Benchmark 3 Algorithms",
      wc_submit_btn: "Assign Pickers & Open 3D",
      wc_seed_pickers_btn: "+ Quick-Create 3 Pickers (picker1..3)",
      wc_add_picker_btn: "+ Add Picker",
      wc_new_user_ph: "Username (e.g. picker4)",
      wc_new_name_ph: "Full name",
    },
    zh: {
      login_sub: "FIFO 库存与订单调度",
      login_title: "登录系统",
      login_user_lbl: "用户名",
      login_user_ph: "请输入用户名",
      login_pass_lbl: "密码",
      login_pass_ph: "请输入密码",
      login_remember: "保持登录 (30天)",
      login_btn: "登录",
      login_demo: "演示账号：",
      pub_track_toggle: "客户查询？免登录查看订单进度",
      pub_order_lbl: "订单编号",
      pub_phone_lbl: "下单手机号（或后4位）",
      pub_track_btn: "查询进度",
      nav_group_ops: "运营调度",
      nav_group_wh: "仓储作业",
      nav_group_sys: "分析与系统",
      tab_wms: "订单调度",
      tab_zalo: "Zalo OA 订单",
      tab_routing: "3D 货位与路径",
      tab_outbound: "出库管理",
      tab_inbound: "入库管理",
      tab_inventory: "库存与 SKU",
      tab_lots: "FIFO 批次与单据",
      tab_kpi: "KPI 报表",
      tab_integrations: "集成与 AI 管理",
      mnav_wms: "订单",
      mnav_zalo: "Zalo OA",
      mnav_inv: "库存",
      mnav_route: "路线",
      mnav_more: "菜单",
      m_tools_lang: "语言",
      m_tools_theme: "浅色/深色",
      boot_loading_title: "正在连接系统",
      boot_loading_sub: "正在验证登录状态并加载仓储数据...",
      boot_offline_title: "无网络连接",
      boot_offline_desc: "当前设备处于离线状态，请检查 Wi-Fi 或移动网络后重试。",
      boot_timeout_title: "连接超时",
      boot_timeout_desc: "网络不稳定或服务器响应缓慢，请重试。",
      boot_server_title: "服务器暂时不可用",
      boot_server_desc: "暂时无法从服务器获取数据，请稍后重试。",
      net_retry_btn: "立即重试",
      boot_to_login: "前往登录页",
      net_banner_offline: "网络已断开 · 当前页面数据已保留，恢复联网后将自动同步。",
      net_banner_server: "服务器连接异常 · 新操作可能需要重试提交。",
      net_back_online: "网络已恢复 · 正在同步最新数据...",
      sys_online: "系统在线",
      logout_btn: "退出登录",
      refresh_btn: "刷新数据",
      excel_btn: "导出 Excel / Sheets",
      cancel_btn: "取消",
      clear_draft_btn: "清空草稿",
      export_csv: "导出 CSV",
      filter_all: "全部",
      filter_mine: "我的订单",
      filter_open: "处理中",
      filter_done: "已完成",
      lbl_search: "搜索",
      lbl_cat: "商品分类",
      lbl_rack: "货架",
      lbl_under_min: "仅看低于安全库存",
      lbl_sort: "排序",
      th_order_id: "订单号",
      th_channel: "渠道",
      th_customer: "客户",
      th_details: "商品明细",
      th_deadline: "交期",
      th_assignee: "处理人",
      th_status: "状态",
      th_actions: "操作",
      th_item_name: "商品名称",
      th_order_cnt: "订单数",
      th_total_qty: "订购总量",
      th_avail: "可用库存",
      th_shortage: "缺口",
      th_items: "商品列表",
      th_out_qty: "出库数量",
      th_check: "库存校验",
      th_slip_id: "单据编号",
      th_time: "时间",
      th_supplier: "供应商",
      th_qty: "数量",
      th_expiry: "有效期",
      th_sku_item: "SKU / 商品",
      th_rack_loc: "货架库位",
      th_min_cmp: "库存预警",
      th_velocity: "日均销量",
      th_fifo_exp: "最近 FIFO 效期",
      th_type: "类型",
      th_partner: "客户 / 供应商",
      th_actor: "操作人",
      th_lot: "批次",
      th_received_at: "入库日期",
      th_lot_qty: "批次余量",
      th_stocktake: "盘点",
      th_account: "账号",
      th_action: "操作",
      th_target: "对象",
      th_detail: "内容",
      th_stock: "当前库存",
      th_need_in: "建议补货",
      wms_list_title: "订单列表",
      wms_new_order_btn: "+ 新建出库单",
      wms_batch_route: "批量规划拣货路径",
      wms_create_title: "创建出库订单",
      wms_cust_lbl: "客户名称",
      wms_cust_ph: "门店或客户名称",
      wms_src_lbl: "接单渠道",
      src_web: "线下/网页直录",
      src_phone: "电话接单",
      src_store: "门店自提",
      wms_dl_lbl: "交期（小时）",
      wms_items_lbl: "订购商品：",
      wms_pick_btn: "+ 选择商品加入订单",
      wms_save_btn: "保存订单",
      wms_sync_note: "来自 AppSheet 或 Zalo OA 的订单会通过 Webhook 实时同步到列表。",
      zalo_chat_title: "Zalo OA 对话",
      zalo_new_btn: "+ 新客户",
      zalo_clear_btn: "清空对话",
      zalo_sku_ph: "快速检索 SKU（如：牛奶、咖啡、HK051）...",
      zalo_sim_role_lbl: "模拟权限 (RBAC)",
      zalo_role_auto: "按账号 / Zalo ID",
      zalo_role_cust: "普通客户",
      zalo_role_staff: "仓管员 (Staff)",
      zalo_role_admin: "管理员 (Admin)",
      zalo_msg_lbl: "消息内容",
      zalo_msg_ph: "输入下单内容或查询订单进度...",
      zalo_samp_order: "自然语言下单",
      zalo_samp_sku: "查 SKU",
      zalo_samp_track: "查进度",
      zalo_samp_kpi: "查 KPI (RBAC)",
      zalo_samp_inj: "注入攻击测试",
      zalo_send_real: "发送到真实 Zalo",
      zalo_test_btn: "测试 AI 机器人",
      zalo_orders_title: "Zalo 订单汇总与明细",
      zalo_scope_all: "全部客户",
      zalo_scope_cur: "当前对话客户",
      zalo_st_all: "全部状态",
      zalo_st_open: "未完成",
      zalo_route_btn: "一键合单拣货路径",
      zalo_each_order: "Zalo 订单明细",
      routing_title: "6 货架布局与拣货路径",
      route_algo_lbl: "路径算法",
      route_view_lbl: "视图模式",
      route_view_3d: "3D 自由视角",
      route_view_2d: "2D 平面图",
      route_view_iso: "3D 等轴测",
      route_pick_orders_lbl: "按订单快速勾选：",
      route_show_closed: "显示已完结",
      route_sel_all: "全选未完结",
      route_clear: "清空",
      route_add_btn: "+ 添加单品",
      route_calc_btn: "计算 3D 路径",
      out_title: "按单 FIFO 出库",
      out_partner_lbl: "客户 / 领料部门",
      out_order_lbl: "关联 WMS 订单（可选）",
      out_items_lbl: "出库商品：",
      out_pick_btn: "+ 批量选择出库商品",
      out_detail_title: "出库单明细",
      out_submit_btn: "确认 FIFO 出库",
      out_hist_title: "最近出库单",
      in_title: "新批次入库（效期管理）",
      in_partner_lbl: "供应商",
      in_items_lbl: "入库商品：",
      in_pick_btn: "+ 批量选择入库商品（含效期）",
      in_detail_title: "入库批次明细",
      in_submit_btn: "确认入库",
      in_hist_title: "最近入库单",
      inv_title: "SKU 目录与可用库存",
      sku_add_btn: "+ 新增 SKU",
      ph_inv_search: "SKU 编码或品名...",
      lots_hist_title: "出入库单据记录",
      lots_fifo_title: "FIFO 批次与盘点",
      lots_csv_btn: "导出批次 CSV",
      ph_lot_search: "SKU、商品、供应商...",
      exp_ok: "有效期内",
      exp_soon: "临期 (<= 14天)",
      exp_expired: "已过期",
      sort_fifo: "SKU 与 FIFO 顺序",
      sort_exp: "最早到期优先",
      sort_qty: "数量升序",
      lots_legend: "确认 FIFO 出库后，对应批次和可用库存会自动扣减。",
      audit_title: "系统操作日志",
      audit_sub: "最近 30 条订单、出入库、盘点及 AI 配置审计记录",
      kpi_chart_title: "订单阶段与渠道统计",
      kpi_restock_title: "补货建议 (Restock)",
      int_title: "外部集成与 Webhook",
      int_sub: "管理 AppSheet、Google Sheets 与 Zalo OA 连接配置",
      reset_data_btn: "重置演示数据",
      ai_ops_title: "AI 治理、RAG、权限、缓存与模型评测",
      ai_ops_sub: "监控零 Token 节省率、防提示词注入、系统提示词与模型评测套件",
      ai_clear_cache_btn: "清空 AI 缓存",
      ai_prompt_lbl: "AI 系统提示词（留空使用系统默认）",
      ai_admin_ids_lbl: "ADMIN 权限 Zalo ID（逗号分隔）",
      ai_staff_ids_lbl: "STAFF 权限 Zalo ID（逗号分隔）",
      ai_ttl_lbl: "缓存过期秒数 (TTL)",
      ai_add_admin: "+ 绑定 ADMIN",
      ai_add_staff: "+ 绑定 STAFF",
      ai_save_btn: "保存 AI 与权限配置",
      ai_eval_title: "模型评测（14 项标准用例）",
      ai_eval_sub: "对比越南语理解、RAG 准确性、防注入、RBAC 权限和缓存命中率",
      ai_eval_fast_btn: "快速评测（路由/护栏）",
      ai_eval_live_btn: "实时 LLM 评测 (Groq)",
      kpi_avg_proc: "平均处理耗时",
      kpi_on_time: "按时完成率",
      kpi_avg_pick: "平均拣货耗时",
      kpi_shortage: "缺货订单率",
      kpi_restock_cnt: "补货预警 SKU",
      kpi_inout_tot: "累计出库 / 入库",
      kpi_chart_stages: "WMS 各环节订单分布",
      kpi_chart_sources: "各接单渠道分布",
      stage_NEW: "新订单",
      stage_CONFIRMED: "已接单",
      stage_PICKING: "拣货中 (Picking)",
      stage_STAGING: "待发区集中",
      stage_COMPLETED: "已完成出库",
      status_NEW: "新订单",
      status_CONFIRMED: "已接单",
      status_PICKING: "拣货中",
      status_STAGING: "待发区",
      status_COMPLETED: "已完成",
      status_CANCELLED: "已取消",
      next_NEW: "接单",
      next_CONFIRMED: "开始拣货",
      next_PICKING: "移至待发区",
      next_STAGING: "完成出库",
      unassigned: "未分配",
      shortage_tag: "缺货",
      btn_detail: "详情",
      btn_route_3d: "3D 路径",
      btn_route_short: "路径",
      btn_issue_fifo: "FIFO 出库",
      btn_issue_short: "出库",
      empty_orders: "暂无符合筛选条件的订单。",
      draft_empty: "暂未添加商品明细。",
      stock_ok: "充足",
      short_prefix: "缺",
      zalo_kpi_orders: "显示订单",
      zalo_kpi_skus: "SKU 种类",
      zalo_kpi_qty: "订购总量",
      zalo_scope_prefix: "客户",
      zalo_scope_filtering: "当前仅显示左侧对话客户订单",
      zalo_no_threads: "暂无对话。",
      zalo_no_msgs: "暂无该客户的聊天记录",
      zalo_agg_empty: "当前筛选范围内无 Zalo 订单。",
      zalo_no_orders: "暂无订单。",
      zalo_pick_none: "未选择",
      zalo_clear_empty_title: "暂无可清空的消息",
      zalo_clear_title: "清空历史对话",
      inv_kpi_skus: "SKU 总数",
      inv_kpi_skus_sub: "干货商品分类",
      inv_kpi_avail: "当前可售库存",
      inv_kpi_avail_sub: "货架实物",
      inv_kpi_resv: "在途订单预占",
      inv_kpi_resv_sub: "已从可用库存扣除",
      inv_kpi_low: "需补货 (< 安全库存)",
      inv_kpi_low_sub: "点击快速筛选",
      inv_exp_soon_frag: "个临期 SKU",
      inv_need_in: "需补",
      inv_near_min: "接近下限",
      inv_enough: "库存充足",
      inv_out_of_stock: "已售罄",
      inv_cover_days: "可售约",
      inv_stable: "稳定",
      inv_days_left: "余",
      inv_lots_cnt: "批",
      inv_no_lot: "暂无批次",
      inv_slot_prefix: "库位",
      inv_weight_prefix: "规格",
      inv_on_shelf: "货架实物",
      inv_reserved_txt: "预占",
      inv_min_prefix: "安全下限",
      inv_vel_prefix: "日销",
      inv_lead_prefix: "交期",
      inv_view_lots: "批次",
      inv_in_btn: "入库",
      inv_edit_btn: "编辑",
      inv_del_btn: "删除",
      inv_empty: "没有符合条件的 SKU。",
      lot_opening: "期初",
      lot_stocktake_btn: "盘点 / 报损",
      hist_cancelled: "已作废",
      hist_active: "有效",
      hist_cancel_btn: "撤销/退回",
      hist_empty: "暂无出入库单据。",
      hist_kind_out: "出库",
      hist_kind_in: "入库",
      unit_min: "分钟",
      unit_day: "天",
      kpi_chart_stage_NEW: "新单",
      kpi_chart_stage_CONFIRMED: "已接单",
      kpi_chart_stage_PICKING: "拣货",
      kpi_chart_stage_STAGING: "待发",
      kpi_chart_stage_COMPLETED: "完成",
      kpi_restock_empty: "所有 SKU 库存均满足提前期需求。",
      ep_appsheet: "AppSheet Webhook（接单）",
      ep_zalo: "Zalo OA Webhook（AI 代理）",
      ep_sheets: "Google Sheets 数据导出（4 张表）",
      ai_m_req: "AI 总请求数",
      ai_m_req_sub: "自启动以来",
      ai_m_zero: "零 Token 节省率",
      ai_m_zero_sub: "次零消耗命中",
      ai_m_tok: "已用 / 节省 Token",
      ai_m_tok_sub: "节省约",
      ai_m_cache: "活跃缓存条目",
      ai_m_cache_sub: "次重复命中",
      ai_m_shield: "防注入 / RBAC 拦截",
      ai_m_shield_sub: "安全防护次数",
      ai_m_lat: "平均响应延迟",
      ai_m_lat_sub: "处理耗时",
      ai_prompt_ph: "输入自定义系统提示词...",
      ai_recent_ph: "-- 选择近期给 Bot 发消息的 Zalo 联系人 --",
      ai_eval_empty: "暂无模型评测记录，请点击评测按钮测试 14 项标准用例。",
      ai_eval_fast: "快速（路由护栏）",
      ai_eval_live: "实时 LLM (Groq)",
      ai_eval_rpt_title: "评测结果",
      ai_eval_pass: "通过",
      ai_eval_inj: "防注入拦截",
      ai_eval_rbac: "权限校验",
      close_btn: "关闭",
      btn_delete: "删除",
      btn_edit_order: "编辑订单",
      btn_save_changes: "保存修改",
      btn_cancel_edit: "取消编辑",
      zalo_sandbox_title: "AI 机器人沙盒测试 (Dev)",
      zalo_sandbox_sub: "测试多轮下单、RBAC 权限及提示词注入防护，不影响主客服收件箱。",
      zalo_sandbox_clear: "清空测试记录",
      zalo_search_ph: "搜索客户名称或 Zalo ID...",
      zalo_send_hint: "Enter 发送 · Shift+Enter 换行 · 人工未接管时 AI 自动回复",
      zalo_lbl_cust: "客户：",
      zalo_lbl_status: "状态：",
      zalo_pick_cust_opt: "选择特定客户…",
      zalo_need_staff_badge: "需人工",
      zalo_handoff_prefix: "需要人工客服处理：",
      zalo_handoff_paused: "（该会话已暂停 AI 自动回复）",
      zalo_handoff_resolve: "已处理 · 恢复 Bot",
      route_leg_fast: "轻货 · 高周转 (1–2号货架)",
      route_leg_mid: "中重货物 (3–5号货架)",
      route_leg_heavy: "重货 · 近出货口 (6号货架)",
      route_btn_pan: "全景视图",
      route_btn_top: "俯视图",
      route_btn_front: "入口视角",
      route_btn_auto: "自动旋转",
      route_summary_empty: "尚未计算拣货路径。",
      webgl_mode_hint: "左键/单指：平移仓库 · 右键/双指：360°旋转 · 滚轮/双指缩放",
      th_prod_name: "商品名称",
      th_pos: "货位",
      th_aisle_side: "巷道与朝向",
      th_fifo_lot: "FIFO 批次",
      route_algo_optimal: "Held-Karp (最优路径)",
      out_pick_btn: "+ 批量选择出库商品",
      in_pick_btn: "+ 批量选择入库商品",
      out_draft_empty: "出库草稿单为空。",
      out_preview_empty: "暂无 FIFO 批次分配。",
      out_calculating: "正在计算 FIFO 批次分配...",
      out_status_ok: "可用",
      out_status_over: "超库存",
      in_draft_empty: "暂无待入库商品。",
      in_hist_empty: "暂无入库单据。",
      lots_hist_search_lbl: "搜索单据",
      lots_hist_kind_lbl: "单据类型",
      lots_kind_out: "出库单",
      lots_kind_in: "入库单",
      kpi_comp_title: "已完成订单历史",
      kpi_comp_sub: "已出库完成的订单自动归档至此，方便 KPI 对账与溯源",
      kpi_comp_search_ph: "搜索订单号、客户、SKU...",
      kpi_th_invoice: "出库单号",
      kpi_th_done_at: "完成时间",
      th_actions: "操作",
      kpi_comp_empty_filter: "没有匹配的已完成订单。",
      kpi_comp_empty: "暂无已完成出库订单。",
      ai_eval_col_time: "时间",
      ai_eval_col_mode: "模式",
      ai_eval_col_acc: "准确率",
      ai_eval_col_inj: "防注入",
      ai_eval_col_lat: "Token / 平均延迟",
      wms_draft_empty: "尚未添加商品。",
      sku_modal_new: "新增商品 (SKU)",
      sku_modal_edit: "更新 SKU",
      sku_f_code: "SKU 编码",
      sku_f_name: "商品名称",
      sku_f_cat: "商品分类",
      sku_f_unit: "单位",
      sku_f_rack: "货架",
      sku_f_level: "层数",
      sku_f_slot: "格位",
      sku_f_weight: "重量等级",
      sku_f_lt: "采购提前期 (天)",
      sku_f_demand: "日均销量",
      sku_f_safety: "安全库存",
      sku_f_min: "最低补货线 Min",
      sku_save_btn: "保存 SKU",
      w_light: "轻货",
      w_mid: "中重",
      w_heavy: "重货",
      skulot_title: "FIFO 批次详情",
      skulot_th_order: "出库顺序",
      skulot_th_id: "批次号",
      skulot_th_status: "效期状态",
      skulot_th_supplier: "供应商",
      skulot_th_qty: "架存数量",
      skulot_inbound_btn: "+ 为该商品入库",
      skulot_avail: "可用库存",
      skulot_phys_resv: "在架 / 已预留",
      skulot_velocity: "动销速率与可售天数",
      skulot_empty: "该 SKU 货架上暂无剩余批次库存。",
      assign_title: "接单并指派处理人",
      assign_user_lbl: "指派给员工",
      assign_note_lbl: "调度备注（可选）",
      assign_note_ph: "例如：优先拣选 1–2 号货架早送...",
      assign_hint: "被指派人员将收到系统响铃通知与 Zalo Bot 提醒（若已绑定 Zalo ID）。",
      assign_confirm_btn: "确认接单并指派",
      assign_order_lbl: "订单",
      assign_items_lbl: "商品：",
      assign_dl_lbl: "截止时间：",
      assign_ch_lbl: "渠道：",
      zc_title: "确认删除对话",
      zc_sub: "此操作不可撤销",
      zc_warn: "注意：已提交至系统的正式订单将保留，仅清除消息记录与临时草稿。",
      zc_check_lbl: "我已了解并确认永久删除该段对话",
      zc_confirm_btn: "确认删除记录",
      notif_title: "工作通知",
      notif_sub: "指派给当前账号的新增订单提醒",
      notif_mark_all: "全部标为已读",
      lz_title: "绑定员工 Zalo ID",
      lz_recent_lbl: "快速选择近期联系 Bot 的人员",
      lz_uid_lbl: "或输入/粘贴 Zalo ID（留空则解绑）",
      lz_gen_desc: "员工尚未联系过 Bot？生成 6 位绑定码发送给 Bot：",
      lz_gen_btn: "获取 6 位绑定码",
      lz_save_btn: "保存 Zalo ID",
      od_title: "订单详情",
      od_lines_title: "商品明细与预计 FIFO 批次",
      od_th_qty: "下单数量",
      od_th_avail: "可用库存",
      od_th_fifo: "预计 FIFO 分配",
      od_th_actions: "操作",
      od_add_line_btn: "+ 添加商品",
      od_cust_lbl: "客户 / 收货人",
      od_phone_lbl: "联系电话",
      od_addr_lbl: "收货地址",
      od_created_lbl: "创建时间",
      od_dl_lbl: "截止时间",
      od_assignee_lbl: "处理人员",
      od_inv_lbl: "出库单号",
      od_notes_lbl: "备注",
      od_no_inv: "尚未出库",
      od_step_new: "新单",
      od_step_conf: "已接单",
      od_step_pick: "拣货中",
      od_step_stage: "待发区",
      od_step_done: "已完成",
      st_title: "批次盘点",
      st_qty_lbl: "实际盘点数量",
      st_reason_lbl: "调整原因",
      st_save_btn: "更新库存",
      bp_title_def: "批量选择商品",
      bp_sub_def: "勾选商品、输入数量并一键加入单据",
      bp_title_in: "批量选择入库商品",
      bp_sub_in: "勾选商品、设置效期与数量并批量添加",
      bp_title_out: "批量选择 FIFO 出库商品",
      bp_sub_out: "勾选出库商品并核对可用库存",
      bp_title_wms: "批量选择下单商品",
      bp_sub_wms: "勾选商品加入订单，系统自动锁定库存",
      bp_search_ph: "按 SKU 或商品名称搜索（如 HK051）...",
      bp_sel_all: "全选",
      bp_clr_all: "清空选择",
      bp_selected_lbl: "已选：",
      bp_item_unit: "项商品",
      bp_common_exp: "统一设置效期：",
      bp_apply_btn: "应用",
      bp_th_pos: "货架位置",
      bp_col_avail: "可用库存",
      bp_col_curr: "当前库存",
      bp_total_qty_lbl: "总数量：",
      bp_confirm_btn: "加入单据",
      prof_title: "个人资料与权限管理",
      prof_sub: "账号角色层级与仓库团队成员列表",
      prof_account: "账号：",
      prof_role: "角色：",
      prof_ws: "所属仓库：",
      prof_role_admin: "管理员 (Admin)",
      prof_role_staff: "仓库员工 (Staff)",
      prof_role_viewer: "监控员 (Viewer)",
      prof_zalo_sec: "个人 Zalo 绑定（接收派单提醒与 Bot 权限）",
      prof_zalo_linked: "已绑定 Zalo ID：",
      prof_zalo_unlinked: "尚未绑定 Zalo — 生成 6 位绑定码并私聊发送给 BatchFlow Bot 即可完成绑定",
      prof_zalo_change: "更换绑定 Zalo",
      prof_zalo_get_code: "获取 6 位绑定码",
      prof_perm_sec: "角色权限明细",
      prof_pw_sec: "修改个人密码",
      prof_pw_cur: "当前密码",
      prof_pw_new: "新密码（≥ 8 位）",
      prof_pw_btn: "更新密码",
      prof_users_sec: "仓库人员列表",
      prof_th_user: "用户名",
      prof_th_name: "姓名",
      prof_th_role: "角色",
      prof_th_open: "待办订单",
      prof_th_zalo: "Zalo ID",
      prof_th_status: "状态",
      prof_th_admin: "管理操作",
      prof_st_act: "正常",
      prof_st_locked: "已停用",
      prof_btn_zalo: "绑定 Zalo",
      prof_btn_pw: "改密",
      prof_btn_lock: "停用",
      prof_btn_unlock: "启用",
      prof_create_sec: "+ 新建员工账号",
      prof_nu_user: "登录用户名",
      prof_nu_name: "姓名",
      prof_nu_pw: "初始密码",
      prof_nu_role: "角色",
      prof_nu_zalo: "Zalo ID（可选）",
      prof_nu_pick: "从近期 Bot 联系人快速选择",
      prof_nu_pick_opt: "-- 选择近期给 Bot 发消息的联系人 --",
      prof_nu_phone: "手机号",
      prof_nu_btn: "创建账号",
      prof_backup_btn: "下载数据库备份 (.db)",
      prof_demo_sec: "切换体验账号（演示模式）",
      prof_logged_in: "当前登录",
      prof_switch_btn: "切换",
      prof_reset_title: "重置演示数据 (Reset Data)",
      prof_reset_sub: "恢复初始 55 个 SKU 与批次库存并清空测试订单",
      prof_reset_btn: "重置数据",
      prof_perm_a1: "拥有创建、审批、编辑及取消订单的全部权限",
      prof_perm_a2: "维护商品 SKU 目录及最低补货阈值",
      prof_perm_a3: "执行 FIFO 出库并开具出库单据",
      prof_perm_a4: "配置与启停 Webhook 及 AI 集成端口",
      prof_perm_a5: "查看与导出全部 KPI 报表及审计日志",
      prof_perm_s1: "创建、接单及编辑处理中的订单",
      prof_perm_s2: "按 3D 仓库路径执行拣货作业",
      prof_perm_s3: "执行 FIFO 出库与新批次商品入库",
      prof_perm_s4: "执行批次盘点与实际库存调整",
      prof_perm_v1: "查看订单列表与各环节调度状态",
      prof_perm_v2: "查看 3D 仓库数字孪生与拣货路径",
      prof_perm_v3: "查询库存、FIFO 效期与 KPI 统计报表",
      prof_perm_v4: "仅限只读查看，不可修改仓库数据",
      inv_all_cats: "所有商品分类",
      wms_bulk_orders_btn: "+ 批量生成 / 导入CSV",
      wms_search_ph: "搜索订单号、客户、SKU...",
      wms_create_wave_btn: "多人波次拣货 (Wave)",
      route_wave_split_btn: "分配多拣货员",
      route_compare_btn: "对比 3 种算法",
      th_picker_qty: "拣货员 · 数量",
      bo_title: "批量导入数百笔订单 (Batch / CSV)",
      bo_sub: "一键生成 50–500 笔仿真订单或从 CSV 批量导入测试波次拣货",
      bo_demo_sec: "1. 快速生成仿真订单波次",
      bo_count_lbl: "生成订单数量",
      bo_replenish_lbl: "库存不足时自动补充 FIFO 效期批次",
      bo_gen_btn: "立即生成批量订单",
      bo_csv_sec: "2. CSV 批量导入",
      bo_sample_btn: "下载 CSV 示例",
      bo_csv_hint: "列格式: order_id,customer_name,customer_phone,delivery_address,sku,quantity,source",
      bo_import_btn: "导入订单数据",
      wc_title: "创建多拣货员波次任务 (Wave Picking)",
      wc_name_lbl: "波次名称",
      wc_mode_lbl: "分单策略",
      wc_mode_zone: "Zone Picking — 按货架分区拣货（互不干扰）",
      wc_mode_batch: "Batch Picking — 按订单簇聚合拣货",
      wc_algo_lbl: "路径优化算法",
      wc_pickers_lbl: "选择参与拣货员（最多 6 人并行）：",
      wc_preview_btn: "预览分区并对比 3 种算法",
      wc_submit_btn: "派发任务并查看 3D",
      wc_seed_pickers_btn: "+ 一键创建 3 名拣货员 (picker1..3)",
      wc_add_picker_btn: "+ 添加拣货员",
      wc_new_user_ph: "用户名 (如 picker4)",
      wc_new_name_ph: "姓名",
    },
    fr: {
      login_sub: "Stocks FIFO & Logistique",
      login_title: "Connexion à l'espace",
      login_user_lbl: "Identifiant",
      login_user_ph: "Entrez votre identifiant",
      login_pass_lbl: "Mot de passe",
      login_pass_ph: "Entrez votre mot de passe",
      login_remember: "Rester connecté (30 jours)",
      login_btn: "Se connecter",
      login_demo: "Comptes démo :",
      pub_track_toggle: "Client ? Suivre votre commande (sans connexion)",
      pub_order_lbl: "N° de commande",
      pub_phone_lbl: "Téléphone (ou 4 derniers chiffres)",
      pub_track_btn: "Vérifier l'état",
      nav_group_ops: "Opérations",
      nav_group_wh: "Entrepôt",
      nav_group_sys: "Analyses & Système",
      tab_wms: "Commandes WMS",
      tab_zalo: "Commandes Zalo OA",
      tab_routing: "Plan 3D & Trajet",
      tab_outbound: "Sortie de stock",
      tab_inbound: "Entrée de stock",
      tab_inventory: "Inventaire & SKU",
      tab_lots: "Lots FIFO & Factures",
      tab_kpi: "Rapports KPI",
      tab_integrations: "Intégrations & IA",
      mnav_wms: "Commandes",
      mnav_zalo: "Zalo OA",
      mnav_inv: "Stock",
      mnav_route: "Trajet",
      mnav_more: "Menu",
      m_tools_lang: "Langue",
      m_tools_theme: "Clair / Sombre",
      boot_loading_title: "Connexion à l'espace",
      boot_loading_sub: "Vérification de la session et chargement de l'entrepôt...",
      boot_offline_title: "Aucune connexion Internet",
      boot_offline_desc: "Votre appareil semble hors ligne. Vérifiez le Wi-Fi ou le réseau mobile puis réessayez.",
      boot_timeout_title: "Délai d'attente dépassé",
      boot_timeout_desc: "Le réseau est instable ou le serveur met trop de temps à répondre.",
      boot_server_title: "Serveur temporairement indisponible",
      boot_server_desc: "Impossible de charger les données du serveur pour le moment.",
      net_retry_btn: "Réessayer",
      boot_to_login: "Aller à la connexion",
      net_banner_offline: "Hors ligne · Les données affichées sont conservées et seront resynchronisées.",
      net_banner_server: "Connexion serveur interrompue · Les actions récentes peuvent devoir être relancées.",
      net_back_online: "Connexion rétablie · Synchronisation en cours...",
      sys_online: "Système en ligne",
      logout_btn: "Déconnexion",
      refresh_btn: "Actualiser",
      excel_btn: "Exporter Excel",
      cancel_btn: "Annuler",
      clear_draft_btn: "Vider brouillon",
      export_csv: "Exporter CSV",
      filter_all: "Tout",
      filter_mine: "Mes commandes",
      filter_open: "En cours",
      filter_done: "Terminées",
      lbl_search: "Rechercher",
      lbl_cat: "Catégorie",
      lbl_rack: "Rayon",
      lbl_under_min: "Sous le seuil Min",
      lbl_sort: "Trier",
      th_order_id: "N° Cmd",
      th_channel: "Canal",
      th_customer: "Client",
      th_details: "Détails",
      th_deadline: "Échéance",
      th_assignee: "Opérateur",
      th_status: "Statut",
      th_actions: "Actions",
      th_item_name: "Article",
      th_order_cnt: "Cmds",
      th_total_qty: "Qté cmd",
      th_avail: "Dispo",
      th_shortage: "Manque",
      th_items: "Articles",
      th_out_qty: "Qté sortie",
      th_check: "Contrôle",
      th_slip_id: "N° Bon",
      th_time: "Heure",
      th_supplier: "Fournisseur",
      th_qty: "Qté",
      th_expiry: "Expiration",
      th_sku_item: "SKU / Article",
      th_rack_loc: "Emplacement",
      th_min_cmp: "Seuil Min",
      th_velocity: "Ventes/j",
      th_fifo_exp: "DLUO FIFO",
      th_type: "Type",
      th_partner: "Client / Fourn.",
      th_actor: "Auteur",
      th_lot: "Lot",
      th_received_at: "Entré le",
      th_lot_qty: "Reste lot",
      th_stocktake: "Inventaire",
      th_account: "Compte",
      th_action: "Action",
      th_target: "Cible",
      th_detail: "Détail",
      th_stock: "Stock actuel",
      th_need_in: "À commander",
      wms_list_title: "Liste des commandes",
      wms_new_order_btn: "+ Nouvelle commande",
      wms_batch_route: "Trajet des commandes sélectionnées",
      wms_create_title: "Nouvelle commande de sortie",
      wms_cust_lbl: "Client",
      wms_cust_ph: "Nom du client ou magasin",
      wms_src_lbl: "Canal",
      src_web: "Direct (Comptoir / Web)",
      src_phone: "Téléphone",
      src_store: "Magasin / Kiosque",
      wms_dl_lbl: "Délai (heures)",
      wms_items_lbl: "Articles :",
      wms_pick_btn: "+ Ajouter des articles",
      wms_save_btn: "Enregistrer",
      wms_sync_note: "Les commandes AppSheet et Zalo OA sont synchronisées instantanément via Webhook.",
      zalo_chat_title: "Conversations Zalo OA",
      zalo_new_btn: "+ Nouveau client",
      zalo_clear_btn: "Effacer le chat",
      zalo_sku_ph: "Recherche SKU rapide (ex : lait, café, HK051)...",
      zalo_sim_role_lbl: "Rôle simulé (RBAC)",
      zalo_role_auto: "Selon compte / Zalo ID",
      zalo_role_cust: "Client",
      zalo_role_staff: "Magasinier (Staff)",
      zalo_role_admin: "Admin",
      zalo_msg_lbl: "Message",
      zalo_msg_ph: "Saisir une commande ou demande de suivi...",
      zalo_samp_order: "Commande IA",
      zalo_samp_sku: "Chercher SKU",
      zalo_samp_track: "Suivre cmd",
      zalo_samp_kpi: "KPI (RBAC)",
      zalo_samp_inj: "Test Injection",
      zalo_send_real: "Envoyer sur Zalo réel",
      zalo_test_btn: "Tester Bot IA",
      zalo_orders_title: "Résumé des commandes Zalo",
      zalo_scope_all: "Tous les clients",
      zalo_scope_cur: "Client actif",
      zalo_st_all: "Tous statuts",
      zalo_st_open: "Ouvertes",
      zalo_route_btn: "Trajet groupé",
      zalo_each_order: "Détail des commandes Zalo",
      routing_title: "Plan 6 Rayons & Itinéraire",
      route_algo_lbl: "Algorithme",
      route_view_lbl: "Vue",
      route_view_3d: "3D Libre",
      route_view_2d: "Plan 2D",
      route_view_iso: "3D Isométrique",
      route_pick_orders_lbl: "Par commande :",
      route_show_closed: "Voir terminées",
      route_sel_all: "Tout sélectionner",
      route_clear: "Effacer",
      route_add_btn: "+ Ajouter SKU",
      route_calc_btn: "Calculer trajet 3D",
      out_title: "Sortie FIFO sur commande",
      out_partner_lbl: "Client / Destinataire",
      out_order_lbl: "Lier commande WMS (optionnel)",
      out_items_lbl: "Articles à sortir :",
      out_pick_btn: "+ Choisir plusieurs articles",
      out_detail_title: "Détail du bon de sortie",
      out_submit_btn: "Valider sortie FIFO",
      out_hist_title: "Bons de sortie récents",
      in_title: "Entrée de lots (DLUO)",
      in_partner_lbl: "Fournisseur",
      in_items_lbl: "Articles entrants :",
      in_pick_btn: "+ Choisir articles entrants (avec DLUO)",
      in_detail_title: "Détail des lots entrants",
      in_submit_btn: "Valider l'entrée",
      in_hist_title: "Bons d'entrée récents",
      inv_title: "Catalogue SKU & Stocks",
      sku_add_btn: "+ Nouveau SKU",
      ph_inv_search: "Code SKU ou libellé...",
      lots_hist_title: "Bons d'Entrée / Sortie",
      lots_fifo_title: "Lots FIFO & Inventaire",
      lots_csv_btn: "Exporter Lots CSV",
      ph_lot_search: "SKU, article, fournisseur...",
      exp_ok: "Valide",
      exp_soon: "Proche expiration (<= 14j)",
      exp_expired: "Expiré",
      sort_fifo: "SKU & Ordre FIFO",
      sort_exp: "Expiration la plus proche",
      sort_qty: "Quantité croissante",
      lots_legend: "Les stocks et lots FIFO sont déduits automatiquement dès validation de la sortie.",
      audit_title: "Journal d'audit système",
      audit_sub: "30 dernières opérations : commandes, mouvements FIFO, inventaires et IA",
      kpi_chart_title: "Commandes par étape et canal",
      kpi_restock_title: "Suggestions de réapprovisionnement",
      int_title: "Connecteurs & Webhooks",
      int_sub: "Gérer AppSheet, Google Sheets et Zalo Official Account",
      reset_data_btn: "Réinitialiser démo",
      ai_ops_title: "Gouvernance IA, RAG, RBAC & Évaluation",
      ai_ops_sub: "Suivi des économies de tokens (Router + Cache), protection anti-injection et tests du modèle",
      ai_clear_cache_btn: "Vider Cache IA",
      ai_prompt_lbl: "Prompt Système IA (vide = défaut)",
      ai_admin_ids_lbl: "Zalo IDs ADMIN (séparés par virgule)",
      ai_staff_ids_lbl: "Zalo IDs STAFF (séparés par virgule)",
      ai_ttl_lbl: "TTL Cache (sec)",
      ai_add_admin: "+ Lier ADMIN",
      ai_add_staff: "+ Lier STAFF",
      ai_save_btn: "Enregistrer config IA & RBAC",
      ai_eval_title: "Évaluation Modèle (14 cas)",
      ai_eval_sub: "Qualité linguistique, RAG, blocage d'injection, RBAC et Cache",
      ai_eval_fast_btn: "Eval Rapide (Guardrail/Router)",
      ai_eval_live_btn: "Eval Live LLM (Groq)",
      kpi_avg_proc: "Temps moyen de traitement",
      kpi_on_time: "Taux de ponctualité",
      kpi_avg_pick: "Temps moyen de picking",
      kpi_shortage: "Taux de rupture",
      kpi_restock_cnt: "Alertes réappro",
      kpi_inout_tot: "Total Sorties / Entrées",
      kpi_chart_stages: "Répartition par étape WMS",
      kpi_chart_sources: "Répartition par canal",
      stage_NEW: "Nouvelles",
      stage_CONFIRMED: "Acceptées",
      stage_PICKING: "Picking en cours",
      stage_STAGING: "Zone de regroupement",
      stage_COMPLETED: "Expédiées",
      status_NEW: "Nouveau",
      status_CONFIRMED: "Accepté",
      status_PICKING: "En picking",
      status_STAGING: "Regroupement",
      status_COMPLETED: "Terminé",
      status_CANCELLED: "Annulé",
      next_NEW: "Accepter",
      next_CONFIRMED: "Démarrer picking",
      next_PICKING: "Vers regroupement",
      next_STAGING: "Terminer",
      unassigned: "Non assigné",
      shortage_tag: "Rupture",
      btn_detail: "Détails",
      btn_route_3d: "Trajet 3D",
      btn_route_short: "Trajet",
      btn_issue_fifo: "Sortie FIFO",
      btn_issue_short: "Sortir",
      empty_orders: "Aucune commande ne correspond au filtre.",
      draft_empty: "Aucun article dans le brouillon.",
      stock_ok: "OK",
      short_prefix: "Manque",
      zalo_kpi_orders: "Commandes",
      zalo_kpi_skus: "Nb SKU",
      zalo_kpi_qty: "Unités tot.",
      zalo_scope_prefix: "Client",
      zalo_scope_filtering: "Filtré selon la conversation active",
      zalo_no_threads: "Aucune conversation.",
      zalo_no_msgs: "Aucun message pour",
      zalo_agg_empty: "Aucune commande Zalo dans cette vue.",
      zalo_no_orders: "Aucune commande.",
      zalo_pick_none: "Aucun",
      zalo_clear_empty_title: "Aucun message à effacer",
      zalo_clear_title: "Effacer l'historique du chat",
      inv_kpi_skus: "Total SKU",
      inv_kpi_skus_sub: "Catégories produits secs",
      inv_kpi_avail: "Stock disponible",
      inv_kpi_avail_sub: "Physique en rayon",
      inv_kpi_resv: "Réservé commandes",
      inv_kpi_resv_sub: "Déduit du disponible",
      inv_kpi_low: "À réappro (< Min)",
      inv_kpi_low_sub: "Cliquer pour filtrer",
      inv_exp_soon_frag: "SKU proche DLUO",
      inv_need_in: "À entrer",
      inv_near_min: "Proche Min",
      inv_enough: "Suffisant",
      inv_out_of_stock: "Épuisé",
      inv_cover_days: "Couvre ~",
      inv_stable: "Stable",
      inv_days_left: "Reste",
      inv_lots_cnt: "lots",
      inv_no_lot: "Aucun lot",
      inv_slot_prefix: "Case",
      inv_weight_prefix: "Type",
      inv_on_shelf: "En rayon",
      inv_reserved_txt: "Réservé",
      inv_min_prefix: "Seuil Min",
      inv_vel_prefix: "Vente",
      inv_lead_prefix: "Délai",
      inv_view_lots: "Lots",
      inv_in_btn: "Entrée",
      inv_edit_btn: "Éditer",
      inv_del_btn: "Suppr.",
      inv_empty: "Aucun article trouvé.",
      lot_opening: "Initial",
      lot_stocktake_btn: "Inventaire",
      hist_cancelled: "Annulé",
      hist_active: "Actif",
      hist_cancel_btn: "Annuler",
      hist_empty: "Aucun bon enregistré.",
      hist_kind_out: "Sortie",
      hist_kind_in: "Entrée",
      unit_min: "min",
      unit_day: "j",
      kpi_chart_stage_NEW: "Nouveau",
      kpi_chart_stage_CONFIRMED: "Accepté",
      kpi_chart_stage_PICKING: "Picking",
      kpi_chart_stage_STAGING: "Zone",
      kpi_chart_stage_COMPLETED: "Fini",
      kpi_restock_empty: "Tous les articles couvrent le délai fournisseur.",
      ep_appsheet: "Webhook AppSheet (Commandes)",
      ep_zalo: "Webhook Zalo OA (Agent IA)",
      ep_sheets: "Export Google Sheets (4 Tables)",
      ai_m_req: "Total requêtes IA",
      ai_m_req_sub: "Depuis le démarrage",
      ai_m_zero: "Économie 0-Token",
      ai_m_zero_sub: "requêtes sans token",
      ai_m_tok: "Tokens utilisés / sauvés",
      ai_m_tok_sub: "Économisé",
      ai_m_cache: "Cache actif",
      ai_m_cache_sub: "succès cache",
      ai_m_shield: "Blocages Injection / RBAC",
      ai_m_shield_sub: "Protection accès",
      ai_m_lat: "Latence moyenne",
      ai_m_lat_sub: "Temps de réponse",
      ai_prompt_ph: "Prompt système personnalisé...",
      ai_recent_ph: "-- Choisir un contact Zalo récent --",
      ai_eval_empty: "Aucune évaluation. Lancez Eval sur les 14 cas tests.",
      ai_eval_fast: "Rapide (Guardrail)",
      ai_eval_live: "Live LLM (Groq)",
      ai_eval_rpt_title: "Résultat Eval",
      ai_eval_pass: "réussis",
      ai_eval_inj: "Anti-Injection",
      ai_eval_rbac: "RBAC",
      close_btn: "Fermer",
      btn_delete: "Suppr.",
      btn_edit_order: "Modifier",
      btn_save_changes: "Enregistrer",
      btn_cancel_edit: "Annuler",
      zalo_sandbox_title: "Bac à sable AI Bot (Dev)",
      zalo_sandbox_sub: "Testez les commandes multi-tours, RBAC et anti-injection sans encombrer la boîte CSKH principale.",
      zalo_sandbox_clear: "Vider chat test",
      zalo_search_ph: "Rechercher client ou Zalo ID...",
      zalo_send_hint: "Entrée pour envoyer · Maj+Entrée pour nouvelle ligne · Bot AI actif hors intervention",
      zalo_lbl_cust: "Client :",
      zalo_lbl_status: "Statut :",
      zalo_pick_cust_opt: "Choisir client…",
      zalo_need_staff_badge: "Agent req.",
      zalo_handoff_prefix: "Intervention requise :",
      zalo_handoff_paused: "(Bot en pause sur ce fil)",
      zalo_handoff_resolve: "Résolu · Réactiver Bot",
      route_leg_fast: "Léger · haute rotation (Rayons 1–2)",
      route_leg_mid: "Poids moyen (Rayons 3–5)",
      route_leg_heavy: "Lourd · proche sortie (Rayon 6)",
      route_btn_pan: "Vue globale",
      route_btn_top: "Vue dessus",
      route_btn_front: "Entrée",
      route_btn_auto: "Rotation auto",
      route_summary_empty: "Aucun trajet calculé.",
      webgl_mode_hint: "Clic gauche : Déplacer · Clic droit : Orbite 360° · Molette : Zoom",
      th_prod_name: "Article",
      th_pos: "Position",
      th_aisle_side: "Allée & Côté",
      th_fifo_lot: "Lot FIFO",
      route_algo_optimal: "Held-Karp (Optimal)",
      out_pick_btn: "+ Choisir articles à sortir",
      in_pick_btn: "+ Choisir articles à entrer",
      out_draft_empty: "Brouillon de sortie vide.",
      out_preview_empty: "Aucune allocation FIFO.",
      out_calculating: "Calcul FIFO en cours...",
      out_status_ok: "Valide",
      out_status_over: "Stock insuffisant",
      in_draft_empty: "Aucun article en attente d'entrée.",
      in_hist_empty: "Aucun bon d'entrée.",
      lots_hist_search_lbl: "Rechercher bon",
      lots_hist_kind_lbl: "Type",
      lots_kind_out: "Bons de sortie",
      lots_kind_in: "Bons d'entrée",
      kpi_comp_title: "Historique des commandes terminées",
      kpi_comp_sub: "Commandes expédiées archivées ici pour le suivi KPI et l'audit",
      kpi_comp_search_ph: "Rechercher N°, client, SKU...",
      kpi_th_invoice: "Bon de sortie",
      kpi_th_done_at: "Terminée le",
      th_actions: "Actions",
      kpi_comp_empty_filter: "Aucune commande ne correspond.",
      kpi_comp_empty: "Aucune commande terminée.",
      ai_eval_col_time: "Heure",
      ai_eval_col_mode: "Mode",
      ai_eval_col_acc: "Précision",
      ai_eval_col_inj: "Anti-Injection",
      ai_eval_col_lat: "Tokens / Latence",
      wms_draft_empty: "Aucun article ajouté.",
      sku_modal_new: "Nouvel article (SKU)",
      sku_modal_edit: "Modifier SKU",
      sku_f_code: "Code SKU",
      sku_f_name: "Nom de l'article",
      sku_f_cat: "Catégorie",
      sku_f_unit: "Unité",
      sku_f_rack: "Rayon",
      sku_f_level: "Niveau",
      sku_f_slot: "Emplacement",
      sku_f_weight: "Poids",
      sku_f_lt: "Délai (jours)",
      sku_f_demand: "Demande / jour",
      sku_f_safety: "Stock sécurité",
      sku_f_min: "Seuil Min",
      sku_save_btn: "Enregistrer SKU",
      w_light: "Léger",
      w_mid: "Moyen",
      w_heavy: "Lourd",
      skulot_title: "Détails des lots FIFO",
      skulot_th_order: "Ordre FIFO",
      skulot_th_id: "Lot",
      skulot_th_status: "Statut DLC",
      skulot_th_supplier: "Fournisseur",
      skulot_th_qty: "Stock rayon",
      skulot_inbound_btn: "+ Entrée de lot",
      skulot_avail: "Disponible",
      skulot_phys_resv: "Physique / Réservé",
      skulot_velocity: "Rotation & Couverture",
      skulot_empty: "Aucun lot disponible en rayon pour ce SKU.",
      assign_title: "Accepter & Assigner",
      assign_user_lbl: "Assigner à",
      assign_note_lbl: "Note (optionnel)",
      assign_note_ph: "Ex : Prioriser rayons 1-2...",
      assign_hint: "Le destinataire recevra une notification Web et une alerte Zalo Bot.",
      assign_confirm_btn: "Confirmer & Assigner",
      assign_order_lbl: "Commande",
      assign_items_lbl: "Articles :",
      assign_dl_lbl: "Échéance :",
      assign_ch_lbl: "Canal :",
      zc_title: "Confirmer la suppression",
      zc_sub: "Cette action est irréversible",
      zc_warn: "Note : Les commandes enregistrées sont conservées ; seul l'historique du chat est supprimé.",
      zc_check_lbl: "Je confirme vouloir supprimer définitivement cet historique",
      zc_confirm_btn: "Confirmer la suppression",
      notif_title: "Notifications",
      notif_sub: "Nouvelles commandes assignées à votre compte",
      notif_mark_all: "Tout marquer comme lu",
      lz_title: "Lier Zalo employé",
      lz_recent_lbl: "Choisir un expéditeur Bot récent",
      lz_uid_lbl: "Ou coller l'ID Zalo (laisser vide pour délier)",
      lz_gen_desc: "Pas encore de message ? Générez un code à 6 chiffres :",
      lz_gen_btn: "Générer code",
      lz_save_btn: "Enregistrer ID Zalo",
      od_title: "Détails de la commande",
      od_lines_title: "Articles & Lots FIFO prévus",
      od_th_qty: "Qté demandée",
      od_th_avail: "Disponible",
      od_th_fifo: "Lots FIFO prévus",
      od_th_actions: "Actions",
      od_add_line_btn: "+ Ajouter article",
      od_cust_lbl: "Client / Destinataire",
      od_phone_lbl: "Téléphone",
      od_addr_lbl: "Adresse de livraison",
      od_created_lbl: "Créée le",
      od_dl_lbl: "Échéance",
      od_assignee_lbl: "Responsable",
      od_inv_lbl: "Bon de sortie",
      od_notes_lbl: "Notes",
      od_no_inv: "Non émis",
      od_step_new: "Nouveau",
      od_step_conf: "Accepté",
      od_step_pick: "Picking",
      od_step_stage: "Regroupement",
      od_step_done: "Terminé",
      st_title: "Inventaire du lot",
      st_qty_lbl: "Quantité réelle",
      st_reason_lbl: "Motif",
      st_save_btn: "Mettre à jour",
      bp_title_def: "Sélection multiple d'articles",
      bp_sub_def: "Cochez les articles et saisissez les quantités",
      bp_title_in: "Sélection multiple d'entrée",
      bp_sub_in: "Cochez les articles, fixez DLC et quantités",
      bp_title_out: "Sélection multiple FIFO sortie",
      bp_sub_out: "Cochez les articles et vérifiez le disponible",
      bp_title_wms: "Sélection multiple de commande",
      bp_sub_wms: "Cochez les articles à réserver pour la commande",
      bp_search_ph: "Rechercher SKU ou nom (ex : HK051)...",
      bp_sel_all: "Tout sélectionner",
      bp_clr_all: "Tout désélectionner",
      bp_selected_lbl: "Sélectionnés :",
      bp_item_unit: "articles",
      bp_common_exp: "DLC groupée :",
      bp_apply_btn: "Appliquer",
      bp_th_pos: "Emplacement",
      bp_col_avail: "Disponible",
      bp_col_curr: "Stock actuel",
      bp_total_qty_lbl: "Qté totale :",
      bp_confirm_btn: "Ajouter au bon",
      prof_title: "Profil & Droits d'accès",
      prof_sub: "Hiérarchie des rôles et équipe de l'entrepôt",
      prof_account: "Compte :",
      prof_role: "Rôle :",
      prof_ws: "Entrepôt :",
      prof_role_admin: "Administrateur (Admin)",
      prof_role_staff: "Employé (Staff)",
      prof_role_viewer: "Superviseur (Viewer)",
      prof_zalo_sec: "Lien Zalo personnel (Alertes & Droits Bot)",
      prof_zalo_linked: "ID Zalo lié :",
      prof_zalo_unlinked: "Non lié — générez un code et envoyez-le au BatchFlow Bot",
      prof_zalo_change: "Modifier le lien Zalo",
      prof_zalo_get_code: "Obtenir code (6 chiffres)",
      prof_perm_sec: "Droits du rôle",
      prof_pw_sec: "Changer le mot de passe",
      prof_pw_cur: "Mot de passe actuel",
      prof_pw_new: "Nouveau mot de passe (≥ 8 car.)",
      prof_pw_btn: "Mettre à jour",
      prof_users_sec: "Équipe de l'entrepôt",
      prof_th_user: "Identifiant",
      prof_th_name: "Nom complet",
      prof_th_role: "Rôle",
      prof_th_open: "En cours",
      prof_th_zalo: "ID Zalo",
      prof_th_status: "Statut",
      prof_th_admin: "Actions",
      prof_st_act: "Actif",
      prof_st_locked: "Verrouillé",
      prof_btn_zalo: "Lier Zalo",
      prof_btn_pw: "MDP",
      prof_btn_lock: "Bloquer",
      prof_btn_unlock: "Activer",
      prof_create_sec: "+ Nouvel utilisateur",
      prof_nu_user: "Identifiant",
      prof_nu_name: "Nom complet",
      prof_nu_pw: "Mot de passe initial",
      prof_nu_role: "Rôle",
      prof_nu_zalo: "ID Zalo (optionnel)",
      prof_nu_pick: "Choisir un expéditeur Bot récent",
      prof_nu_pick_opt: "-- Choisir un contact récent --",
      prof_nu_phone: "Téléphone",
      prof_nu_btn: "Créer compte",
      prof_backup_btn: "Télécharger Backup DB (.db)",
      prof_demo_sec: "Changer de compte (Démo)",
      prof_logged_in: "Connecté",
      prof_switch_btn: "Basculer",
      prof_reset_title: "Réinitialiser les données démo",
      prof_reset_sub: "Restaurer 55 SKU, lots initiaux et vider les commandes tests",
      prof_reset_btn: "Réinitialiser",
      prof_perm_a1: "Créer, approuver, modifier et annuler toutes les commandes",
      prof_perm_a2: "Modifier le catalogue SKU et les seuils de stock",
      prof_perm_a3: "Exécuter les sorties FIFO et bons d'expédition",
      prof_perm_a4: "Configurer et activer les Webhooks & intégrations AI",
      prof_perm_a5: "Consulter et exporter tous les rapports KPI et journaux",
      prof_perm_s1: "Créer, accepter et modifier les commandes ouvertes",
      prof_perm_s2: "Prélever les articles selon le trajet 3D",
      prof_perm_s3: "Effectuer les sorties FIFO et entrées de nouveaux lots",
      prof_perm_s4: "Réaliser l'inventaire des lots et ajuster les stocks",
      prof_perm_v1: "Consulter les commandes et leur avancement",
      prof_perm_v2: "Visualiser le jumeau 3D et les trajets",
      prof_perm_v3: "Consulter stocks, lots FIFO et tableaux de bord KPI",
      prof_perm_v4: "Lecture seule ; aucune modification autorisée",
      inv_all_cats: "Toutes catégories",
      wms_bulk_orders_btn: "+ Lot / Import CSV",
      wms_search_ph: "Rechercher commande, client, SKU...",
      wms_create_wave_btn: "Créer Wave Multi-Pickers",
      route_wave_split_btn: "Répartir Multi-Pickers",
      route_compare_btn: "Comparer 3 algorithmes",
      th_picker_qty: "Picker · Qté",
      bo_title: "Charger des centaines de commandes (Lot / CSV)",
      bo_sub: "Générez 50–500 commandes tests en 1 clic ou importez via CSV",
      bo_demo_sec: "1. Générateur rapide de lots (Démo Wave)",
      bo_count_lbl: "Nombre de commandes",
      bo_replenish_lbl: "Réapprovisionner les lots FIFO si stock insuffisant",
      bo_gen_btn: "Générer le lot",
      bo_csv_sec: "2. Import CSV en masse",
      bo_sample_btn: "Télécharger exemple CSV",
      bo_csv_hint: "Colonnes : order_id,customer_name,customer_phone,delivery_address,sku,quantity,source",
      bo_import_btn: "Importer le lot",
      wc_title: "Diviser une vague (Wave Picking)",
      wc_name_lbl: "Nom de la vague",
      wc_mode_lbl: "Stratégie de répartition",
      wc_mode_zone: "Zone Picking — Par zones de rayons",
      wc_mode_batch: "Batch Picking — Par groupes de commandes",
      wc_algo_lbl: "Algorithme de trajet",
      wc_pickers_lbl: "Sélectionner les préparateurs (max 6 en parallèle) :",
      wc_preview_btn: "Aperçu & Comparatif 3 algos",
      wc_submit_btn: "Assigner & Ouvrir 3D",
      wc_seed_pickers_btn: "+ Créer 3 Pickers (picker1..3)",
      wc_add_picker_btn: "+ Ajouter Picker",
      wc_new_user_ph: "Identifiant (ex. picker4)",
      wc_new_name_ph: "Nom complet",
    },
  };

  function t(key, fallback = "") {
    const dict = I18N[state.lang] || I18N.vi;
    return dict[key] || I18N.vi[key] || fallback || key;
  }

  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    state.theme = mode;
    document.documentElement.setAttribute("data-theme", mode);
    try { localStorage.setItem("wms_theme", mode); } catch (_) {}
    if (state.data) renderKpiTab();
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  }

  function applyLanguage(lang) {
    const useLang = I18N[lang] ? lang : "en";
    state.lang = useLang;
    document.documentElement.lang = useLang;
    try { localStorage.setItem("wms_lang", useLang); } catch (_) {}
    if ($("lang-select")) $("lang-select").value = useLang;
    if ($("login-lang-select")) $("login-lang-select").value = useLang;
    if ($("boot-lang-select")) $("boot-lang-select").value = useLang;
    if ($("mobile-lang-select")) $("mobile-lang-select").value = useLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.dataset.i18n;
      if (k) el.textContent = t(k, el.textContent);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.dataset.i18nPlaceholder;
      if (k) el.setAttribute("placeholder", t(k, el.getAttribute("placeholder") || ""));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const k = el.dataset.i18nTitle;
      if (k) el.setAttribute("title", t(k, el.getAttribute("title") || ""));
    });
    if ($("page-title")) $("page-title").textContent = t(`tab_${state.activeTab}`, TAB_META[state.activeTab]);
    if (state.data) {
      renderAll();
      if ($("profile-modal") && !$("profile-modal").classList.contains("hidden")) renderProfileModal();
      if ($("order-detail-modal") && !$("order-detail-modal").classList.contains("hidden") && state.odEditOrderId) {
        enterOrderEditMode(state.odEditOrderId);
      }
    }
  }

  /** Stamp column header labels onto tbody cells for mobile Card View rendering. */
  function applyMobileTableLabels(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("table").forEach((tbl) => {
      const ths = Array.from(tbl.querySelectorAll("thead th"));
      if (!ths.length) return;
      const headers = ths.map((th) => {
        const hasCheck = Boolean(th.querySelector('input[type="checkbox"]'));
        const txt = (th.textContent || "").replace(/\s+/g, " ").trim();
        return { txt: txt || (hasCheck ? "Chọn" : ""), isCheck: hasCheck && !txt };
      });
      tbl.querySelectorAll("tbody tr").forEach((tr) => {
        const tds = Array.from(tr.children).filter((el) => el.tagName === "TD");
        tds.forEach((td, idx) => {
          if (td.hasAttribute("colspan")) return;
          const h = headers[idx];
          if (h && h.txt) td.setAttribute("data-label", h.txt);
          if (h && h.isCheck) td.classList.add("m-cell-check");
          const isAct = Boolean(td.querySelector(".btn-row, .inv-actions-wrap")) || td.querySelectorAll("button, a.btn").length >= 2;
          td.classList.toggle("m-cell-actions", isAct);
        });
      });
    });
  }

  function kpiCardHtml(lbl, val, cls = "", iconSvg = "", sub = "", extraAttrs = "") {
    return `<div class="kpi-card ${cls}" ${extraAttrs}>
      <div class="kpi-head-row">
        <div class="kpi-label">${esc(lbl)}</div>
        ${iconSvg ? `<span class="kpi-icon-badge" aria-hidden="true">${iconSvg}</span>` : ""}
      </div>
      <div class="kpi-val">${val}</div>
      ${sub ? `<div class="kpi-sub">${esc(sub)}</div>` : ""}
    </div>`;
  }

  const TAB_META = {
    wms: "Điều phối đơn",
    zalo: "Đơn Zalo OA",
    routing: "Sơ đồ & Lộ trình",
    outbound: "Xuất kho",
    inbound: "Nhập kho",
    inventory: "Tồn kho & SKU",
    lots: "Lô hàng & Hóa đơn",
    kpi: "Báo cáo KPI",
    integrations: "Tích hợp & Kết nối",
  };

  const STAGE_CLASSES = {
    NEW: "badge-info",
    CONFIRMED: "badge-warn",
    PICKING: "badge-warn",
    STAGING: "badge-info",
    COMPLETED: "badge-ok",
    CANCELLED: "badge-muted",
  };

  const STAGE_LABELS = {
    NEW: ["Mới", "badge-info"],
    CONFIRMED: ["Đã tiếp nhận", "badge-warn"],
    PICKING: ["Đang lấy hàng", "badge-warn"],
    STAGING: ["Khu tập trung", "badge-info"],
    COMPLETED: ["Hoàn tất xuất", "badge-ok"],
    CANCELLED: ["Đã hủy", "badge-muted"],
  };

  const NEXT_STAGE_CODES = {
    NEW: "CONFIRMED",
    CONFIRMED: "PICKING",
    PICKING: "STAGING",
    STAGING: "COMPLETED",
  };

  const NEXT_STAGE = {
    NEW: ["CONFIRMED", "Tiếp nhận"],
    CONFIRMED: ["PICKING", "Bắt đầu lấy"],
    PICKING: ["STAGING", "Đưa về tập trung"],
    STAGING: ["COMPLETED", "Hoàn tất"],
  };

  function stageBadgeInfo(status) {
    return [t(`status_${status}`, status), STAGE_CLASSES[status] || "badge-muted"];
  }

  function nextStageInfo(status) {
    const nxt = NEXT_STAGE_CODES[status];
    return nxt ? [nxt, t(`next_${status}`, nxt)] : null;
  }

  const $ = (id) => document.getElementById(id);

  function esc(v) {
    return String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function fmtDateTime(iso) {
    if (!iso) return "—";
    return String(iso).replace("T", " ").replace(/([+-]\d{2}:?\d{2}|Z)$/i, "").slice(0, 19);
  }

  function foldVi(v) {
    return String(v || "")
      .replaceAll("đ", "d")
      .replaceAll("Đ", "D")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function isBotMetaNote(seg) {
    const s = String(seg || "").trim();
    if (!s) return true;
    const low = s.toLowerCase();
    const lowF = foldVi(s);
    if (/missing customer|will request|before finalizing|collect_info|awaiting (?:phone|address)|need clarification|clarify sku|insufficient info/i.test(low)) {
      return true;
    }
    const viMarkers = [
      "can lam ro",
      "lam ro sku",
      "chua ro sku",
      "chua chon sku",
      "can hoi lai",
      "hoi lai khach",
      "chua cung cap",
      "cung cap so dien thoai",
      "cung cap sdt",
      "chua co sdt",
      "chua co so dien thoai",
      "chua co dia chi",
      "thieu sdt",
      "thieu so dien thoai",
      "thieu dia chi",
      "thieu thong tin",
      "cho khach xac nhan",
      "cho xac nhan",
      "can xac nhan",
      "chua du thong tin",
      "se hoi khach",
      "chua chot don",
      "bo sung so dien thoai",
      "bo sung dia chi",
    ];
    if (viMarkers.some((m) => lowF.includes(m))) return true;
    if (/\bhk\d{3}\b.*\b(?:hay|hoac)\b.*\bhk\d{3}\b/.test(lowF)) return true;
    if (/(?:so dien thoai|\bsdt\b).*(?:dia chi|giao hang)/.test(lowF) && /(cung cap|bo sung|can |thieu|yeu cau|nhap )/.test(lowF)) {
      return true;
    }
    return false;
  }

  function showAlert(el, msg, isSuccess = false) {
    if (!el) return;
    if (!msg) {
      el.classList.add("hidden");
      el.textContent = "";
      return;
    }
    el.textContent = msg;
    el.classList.toggle("success", isSuccess);
    el.classList.remove("hidden");
  }

  function toast(msg) {
    const el = $("global-toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), 4200);
  }

  function hideBootScreen() {
    if ($("boot-screen")) $("boot-screen").classList.add("hidden");
  }

  function showBootLoading() {
    closeDrawer();
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
    syncScrollLock();
    if ($("login-view")) $("login-view").classList.add("hidden");
    if ($("app-shell")) $("app-shell").classList.add("hidden");
    if ($("boot-screen")) $("boot-screen").classList.remove("hidden");
    if ($("boot-loading-box")) $("boot-loading-box").classList.remove("hidden");
    if ($("boot-error-box")) $("boot-error-box").classList.add("hidden");
  }

  function showBootError(kind = "offline", detail = "") {
    if ($("login-view")) $("login-view").classList.add("hidden");
    if ($("app-shell")) $("app-shell").classList.add("hidden");
    if ($("boot-screen")) $("boot-screen").classList.remove("hidden");
    if ($("boot-loading-box")) $("boot-loading-box").classList.add("hidden");
    if ($("boot-error-box")) $("boot-error-box").classList.remove("hidden");

    const ico = $("boot-error-icon");
    const isServer = kind === "server";
    const isTimeout = kind === "timeout";
    if (ico) ico.className = `boot-err-icon ${isServer ? "server" : "offline"}`;

    if ($("boot-error-title")) {
      $("boot-error-title").textContent = t(
        isServer ? "boot_server_title" : isTimeout ? "boot_timeout_title" : "boot_offline_title"
      );
    }
    if ($("boot-error-desc")) {
      $("boot-error-desc").textContent = t(
        isServer ? "boot_server_desc" : isTimeout ? "boot_timeout_desc" : "boot_offline_desc"
      );
    }
    if ($("boot-error-detail")) {
      $("boot-error-detail").textContent = detail || "";
      $("boot-error-detail").classList.toggle("hidden", !detail);
    }
    if ($("boot-to-login-btn")) {
      $("boot-to-login-btn").classList.toggle("hidden", !isServer);
    }
  }

  function setConnectionIssue(kind, detail = "") {
    const banner = $("net-status-banner");
    if (!banner) return;
    if (!kind) {
      banner.classList.add("hidden");
      banner.classList.remove("server");
      return;
    }
    const isServer = kind === "server";
    banner.classList.toggle("server", isServer);
    if ($("net-banner-msg")) {
      const base = t(isServer ? "net_banner_server" : "net_banner_offline");
      $("net-banner-msg").textContent = detail && isServer ? `${base} (${detail})` : base;
    }
    banner.classList.remove("hidden");
  }

  async function api(url, opts = {}) {
    const headers = Object.assign({}, opts.headers || {});
    if (opts.body && !(opts.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }
    const timeoutMs = Number(opts.timeoutMs || 15000);
    const reqCtrl = new AbortController();
    let timedOut = false;
    let onOuterAbort = null;
    if (opts.signal) {
      if (opts.signal.aborted) reqCtrl.abort();
      else {
        onOuterAbort = () => reqCtrl.abort();
        opts.signal.addEventListener("abort", onOuterAbort, { once: true });
      }
    }
    const timer = setTimeout(() => {
      timedOut = true;
      reqCtrl.abort();
    }, timeoutMs);

    let resp;
    try {
      const fetchOpts = Object.assign({}, opts, { headers, credentials: "same-origin", signal: reqCtrl.signal });
      delete fetchOpts.timeoutMs;
      resp = await fetch(url, fetchOpts);
    } catch (rawErr) {
      clearTimeout(timer);
      if (opts.signal && onOuterAbort) opts.signal.removeEventListener("abort", onOuterAbort);
      if (rawErr && rawErr.name === "AbortError" && !timedOut) {
        throw rawErr;
      }
      const isOffline = navigator.onLine === false;
      const msg = isOffline
        ? t("boot_offline_desc")
        : timedOut
        ? t("boot_timeout_desc")
        : t("boot_offline_desc");
      const err = new Error(msg);
      err.isNetworkError = true;
      err.isTimeout = timedOut && !isOffline;
      err.status = 0;
      setConnectionIssue("offline");
      throw err;
    } finally {
      clearTimeout(timer);
      if (opts.signal && onOuterAbort) opts.signal.removeEventListener("abort", onOuterAbort);
    }

    const ct = resp.headers.get("content-type") || "";
    const payload = ct.includes("application/json")
      ? await resp.json().catch(() => ({}))
      : await resp.text();
    if (!resp.ok) {
      const msg = (payload && payload.error) ? payload.error : `Lỗi HTTP ${resp.status}`;
      const err = new Error(msg);
      err.status = resp.status;
      err.payload = payload;
      if (resp.status >= 500) {
        err.isServerError = true;
        setConnectionIssue("server", `HTTP ${resp.status}`);
      }
      throw err;
    }
    setConnectionIssue(null);
    return payload;
  }

  function currentRev() {
    return state.data ? state.data.revision : null;
  }

  // --- Drawer & Hash Tab Routing ---
  function syncScrollLock() {
    const locked =
      ($("sidebar") && $("sidebar").classList.contains("open")) ||
      Boolean(document.querySelector(".modal-backdrop:not(.hidden)"));
    document.documentElement.classList.toggle("scroll-locked", locked);
    document.body.classList.toggle("scroll-locked", locked);
  }

  function closeDrawer() {
    $("sidebar").classList.remove("open");
    $("drawer-backdrop").classList.add("hidden");
    syncScrollLock();
  }

  function openDrawer() {
    $("sidebar").classList.add("open");
    $("drawer-backdrop").classList.remove("hidden");
    syncScrollLock();
  }

  function readTabFromHash() {
    const h = window.location.hash || "";
    const m = h.match(/tab=([a-z]+)/);
    return (m && TAB_META[m[1]]) ? m[1] : "wms";
  }

  function animateCountValue(el) {
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el._countRaf) cancelAnimationFrame(el._countRaf);
    const raw = el.dataset.countTarget || (el.textContent || "").trim();
    const m = raw.match(/^(-?\d+(?:\.\d+)?)(\s*(?:%|SKU|phút|min|分钟)?)$/i);
    if (!m) return;
    const target = parseFloat(m[1]);
    if (!Number.isFinite(target) || target === 0) return;
    el.dataset.countTarget = raw;
    const suffix = m[2] || "";
    const decimals = (m[1].split(".")[1] || "").length;
    const dur = 280;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = target * eased;
      el.textContent = (decimals ? cur.toFixed(decimals) : String(Math.round(cur))) + suffix;
      if (p < 1) {
        el._countRaf = requestAnimationFrame(step);
      } else {
        el.textContent = raw;
        el._countRaf = 0;
      }
    };
    el._countRaf = requestAnimationFrame(step);
  }

  function animateTabEntrance(tab) {
    const panel = $(`tab-${tab}`);
    if (!panel || panel.classList.contains("hidden")) return;
    panel.classList.remove("tab-entering");
    if (panel._tabEnterTimer) clearTimeout(panel._tabEnterTimer);
    void panel.offsetWidth;
    panel.classList.add("tab-entering");
    // Strip .tab-entering once CSS animations settle so its transform never traps fixed overlays
    panel._tabEnterTimer = setTimeout(() => {
      panel.classList.remove("tab-entering");
      panel._tabEnterTimer = 0;
    }, 460);
    panel.querySelectorAll(".kpi-val").forEach(animateCountValue);
  }

  function setTab(tab, pushHash = true) {
    if (!TAB_META[tab]) tab = "wms";
    const targetPanel = $(`tab-${tab}`);
    const alreadyOpen = state.activeTab === tab && targetPanel && !targetPanel.classList.contains("hidden");
    state.activeTab = tab;
    if (pushHash && window.location.hash !== `#tab=${tab}`) {
      window.location.hash = `#tab=${tab}`;
    }
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `tab-${tab}`);
    });
    document.querySelectorAll("#nav-tabs .nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll("#mobile-bottom-nav .mnav-btn[data-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    $("page-title").textContent = t(`tab_${tab}`, TAB_META[tab]);
    closeDrawer();
    if (!alreadyOpen) animateTabEntrance(tab);
    if (tab === "routing") renderWarehouse3D();
  }

  // --- Data Load (Single-fetch AbortController guard) ---
  async function loadWarehouse(silent = false) {
    if (state.fetchCtrl) {
      state.fetchCtrl.abort();
    }
    const ctrl = new AbortController();
    state.fetchCtrl = ctrl;
    const rfBtn = $("refresh-btn");
    if (rfBtn && !silent) rfBtn.classList.add("is-loading");
    try {
      const data = await api("/api/warehouse", { signal: ctrl.signal });
      if (state.fetchCtrl === ctrl) state.fetchCtrl = null;
      const incomingOrders = data.orders || [];
      if (state.seenOrderIds.size > 0) {
        const added = incomingOrders.filter((o) => !state.seenOrderIds.has(o.id)).map((o) => o.id);
        if (added.length) {
          added.forEach((id) => state.freshOrderIds.add(id));
          setTimeout(() => {
            added.forEach((id) => state.freshOrderIds.delete(id));
          }, 2400);
        }
      }
      state.seenOrderIds = new Set(incomingOrders.map((o) => o.id));
      state.data = data;
      renderAll();
      if (!silent) toast("Đã làm mới dữ liệu");
    } catch (err) {
      if (err.name === "AbortError" && !err.isTimeout) return;
      if (err.status === 401) {
        showLogin();
        return;
      }
      if (!state.data && (err.isNetworkError || err.isServerError)) {
        const kind = err.isServerError ? "server" : err.isTimeout ? "timeout" : "offline";
        showBootError(kind, err.status ? `HTTP ${err.status}` : err.message);
        return;
      }
      toast(err.message);
    } finally {
      if (rfBtn && !silent) rfBtn.classList.remove("is-loading");
    }
  }

  function showLogin() {
    if (state.notifPollTimer) {
      clearInterval(state.notifPollTimer);
      state.notifPollTimer = null;
    }
    state.lastNotifId = 0;
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
    closeDrawer();
    hideBootScreen();
    $("app-shell").classList.add("hidden");
    $("login-view").classList.remove("hidden");
  }

  function showApp() {
    hideBootScreen();
    $("login-view").classList.add("hidden");
    $("app-shell").classList.remove("hidden");
    setTab(readTabFromHash(), false);
    if (!state.notifPollTimer) {
      state.notifPollTimer = setInterval(pollNotifications, 20000);
    }
  }

  function renderNotifications() {
    if (!state.data) return;
    const notifData = state.data.notifications || { notifications: [], unread_count: 0 };
    const items = notifData.notifications || [];
    const unread = Number(notifData.unread_count || 0);
    if (items.length && state.lastNotifId === 0) {
      state.lastNotifId = items[0].id;
    }
    const badge = $("notif-badge");
    if (badge) {
      badge.textContent = unread > 99 ? "99+" : String(unread);
      badge.classList.toggle("hidden", unread <= 0);
    }
    const listEl = $("notif-list");
    if (listEl) {
      listEl.innerHTML = items.length
        ? items.map((n) => `
            <div class="notif-item ${n.is_read ? "" : "unread"}" data-nid="${n.id}" data-oid="${esc(n.order_id || "")}">
              <div class="notif-item-head">
                <strong>${esc(n.title)}</strong>
                <span class="small muted">${esc((n.created_at || "").slice(11, 16))} ${esc((n.created_at || "").slice(8, 10))}/${esc((n.created_at || "").slice(5, 7))}</span>
              </div>
              <div class="small">${esc(n.body)}</div>
              <div class="chip-row mt-xs">
                ${n.is_read ? `<span class="badge badge-muted">Đã đọc</span>` : `<span class="badge badge-info">Mới</span>`}
                ${n.zalo_sent ? `<span class="badge badge-ok">Đã báo Zalo</span>` : ""}
              </div>
            </div>`).join("")
        : `<div class="muted small">Chưa có thông báo nào cho tài khoản <strong>${esc(state.data.user.username)}</strong>.</div>`;
    }
  }

  async function pollNotifications() {
    if (!state.data || $("app-shell").classList.contains("hidden") || navigator.onLine === false) return;
    try {
      const res = await api("/api/notifications");
      state.data.notifications = res;
      const items = res.notifications || [];
      const newestUnread = items.find((n) => !n.is_read && n.id > state.lastNotifId);
      if (newestUnread) {
        state.lastNotifId = newestUnread.id;
        const bell = $("notif-bell-btn");
        if (bell) {
          bell.classList.remove("bell-ring");
          void bell.offsetWidth;
          bell.classList.add("bell-ring");
          setTimeout(() => bell.classList.remove("bell-ring"), 650);
        }
        toast(`🔔 ${newestUnread.title}`);
        await loadWarehouse(true);
        return;
      }
      if (items.length && items[0].id > state.lastNotifId) state.lastNotifId = items[0].id;
      renderNotifications();
    } catch (_) {}
  }

  function openAssignModal(oid) {
    if (!state.data) return;
    const o = (state.data.orders || []).find((x) => x.id === oid);
    if (!o) return toast(`Không tìm thấy đơn ${oid}`);
    state.assignTargetOid = oid;
    $("assign-modal-subtitle").textContent = `${t("assign_order_lbl")} ${o.id} · ${o.customer_name}`;
    const itemsTxt = o.lines.map((l) => `${l.requested_qty} ${l.unit} ${l.product_name}`).join(", ");
    const dlTxt = (o.deadline_at || "").slice(0, 16).replace("T", " ");
    $("assign-order-summary").innerHTML = `<div><strong>${esc(t("assign_items_lbl"))}</strong> ${esc(itemsTxt)}</div><div class="mt-xs"><strong>${esc(t("assign_dl_lbl"))}</strong> ${esc(dlTxt)} · <strong>${esc(t("assign_ch_lbl"))}</strong> ${esc(o.source)}</div>`;

    const users = (state.data.users || []).filter((u) => Number(u.active ?? 1) === 1 && (u.role === "staff" || u.role === "admin"));
    const sel = $("assign-user-select");
    const defaultPick = o.assigned_to || (users.find((u) => u.username === state.data.user.username)?.username) || (users[0]?.username || "");
    sel.innerHTML = users.map((u) => {
      const zaloNote = u.zalo_user_id ? " · Có Zalo" : "";
      const cnt = u.open_order_count || 0;
      const roleShort = u.role === "admin" ? "Admin" : "NV Kho";
      return `<option value="${esc(u.username)}" ${u.username === defaultPick ? "selected" : ""}>${esc(u.full_name)} (@${esc(u.username)} · ${roleShort} · ${cnt} đơn mở${zaloNote})</option>`;
    }).join("");
    $("assign-note-input").value = "";
    $("assign-order-modal").classList.remove("hidden");
  }

  // --- Render Everything ---
  function renderAll() {
    if (!state.data) return;
    const d = state.data;
    $("ws-name").textContent = d.workspace.name;
    if ($("topbar-ws-pill")) $("topbar-ws-pill").textContent = d.workspace.name;
    $("rev-badge").textContent = `v${d.revision}`;
    $("user-badge").textContent = `${d.user.full_name} (${d.user.role})`;

    const openAllCount = (d.orders || []).filter((o) => o.status === "NEW").length;
    const openZaloCount = (d.orders || []).filter((o) => o.source === "ZALO" && o.status === "NEW").length;
    if ($("nav-wms-badge")) {
      $("nav-wms-badge").textContent = String(openAllCount);
      $("nav-wms-badge").classList.toggle("hidden", openAllCount <= 0);
    }
    if ($("mnav-wms-badge")) {
      $("mnav-wms-badge").textContent = String(openAllCount);
      $("mnav-wms-badge").classList.toggle("hidden", openAllCount <= 0);
    }
    if ($("nav-zalo-badge")) {
      $("nav-zalo-badge").textContent = String(openZaloCount);
      $("nav-zalo-badge").classList.toggle("hidden", openZaloCount <= 0);
    }
    if ($("mnav-zalo-badge")) {
      $("mnav-zalo-badge").textContent = String(openZaloCount);
      $("mnav-zalo-badge").classList.toggle("hidden", openZaloCount <= 0);
    }

    // Render topbar user profile button
    const roleLabels = { admin: "Admin", staff: "Nhân viên", viewer: "Giám sát" };
    const roleInitials = { admin: "AD", staff: "NV", viewer: "GS" };
    if ($("top-user-name")) $("top-user-name").textContent = d.user.full_name;
    if ($("top-user-role")) {
      $("top-user-role").textContent = roleLabels[d.user.role] || d.user.role;
      $("top-user-role").className = `user-role-badge role-tag ${d.user.role}`;
    }
    if ($("user-avatar")) {
      $("user-avatar").textContent = roleInitials[d.user.role] || d.user.username.slice(0, 2).toUpperCase();
      $("user-avatar").className = `user-avatar ${d.user.role}`;
    }

    const isAdmin = d.user.role === "admin";
    const canWrite = d.user.role === "admin" || d.user.role === "staff";
    document.querySelectorAll(".admin-only").forEach((el) => el.classList.toggle("hidden", !isAdmin));
    $("wms-submit-order").disabled = !canWrite;
    if ($("wms-bulk-picker-btn")) $("wms-bulk-picker-btn").disabled = !canWrite;
    if ($("out-bulk-picker-btn")) $("out-bulk-picker-btn").disabled = !canWrite;
    if ($("out-submit-btn")) $("out-submit-btn").disabled = !canWrite || state.outDraft.length === 0;
    if ($("in-bulk-picker-btn")) $("in-bulk-picker-btn").disabled = !canWrite;
    $("in-submit-btn").disabled = !canWrite || state.inDraft.length === 0;
    if ($("zalo-new-thread-btn")) $("zalo-new-thread-btn").disabled = !canWrite;
    if ($("zalo-clear-thread-btn")) $("zalo-clear-thread-btn").disabled = !canWrite;
    if ($("zalo-sandbox-clear-btn")) $("zalo-sandbox-clear-btn").disabled = !canWrite;
    if ($("zalo-send-direct-btn")) $("zalo-send-direct-btn").disabled = !canWrite;
    if ($("zalo-sim-role")) $("zalo-sim-role").disabled = !isAdmin;
    if ($("zalo-msg")) $("zalo-msg").disabled = !canWrite;
    if ($("zalo-sim-msg")) $("zalo-sim-msg").disabled = !canWrite;
    if ($("zalo-sender")) $("zalo-sender").disabled = !canWrite;
    if ($("zalo-uid")) $("zalo-uid").disabled = !canWrite;
    const zaloSubmitBtn = $("zalo-sandbox-form") ? $("zalo-sandbox-form").querySelector('button[type="submit"]') : null;
    if (zaloSubmitBtn) zaloSubmitBtn.disabled = !canWrite;
    document.querySelectorAll(".zalo-sample").forEach((btn) => { btn.disabled = !canWrite; });

    populateSkuDropdowns();
    renderNotifications();
    renderWmsTab();
    renderZaloTab();
    renderRoutingControls();
    if (state.activeTab === "routing") renderWarehouse3D();
    renderOutboundTab();
    renderInboundTab();
    renderInventoryTab();
    renderLotsAndHistoryTab();
    renderKpiTab();
    renderIntegrationsTab();
    applyMobileTableLabels(document);
  }

  function populateSkuDropdowns() {
    const inv = state.data.inventory;
    const opts = inv
      .map((r) => `<option value="${esc(r.sku)}">${esc(r.sku)} · ${esc(r.product_name)} (Tồn: ${r.stock} ${esc(r.unit)})</option>`)
      .join("");
    ["route-add-sku", "wms-sku", "out-sku", "in-sku"].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = opts;
      if (prev && inv.some((r) => r.sku === prev)) sel.value = prev;
    });
    if ($("out-sku")) updateOutSkuHint();

    // Category & Rack filters
    const cats = [...new Set(inv.map((r) => r.category))].sort();
    const racks = [...new Set(inv.map((r) => r.rack))].sort();
    const catSel = $("inv-cat-filter");
    const prevCat = catSel.value;
    catSel.innerHTML = `<option value="">Tất cả nhóm hàng</option>` + cats.map((c) => `<option>${esc(c)}</option>`).join("");
    catSel.value = prevCat;

    const rackSel = $("inv-rack-filter");
    const prevRack = rackSel.value;
    rackSel.innerHTML = `<option value="">Tất cả kệ</option>` + racks.map((rk) => `<option>${esc(rk)}</option>`).join("");
    rackSel.value = prevRack;
  }

  function getFilteredWmsOrders() {
    const q = foldVi(state.wmsSearchQuery || "");
    return (state.data.orders || []).filter((o) => {
      if (state.wmsStageFilter && o.status !== state.wmsStageFilter) return false;
      if (!state.wmsStageFilter && state.wmsFilter === "ALL" && o.status === "COMPLETED") return false;
      if (state.wmsFilter === "MINE" && o.assigned_to !== state.data.user.username) return false;
      if (state.wmsFilter === "OPEN" && (o.status === "COMPLETED" || o.status === "CANCELLED")) return false;
      if (state.wmsFilter === "COMPLETED" && o.status !== "COMPLETED") return false;
      if (q) {
        const hay = foldVi(`${o.id} ${o.customer_name} ${o.customer_phone || ""} ${o.assigned_to || ""} ${(o.lines || []).map((l) => l.sku).join(" ")}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  const WAVE_PALETTE = ["#2563EB", "#10B981", "#F59E0B", "#8B5CF6", "#F43F5E", "#06B6D4"];
  function pickerColorClass(colorHex, fallbackIdx = 0) {
    const idx = WAVE_PALETTE.findIndex((c) => c.toLowerCase() === String(colorHex || "").toLowerCase());
    return idx >= 0 ? idx : fallbackIdx % 6;
  }

  function renderWmsWavesPanel() {
    const panel = $("wms-waves-panel");
    if (!panel || !state.data) return;
    const allWaves = state.data.waves || [];
    const activeWaves = allWaves.filter((w) => w.status === "IN_PROGRESS" || w.status === "READY_TO_SHIP");
    const historyWaves = allWaves.filter((w) => w.status === "COMPLETED" || w.status === "CANCELLED");
    if (!allWaves.length) {
      panel.classList.add("hidden");
      panel.innerHTML = "";
      return;
    }
    const mode = state.wmsWaveView === "HISTORY" && historyWaves.length ? "HISTORY" : "ACTIVE";
    const waves = mode === "HISTORY" ? historyWaves : activeWaves;

    const me = state.data.user.username;
    const isAdmin = state.data.user.role === "admin";
    const canWrite = state.data.user.role !== "viewer";
    const algoNames = { optimal: "Held-Karp / 2-Opt", lshape: "L-Shape", largest_gap: "Largest Gap" };
    const waveStatusLabel = {
      IN_PROGRESS: ["Đang lấy hàng đa Picker", "badge-warn"],
      READY_TO_SHIP: ["Đã lấy xong · Sẵn sàng xuất FIFO", "badge-ok"],
      COMPLETED: ["Hoàn tất xuất FIFO", "badge-ok"],
      CANCELLED: ["Đã hủy", "badge-muted"],
    };

    panel.classList.remove("hidden");
    panel.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Đợt lấy hàng (Wave Picking đa Picker · ${activeWaves.length} đang chạy)</h3>
          <div class="small muted">Mỗi Picker phụ trách một vùng kệ / cụm đơn riêng như kho thực tế</div>
        </div>
        <div class="chip-row">
          <button type="button" class="chip wave-view-switch ${mode === "ACTIVE" ? "active" : ""}" data-view="ACTIVE">Đang chạy (${activeWaves.length})</button>
          <button type="button" class="chip wave-view-switch ${mode === "HISTORY" ? "active" : ""}" data-view="HISTORY">Lịch sử Wave cũ (${historyWaves.length})</button>
        </div>
      </div>
      ${
        waves.length
          ? waves
              .map((w) => {
                const isClosed = w.status === "COMPLETED" || w.status === "CANCELLED";
                const [stLbl, stCls] = waveStatusLabel[w.status] || [w.status, "badge-info"];
                const pickersHtml = (w.pickers || [])
                  .map((p, idx) => {
                    const cIdx = pickerColorClass(p.color, idx);
                    const pBadge = p.status === "PICKED"
                      ? `<span class="badge badge-ok">Đã lấy xong ✓</span>`
                      : p.status === "PICKING"
                      ? `<span class="badge badge-warn">Đang đi lấy...</span>`
                      : `<span class="badge badge-muted">Chờ lấy</span>`;
                    const canActPicker = !isClosed && canWrite && (p.picker_username === me || isAdmin);
                    const actBtns = canActPicker
                      ? `<div class="btn-row">
                          ${p.status === "PENDING" ? `<button type="button" class="btn btn-outline btn-xs wave-picker-act" data-wid="${esc(w.id)}" data-picker="${esc(p.picker_username)}" data-status="PICKING">Bắt đầu lấy</button>` : ""}
                          ${p.status !== "PICKED" ? `<button type="button" class="btn btn-primary btn-xs wave-picker-act" data-wid="${esc(w.id)}" data-picker="${esc(p.picker_username)}" data-status="PICKED">Đã lấy xong</button>` : ""}
                          <button type="button" class="btn btn-secondary btn-xs wave-view-picker-3d" data-wid="${esc(w.id)}" data-picker="${esc(p.picker_username)}">Lộ trình 3D</button>
                        </div>`
                      : `<button type="button" class="btn btn-secondary btn-xs wave-view-picker-3d" data-wid="${esc(w.id)}" data-picker="${esc(p.picker_username)}">Xem 3D</button>`;
                    return `<div class="wave-picker-card wave-card-c${cIdx}">
                      <div class="sidebar-head">
                        <div class="picker-name-row">
                          <span class="picker-dot picker-c${cIdx}"></span>
                          <strong>${esc(p.picker_name)}</strong>
                        </div>
                        ${pBadge}
                      </div>
                      <div class="small muted">${esc(p.zone_label)} · ${p.sku_count} SKU (${p.total_units} SP) · ${p.order_count} đơn</div>
                      <div class="small">Quãng đường: <strong>${p.total_distance}</strong> (-${p.saved_pct}% · ~${p.estimated_pick_seconds}s)</div>
                      ${actBtns}
                    </div>`;
                  })
                  .join("");
                const timeMeta = w.completed_at
                  ? ` · Hoàn tất: ${fmtDateTime(w.completed_at)}`
                  : w.created_at
                  ? ` · Tạo lúc: ${fmtDateTime(w.created_at)}`
                  : "";
                return `<div class="wave-card-item">
                  <div class="card-head">
                    <div>
                      <strong class="mono">${esc(w.id)}</strong> · <strong>${esc(w.wave_name)}</strong>
                      <span class="badge ${stCls}">${esc(stLbl)}</span>
                      <div class="small muted mt-xs">${w.mode === "zone" ? "Zone Picking" : "Batch Picking"} · ${esc(algoNames[w.strategy] || w.strategy)} · ${w.total_orders} đơn · ${w.total_skus} SKU (${w.total_units} SP) · Tổng quãng đường: ${w.total_distance} (Giảm ${w.saved_pct}%)${esc(timeMeta)}</div>
                    </div>
                    <div class="btn-row">
                      <button type="button" class="btn btn-secondary btn-sm wave-view-all-3d" data-wid="${esc(w.id)}">Xem 3D toàn Wave</button>
                      ${!isClosed && canWrite ? `<button type="button" class="btn btn-primary btn-sm wave-complete-fifo-btn" data-wid="${esc(w.id)}">Xuất kho FIFO cả Wave (${w.total_orders} đơn)</button>` : ""}
                      ${!isClosed && isAdmin ? `<button type="button" class="btn btn-outline-danger btn-sm wave-cancel-btn" data-wid="${esc(w.id)}">Hủy Wave</button>` : ""}
                    </div>
                  </div>
                  <div class="wave-picker-grid">${pickersHtml}</div>
                </div>`;
              })
              .join("")
          : `<div class="small muted mt-sm">Không có Wave nào đang chạy. Bấm <strong>Lịch sử Wave cũ (${historyWaves.length})</strong> ở trên để xem lại các Wave đã hoàn tất hoặc đã hủy.</div>`
      }
    `;
  }

  // --- Tab 1: WMS ---
  function renderWmsTab() {
    const sc = state.data.kpis.stage_counts;
    const stageIcons = {
      new: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/></svg>`,
      conf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>`,
      pick: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>`,
      stage: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/></svg>`,
      done: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>`,
    };
    const cards = [
      ["NEW", t("stage_NEW"), sc.NEW, "", stageIcons.new],
      ["CONFIRMED", t("stage_CONFIRMED"), sc.CONFIRMED, "amber", stageIcons.conf],
      ["PICKING", t("stage_PICKING"), sc.PICKING, "amber", stageIcons.pick],
      ["STAGING", t("stage_STAGING"), sc.STAGING, "", stageIcons.stage],
      ["COMPLETED", t("stage_COMPLETED"), sc.COMPLETED, "ok", stageIcons.done],
    ];
    $("wms-stage-strip").innerHTML = cards
      .map(([code, lbl, val, cls, ico]) => {
        const activeCls = state.wmsStageFilter === code ? " active-filter" : "";
        return kpiCardHtml(
          lbl,
          val,
          `${cls} clickable${activeCls}`.trim(),
          ico,
          "",
          `data-stage="${code}" tabindex="0" role="button"`
        );
      })
      .join("");

    renderWmsDraft();
    renderWmsWavesPanel();

    const canWrite = state.data.user.role !== "viewer";
    if ($("wms-bulk-orders-btn")) $("wms-bulk-orders-btn").disabled = !canWrite;
    const orders = getFilteredWmsOrders();
    const validIds = new Set(orders.map((o) => o.id));
    state.wmsSelectedOrders = state.wmsSelectedOrders.filter((id) => validIds.has(id));

    const totalPages = Math.max(1, Math.ceil(orders.length / state.wmsPageSize));
    if (state.wmsPage > totalPages) state.wmsPage = totalPages;
    if (state.wmsPage < 1) state.wmsPage = 1;
    const startIdx = (state.wmsPage - 1) * state.wmsPageSize;
    const pageOrders = orders.slice(startIdx, startIdx + state.wmsPageSize);

    $("wms-sel-count").textContent = state.wmsSelectedOrders.length;
    if ($("wms-wave-sel-count")) $("wms-wave-sel-count").textContent = state.wmsSelectedOrders.length;
    $("wms-batch-route-btn").classList.toggle("hidden", state.wmsSelectedOrders.length === 0);
    if ($("wms-open-wave-btn")) {
      $("wms-open-wave-btn").classList.toggle("hidden", !canWrite || state.wmsSelectedOrders.length === 0);
    }
    if ($("wms-select-all-filtered-btn")) {
      const showSelAll = orders.length > pageOrders.length && state.wmsSelectedOrders.length < orders.length;
      $("wms-select-all-filtered-btn").classList.toggle("hidden", !showSelAll);
      $("wms-select-all-filtered-btn").textContent = `Chọn hết ${orders.length} đơn đang lọc`;
    }
    $("wms-check-all").checked = pageOrders.length > 0 && pageOrders.every((o) => state.wmsSelectedOrders.includes(o.id));

    $("wms-orders-body").innerHTML = pageOrders.length
      ? pageOrders
          .map((o) => {
            const [stText, stCls] = stageBadgeInfo(o.status);
            const dl = o.deadline_at ? o.deadline_at.slice(11, 16) + " " + o.deadline_at.slice(8, 10) + "/" + o.deadline_at.slice(5, 7) : "";
            const itemsText = o.lines.map((l) => `${l.sku}×${l.requested_qty}`).join(", ");
            const next = nextStageInfo(o.status);
            const nextBtn = (next && canWrite)
              ? `<button type="button" class="btn btn-outline btn-xs wms-stage-btn" data-id="${esc(o.id)}" data-next="${next[0]}">${esc(next[1])}</button>`
              : "";
            const routeBtn = `<button type="button" class="btn btn-secondary btn-xs wms-route-btn" data-id="${esc(o.id)}">${esc(t("btn_route_3d"))}</button>`;
            const issueBtn = (o.status !== "COMPLETED" && o.status !== "CANCELLED" && canWrite)
              ? `<button type="button" class="btn btn-primary btn-xs wms-issue-btn" data-id="${esc(o.id)}">${esc(t("btn_issue_fifo"))}</button>`
              : "";
            const checked = state.wmsSelectedOrders.includes(o.id) ? "checked" : "";
            const users = state.data.users || [];
            const assignedUser = users.find((u) => u.username === o.assigned_to);
            const assignedLabel = assignedUser ? `${assignedUser.full_name}` : (o.assigned_to ? `@${o.assigned_to}` : t("unassigned"));
            const assignedBadge = o.assigned_to
              ? `<span class="badge badge-success" title="@${esc(o.assigned_to)}">${esc(assignedLabel)}</span>`
              : `<span class="badge badge-muted">${esc(t("unassigned"))}</span>`;
            return `<tr class="${state.freshOrderIds.has(o.id) ? "row-fresh" : ""}">
              <td><input type="checkbox" class="wms-row-check" data-id="${esc(o.id)}" ${checked} aria-label="${esc(o.id)}" /></td>
              <td><button type="button" class="link-btn mono order-detail-trigger" data-id="${esc(o.id)}">${esc(o.id)}</button>${o.active_wave_id ? ` <span class="badge badge-info mono">${esc(o.active_wave_id)}</span>` : ""}${o.shortage_flag ? ` <span class="badge badge-danger">${esc(t("shortage_tag"))}</span>` : ""}</td>
              <td><span class="badge badge-info">${esc(o.source)}</span></td>
              <td>${esc(o.customer_name)}</td>
              <td>${esc(itemsText)}</td>
              <td class="mono">${esc(dl)}</td>
              <td>${assignedBadge}</td>
              <td><span class="badge ${stCls}">${esc(stText)}</span></td>
              <td><div class="btn-row"><button type="button" class="btn btn-outline btn-xs order-detail-trigger" data-id="${esc(o.id)}">${esc(t("btn_detail"))}</button>${nextBtn}${routeBtn}${issueBtn}</div></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="9" class="muted">${esc(t("empty_orders"))}</td></tr>`;

    if ($("wms-pagination-bar")) {
      const fromN = orders.length ? startIdx + 1 : 0;
      const toN = Math.min(orders.length, startIdx + state.wmsPageSize);
      $("wms-pagination-bar").innerHTML = orders.length
        ? `<div class="muted">Hiển thị <strong>${fromN}–${toN}</strong> / <strong>${orders.length}</strong> đơn ${state.wmsSelectedOrders.length ? `· Đã chọn <strong>${state.wmsSelectedOrders.length}</strong>` : ""}</div>
           <div class="pagination-controls">
             <select id="wms-page-size" aria-label="Số đơn mỗi trang">
               ${[25, 50, 100].map((sz) => `<option value="${sz}" ${state.wmsPageSize === sz ? "selected" : ""}>${sz}/trang</option>`).join("")}
             </select>
             <button type="button" class="btn btn-outline btn-xs wms-page-btn" data-page="${state.wmsPage - 1}" ${state.wmsPage <= 1 ? "disabled" : ""}>‹ Trước</button>
             <span>Trang <strong>${state.wmsPage}</strong> / ${totalPages}</span>
             <button type="button" class="btn btn-outline btn-xs wms-page-btn" data-page="${state.wmsPage + 1}" ${state.wmsPage >= totalPages ? "disabled" : ""}>Sau ›</button>
           </div>`
        : "";
    }

    // Also update Outbound order link dropdown
    const openOrders = state.data.orders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED");
    const linkSel = $("out-order-link");
    const prevLink = linkSel.value;
    linkSel.innerHTML = `<option value="">--</option>` +
      openOrders.map((o) => `<option value="${esc(o.id)}">${esc(o.id)} · ${esc(o.customer_name)}</option>`).join("");
    if (prevLink && openOrders.some((o) => o.id === prevLink)) linkSel.value = prevLink;
    applyMobileTableLabels($("tab-wms"));
  }

  function renderWmsDraft() {
    if (!state.wmsDraft.length) {
      $("wms-draft-lines").textContent = t("draft_empty");
      return;
    }
    $("wms-draft-lines").innerHTML = state.wmsDraft
      .map((l, idx) => `<span class="chip">${esc(l.sku)} × ${l.quantity} <button type="button" class="chip-x wms-del-line" data-idx="${idx}" aria-label="Bỏ dòng">×</button></span>`)
      .join(" ");
  }

  // --- Tab 2: Zalo ---
  function getZaloThreadsFromState() {
    const allMsgs = (state.data && state.data.zalo_messages) || [];
    const sum = (state.data && state.data.zalo_summary) || {};
    if (Array.isArray(sum.threads)) return sum.threads;
    const tMap = {};
    allMsgs.forEach((m) => {
      if (!tMap[m.zalo_user_id]) {
        tMap[m.zalo_user_id] = {
          zalo_user_id: m.zalo_user_id,
          sender_name: m.sender_name,
          last_message: m.message_text,
          last_at: m.created_at,
          message_count: 0,
        };
      }
      tMap[m.zalo_user_id].message_count += 1;
    });
    return Object.values(tMap);
  }

  function renderZaloThreadMessages(chatEl, threadMsgs, emptyHtml, showDebugBadges = false) {
    if (!chatEl) return;
    chatEl.innerHTML = threadMsgs.length
      ? threadMsgs
          .map((m) => {
            if (m.intent === "STAFF_REPLY") {
              let sentBadge = `<span class="badge badge-info">NV trả lời</span>`;
              try {
                const p = JSON.parse(m.parsed_json || "{}");
                if (p.zalo_sent) sentBadge = `<span class="badge badge-ok">Đã gửi Zalo</span>`;
              } catch (_) {}
              return `<div class="chat-turn">
                <div class="chat-bubble out">
                  <div class="chat-meta"><strong>Zalo OA · CSKH</strong>${sentBadge}<span>${esc(m.created_at.slice(11, 19))}</span></div>
                  <div class="chat-msg-text">${esc(m.reply_text)}</div>
                </div>
              </div>`;
            }
            if (m.intent === "HANDOFF_WAIT") {
              return `<div class="chat-turn">
                <div class="chat-bubble in">
                  <div class="chat-meta"><strong>${esc(m.sender_name)}</strong><span class="badge badge-warn">Chờ nhân viên</span><span>${esc(m.created_at.slice(11, 19))}</span></div>
                  <div class="chat-msg-text">${esc(m.message_text)}</div>
                </div>
              </div>`;
            }
            const badgesHtml = showDebugBadges ? (() => {
              try {
                const p = JSON.parse(m.parsed_json || "{}");
                const badges = [];
                if (p.route === "ROUTER_FAST") badges.push(`<span class="badge badge-info" title="0-token Router">ROUTER · 0 tok</span>`);
                else if (p.route === "CONTEXT_RESOLVER") badges.push(`<span class="badge badge-info" title="Ngữ cảnh đa lượt">CONTEXT</span>`);
                else if (p.route === "CACHE_HIT" || p.cache_hit) badges.push(`<span class="badge badge-ok" title="Cache">CACHE · 0 tok</span>`);
                else if (p.route === "INJECTION_BLOCKED" || p.injection_blocked) badges.push(`<span class="badge badge-danger">SHIELD BLOCKED</span>`);
                else if (p.ai_used) badges.push(`<span class="badge badge-ok" title="${esc(p.ai_model || "Groq AI")}">AI RAG</span>`);
                if (p.role) badges.push(`<span class="badge">${esc(p.role)}</span>`);
                return badges.join("");
              } catch (_) { return ""; }
            })() : "";
            return `<div class="chat-turn">
              <div class="chat-bubble in">
                <div class="chat-meta"><strong>${esc(m.sender_name)}</strong><span>${esc(m.created_at.slice(11, 19))}</span></div>
                <div class="chat-msg-text">${esc(m.message_text)}</div>
              </div>
              <div class="chat-bubble out">
                <div class="chat-meta"><strong>Zalo OA</strong><span class="badge badge-info">${esc(m.intent)}</span>${badgesHtml}${m.order_id ? `<button type="button" class="link-btn mono order-detail-trigger" data-id="${esc(m.order_id)}">${esc(m.order_id)}</button>` : ""}</div>
                <div class="chat-msg-text">${esc(m.reply_text)}</div>
              </div>
            </div>`;
          })
          .join("")
      : emptyHtml;
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function renderZaloTab() {
    const allMsgs = state.data.zalo_messages || [];
    const aiBadge = $("zalo-ai-badge");
    if (aiBadge) {
      const ai = state.data.ai_status || {};
      if (ai.enabled) {
        aiBadge.textContent = `AI Groq · ${ai.model || "LLM"}`;
        aiBadge.classList.remove("hidden");
      } else {
        aiBadge.textContent = "Rule-based";
        aiBadge.classList.remove("hidden");
      }
    }
    const threads = getZaloThreadsFromState();
    const allZaloOrders = (state.data.orders || []).filter((o) => o.source === "ZALO" && o.status !== "CANCELLED");

    // Auto-select the first real customer/thread that has activity when page first loads
    if (!state.zaloThreadPicked) {
      const curUid = (state.activeZaloUid || "").trim();
      const hasCurMsgs = allMsgs.some((m) => m.zalo_user_id === curUid);
      const hasCurOrders = allZaloOrders.some((o) => o.zalo_user_id === curUid);
      if (!hasCurMsgs && !hasCurOrders) {
        let pickUid = "";
        let pickName = "";
        if (threads.length) {
          pickUid = threads[0].zalo_user_id;
          pickName = threads[0].sender_name;
        } else if (allZaloOrders.length) {
          pickUid = allZaloOrders[0].zalo_user_id || curUid;
          pickName = allZaloOrders[0].customer_name || "";
        }
        if (pickUid) {
          state.activeZaloUid = pickUid;
          state.activeZaloName = pickName;
        }
      }
    }

    const activeUid = (state.activeZaloUid || "").trim();
    const matchedThread = threads.find((th) => th.zalo_user_id === activeUid);
    const activeName = (state.activeZaloName || (matchedThread && matchedThread.sender_name) || "").trim();
    state.activeZaloName = activeName;

    const contactBar = $("zalo-active-contact-bar");
    if (contactBar) {
      contactBar.innerHTML = activeUid
        ? `<span>Khách đang chọn: <strong>${esc(activeName || activeUid)}</strong></span><code class="small muted">${esc(activeUid)}</code>`
        : `<span class="small muted">Chưa có hội thoại khách nào.</span>`;
    }

    const curScopeBtn = $("zalo-scope-current-btn");
    if (curScopeBtn) {
      const disp = activeName || activeUid || t("zalo_pick_none");
      const shortDisp = disp.length > 16 ? `${disp.slice(0, 15)}…` : disp;
      curScopeBtn.textContent = activeUid ? `Đang chat: ${shortDisp}` : "Đang chat";
      curScopeBtn.title = `Chỉ hiện đơn của ${disp} (${activeUid})`;
    }
    // Sync segmented controls
    document.querySelectorAll("#zalo-scope-pills .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.scope === state.zaloScope && !state.zaloCustomerFilter);
    });
    document.querySelectorAll("#zalo-status-pills .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.zstatus === state.zaloStatusFilter);
    });

    // Populate quick customer dropdown from Zalo orders
    const custSel = $("zalo-order-customer-select");
    if (custSel) {
      const custCounts = {};
      allZaloOrders.forEach((o) => {
        const key = (o.customer_name || o.zalo_user_id || "").trim();
        if (key) custCounts[key] = (custCounts[key] || 0) + 1;
      });
      const keys = Object.keys(custCounts).sort((a, b) => a.localeCompare(b));
      custSel.innerHTML = `<option value="">Chọn khách có đơn (${keys.length})…</option>` +
        keys.map((k) => `<option value="${esc(k)}">${esc(k)} (${custCounts[k]} đơn)</option>`).join("");
      custSel.value = (state.zaloScope === "PICKED" && state.zaloCustomerFilter && custCounts[state.zaloCustomerFilter])
        ? state.zaloCustomerFilter
        : "";
    }

    // Searchable fixed-height inbox list (safe for 100+ customers)
    const countEl = $("zalo-thread-count");
    if (countEl) countEl.textContent = `${threads.length} khách`;
    const q = foldVi(state.zaloThreadSearch || "");
    const filteredThreads = q
      ? threads.filter((th) =>
          foldVi(`${th.sender_name} ${th.zalo_user_id} ${th.last_message || ""}`).includes(q)
        )
      : threads;

    const nameCounts = {};
    threads.forEach((th) => { nameCounts[th.sender_name] = (nameCounts[th.sender_name] || 0) + 1; });
    const handoffMap = Object.fromEntries(((state.data && state.data.zalo_handoffs) || []).map((h) => [h.zalo_user_id, h]));

    const bannerEl = $("zalo-handoff-banner");
    if (bannerEl) {
      const activeH = handoffMap[activeUid];
      if (activeH) {
        bannerEl.innerHTML = `
          <div><strong>${esc(t("zalo_handoff_prefix"))}</strong> ${esc(activeH.reason || "Support")} <span class="small muted">${esc(t("zalo_handoff_paused"))}</span></div>
          <button type="button" id="zalo-handoff-resolve-btn" class="btn btn-secondary btn-sm">${esc(t("zalo_handoff_resolve"))}</button>
        `;
        bannerEl.classList.remove("hidden");
      } else {
        bannerEl.innerHTML = "";
        bannerEl.classList.add("hidden");
      }
    }

    $("zalo-threads-bar").innerHTML = filteredThreads.length
      ? filteredThreads
          .map((th) => {
            const label = nameCounts[th.sender_name] > 1 ? `${th.sender_name} · ${th.zalo_user_id}` : th.sender_name;
            const timeTxt = th.last_at ? th.last_at.slice(11, 16) : "";
            const prevTxt = (th.last_message || "").replace(/\s+/g, " ").trim() || "(Chưa có nội dung)";
            const hasHandoff = Boolean(handoffMap[th.zalo_user_id]);
            return `<button type="button" class="zalo-thread-item ${th.zalo_user_id === activeUid ? "active" : ""} ${hasHandoff ? "needs-human" : ""}" data-uid="${esc(th.zalo_user_id)}" data-name="${esc(th.sender_name)}">
              <div class="zalo-thread-main">
                <div class="zalo-thread-name">${esc(label)}</div>
                <div class="zalo-thread-preview">${esc(prevTxt)}</div>
              </div>
              <div class="zalo-thread-meta">
                ${hasHandoff ? `<span class="badge badge-warn">${esc(t("zalo_need_staff_badge"))}</span>` : ""}
                <span>${esc(timeTxt)}</span>
                <span class="zalo-thread-cnt">${th.message_count}</span>
              </div>
            </button>`;
          })
          .join("")
      : `<div class="muted small" style="padding:8px 6px;">${q ? "Không tìm thấy khách phù hợp." : esc(t("zalo_no_threads"))}</div>`;

    // Strictly filter chat messages to the active customer's zalo_user_id in chronological order
    const threadMsgs = allMsgs
      .filter((m) => m.zalo_user_id === activeUid)
      .slice()
      .reverse();

    const clrBtn = $("zalo-clear-thread-btn");
    if (clrBtn) {
      const canWrite = state.data.user.role !== "viewer";
      clrBtn.disabled = !canWrite || !activeUid || threadMsgs.length === 0;
      clrBtn.title = threadMsgs.length === 0
        ? t("zalo_clear_empty_title")
        : `${t("zalo_clear_title")}: ${activeName || activeUid} (${threadMsgs.length})`;
    }

    renderZaloThreadMessages(
      $("zalo-chat-log"),
      threadMsgs,
      `<div class="muted small">${esc(t("zalo_no_msgs"))} <strong>${esc(activeName || activeUid)}</strong>.</div>`,
      false
    );

    // Derive Zalo orders directly from state.data.orders so all statuses & details stay accurate
    const statusFiltered = state.zaloStatusFilter === "OPEN"
      ? allZaloOrders.filter((o) => ["NEW", "CONFIRMED", "PICKING", "STAGING"].includes(o.status))
      : allZaloOrders;

    let visibleOrders = statusFiltered;
    let filterLabel = "";
    if (state.zaloScope === "PICKED" && state.zaloCustomerFilter) {
      visibleOrders = statusFiltered.filter(
        (o) => (o.customer_name || "").trim() === state.zaloCustomerFilter || o.zalo_user_id === state.zaloCustomerFilter
      );
      filterLabel = state.zaloCustomerFilter;
    } else if (state.zaloScope === "CURRENT") {
      visibleOrders = statusFiltered.filter((o) => (o.zalo_user_id && o.zalo_user_id === activeUid) || (activeName && o.customer_name === activeName));
      filterLabel = `${activeName || activeUid} (${activeUid})`;
    }

    const scopeNote = $("zalo-scope-note");
    if (scopeNote) {
      if (filterLabel) {
        scopeNote.innerHTML = `<span>Đang lọc đơn của: <strong>${esc(filterLabel)}</strong> (${visibleOrders.length} đơn)</span><button type="button" class="link-btn small" data-reset-scope="1">Xem tất cả</button>`;
        scopeNote.classList.remove("hidden");
      } else {
        scopeNote.innerHTML = "";
        scopeNote.classList.add("hidden");
      }
    }

    const bySku = {};
    visibleOrders.forEach((o) => {
      o.lines.forEach((l) => {
        if (!bySku[l.sku]) {
          bySku[l.sku] = { sku: l.sku, product_name: l.product_name, unit: l.unit, total_qty: 0, order_count: 0 };
        }
        bySku[l.sku].total_qty += l.requested_qty;
        bySku[l.sku].order_count += 1;
      });
    });
    const invMap = Object.fromEntries(state.data.inventory.map((r) => [r.sku, r.stock]));
    const items = Object.values(bySku)
      .sort((a, b) => a.sku.localeCompare(b.sku))
      .map((it) => {
        const avail = invMap[it.sku] || 0;
        return Object.assign({}, it, { available_stock: avail, gap: Math.max(0, it.total_qty - avail) });
      });

    $("zalo-summary-stats").innerHTML = [
      [t("zalo_kpi_orders"), visibleOrders.length],
      [t("zalo_kpi_skus"), items.length],
      [t("zalo_kpi_qty"), items.reduce((s, i) => s + i.total_qty, 0)],
    ]
      .map(([lbl, v]) => `<div class="kpi-card"><div class="kpi-label">${esc(lbl)}</div><div class="kpi-val">${v}</div></div>`)
      .join("");

    $("zalo-agg-body").innerHTML = items.length
      ? items
          .map(
            (it) => `<tr class="${it.gap > 0 ? "row-low" : ""}">
              <td><strong class="mono">${esc(it.sku)}</strong></td>
              <td>${esc(it.product_name)}</td>
              <td>${it.order_count}</td>
              <td>${it.total_qty} ${esc(it.unit)}</td>
              <td>${it.available_stock} ${esc(it.unit)}</td>
              <td>${it.gap > 0 ? `<span class="badge badge-danger">${esc(t("short_prefix"))} ${it.gap}</span>` : `<span class="badge badge-ok">${esc(t("stock_ok"))}</span>`}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="6" class="muted">${esc(t("zalo_agg_empty"))}</td></tr>`;

    const canWrite = state.data.user.role !== "viewer";
    $("zalo-orders-body").innerHTML = visibleOrders.length
      ? visibleOrders
          .map((o) => {
            const [stText, stCls] = stageBadgeInfo(o.status);
            const itemsText = o.lines.map((l) => `${l.sku}×${l.requested_qty}`).join(", ");
            const isClosed = o.status === "COMPLETED" || o.status === "CANCELLED";
            return `<tr class="${state.freshOrderIds.has(o.id) ? "row-fresh" : ""}">
              <td><button type="button" class="link-btn mono order-detail-trigger" data-id="${esc(o.id)}">${esc(o.id)}</button></td>
              <td>${esc(o.customer_name)}</td>
              <td>${esc(itemsText)}</td>
              <td><span class="badge ${stCls}">${esc(stText)}</span></td>
              <td><div class="btn-row">
                <button type="button" class="btn btn-outline btn-xs order-detail-trigger" data-id="${esc(o.id)}">${esc(t("btn_detail"))}</button>
                <button type="button" class="btn btn-secondary btn-xs zalo-order-route" data-id="${esc(o.id)}">${esc(t("btn_route_short"))}</button>
                ${(canWrite && !isClosed) ? `<button type="button" class="btn btn-primary btn-xs zalo-order-issue" data-id="${esc(o.id)}">${esc(t("btn_issue_short"))}</button>
                <button type="button" class="btn btn-ghost btn-xs zalo-order-cancel" data-id="${esc(o.id)}">${esc(t("cancel_btn"))}</button>` : ""}
              </div></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="5" class="muted">${esc(t("zalo_no_orders"))}</td></tr>`;
    applyMobileTableLabels($("tab-zalo"));
  }

  function resetOdEditState() {
    state.odEditOrderId = "";
    state.odEditDraft = null;
    if ($("od-edit-alert")) showAlert($("od-edit-alert"), "");
    if ($("od-edit-add-row")) $("od-edit-add-row").classList.add("hidden");
    if ($("od-fifo-col-head")) $("od-fifo-col-head").textContent = t("od_th_fifo");
  }

  function renderOrderEditRows() {
    const draft = state.odEditDraft;
    if (!draft) return;
    const invMap = Object.fromEntries(state.data.inventory.map((r) => [r.sku, r]));
    const origQtyMap = draft.origQtyMap || {};
    if ($("od-fifo-col-head")) $("od-fifo-col-head").textContent = t("od_th_actions");
    $("od-lines-body").innerHTML = draft.lines.length
      ? draft.lines
          .map((l) => {
            const prod = invMap[l.sku];
            const pos = prod ? `${prod.rack} · T${prod.level} · Ô ${prod.slot}` : "—";
            const maxAvail = (prod ? Number(prod.stock || 0) : 0) + Number(origQtyMap[l.sku] || 0);
            const short = l.quantity > maxAvail;
            return `<tr class="${short ? "row-low" : ""}">
              <td><strong class="mono">${esc(l.sku)}</strong></td>
              <td>${esc(l.product_name || (prod ? prod.product_name : l.sku))}</td>
              <td>${esc(pos)}</td>
              <td><input type="number" min="1" class="od-edit-input od-qty-input" data-sku="${esc(l.sku)}" value="${Number(l.quantity || 1)}" aria-label="${esc(l.sku)}" /></td>
              <td>${maxAvail} ${esc(l.unit || (prod ? prod.unit : ""))}</td>
              <td><button type="button" class="btn btn-outline-danger btn-xs od-rm-line-btn" data-sku="${esc(l.sku)}">${esc(t("btn_delete"))}</button></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="6" class="muted">${esc(t("wms_draft_empty"))}</td></tr>`;

    if ($("od-add-sku-select")) {
      $("od-add-sku-select").innerHTML = (state.data.inventory || [])
        .map((p) => {
          const maxAvail = Number(p.stock || 0) + Number(origQtyMap[p.sku] || 0);
          return `<option value="${esc(p.sku)}">${esc(p.sku)} — ${esc(p.product_name)} (${esc(t("od_th_avail"))}: ${maxAvail} ${esc(p.unit)})</option>`;
        })
        .join("");
    }
    if ($("od-edit-add-row")) $("od-edit-add-row").classList.remove("hidden");
    applyMobileTableLabels($("order-detail-modal"));
  }

  function enterOrderEditMode(orderId) {
    const o = (state.data.orders || []).find((x) => x.id === orderId);
    if (!o || o.status === "COMPLETED" || o.status === "CANCELLED") return;
    const origQtyMap = {};
    (o.lines || []).forEach((l) => {
      origQtyMap[l.sku] = (origQtyMap[l.sku] || 0) + Number(l.requested_qty || 0);
    });
    const rawNotes = String(o.notes || "");
    const noteMatchAddr = rawNotes.match(/Giao\/Nhận:\s*([^|]+)/i);
    const displayAddr = (o.delivery_address || "").trim() || (noteMatchAddr ? noteMatchAddr[1].trim() : "");
    state.odEditOrderId = o.id;
    state.odEditDraft = {
      orderId: o.id,
      customer_name: o.customer_name || "",
      customer_phone: o.customer_phone || "",
      delivery_address: displayAddr,
      deadline_at: o.deadline_at ? String(o.deadline_at).slice(0, 16) : "",
      notes: o.notes || "",
      origQtyMap,
      lines: (o.lines || []).map((l) => ({
        sku: l.sku,
        product_name: l.product_name,
        unit: l.unit,
        quantity: Number(l.requested_qty || 1),
      })),
    };
    const d = state.odEditDraft;
    if ($("od-edit-alert")) showAlert($("od-edit-alert"), "");
    $("od-meta").innerHTML = [
      [t("od_cust_lbl"), `<input id="od-edit-cust" type="text" class="od-edit-input" value="${esc(d.customer_name)}" maxlength="120" required />`],
      [t("od_phone_lbl"), `<input id="od-edit-phone" type="text" class="od-edit-input" value="${esc(d.customer_phone)}" maxlength="40" placeholder="09xxxxxxxx" />`],
      [t("od_addr_lbl"), `<input id="od-edit-addr" type="text" class="od-edit-input" value="${esc(d.delivery_address)}" maxlength="200" />`],
      [t("od_dl_lbl"), `<input id="od-edit-deadline" type="datetime-local" class="od-edit-input" value="${esc(d.deadline_at)}" />`],
      [t("od_notes_lbl"), `<input id="od-edit-notes" type="text" class="od-edit-input" value="${esc(d.notes)}" maxlength="500" />`],
    ]
      .map(([k, v]) => `<div class="endpoint-item"><div class="ep-label">${esc(k)}</div><div class="mt-xs">${v}</div></div>`)
      .join("");
    renderOrderEditRows();
    $("od-actions").innerHTML = `
      <button type="button" class="btn btn-primary od-save-edit-btn" data-id="${esc(o.id)}">${esc(t("btn_save_changes"))}</button>
      <button type="button" class="btn btn-outline od-cancel-edit-btn" data-id="${esc(o.id)}">${esc(t("btn_cancel_edit"))}</button>
    `;
    if ($("od-edit-cust")) $("od-edit-cust").focus();
  }

  // --- Order Detail Modal ---
  async function openOrderDetail(orderId) {
    if (!state.data) return;
    const o = (state.data.orders || []).find((x) => x.id === orderId);
    if (!o) return toast(`Không tìm thấy đơn ${orderId}`);
    resetOdEditState();

    const [stText, stCls] = stageBadgeInfo(o.status);
    $("od-title").textContent = `${t("od_title")} ${o.id}`;
    $("od-subtitle").innerHTML = `${esc(t("th_channel"))}: <span class="badge badge-info">${esc(o.source)}</span> · ${esc(t("th_status"))}: <span class="badge ${stCls}">${esc(stText)}</span>`;

    // Stepper
    const stages = [
      ["NEW", t("od_step_new")],
      ["CONFIRMED", t("od_step_conf")],
      ["PICKING", t("od_step_pick")],
      ["STAGING", t("od_step_stage")],
      ["COMPLETED", t("od_step_done")],
    ];
    const curIdx = stages.findIndex((s) => s[0] === o.status);
    $("od-stepper").innerHTML = stages
      .map(([code, lbl], idx) => {
        let cls = "";
        let mark = String(idx + 1);
        if (o.status === "CANCELLED") {
          cls = idx === 0 ? "cancelled" : "";
          if (idx === 0) mark = "✕";
        } else if (idx < curIdx || o.status === "COMPLETED") {
          cls = "done";
          mark = "✓";
        } else if (idx === curIdx) {
          cls = "current";
        }
        return `<div class="step-item ${cls}"><span class="step-dot">${mark}</span><span>${esc(lbl)}</span></div>`;
      })
      .join("");

    const canWrite = state.data.user && state.data.user.role !== "viewer";
    const isClosed = o.status === "COMPLETED" || o.status === "CANCELLED";
    const users = state.data.users || [];
    const curUsername = state.data.user ? state.data.user.username : "";
    const isAdmin = state.data.user && state.data.user.role === "admin";
    const assignedUser = users.find((u) => u.username === o.assigned_to);
    const assignedName = assignedUser ? `${assignedUser.full_name} (@${assignedUser.username})` : (o.assigned_to ? `@${o.assigned_to}` : "Chưa gán");

    let assignHtml = "";
    if (!canWrite || isClosed) {
      assignHtml = `<span class="badge ${o.assigned_to ? "badge-success" : "badge-muted"}">${esc(assignedName)}</span>`;
    } else {
      const canChange = isAdmin || !o.assigned_to || o.assigned_to === curUsername;
      const opts = [
        `<option value="">-- Chưa gán --</option>`,
        ...users.map((u) => {
          const sel = u.username === o.assigned_to ? "selected" : "";
          return `<option value="${esc(u.username)}" ${sel}>${esc(u.full_name)} (@${esc(u.username)})</option>`;
        }),
      ].join("");

      const claimBtn = (!isClosed && o.assigned_to !== curUsername)
        ? `<button type="button" class="btn btn-secondary btn-xs od-claim-btn" data-id="${esc(o.id)}" data-user="${esc(curUsername)}">Nhận đơn</button>`
        : "";

      assignHtml = `
        <div class="assign-control-wrap">
          <select class="form-select form-select-sm od-assign-select" data-id="${esc(o.id)}" ${canChange ? "" : "disabled"}>
            ${opts}
          </select>
          ${claimBtn}
        </div>
        ${(!canChange && o.assigned_to) ? `<div class="extra-small muted mt-xs assign-hint">Đã tiếp nhận bởi @${esc(o.assigned_to)} (Chỉ Admin đổi được)</div>` : ""}
      `;
    }

    const fmtTime = (t) => (t ? t.replace("T", " ").slice(0, 19) : "—");
    const rawNotes = String(o.notes || "");
    const noteMatchAddr = rawNotes.match(/Giao\/Nhận:\s*([^|]+)/i);
    const displayAddr = (o.delivery_address || "").trim() || (noteMatchAddr ? noteMatchAddr[1].trim() : "");
    const cleanNoteParts = rawNotes
      .split(/[|;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s && !/^Giao\/Nhận:/i.test(s) && !/^SĐT:/i.test(s) && !isBotMetaNote(s));
    const displayNote = cleanNoteParts.join(" · ") || (o.source === "ZALO" ? "Đơn đặt qua Zalo" : "—");

    const invKey = t("od_inv_lbl");
    const assKey = t("od_assignee_lbl");
    $("od-meta").innerHTML = [
      [t("od_cust_lbl"), o.customer_name || "—"],
      [t("od_phone_lbl"), o.customer_phone || "—"],
      [t("od_addr_lbl"), displayAddr || "—"],
      [t("od_created_lbl"), fmtTime(o.created_at)],
      [t("od_dl_lbl"), fmtTime(o.deadline_at)],
      [assKey, assignHtml],
      [invKey, o.invoice_id ? `<a href="/api/invoices/${encodeURIComponent(o.invoice_id)}/html" target="_blank" rel="noopener">${esc(o.invoice_id)}</a>` : t("od_no_inv")],
      [t("od_notes_lbl"), displayNote],
    ]
      .map(([k, v]) => `<div class="endpoint-item"><div class="ep-label">${esc(k)}</div><div class="small mt-xs">${(k === invKey || k === assKey) ? v : esc(v)}</div></div>`)
      .join("");

    const rawEl = $("od-raw-msg");
    if (o.raw_message) {
      const turns = String(o.raw_message).split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
      if (turns.length > 1) {
        const itemsHtml = turns
          .map((t, idx) => `<li class="od-raw-turn"><span class="od-raw-badge">Lượt ${idx + 1}</span><span>${esc(t)}</span></li>`)
          .join("");
        rawEl.innerHTML = `<div class="od-raw-header">Tin nhắn khách hàng (${turns.length} lượt):</div><ul class="od-raw-turns">${itemsHtml}</ul>`;
      } else {
        rawEl.innerHTML = `<strong>Tin nhắn khách hàng:</strong> ${esc(o.raw_message)}`;
      }
      rawEl.classList.remove("hidden");
    } else {
      rawEl.classList.add("hidden");
    }

    // Preview FIFO lot allocation for order lines
    const invMap = Object.fromEntries(state.data.inventory.map((r) => [r.sku, r]));
    const fifoNotes = {};
    try {
      const reqItems = o.lines.map((l) => ({ sku: l.sku, quantity: l.requested_qty }));
      const prev = await api("/api/warehouse/preview", { method: "POST", body: JSON.stringify({ items: reqItems }) });
      (prev.lines || []).forEach((p) => {
        fifoNotes[p.sku] = (fifoNotes[p.sku] ? fifoNotes[p.sku] + "; " : "") + `${p.lot} (${p.quantity} ${p.unit}, HSD ${p.expiry})`;
      });
    } catch (err) {
      // Non-fatal if stock insufficient for one line
      o.lines.forEach((l) => { fifoNotes[l.sku] = err.message; });
    }

    $("od-lines-body").innerHTML = o.lines
      .map((l) => {
        const prod = invMap[l.sku];
        const pos = prod ? `${prod.rack} · T${prod.level} · Ô ${prod.slot}` : "—";
        const avail = prod ? `${prod.stock} ${prod.unit}` : "0";
        const short = prod && l.requested_qty > prod.stock;
        return `<tr class="${short ? "row-low" : ""}">
          <td><strong class="mono">${esc(l.sku)}</strong></td>
          <td>${esc(l.product_name)}</td>
          <td>${esc(pos)}</td>
          <td><strong>${l.requested_qty} ${esc(l.unit)}</strong></td>
          <td>${esc(avail)}</td>
          <td class="small">${esc(fifoNotes[l.sku] || "—")}</td>
        </tr>`;
      })
      .join("");

    const next = nextStageInfo(o.status);
    $("od-actions").innerHTML = `
      ${(next && canWrite) ? `<button type="button" class="btn btn-secondary od-stage-btn" data-id="${esc(o.id)}" data-next="${next[0]}">${esc(next[1])}</button>` : ""}
      ${(!isClosed && canWrite) ? `<button type="button" class="btn btn-outline od-edit-btn" data-id="${esc(o.id)}">${esc(t("btn_edit_order"))}</button>` : ""}
      <button type="button" class="btn btn-outline od-route-btn" data-id="${esc(o.id)}">${esc(t("btn_route_3d"))}</button>
      ${(!isClosed && canWrite) ? `<button type="button" class="btn btn-primary od-issue-btn" data-id="${esc(o.id)}">${esc(t("btn_issue_fifo"))}</button>
      <button type="button" class="btn btn-danger od-cancel-btn" data-id="${esc(o.id)}">${esc(t("status_CANCELLED"))}</button>` : ""}
    `;

    applyMobileTableLabels($("order-detail-modal"));
    $("order-detail-modal").classList.remove("hidden");
  }

  // --- Tab 3: Routing & 3D SVG ---
  function renderRoutingControls() {
    const allOrders = state.data.orders.filter((o) => o.status !== "CANCELLED");
    const orders = state.routeShowClosed
      ? allOrders
      : allOrders.filter((o) => o.status !== "COMPLETED" || state.routeOrderIds.includes(o.id));

    const orderSet = new Set(allOrders.map((o) => o.id));
    state.routeOrderIds = state.routeOrderIds.filter((id) => orderSet.has(id));
    $("route-toggle-closed").classList.toggle("active", state.routeShowClosed);
    const MAX_PILLS = 10;
    const shownOrders = orders.slice(0, MAX_PILLS);
    $("route-orders-grid").classList.add("route-orders-compact");
    $("route-orders-grid").innerHTML = orders.length
      ? shownOrders
          .map((o) => {
            const active = state.routeOrderIds.includes(o.id) ? "active" : "";
            const badge = o.status === "COMPLETED" ? "Hoàn tất" : "Đang mở";
            return `<button type="button" class="order-pill ${active}" data-oid="${esc(o.id)}">
              <span class="mono">${esc(o.id)}</span>
              <span>${esc(o.customer_name)} (${o.lines.length} mã · ${badge})</span>
            </button>`;
          })
          .join("") +
        (orders.length > MAX_PILLS
          ? `<span class="badge badge-info">Hiển thị ${MAX_PILLS}/${orders.length} đơn · Dùng "Chọn tất cả" hoặc tạo Wave đa Picker để gom toàn bộ ${state.routeOrderIds.length ? `(đã chọn ${state.routeOrderIds.length} đơn)` : ""}</span>`
          : "")
      : `<span class="small muted">Không có đơn hàng nào đang mở. Bấm "Hiện đơn đã hoàn tất" hoặc thêm mã lẻ bên dưới.</span>`;

    $("route-selected-chips").innerHTML = state.routeSkus
      .map((s) => `<span class="chip">${esc(s)} <button type="button" class="chip-x route-rm" data-sku="${esc(s)}" aria-label="Bỏ mã ${esc(s)}">×</button></span>`)
      .join("");
  }

  // --- WebGL 3D Interactive Warehouse Engine (Three.js) ---
  let webglApp = null;

  function toWorld3D(x, zSlot, yTier = 0) {
    const wx = (x - 7) * 2.7;
    const wz = (3 - zSlot) * 2.7;
    const wy = yTier * 1.35;
    return new THREE.Vector3(wx, wy, wz);
  }

  // --- 3D Geometry & Material Helpers ---
  let cachedArrowGeo = null;
  function get3DArrowGeometry() {
    if (cachedArrowGeo) return cachedArrowGeo;
    const shape = new THREE.Shape();
    const wHead = 0.78;
    const lHead = 0.62;
    const wShaft = 0.30;
    const lShaft = 0.56;
    const totalLen = lShaft + lHead;
    const halfLen = totalLen / 2;

    shape.moveTo(-wShaft / 2, -halfLen);
    shape.lineTo(wShaft / 2, -halfLen);
    shape.lineTo(wShaft / 2, -halfLen + lShaft);
    shape.lineTo(wHead / 2, -halfLen + lShaft);
    shape.lineTo(0, halfLen);
    shape.lineTo(-wHead / 2, -halfLen + lShaft);
    shape.lineTo(-wShaft / 2, -halfLen + lShaft);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0.04, 0);
    cachedArrowGeo = geo;
    return geo;
  }

  function buildSmoothWarehouseRibbonPath(rawPoints2D) {
    const dedup = [];
    for (let i = 0; i < rawPoints2D.length; i++) {
      const p = rawPoints2D[i];
      if (!dedup.length) {
        dedup.push({ x: p.x, z: p.z });
        continue;
      }
      const prev = dedup[dedup.length - 1];
      if (Math.hypot(p.x - prev.x, p.z - prev.z) > 0.05) {
        dedup.push({ x: p.x, z: p.z });
      }
    }

    // Remove intermediate forward-collinear points while keeping 180-deg U-turn apexes
    const clean = [];
    for (let i = 0; i < dedup.length; i++) {
      if (clean.length < 2 || i === dedup.length - 1) {
        clean.push(dedup[i]);
        continue;
      }
      const a = clean[clean.length - 2];
      const b = clean[clean.length - 1];
      const c = dedup[i];
      const abx = b.x - a.x, abz = b.z - a.z;
      const bcx = c.x - b.x, bcz = c.z - b.z;
      const lab = Math.hypot(abx, abz);
      const lbc = Math.hypot(bcx, bcz);
      if (lab > 1e-4 && lbc > 1e-4) {
        const dot = (abx * bcx + abz * bcz) / (lab * lbc);
        if (dot > 0.995) {
          clean[clean.length - 1] = c;
          continue;
        }
      }
      clean.push(dedup[i]);
    }

    if (clean.length < 2) {
      return { ribbonPts: clean, arrowSegments: [] };
    }

    // Separate overlapping 180-degree aisle U-turn legs and curve tip smoothly
    const laneHalf = 0.28;
    const expanded = [];
    let i = 0;
    while (i < clean.length) {
      if (i + 2 < clean.length) {
        const A = clean[i];
        const B = clean[i + 1];
        const C = clean[i + 2];
        const abx = B.x - A.x, abz = B.z - A.z;
        const bcx = C.x - B.x, bcz = C.z - B.z;
        const lab = Math.hypot(abx, abz);
        const lbc = Math.hypot(bcx, bcz);
        const dot = (lab > 0.4 && lbc > 0.4) ? (abx * bcx + abz * bcz) / (lab * lbc) : 1;

        if (dot < -0.95) {
          const ux = abx / lab, uz = abz / lab;
          const pRawX = -uz, pRawZ = ux;
          const Pprev = expanded.length ? expanded[expanded.length - 1] : A;
          const Pnext = (i + 3 < clean.length) ? clean[i + 3] : C;
          const sPrev = (Pprev.x - A.x) * pRawX + (Pprev.z - A.z) * pRawZ;
          const sNext = (Pnext.x - C.x) * pRawX + (Pnext.z - C.z) * pRawZ;
          const sign = (sNext - sPrev >= 0) ? 1 : -1;
          const px = pRawX * sign, pz = pRawZ * sign;

          const aOff = { x: A.x - px * laneHalf, z: A.z - pz * laneHalf };
          const cOff = { x: C.x + px * laneHalf, z: C.z + pz * laneHalf };
          const arcCenter = { x: B.x - ux * laneHalf, z: B.z - uz * laneHalf };

          expanded.push(aOff);
          const arcSteps = 12;
          for (let s = 0; s <= arcSteps; s++) {
            const theta = Math.PI * (1 - s / arcSteps);
            const cT = Math.cos(theta), sT = Math.sin(theta);
            expanded.push({
              x: arcCenter.x + px * (laneHalf * cT) + ux * (laneHalf * sT),
              z: arcCenter.z + pz * (laneHalf * cT) + uz * (laneHalf * sT)
            });
          }
          expanded.push(cOff);
          i += 3;
          continue;
        }
      }
      expanded.push(clean[i]);
      i += 1;
    }

    // Deduplicate adjacent expanded points if any coincided
    const poly = [];
    for (let j = 0; j < expanded.length; j++) {
      const pt = expanded[j];
      if (!poly.length || Math.hypot(pt.x - poly[poly.length - 1].x, pt.z - poly[poly.length - 1].z) > 0.02) {
        poly.push(pt);
      }
    }

    // Round corners (> 26 deg) with smooth G1 Bezier circular fillets
    const ribbonPts = [poly[0]];
    const arrowSegments = [];
    let straightStart = poly[0];

    for (let j = 1; j < poly.length - 1; j++) {
      const Pprev = poly[j - 1];
      const P = poly[j];
      const Pnext = poly[j + 1];
      const v1x = P.x - Pprev.x, v1z = P.z - Pprev.z;
      const v2x = Pnext.x - P.x, v2z = Pnext.z - P.z;
      const d1 = Math.hypot(v1x, v1z);
      const d2 = Math.hypot(v2x, v2z);
      if (d1 < 1e-4 || d2 < 1e-4) continue;

      const u1x = v1x / d1, u1z = v1z / d1;
      const u2x = v2x / d2, u2z = v2z / d2;
      const dot = Math.max(-0.999, Math.min(0.999, u1x * u2x + u1z * u2z));
      const angle = Math.acos(dot);

      if (angle > 0.45) {
        const trim = Math.min(0.70, d1 * 0.40, d2 * 0.40);
        if (trim > 0.08) {
          const T1 = { x: P.x - u1x * trim, z: P.z - u1z * trim };
          const T2 = { x: P.x + u2x * trim, z: P.z + u2z * trim };
          if (Math.hypot(T1.x - straightStart.x, T1.z - straightStart.z) >= 1.35) {
            arrowSegments.push([straightStart, T1]);
          }
          const h = trim * 0.5523;
          const C1 = { x: T1.x + u1x * h, z: T1.z + u1z * h };
          const C2 = { x: T2.x - u2x * h, z: T2.z - u2z * h };
          const filletSteps = 10;
          for (let s = 0; s <= filletSteps; s++) {
            const t = s / filletSteps;
            const omt = 1 - t;
            const b0 = omt * omt * omt;
            const b1 = 3 * omt * omt * t;
            const b2 = 3 * omt * t * t;
            const b3 = t * t * t;
            const q = {
              x: b0 * T1.x + b1 * C1.x + b2 * C2.x + b3 * T2.x,
              z: b0 * T1.z + b1 * C1.z + b2 * C2.z + b3 * T2.z
            };
            const last = ribbonPts[ribbonPts.length - 1];
            if (Math.hypot(q.x - last.x, q.z - last.z) > 0.015) {
              ribbonPts.push(q);
            }
          }
          straightStart = T2;
          continue;
        }
      }
      if (Math.hypot(P.x - straightStart.x, P.z - straightStart.z) >= 1.35) {
        arrowSegments.push([straightStart, P]);
      }
      straightStart = P;
      ribbonPts.push(P);
    }

    const lastPt = poly[poly.length - 1];
    if (Math.hypot(lastPt.x - straightStart.x, lastPt.z - straightStart.z) >= 1.35) {
      arrowSegments.push([straightStart, lastPt]);
    }
    const finalPrev = ribbonPts[ribbonPts.length - 1];
    if (Math.hypot(lastPt.x - finalPrev.x, lastPt.z - finalPrev.z) > 0.015) {
      ribbonPts.push(lastPt);
    }

    return { ribbonPts, arrowSegments };
  }

  function buildFlatRibbonGeometry(pts2D, halfWidth, yPos) {
    const positions = [];
    const indices = [];
    const n = pts2D.length;
    if (n < 2) return new THREE.BufferGeometry();

    const tangents = [];
    for (let i = 0; i < n; i++) {
      let tx = 0, tz = 0;
      if (i > 0) {
        const dx = pts2D[i].x - pts2D[i - 1].x;
        const dz = pts2D[i].z - pts2D[i - 1].z;
        const len = Math.hypot(dx, dz) || 1;
        tx += dx / len;
        tz += dz / len;
      }
      if (i < n - 1) {
        const dx = pts2D[i + 1].x - pts2D[i].x;
        const dz = pts2D[i + 1].z - pts2D[i].z;
        const len = Math.hypot(dx, dz) || 1;
        tx += dx / len;
        tz += dz / len;
      }
      const len = Math.hypot(tx, tz) || 1;
      tangents.push({ x: tx / len, z: tz / len });
    }

    for (let i = 0; i < n; i++) {
      const p = pts2D[i];
      const t = tangents[i];
      const nx = -t.z, nz = t.x;
      positions.push(p.x - nx * halfWidth, yPos, p.z - nz * halfWidth);
      positions.push(p.x + nx * halfWidth, yPos, p.z + nz * halfWidth);
      if (i > 0) {
        const base = (i - 1) * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    // Semicircular rounded caps at start and end
    const capSteps = 8;
    const addCap = (center, tan, isStart) => {
      const baseIdx = positions.length / 3;
      positions.push(center.x, yPos, center.z);
      const nx = -tan.z, nz = tan.x;
      const dirSign = isStart ? -1 : 1;
      for (let s = 0; s <= capSteps; s++) {
        const a = Math.PI * (s / capSteps);
        const side = Math.cos(a) * halfWidth;
        const fwd = Math.sin(a) * halfWidth * dirSign;
        positions.push(
          center.x + nx * side + tan.x * fwd,
          yPos,
          center.z + nz * side + tan.z * fwd
        );
        if (s > 0) {
          if (isStart) {
            indices.push(baseIdx, baseIdx + s + 1, baseIdx + s);
          } else {
            indices.push(baseIdx, baseIdx + s, baseIdx + s + 1);
          }
        }
      }
    };
    addCap(pts2D[0], tangents[0], true);
    addCap(pts2D[n - 1], tangents[n - 1], false);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  let cachedBarcodeTexture = null;
  function getBarcodeTexture() {
    if (cachedBarcodeTexture) return cachedBarcodeTexture;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = "#1e293b";
    const bars = [8, 14, 18, 26, 32, 36, 42, 50, 56, 60, 68, 74, 80, 88, 94, 102, 110, 116];
    bars.forEach((x, i) => {
      ctx.fillRect(x, 10, i % 3 === 0 ? 3 : 2, 36);
    });
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("WMS-FIFO-OK", 64, 56);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    cachedBarcodeTexture = tex;
    return tex;
  }

  function createTeardropPinSprite(text, isHovered = false, isAlt = false, customHex = "") {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");

    const cx = 128;
    const cy = 84;
    const r = 56;
    const tipY = 228;

    ctx.clearRect(0, 0, 256, 256);

    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.55)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI - 0.55, 0.55, true);
    ctx.quadraticCurveTo(cx + 9, tipY - 34, cx, tipY);
    ctx.quadraticCurveTo(cx - 9, tipY - 34, cx - r * Math.cos(0.55), cy + r * Math.sin(0.55));
    ctx.closePath();

    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, tipY);
    if (customHex) {
      grad.addColorStop(0, customHex);
      grad.addColorStop(1, customHex);
    } else if (isAlt) {
      grad.addColorStop(0, isHovered ? "#38bdf8" : "#0ea5e9");
      grad.addColorStop(1, isHovered ? "#0284c7" : "#1d4ed8");
    } else {
      grad.addColorStop(0, isHovered ? "#f87171" : "#ff3b30");
      grad.addColorStop(1, isHovered ? "#dc2626" : "#b91c1c");
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI - 0.55, 0.55, true);
    ctx.quadraticCurveTo(cx + 9, tipY - 34, cx, tipY);
    ctx.quadraticCurveTo(cx - 9, tipY - 34, cx - r * Math.cos(0.55), cy + r * Math.sin(0.55));
    ctx.closePath();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Inner White badge circle
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = customHex || (isAlt ? "#bae6fd" : "#fecaca");
    ctx.stroke();

    // High-contrast Number text
    ctx.fillStyle = customHex || (isAlt ? "#0c4a6e" : "#7f1d1d");
    ctx.font = `900 ${String(text).length > 3 ? "30px" : "40px"} -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 999;
    sprite.scale.set(2.55, 2.55, 2.55);
    return sprite;
  }

  function createBillboardSprite(text, bgColor = "#dc2626", textColor = "#ffffff", borderColor = "#ffffff") {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, 2 * Math.PI);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1.4, 1.4, 1.4);
    sprite.renderOrder = 900;
    return sprite;
  }

  function createRackHeaderSprite(text, isHeavy, isFast) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = isHeavy ? "rgba(217, 119, 6, 0.96)" : isFast ? "rgba(2, 132, 199, 0.96)" : "rgba(51, 65, 85, 0.96)";
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(8, 8, 240, 48, 12);
    } else {
      ctx.rect(8, 8, 240, 48);
    }
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isHeavy ? "#fde68a" : isFast ? "#bae6fd" : "#cbd5e1";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.4, 0.85, 1);
    sprite.renderOrder = 850;
    return sprite;
  }

  function createAisleFloorSprite(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, 160, 64);
    ctx.fillStyle = "rgba(14, 165, 233, 0.85)";
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(6, 8, 148, 48, 10);
    } else {
      ctx.rect(6, 8, 148, 48);
    }
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e0f2fe";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 80, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.9, 0.75, 1);
    sprite.renderOrder = 850;
    return sprite;
  }

  function createBayDoorSprite(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 256, 64);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#facc15";
    ctx.strokeRect(4, 4, 248, 56);

    ctx.fillStyle = "#facc15";
    ctx.font = "bold 24px -apple-system, BlinkMacSystemFont, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 32);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.4, 0.85, 1);
    sprite.renderOrder = 850;
    return sprite;
  }

  function buildStaticWarehouse3D(app) {
    const { scene, staticGroup } = app;
    staticGroup.clear();

    const numRacks = 6;

    // 1. Bright Daylight Epoxy Floor Walkways & Vivid Safety Lines
    const yellowStripeMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.98
    });

    const frontPos = toWorld3D(7, 0, 0);
    const rearPos = toWorld3D(7, 6, 0);

    // Front pedestrian safety corridor (Natural Matte Concrete)
    const frontCorridor = new THREE.Mesh(
      new THREE.PlaneGeometry(42.5, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xaab7c7, roughness: 0.92, metalness: 0.0 })
    );
    frontCorridor.rotation.x = -Math.PI / 2;
    frontCorridor.position.set(frontPos.x, 0.02, frontPos.z);
    staticGroup.add(frontCorridor);

    [-1.25, 1.25].forEach(offsetZ => {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(42.5, 0.14), yellowStripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(frontPos.x, 0.03, frontPos.z + offsetZ);
      staticGroup.add(stripe);
    });

    // Rear cross corridor
    const rearCorridor = new THREE.Mesh(
      new THREE.PlaneGeometry(42.5, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xaab7c7, roughness: 0.92, metalness: 0.0 })
    );
    rearCorridor.rotation.x = -Math.PI / 2;
    rearCorridor.position.set(rearPos.x, 0.02, rearPos.z);
    staticGroup.add(rearCorridor);

    [-1.25, 1.25].forEach(offsetZ => {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(42.5, 0.14), yellowStripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(rearPos.x, 0.03, rearPos.z + offsetZ);
      staticGroup.add(stripe);
    });

    // Aisle Corridors between racks
    for (let a = 0; a <= numRacks; a++) {
      const ax = 2 * a + 1;
      const pos = toWorld3D(ax, 3, 0);

      // Soft steel-slate aisle walkway clearly separated without any glare
      const aisleGeo = new THREE.PlaneGeometry(1.6, 16.8);
      const aisleMat = new THREE.MeshStandardMaterial({
        color: 0x94aec9,
        roughness: 0.92,
        metalness: 0.0
      });
      const aisleMesh = new THREE.Mesh(aisleGeo, aisleMat);
      aisleMesh.rotation.x = -Math.PI / 2;
      aisleMesh.position.set(pos.x, 0.02, pos.z);
      staticGroup.add(aisleMesh);

      // Yellow guide lines on both sides of aisle
      [-0.78, 0.78].forEach(offsetX => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 16.8), yellowStripeMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(pos.x + offsetX, 0.025, pos.z);
        staticGroup.add(line);
      });

      // Aisle sign billboard at entrance of each aisle
      const signSprite = createAisleFloorSprite(`Lối ${a + 1}`);
      signSprite.position.set(pos.x, 0.52, 9.6);
      signSprite.renderOrder = 60;
      staticGroup.add(signSprite);
    }

    // CỬA VÀO Pad & Beacon (Vivid Emerald Epoxy Safety Zone)
    const inPos = toWorld3D(0, 0, 0);
    const inPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.38, 0.09, 32),
      new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x10b981, emissiveIntensity: 0.18, roughness: 0.45 })
    );
    inPad.position.set(inPos.x, 0.045, inPos.z);
    staticGroup.add(inPad);
    const inSign = createBillboardSprite("VÀO", "#059669", "#ffffff", "#ffffff");
    inSign.scale.set(1.85, 1.85, 1.85);
    inSign.position.set(inPos.x, 1.5, inPos.z);
    inSign.renderOrder = 900;
    staticGroup.add(inSign);

    // KHU TẬP TRUNG / XUẤT Pad & Beacon (Vivid Cobalt Epoxy Safety Zone)
    const outPos = toWorld3D(14, 0, 0);
    const outPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 0.09, 32),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.18, roughness: 0.45 })
    );
    outPad.position.set(outPos.x, 0.045, outPos.z);
    staticGroup.add(outPad);
    const outSign = createBillboardSprite("XUẤT", "#1d4ed8", "#ffffff", "#ffffff");
    outSign.scale.set(1.85, 1.85, 1.85);
    outSign.position.set(outPos.x, 1.5, outPos.z);
    outSign.renderOrder = 900;
    staticGroup.add(outSign);

    // 2. 6 Selective Racking Systems (Digital-Twin Realism)
    const uprightGeo = new THREE.BoxGeometry(0.12, 4.0, 0.12);
    const uprightMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.45, roughness: 0.32 });
    const footplateGeo = new THREE.BoxGeometry(0.24, 0.04, 0.24);
    const footplateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
    const braceGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8);
    const braceMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });

    const palletWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 });
    const palletBaseMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const wireMeshMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    const barcodeTex = getBarcodeTexture();
    const barcodeLabelMat = new THREE.MeshBasicMaterial({ map: barcodeTex });

    for (let rk = 1; rk <= numRacks; rk++) {
      const rx = 2 * rk;
      const isHeavy = rk === 6;
      const isFast = rk <= 2;
      const rackCenter = toWorld3D(rx, 3, 0);

      const beamColor = isHeavy ? 0xeab308 : isFast ? 0x0ea5e9 : 0xf97316;
      const beamMat = new THREE.MeshStandardMaterial({
        color: beamColor,
        metalness: 0.5,
        roughness: 0.35
      });

      const zMin = toWorld3D(rx, 0.5, 0).z;
      const zMax = toWorld3D(rx, 5.5, 0).z;
      const xLeft = rackCenter.x - 0.55;
      const xRight = rackCenter.x + 0.55;
      const rackLenZ = Math.abs(zMax - zMin);

      // Upright Posts: at front, middle, and back frames
      const postZCoords = [zMin, rackCenter.z, zMax];
      postZCoords.forEach(pz => {
        [xLeft, xRight].forEach(px => {
          const foot = new THREE.Mesh(footplateGeo, footplateMat);
          foot.position.set(px, 0.02, pz);
          staticGroup.add(foot);

          const post = new THREE.Mesh(uprightGeo, uprightMat);
          post.position.set(px, 2.0, pz);
          post.castShadow = true;
          staticGroup.add(post);
        });

        // Diagonal K-bracing on upright frames
        const b1 = new THREE.Mesh(braceGeo, braceMat);
        b1.rotation.z = Math.PI / 4;
        b1.position.set(rackCenter.x, 1.4, pz);
        staticGroup.add(b1);

        const b2 = new THREE.Mesh(braceGeo, braceMat);
        b2.rotation.z = -Math.PI / 4;
        b2.position.set(rackCenter.x, 2.8, pz);
        staticGroup.add(b2);
      });

      // 2 Tiers (Levels 1 & 2)
      [1, 2].forEach(level => {
        const yLevel = level * 1.35;

        // Front Load Beam
        const beamFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, rackLenZ + 0.3), beamMat);
        beamFront.position.set(xLeft, yLevel, rackCenter.z);
        beamFront.castShadow = true;
        staticGroup.add(beamFront);

        // Rear Load Beam
        const beamBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, rackLenZ + 0.3), beamMat);
        beamBack.position.set(xRight, yLevel, rackCenter.z);
        beamBack.castShadow = true;
        staticGroup.add(beamBack);

        // Wire mesh deck
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(1.02, 0.04, rackLenZ + 0.2),
          wireMeshMat
        );
        deck.position.set(rackCenter.x, yLevel - 0.04, rackCenter.z);
        deck.receiveShadow = true;
        staticGroup.add(deck);

        // Pallets and Cartons on each slot 1..5
        for (let s = 1; s <= 5; s++) {
          const slotPos = toWorld3D(rx, s, level);

          const palletTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 1.8), palletWoodMat);
          palletTop.position.set(slotPos.x, slotPos.y + 0.07, slotPos.z);
          palletTop.castShadow = true;
          staticGroup.add(palletTop);

          const palletBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 1.76), palletBaseMat);
          palletBase.position.set(slotPos.x, slotPos.y + 0.025, slotPos.z);
          staticGroup.add(palletBase);

          const cartonColor = isHeavy ? 0xd97706 : isFast ? 0xe09f3e : 0xd98a2b;
          const cartonMat = new THREE.MeshStandardMaterial({
            color: cartonColor,
            roughness: 0.72
          });
          const carton = new THREE.Mesh(
            new THREE.BoxGeometry(0.82, 0.62, 1.58),
            cartonMat
          );
          carton.position.set(slotPos.x, slotPos.y + 0.42, slotPos.z);
          carton.castShadow = true;
          carton.receiveShadow = true;
          staticGroup.add(carton);

          // Barcode Shipping Labels facing out towards left and right aisles
          const labelGeo = new THREE.PlaneGeometry(0.38, 0.22);
          const labelLeft = new THREE.Mesh(labelGeo, barcodeLabelMat);
          labelLeft.rotation.y = -Math.PI / 2;
          labelLeft.position.set(slotPos.x - 0.415, slotPos.y + 0.48, slotPos.z);
          staticGroup.add(labelLeft);

          const labelRight = new THREE.Mesh(labelGeo, barcodeLabelMat);
          labelRight.rotation.y = Math.PI / 2;
          labelRight.position.set(slotPos.x + 0.415, slotPos.y + 0.48, slotPos.z);
          staticGroup.add(labelRight);
        }
      });

      // Header Billboard Sign
      const rkTitle = `KỆ ${rk}${isHeavy ? " · HÀNG NẶNG" : isFast ? " · FAST PICK" : ""}`;
      const headerSprite = createRackHeaderSprite(rkTitle, isHeavy, isFast);
      headerSprite.position.set(rackCenter.x, 4.45, zMax - 0.6);
      headerSprite.renderOrder = 60;
      staticGroup.add(headerSprite);
    }

    // 3. Cutaway Industrial Building Envelope (Smart Inward Back-Face Culling)
    // Lower concrete wainscot curb (height 1.2m) & Upper bright studio panel (height 4.6m)
    const wainscotMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.8,
      metalness: 0.08,
      side: THREE.FrontSide
    });
    const upperWallMat = new THREE.MeshStandardMaterial({
      color: 0xa4b2c2,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.FrontSide
    });

    // Rear Wall (Z = -12.4, normal facing +Z)
    const rearLow = new THREE.Mesh(new THREE.PlaneGeometry(45, 1.2), wainscotMat);
    rearLow.position.set(0, 0.6, -12.4);
    staticGroup.add(rearLow);

    const rearUp = new THREE.Mesh(new THREE.PlaneGeometry(45, 4.6), upperWallMat);
    rearUp.position.set(0, 3.5, -12.4);
    staticGroup.add(rearUp);

    // Left Wall (X = -22.4, normal facing +X)
    const leftLow = new THREE.Mesh(new THREE.PlaneGeometry(25, 1.2), wainscotMat);
    leftLow.rotateY(Math.PI / 2);
    leftLow.position.set(-22.4, 0.6, 0);
    staticGroup.add(leftLow);

    const leftUp = new THREE.Mesh(new THREE.PlaneGeometry(25, 4.6), upperWallMat);
    leftUp.rotateY(Math.PI / 2);
    leftUp.position.set(-22.4, 3.5, 0);
    staticGroup.add(leftUp);

    // Right Wall (X = +22.4, normal facing -X)
    const rightLow = new THREE.Mesh(new THREE.PlaneGeometry(25, 1.2), wainscotMat);
    rightLow.rotateY(-Math.PI / 2);
    rightLow.position.set(22.4, 0.6, 0);
    staticGroup.add(rightLow);

    const rightUp = new THREE.Mesh(new THREE.PlaneGeometry(25, 4.6), upperWallMat);
    rightUp.rotateY(-Math.PI / 2);
    rightUp.position.set(22.4, 3.5, 0);
    staticGroup.add(rightUp);

    // Front Low Cutaway Protective Curb (Z = +12.4, normal facing -Z)
    const frontCurb = new THREE.Mesh(new THREE.PlaneGeometry(45, 0.7), wainscotMat);
    frontCurb.rotateY(Math.PI);
    frontCurb.position.set(0, 0.35, 12.4);
    staticGroup.add(frontCurb);

    // Structural Steel Perimeter H-Columns
    const colGeo = new THREE.BoxGeometry(0.32, 5.8, 0.32);
    const colMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, metalness: 0.6, roughness: 0.35 });
    const colCoords = [
      [-22.2, -12.2], [-11, -12.2], [0, -12.2], [11, -12.2], [22.2, -12.2],
      [-22.2, 0], [-22.2, 12.2],
      [22.2, 0], [22.2, 12.2]
    ];
    colCoords.forEach(([cx, cz]) => {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(cx, 2.9, cz);
      col.castShadow = true;
      staticGroup.add(col);
    });

    // Industrial Roll-Up Loading Bay Doors
    const doorMetalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const drumMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });

    // Inbound Bay Door (Left Wall at Z = +8.1)
    const inDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 3.6), doorMetalMat);
    inDoor.position.set(-22.25, 1.7, 8.1);
    staticGroup.add(inDoor);
    const inDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 3.9), doorFrameMat);
    inDoorFrame.position.set(-22.3, 1.8, 8.1);
    staticGroup.add(inDoorFrame);
    const inDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.8, 12), drumMat);
    inDrum.rotation.x = Math.PI / 2;
    inDrum.position.set(-22.1, 3.65, 8.1);
    staticGroup.add(inDrum);
    const inDoorSign = createBayDoorSprite("CỬA NHẬP 01");
    inDoorSign.position.set(-21.6, 4.3, 8.1);
    staticGroup.add(inDoorSign);

    // Outbound Bay Door (Right Wall at Z = +8.1)
    const outDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 3.6), doorMetalMat);
    outDoor.position.set(22.25, 1.7, 8.1);
    staticGroup.add(outDoor);
    const outDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 3.9), doorFrameMat);
    outDoorFrame.position.set(22.3, 1.8, 8.1);
    staticGroup.add(outDoorFrame);
    const outDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.8, 12), drumMat);
    outDrum.rotation.x = Math.PI / 2;
    outDrum.position.set(22.1, 3.65, 8.1);
    staticGroup.add(outDrum);
    const outDoorSign = createBayDoorSprite("CỬA XUẤT 02");
    outDoorSign.position.set(21.6, 4.3, 8.1);
    staticGroup.add(outDoorSign);
  }

  function initWarehouseWebGL() {
    const container = $("warehouse-webgl-container");
    if (!container || typeof THREE === "undefined") return null;

    if (webglApp && webglApp.renderer && container.contains(webglApp.renderer.domElement)) {
      return webglApp;
    }

    const width = container.clientWidth || 980;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = null;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 300);
    camera.position.set(-18, 22, 26);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    if (THREE.NoToneMapping !== undefined) {
      renderer.toneMapping = THREE.NoToneMapping;
    }

    container.appendChild(renderer.domElement);

    // Standard 3D Map Navigation (MapControls - Google Maps style):
    // Mouse: Left-click drags/pans floor; Right-click rotates 360°; Wheel zooms smoothly (zoomSpeed=0.35)
    // Touch: 1 finger drags/pans floor; 2 fingers pinch-zoom & rotate
    const controls = new THREE.MapControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false; // Pan strictly along the horizontal warehouse floor plane
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 8;
    controls.maxDistance = 65;
    controls.zoomSpeed = 0.35;
    controls.panSpeed = 0.85;
    controls.rotateSpeed = 0.7;
    controls.target.set(0, 1.8, 0);

    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE
    };
    controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_ROTATE
    };

    // Lights (Balanced Natural Light ~1.0 total on upward faces so concrete never blows out to white)
    const ambient = new THREE.AmbientLight(0xffffff, 0.48);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.35);
    dirLight.position.set(-24, 36, 22);
    dirLight.castShadow = false;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.18);
    fillLight.position.set(20, 24, -20);
    scene.add(fillLight);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 0.18);
    scene.add(hemiLight);

    // Matte Concrete Floor Slab (Soft Slate-Gray #9AA8B8, Zero White Blowout)
    const floorGeo = new THREE.BoxGeometry(47, 0.4, 26.5);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x9aa8b8,
      roughness: 0.92,
      metalness: 0.0
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.2;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(44, 11, 0x64748b, 0x7c8b9c);
    grid.position.y = 0.01;
    if (grid.material) {
      grid.material.opacity = 0.45;
      grid.material.transparent = true;
    }
    scene.add(grid);

    // Raycaster & Tooltip
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let hoveredPin = null;
    let pinMeshes = [];

    const tooltip = $("warehouse-3d-tooltip");

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(pinMeshes, true);

      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj && !obj.userData.pinData && obj.parent) {
          obj = obj.parent;
        }
        if (obj && obj.userData.pinData) {
          if (hoveredPin !== obj) {
            if (hoveredPin) hoveredPin.scale.set(1, 1, 1);
            hoveredPin = obj;
            hoveredPin.scale.set(1.25, 1.25, 1.25);
          }
          const d = obj.userData.pinData;
          if (tooltip) {
            tooltip.style.display = "block";
            tooltip.style.left = `${e.clientX - rect.left}px`;
            tooltip.style.top = `${e.clientY - rect.top - 14}px`;
            tooltip.innerHTML = `
              <div class="webgl-tooltip-badge">Điểm #${d.index + 1} · ${esc(d.sku)}</div>
              <div class="webgl-tooltip-title">${esc(d.name || d.sku)}</div>
              <div class="webgl-tooltip-meta">
                ${d.pickerName ? `Picker: <strong>${esc(d.pickerName)}</strong>${d.zoneLabel ? ` (${esc(d.zoneLabel)})` : ""}<br/>` : ""}
                Vị trí: <strong>Kệ ${d.rack} · Tầng ${d.tier} · Ô ${d.slot}</strong><br/>
                Lối lấy hàng: <strong>Lối ${d.aisle}</strong><br/>
                ${d.qty ? `Số lượng lấy: <strong>${d.qty}</strong><br/>` : ""}
                ${d.lot ? `Lô FIFO: <strong>${esc(d.lot)}</strong>${d.expiry ? ` (HSD: ${esc(d.expiry)})` : ""}` : ""}
              </div>
            `;
          }
          renderer.domElement.style.cursor = "pointer";
          return;
        }
      }

      if (hoveredPin) {
        hoveredPin.scale.set(1, 1, 1);
        hoveredPin = null;
      }
      if (tooltip) tooltip.style.display = "none";
      renderer.domElement.style.cursor = "default";
    };

    let flightAnimId = null;
    const flyCameraTo = (destTarget, destCam, durationMs = 450, onDone = null) => {
      if (flightAnimId) cancelAnimationFrame(flightAnimId);
      const startTarget = controls.target.clone();
      const startCam = camera.position.clone();
      const startTime = performance.now();

      const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const ease = easeInOutCubic(progress);

        controls.target.lerpVectors(startTarget, destTarget, ease);
        camera.position.lerpVectors(startCam, destCam, ease);
        controls.update();

        if (progress < 1) {
          flightAnimId = requestAnimationFrame(step);
        } else {
          flightAnimId = null;
          if (typeof onDone === "function") onDone();
        }
      };
      flightAnimId = requestAnimationFrame(step);
    };

    controls.addEventListener("start", () => {
      if (flightAnimId) cancelAnimationFrame(flightAnimId);
    });

    const showTooltipForPin = (pin) => {
      if (!pin || !pin.userData || !pin.userData.pinData || !tooltip) return;
      const d = pin.userData.pinData;
      const p = pin.position.clone();
      p.project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      const screenX = (p.x * 0.5 + 0.5) * rect.width;
      const screenY = (-p.y * 0.5 + 0.5) * rect.height;

      tooltip.style.display = "block";
      tooltip.style.left = `${Math.round(screenX)}px`;
      tooltip.style.top = `${Math.round(screenY - 14)}px`;
      tooltip.innerHTML = `
        <div class="webgl-tooltip-badge">Điểm #${d.index + 1} · ${esc(d.sku)}</div>
        <div class="webgl-tooltip-title">${esc(d.name || d.sku)}</div>
        <div class="webgl-tooltip-meta">
          ${d.pickerName ? `Picker: <strong>${esc(d.pickerName)}</strong>${d.zoneLabel ? ` (${esc(d.zoneLabel)})` : ""}<br/>` : ""}
          Vị trí: <strong>Kệ ${d.rack} · Tầng ${d.tier} · Ô ${d.slot}</strong><br/>
          Lối lấy hàng: <strong>Lối ${d.aisle}</strong><br/>
          ${d.qty ? `Số lượng lấy: <strong>${d.qty}</strong><br/>` : ""}
          ${d.lot ? `Lô FIFO: <strong>${esc(d.lot)}</strong>${d.expiry ? ` (HSD: ${esc(d.expiry)})` : ""}` : ""}
        </div>
      `;
    };

    const focusOnStop = (idx) => {
      if (!pinMeshes || !pinMeshes[idx]) return;
      const pin = pinMeshes[idx];
      const targetPos = pin.position.clone();
      const targetCam = new THREE.Vector3(targetPos.x - 5.5, targetPos.y + 4.5, targetPos.z + 6);

      if (hoveredPin && hoveredPin !== pin) {
        hoveredPin.scale.set(1, 1, 1);
      }
      hoveredPin = pin;
      pin.scale.set(1.35, 1.35, 1.35);

      flyCameraTo(targetPos, targetCam, 450, () => {
        showTooltipForPin(pin);
      });
    };

    let pointerDownInfo = { x: 0, y: 0, time: 0 };
    renderer.domElement.addEventListener("pointerdown", (e) => {
      pointerDownInfo = { x: e.clientX, y: e.clientY, time: performance.now() };
    });

    renderer.domElement.addEventListener("mousemove", onPointerMove);
    renderer.domElement.addEventListener("click", (e) => {
      const dist = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
      const elapsed = performance.now() - pointerDownInfo.time;
      if (dist > 7 || elapsed > 450) return;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(pinMeshes, true);
      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj && !obj.userData.pinData && obj.parent) {
          obj = obj.parent;
        }
        if (obj && obj.userData.pinData) {
          const idx = obj.userData.pinData.index;
          focusOnStop(idx);
          const rows = document.querySelectorAll(".route-step-row");
          rows.forEach((r) => r.classList.remove("active"));
          if (rows[idx]) {
            rows[idx].classList.add("active");
            rows[idx].scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        }
      }
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w && h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener("resize", onResize);

    // Toolbar Buttons & Bidirectional Zoom Slider
    const btnZoomIn = $("btn-3d-zoom-in");
    const btnZoomOut = $("btn-3d-zoom-out");
    const zoomSlider = $("slider-3d-zoom");
    const btnRotLeft = $("btn-3d-rot-left");
    const btnRotRight = $("btn-3d-rot-right");
    const btnReset = $("btn-3d-reset");
    const btnTop = $("btn-3d-top");
    const btnFront = $("btn-3d-front");
    const btnRotate = $("btn-3d-rotate");

    let isDraggingZoomSlider = false;
    const syncSliderToCamera = () => {
      if (!zoomSlider || isDraggingZoomSlider) return;
      const dist = camera.position.distanceTo(controls.target);
      const minD = controls.minDistance;
      const maxD = controls.maxDistance;
      const pct = Math.max(0, Math.min(100, ((maxD - dist) / (maxD - minD)) * 100));
      zoomSlider.value = String(Math.round(pct));
    };

    const setCameraDistanceFromPct = (pct) => {
      const clamped = Math.max(0, Math.min(100, pct));
      const minD = controls.minDistance;
      const maxD = controls.maxDistance;
      const destDist = maxD - (clamped / 100) * (maxD - minD);
      const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
      if (dir.lengthSq() < 0.0001) dir.set(0, 1, 1);
      dir.normalize().multiplyScalar(destDist);
      camera.position.copy(controls.target).add(dir);
      controls.update();
    };

    if (zoomSlider) {
      zoomSlider.addEventListener("pointerdown", () => { isDraggingZoomSlider = true; });
      window.addEventListener("pointerup", () => { isDraggingZoomSlider = false; });
      zoomSlider.addEventListener("input", () => {
        if (flightAnimId) cancelAnimationFrame(flightAnimId);
        setCameraDistanceFromPct(Number(zoomSlider.value));
      });
      syncSliderToCamera();
    }
    controls.addEventListener("change", syncSliderToCamera);

    const rotateAzimuth = (angleDelta) => {
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta += angleDelta;
      spherical.makeSafe();
      const destCam = new THREE.Vector3().setFromSpherical(spherical).add(controls.target);
      flyCameraTo(controls.target.clone(), destCam, 350);
    };

    if (btnZoomIn) {
      btnZoomIn.onclick = () => {
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        if (dir.length() > controls.minDistance + 0.5) {
          camera.position.copy(controls.target).addScaledVector(dir, 0.88);
          controls.update();
          syncSliderToCamera();
        }
      };
    }
    if (btnZoomOut) {
      btnZoomOut.onclick = () => {
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        if (dir.length() < controls.maxDistance - 1) {
          camera.position.copy(controls.target).addScaledVector(dir, 1.14);
          controls.update();
          syncSliderToCamera();
        }
      };
    }
    if (btnRotLeft) {
      btnRotLeft.onclick = () => rotateAzimuth(-Math.PI / 4);
    }
    if (btnRotRight) {
      btnRotRight.onclick = () => rotateAzimuth(Math.PI / 4);
    }
    if (btnReset) {
      btnReset.onclick = () => {
        flyCameraTo(new THREE.Vector3(0, 1.8, 0), new THREE.Vector3(-18, 22, 26), 400);
        if (tooltip) tooltip.style.display = "none";
        if (hoveredPin) { hoveredPin.scale.set(1, 1, 1); hoveredPin = null; }
      };
    }
    if (btnTop) {
      btnTop.onclick = () => {
        flyCameraTo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 38, 0.01), 400);
        if (tooltip) tooltip.style.display = "none";
      };
    }
    if (btnFront) {
      btnFront.onclick = () => {
        flyCameraTo(new THREE.Vector3(-6, 2, 4), new THREE.Vector3(-24, 11, 16), 400);
        if (tooltip) tooltip.style.display = "none";
      };
    }
    if (btnRotate) {
      btnRotate.onclick = () => {
        controls.autoRotate = !controls.autoRotate;
        controls.autoRotateSpeed = 1.2;
        btnRotate.classList.toggle("active", controls.autoRotate);
      };
    }

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const staticGroup = new THREE.Group();
    scene.add(staticGroup);

    let clock = new THREE.Clock();
    let pulseTime = 0;

    const animate = () => {
      requestAnimationFrame(animate);
      const delta = clock.getDelta();
      pulseTime += delta;

      controls.update();

      if (webglApp && webglApp.routePathMaterial) {
        webglApp.routePathMaterial.emissiveIntensity = 0.16 + 0.12 * Math.sin(pulseTime * 3.5);
      }

      // Vivid Traveling Light Wave on High-Contrast Red Extruded Arrows
      if (webglApp && webglApp.arrowMeshes && webglApp.arrowMeshes.length > 0) {
        webglApp.arrowMeshes.forEach((mesh, idx) => {
          const wave = Math.sin(pulseTime * 4.2 - idx * 0.42);
          const intensity = 0.18 + 0.22 * Math.max(0, wave);
          if (mesh.material && mesh.material.emissiveIntensity !== undefined) {
            mesh.material.emissiveIntensity = intensity;
          }
          const baseScale = mesh.userData.baseScale || 1.0;
          const s = baseScale * (1 + 0.09 * Math.max(0, wave));
          mesh.scale.set(s, s, s);
        });
      }

      if (pinMeshes.length > 0) {
        pinMeshes.forEach(p => {
          if (p.userData && p.userData.beaconRing) {
            p.userData.beaconRing.scale.setScalar(1 + 0.2 * Math.sin(pulseTime * 5));
          }
        });
      }

      renderer.render(scene, camera);
    };
    animate();

    webglApp = {
      scene,
      camera,
      renderer,
      controls,
      dynamicGroup,
      staticGroup,
      setPinMeshes: (arr) => { pinMeshes = arr; },
      focusOnStop,
      routePathMaterial: null,
      arrowMeshes: []
    };

    buildStaticWarehouse3D(webglApp);
    return webglApp;
  }

  function buildElevatedStopPin({ index, labelText = "", pSlot, pinData, isAlt, customHex = "", dynamicGroup, beaconRing = null }) {
    const customInt = customHex ? parseInt(customHex.replace("#", ""), 16) : null;
    const accentHex = customInt !== null && !Number.isNaN(customInt) ? customInt : (isAlt ? 0x0ea5e9 : 0xff3b30);
    const emissiveHex = customInt !== null && !Number.isNaN(customInt) ? customInt : (isAlt ? 0x0284c7 : 0xdc2626);
    const mastHex = customInt !== null && !Number.isNaN(customInt) ? customInt : (isAlt ? 0x38bdf8 : 0xf87171);

    // 1. Highlight target carton directly on its exact shelf Tier (T1/T2/T3)
    const cartonCenterY = pSlot.y + 0.42;
    const hlGeo = new THREE.BoxGeometry(0.94, 0.72, 1.68);
    const hlMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.44,
      depthWrite: false
    });
    const hlBox = new THREE.Mesh(hlGeo, hlMat);
    hlBox.position.set(pSlot.x, cartonCenterY, pSlot.z);
    hlBox.renderOrder = 25;
    dynamicGroup.add(hlBox);

    const hlEdges = new THREE.EdgesGeometry(hlGeo);
    const hlWire = new THREE.LineSegments(
      hlEdges,
      new THREE.LineBasicMaterial({ color: emissiveHex })
    );
    hlWire.position.copy(hlBox.position);
    hlWire.renderOrder = 26;
    dynamicGroup.add(hlWire);

    // 2. Elevate pin head above rack tops (>= 5.05) so it never gets buried by Tier 2/3 cartons
    const pinGroup = new THREE.Group();
    pinGroup.position.set(pSlot.x, cartonCenterY, pSlot.z);

    const topWorldY = Math.max(5.05, pSlot.y + 1.55);
    const mastH = Math.max(0.9, topWorldY - cartonCenterY);

    const mastGeo = new THREE.CylinderGeometry(0.045, 0.045, mastH, 12);
    const mastMat = new THREE.MeshStandardMaterial({
      color: mastHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.45,
      metalness: 0.35,
      roughness: 0.25
    });
    const mastMesh = new THREE.Mesh(mastGeo, mastMat);
    mastMesh.position.set(0, mastH / 2, 0);
    mastMesh.renderOrder = 40;
    pinGroup.add(mastMesh);

    const slotBeadGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const beadMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: emissiveHex,
      emissiveIntensity: 1.0
    });
    const slotBead = new THREE.Mesh(slotBeadGeo, beadMat);
    slotBead.position.set(0, 0, 0);
    slotBead.renderOrder = 41;
    pinGroup.add(slotBead);

    const topBeadGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const topBead = new THREE.Mesh(topBeadGeo, beadMat);
    topBead.position.set(0, mastH, 0);
    topBead.renderOrder = 41;
    pinGroup.add(topBead);

    const sprite = createTeardropPinSprite(labelText || String(index + 1), false, isAlt, customHex);
    sprite.position.set(0, mastH + 1.05, 0);
    sprite.scale.multiplyScalar(1.18);
    sprite.renderOrder = 999;
    pinGroup.add(sprite);

    pinGroup.userData = beaconRing ? { pinData, beaconRing } : { pinData };
    dynamicGroup.add(pinGroup);
    return pinGroup;
  }

  function getActiveRouteTracks() {
    if (state.wavePlan && Array.isArray(state.wavePlan.pickers) && state.wavePlan.pickers.length) {
      const picks = state.wavePickerFilter && state.wavePickerFilter !== "ALL"
        ? state.wavePlan.pickers.filter((p) => p.picker_username === state.wavePickerFilter)
        : state.wavePlan.pickers;
      return picks
        .filter((p) => p.route && Array.isArray(p.route.ordered) && p.route.ordered.length)
        .map((p, idx) => ({
          idx,
          picker_username: p.picker_username,
          picker_name: p.picker_name,
          zone_label: p.zone_label || "",
          color: p.color || "#2563EB",
          route: p.route,
        }));
    }
    if (state.routeResult && Array.isArray(state.routeResult.ordered) && state.routeResult.ordered.length) {
      return [{
        idx: 0,
        picker_username: "",
        picker_name: "",
        zone_label: "",
        color: "#1d4ed8",
        route: state.routeResult,
      }];
    }
    return [];
  }

  function renderWarehouseWebGL() {
    const app = initWarehouseWebGL();
    if (!app || !state.data) return;

    const { dynamicGroup } = app;
    dynamicGroup.clear();
    app.arrowMeshes = [];

    const inv = state.data.inventory;
    const invMap = Object.fromEntries(inv.map((r) => [r.sku, r]));
    const pinMeshes = [];
    const tracks = getActiveRouteTracks();
    const isMulti = tracks.length > 1;

    // 1. Build Picking Pins & Path(s)
    if (tracks.length > 0) {
      const arrowGeo = get3DArrowGeometry();
      let globalPinIdx = 0;

      tracks.forEach((tr, trackIdx) => {
        const ordered = tr.route.ordered;
        const pathCoords = tr.route.path || [];
        const colorHex = tr.color || "#1d4ed8";
        const colorInt = parseInt(colorHex.replace("#", ""), 16) || 0x1d4ed8;
        const laneShift = isMulti ? (trackIdx - (tracks.length - 1) / 2) * 0.22 : 0;
        const yElevation = 0.048 + trackIdx * 0.008;

        if (pathCoords.length >= 2) {
          const rawPts2D = [
            toWorld3D(0, 0, 0),
            ...pathCoords.map((pt) => toWorld3D(pt[0], pt[1], 0)),
            toWorld3D(14, 0, 0),
          ].map((v) => ({ x: v.x + laneShift, z: v.z + laneShift }));

          const { ribbonPts, arrowSegments } = buildSmoothWarehouseRibbonPath(rawPts2D);

          if (ribbonPts.length >= 2) {
            const casingGeo = buildFlatRibbonGeometry(ribbonPts, isMulti ? 0.16 : 0.22, yElevation);
            const casingMat = new THREE.MeshBasicMaterial({
              color: 0xf8fafc,
              side: THREE.DoubleSide,
            });
            const casingMesh = new THREE.Mesh(casingGeo, casingMat);
            casingMesh.renderOrder = 19 + trackIdx * 2;
            dynamicGroup.add(casingMesh);

            const coreGeo = buildFlatRibbonGeometry(ribbonPts, isMulti ? 0.11 : 0.15, yElevation + 0.01);
            const coreMat = new THREE.MeshStandardMaterial({
              color: colorInt,
              emissive: colorInt,
              emissiveIntensity: 0.22,
              roughness: 0.4,
              metalness: 0.05,
              side: THREE.DoubleSide,
            });
            const coreMesh = new THREE.Mesh(coreGeo, coreMat);
            coreMesh.renderOrder = 20 + trackIdx * 2;
            dynamicGroup.add(coreMesh);
            if (trackIdx === 0) app.routePathMaterial = coreMat;
          }

          arrowSegments.forEach(([segStart, segEnd]) => {
            const p1 = new THREE.Vector3(segStart.x, yElevation + 0.04, segStart.z);
            const p2 = new THREE.Vector3(segEnd.x, yElevation + 0.04, segEnd.z);
            const segVec = new THREE.Vector3().subVectors(p2, p1);
            const dist = segVec.length();
            if (dist < 1.35) return;

            const dir = segVec.clone().normalize();
            const fractions = dist > 7.5 ? [0.22, 0.5, 0.78] : dist > 3.6 ? [0.32, 0.68] : [0.5];
            fractions.forEach((frac) => {
              const arrowMat = new THREE.MeshStandardMaterial({
                color: isMulti ? colorInt : 0xdc2626,
                emissive: isMulti ? colorInt : 0xef4444,
                emissiveIntensity: 0.24,
                roughness: 0.3,
                metalness: 0.05,
              });
              const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
              const pos = new THREE.Vector3().lerpVectors(p1, p2, frac);
              arrowMesh.position.copy(pos);
              arrowMesh.lookAt(pos.clone().add(dir));
              arrowMesh.userData.baseScale = isMulti ? 0.46 : 0.56;
              arrowMesh.scale.setScalar(arrowMesh.userData.baseScale);
              arrowMesh.renderOrder = 30 + trackIdx;
              dynamicGroup.add(arrowMesh);
              app.arrowMeshes.push(arrowMesh);
            });
          });
        }

        ordered.forEach((stop, stopIdx) => {
          const rk = parseInt(String(stop.rack).replace(/\D+/g, ""), 10) || 1;
          const pSlot = toWorld3D(rk * 2, stop.slot, stop.level);
          const pAisle = toWorld3D(stop.access_x, stop.access_y, 0.10);

          const guideGeo = new THREE.BufferGeometry().setFromPoints([pAisle, new THREE.Vector3(pSlot.x, pSlot.y + 0.42, pSlot.z)]);
          const guideLine = new THREE.Line(
            guideGeo,
            new THREE.LineDashedMaterial({ color: isMulti ? colorInt : 0xef4444, dashSize: 0.4, gapSize: 0.2, linewidth: 2 })
          );
          guideLine.computeLineDistances();
          guideLine.renderOrder = 30;
          dynamicGroup.add(guideLine);

          const pSlotCenter = new THREE.Vector3(pSlot.x, pSlot.y + 0.42, pSlot.z);
          const dirToSlot = new THREE.Vector3().subVectors(pSlotCenter, pAisle).normalize();
          const slotArrowMat = new THREE.MeshStandardMaterial({
            color: isMulti ? colorInt : 0xdc2626,
            emissive: isMulti ? colorInt : 0xef4444,
            emissiveIntensity: 0.22,
            roughness: 0.3,
          });
          const slotArrowMesh = new THREE.Mesh(arrowGeo, slotArrowMat);
          const midSlot = new THREE.Vector3().lerpVectors(pAisle, pSlotCenter, 0.45);
          slotArrowMesh.position.copy(midSlot);
          slotArrowMesh.lookAt(midSlot.clone().add(dirToSlot));
          slotArrowMesh.renderOrder = 30;
          dynamicGroup.add(slotArrowMesh);
          app.arrowMeshes.push(slotArrowMesh);

          const ringGeo = new THREE.RingGeometry(0.42, 0.82, 28);
          const ringMat = new THREE.MeshBasicMaterial({ color: isMulti ? colorInt : 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
          const ringMesh = new THREE.Mesh(ringGeo, ringMat);
          ringMesh.rotation.x = -Math.PI / 2;
          ringMesh.position.set(pAisle.x + laneShift, 0.08 + trackIdx * 0.004, pAisle.z + laneShift);
          ringMesh.renderOrder = 25;
          dynamicGroup.add(ringMesh);

          const pinLabel = isMulti ? `P${trackIdx + 1}.${stopIdx + 1}` : String(stopIdx + 1);
          const pinGroup = buildElevatedStopPin({
            index: globalPinIdx++,
            labelText: pinLabel,
            pSlot,
            isAlt: false,
            customHex: isMulti ? colorHex : "",
            dynamicGroup,
            beaconRing: ringMesh,
            pinData: {
              index: stopIdx,
              sku: stop.sku,
              name: stop.product_name,
              pickerName: tr.picker_name || stop.picker_name || "",
              zoneLabel: tr.zone_label || stop.zone_label || "",
              rack: rk,
              tier: stop.level,
              slot: stop.slot,
              aisle: Math.ceil(stop.access_x / 2),
              qty: stop.requested_qty || 1,
              lot: stop.lot_plan || stop.lot || "",
              expiry: stop.expiry || stop.fifo_expiry || "",
            },
          });
          pinMeshes.push(pinGroup);
        });
      });
    } else if (state.routeSkus.length) {
      state.routeSkus.forEach((sku, idx) => {
        const stop = invMap[sku];
        if (!stop) return;
        const rk = parseInt(String(stop.rack).replace(/\D+/g, ""), 10) || 1;
        const pSlot = toWorld3D(rk * 2, stop.slot, stop.level);

        const pinGroup = buildElevatedStopPin({
          index: idx,
          pSlot,
          isAlt: true,
          dynamicGroup,
          pinData: {
            index: idx,
            sku: sku,
            name: stop.product_name || sku,
            rack: rk,
            tier: stop.level,
            slot: stop.slot,
            aisle: Math.ceil((stop.rack_id || 1) / 2) || 1,
            qty: 1
          }
        });
        pinMeshes.push(pinGroup);
      });
    }

    app.setPinMeshes(pinMeshes);
  }

  function renderWarehouse3D() {
    const viewMode = $("route-view-mode") ? $("route-view-mode").value : "webgl";
    const webglContainer = $("warehouse-webgl-container");
    const svg = $("warehouse-3d-svg");

    if (viewMode === "webgl" && typeof THREE !== "undefined") {
      if (webglContainer) webglContainer.classList.remove("hidden");
      if (svg) svg.classList.add("hidden");
      renderWarehouseWebGL();
    } else if (viewMode === "2d") {
      if (webglContainer) webglContainer.classList.add("hidden");
      if (svg) svg.classList.remove("hidden");
      renderWarehouse2D();
    } else {
      if (webglContainer) webglContainer.classList.add("hidden");
      if (svg) svg.classList.remove("hidden");
      renderWarehouse3DIsometric();
    }
  }

  function renderWarehouse3DIsometric() {
    const svg = $("warehouse-3d-svg");
    if (!svg || !state.data) return;

    const inv = state.data.inventory;
    const invMap = Object.fromEntries(inv.map((r) => [r.sku, r]));
    const numRacks = 6;
    const ox = 235;
    const oy = 392;
    const sc = 1.0;
    const proj = (x, y, z = 0) => [
      +(ox + sc * (x * 48 - y * 24)).toFixed(1),
      +(oy - sc * (x * 4 + y * 24 + z * 40)).toFixed(1),
    ];
    const ptsAttr = (arr) => arr.map((p) => proj(...p).join(",")).join(" ");

    let defs =
      `<defs>` +
      `<marker id="arrow-go" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626"/></marker>` +
      `<marker id="arrow-ret" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706"/></marker>` +
      `<filter id="badge-shadow" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#0f172a" flood-opacity="0.18"/></filter>` +
      `</defs>`;

    let outFloor = "";
    let outRacks = "";
    let outPaths = "";
    let outPins = "";
    let outBadges = "";

    // 1. Floor slab
    outFloor += `<polygon points="${ptsAttr([[0, 0, 0], [14, 0, 0], [14, 6, 0], [0, 6, 0]])}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/>`;

    // Longitudinal aisles (7 aisles: x = 1, 3, 5, 7, 9, 11, 13)
    const placedAisles = [];
    for (let a = 0; a <= numRacks; a++) {
      const ax = 2 * a + 1;
      outFloor += `<polygon points="${ptsAttr([[ax - 0.48, 0.12, 0], [ax + 0.48, 0.12, 0], [ax + 0.48, 5.88, 0], [ax - 0.48, 5.88, 0]])}" fill="#e0f2fe"/>`;
      const [lx, ly] = proj(ax, -0.82, 0);
      outFloor += `<rect x="${lx - 21}" y="${ly - 10}" width="42" height="18" rx="5" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1"/>`;
      outFloor += `<text x="${lx}" y="${ly + 3}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e40af">Lối ${a + 1}</text>`;
      placedAisles.push({ x: lx - 21, y: ly - 10, w: 42, h: 18 });
    }

    // Front & back cross-aisles
    for (const ey of [0, 6]) {
      const [x1, y1] = proj(0, ey, 0);
      const [x2, y2] = proj(14, ey, 0);
      outFloor += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#bae6fd" stroke-width="7" stroke-linecap="round"/>`;
    }

    // CỬA VÀO & KHU TẬP TRUNG
    const [sx0, sy0] = proj(0, 0, 0);
    const [ex0, ey0] = proj(14, 0, 0);
    outFloor += `<circle cx="${sx0}" cy="${sy0}" r="6" fill="#047857" stroke="#fff" stroke-width="1.5"/>`;
    outFloor += `<rect x="${sx0 - 112}" y="${sy0 - 9}" width="98" height="20" rx="5" fill="#ecfdf5" stroke="#a7f3d0"/><text x="${sx0 - 63}" y="${sy0 + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#047857">CỬA VÀO</text>`;
    outFloor += `<circle cx="${ex0}" cy="${ey0}" r="6" fill="#1e40af" stroke="#fff" stroke-width="1.5"/>`;
    outFloor += `<rect x="${ex0 + 14}" y="${ey0 - 9}" width="118" height="20" rx="5" fill="#eff6ff" stroke="#bfdbfe"/><text x="${ex0 + 73}" y="${ey0 + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1e40af">KHU TẬP TRUNG</text>`;

    // 2. Racks (back-to-front: 6 down to 1)
    const rackHeaderBoxes = [];
    for (let rack = numRacks; rack >= 1; rack--) {
      const rx = 2 * rack;
      const isHeavy = rack === 6;
      const isFast = rack <= 2;
      const shelfColor = isHeavy ? "#fef3c7" : isFast ? "#eff6ff" : "#ffffff";
      const shelfTop = isHeavy ? "#fde68a" : isFast ? "#dbeafe" : "#f8fafc";
      for (const py of [0.5, 5.5]) {
        for (const side of [-0.24, 0.24]) {
          const [x1, y1] = proj(rx + side, py, 0);
          const [x2, y2] = proj(rx + side, py, 2.2);
          outRacks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="2"/>`;
        }
      }
      for (const z of [1, 2]) {
        outRacks += `<polygon points="${ptsAttr([[rx - 0.26, 0.5, z], [rx + 0.26, 0.5, z], [rx + 0.26, 5.5, z], [rx - 0.26, 5.5, z]])}" fill="${z === 1 ? shelfColor : shelfTop}" fill-opacity="0.94" stroke="#475569" stroke-width="1"/>`;
        for (let slot = 1; slot <= 5; slot++) {
          const [sx, sy] = proj(rx, slot, z);
          outRacks += `<circle cx="${sx}" cy="${sy}" r="2.2" fill="#94a3b8"/>`;
        }
      }
      const zHead = rack % 2 === 1 ? 2.48 : 2.86;
      const [hx, hy] = proj(rx, 5.5, zHead);
      const rTitle = `Hàng ${rack}${isHeavy ? " · Nặng" : isFast ? " · Nhanh" : ""}`;
      const rw = rTitle.length * 6.4 + 14;
      outRacks += `<line x1="${hx}" y1="${hy + 7}" x2="${hx}" y2="${proj(rx, 5.5, 2.2)[1]}" stroke="#cbd5e1" stroke-width="1"/>`;
      outRacks += `<rect x="${hx - rw / 2}" y="${hy - 11}" width="${rw}" height="18" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>`;
      outRacks += `<text x="${hx}" y="${hy + 2}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">${rTitle}</text>`;
      rackHeaderBoxes.push({ x: hx - rw / 2, y: hy - 11, w: rw, h: 18 });
    }

    // 3. Collision-free Badge Placement Engine
    const placedBadges = [...rackHeaderBoxes, ...placedAisles];
    const collidesBadge = (b) => {
      return placedBadges.some(
        (a) => !(b.x + b.w + 5 < a.x || a.x + a.w + 5 < b.x || b.y + b.h + 4 < a.y || a.y + a.h + 4 < b.y)
      );
    };

    const placeBadge = (px, py, text, fill, stroke, textColor, priorityIdx = 0) => {
      const bw = text.length * 6.2 + 12;
      const bh = 17;

      // 6 concentric expanding rings with 12 angles each = 72 candidates
      const radii = [28, 46, 68, 92, 120, 150];
      const angles = [
        -Math.PI / 3,       // -60 deg (top-right)
        -2 * Math.PI / 3,   // -120 deg (top-left)
        -Math.PI / 6,       // -30 deg
        -5 * Math.PI / 6,   // -150 deg
        -Math.PI / 2,       // -90 deg (top)
        0,                  // 0 deg (right)
        Math.PI,            // 180 deg (left)
        Math.PI / 6,        // 30 deg (bottom-right)
        5 * Math.PI / 6,    // 150 deg (bottom-left)
        Math.PI / 3,        // 60 deg
        2 * Math.PI / 3,    // 120 deg
        Math.PI / 2         // 90 deg (down)
      ];

      let chosen = null;
      for (const r of radii) {
        for (const theta of angles) {
          const cx = px + r * Math.cos(theta);
          const cy = py + r * Math.sin(theta);
          const cand = {
            x: Math.max(6, Math.min(1054 - bw, cx - bw / 2)),
            y: Math.max(6, Math.min(444 - bh, cy - bh / 2)),
            w: bw,
            h: bh,
          };
          if (!collidesBadge(cand)) {
            chosen = cand;
            break;
          }
        }
        if (chosen) break;
      }

      if (!chosen) {
        const fallbackY = Math.max(10, Math.min(425, py - 30 - (priorityIdx % 6) * 22));
        const fallbackX = Math.max(10, Math.min(1040 - bw, px + ((priorityIdx % 2) ? 18 : -18)));
        chosen = { x: fallbackX, y: fallbackY, w: bw, h: bh };
      }

      placedBadges.push(chosen);
      const cx = chosen.x + chosen.w / 2;
      const cy = chosen.y + chosen.h / 2;

      return (
        `<line x1="${px}" y1="${py}" x2="${cx}" y2="${cy}" stroke="${stroke}" stroke-width="1.1" stroke-opacity="0.8" stroke-dasharray="3 2"/>` +
        `<rect x="${chosen.x}" y="${chosen.y}" width="${chosen.w}" height="${chosen.h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.2" filter="url(#badge-shadow)"/>` +
        `<text x="${cx}" y="${chosen.y + 11.5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${textColor}">${esc(text)}</text>`
      );
    };

    // 4. Draw Routes and Pins (supports single route & multi-picker Wave tracks)
    const tracksIso = getActiveRouteTracks();
    const isMultiIso = tracksIso.length > 1;
    if (tracksIso.length > 0) {
      tracksIso.forEach((tr, trackIdx) => {
        const path = tr.route.path || [];
        const baseColor = isMultiIso ? (tr.color || "#2563EB") : "#dc2626";
        const shiftedPts = [];
        for (let i = 0; i < path.length - 1; i++) {
          const [a, b] = [path[i], path[i + 1]];
          if (a[0] === b[0] && a[1] === b[1]) continue;
          let ax = a[0], ay = a[1], bx = b[0], by = b[1];
          let isReturn = false;
          const laneIso = isMultiIso ? (trackIdx - (tracksIso.length - 1) / 2) * 0.08 : 0;
          if (ax === bx) {
            isReturn = by < ay;
            const off = (isReturn ? 0.16 : -0.16) + laneIso;
            ax += off; bx += off;
          } else {
            isReturn = bx < ax;
            const off = (isReturn ? 0.08 : -0.08) + laneIso;
            ay += off; by += off;
          }
          const [x1, y1] = proj(ax, ay, 0);
          const [x2, y2] = proj(bx, by, 0);
          const dx = x2 - x1, dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const ex = +(x2 - (dx / len) * Math.min(6, len * 0.15)).toFixed(1);
          const ey = +(y2 - (dy / len) * Math.min(6, len * 0.15)).toFixed(1);
          const color = isMultiIso ? baseColor : (isReturn ? "#d97706" : "#dc2626");
          const marker = isReturn && !isMultiIso ? "url(#arrow-ret)" : "url(#arrow-go)";
          outPaths += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="2.4" marker-end="${marker}"/>`;
          shiftedPts.push({ x1, y1, x2, y2, rawA: a, rawB: b, isReturn });
        }

        if (!isMultiIso) {
          for (let i = 0; i < shiftedPts.length - 1; i++) {
            const p1 = shiftedPts[i], p2 = shiftedPts[i + 1];
            if (p1.rawB[0] === p2.rawA[0] && p1.rawB[1] === p2.rawA[1]) {
              if (Math.hypot(p2.x1 - p1.x2, p2.y1 - p1.y2) > 2) {
                const mx = (p1.x2 + p2.x1) / 2;
                const my = Math.min(p1.y2, p2.y1) - 8;
                outPaths += `<path d="M ${p1.x2} ${p1.y2} Q ${mx} ${my} ${p2.x1} ${p2.y1}" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="3 2"/>`;
              }
            }
          }
        }

        tr.route.ordered.forEach((stop, idx) => {
          const rk = parseInt(String(stop.rack).replace(/\D+/g, ""), 10) || 1;
          const [ax, ay] = proj(stop.access_x, stop.access_y, 0);
          const [px, py] = proj(rk * 2, stop.slot, stop.level);
          const numTxt = isMultiIso ? `P${trackIdx + 1}.${idx + 1}` : `${idx + 1}`;
          outPins += `<line x1="${ax}" y1="${ay}" x2="${px}" y2="${py}" stroke="${baseColor}" stroke-width="1.3" stroke-dasharray="4 3"/>`;
          outPins += `<circle cx="${px}" cy="${py}" r="9" fill="${baseColor}" stroke="#ffffff" stroke-width="2" filter="url(#badge-shadow)"/>`;
          outPins += `<text x="${px}" y="${py + 3.2}" text-anchor="middle" font-size="${isMultiIso ? "7.2" : "9"}" font-weight="800" fill="#ffffff">${numTxt}</text>`;
          if (!isMultiIso || tr.route.ordered.length <= 20) {
            outBadges += placeBadge(px, py, `#${numTxt} ${stop.sku}`, "#ffffff", baseColor, "#0f172a", idx);
          }
        });
      });
    } else if (state.routeSkus.length) {
      state.routeSkus.forEach((sku, idx) => {
        const stop = invMap[sku];
        if (!stop) return;
        const rk = parseInt(String(stop.rack).replace(/\D+/g, ""), 10) || 1;
        const [px, py] = proj(rk * 2, stop.slot, stop.level);
        outPins += `<circle cx="${px}" cy="${py}" r="9" fill="#1e40af" stroke="#ffffff" stroke-width="2" filter="url(#badge-shadow)"/>`;
        outPins += `<text x="${px}" y="${py + 3.2}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">${idx + 1}</text>`;
        outBadges += placeBadge(px, py, `#${idx + 1} ${sku}`, "#eff6ff", "#1e40af", "#1e3a8a", idx);
      });
    }

    svg.innerHTML = defs + outFloor + outPaths + outRacks + outPins + outBadges;
  }

  function renderWarehouse2D() {
    const svg = $("warehouse-3d-svg");
    if (!svg || !state.data) return;
    const inv = state.data.inventory;
    const invMap = Object.fromEntries(inv.map((r) => [r.sku, r]));
    const numRacks = 6;

    const rackW = 54;
    const aisleW = 66;
    const startX = 132;
    const rkX = (rk) => startX + (rk - 1) * (rackW + aisleW) + aisleW + rackW / 2;
    const aisleX = (a) => startX + a * (rackW + aisleW) + aisleW / 2;

    const crossTopY = 55;
    const crossBotY = 375;
    const slotY = (slot) => 360 - (slot - 0.5) * 58;

    let defs =
      `<defs>` +
      `<marker id="arrow-2d-go" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626"/></marker>` +
      `<marker id="arrow-2d-ret" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706"/></marker>` +
      `<filter id="b2d-shadow" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#0f172a" flood-opacity="0.15"/></filter>` +
      `</defs>`;

    let out = defs;

    // Floor outline
    out += `<rect x="25" y="22" width="1010" height="406" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>`;

    // Cross-aisles
    out += `<rect x="75" y="40" width="910" height="30" rx="4" fill="#e0f2fe" stroke="#bae6fd" stroke-width="1"/>`;
    out += `<text x="530" y="59" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1" letter-spacing="0.5">HÀNH LANG SAU (y = 6)</text>`;

    out += `<rect x="75" y="360" width="910" height="30" rx="4" fill="#e0f2fe" stroke="#bae6fd" stroke-width="1"/>`;
    out += `<text x="530" y="379" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1" letter-spacing="0.5">HÀNH LANG CHÍNH / XUẤT HÀNG (y = 0)</text>`;

    // Aisles (Lối 1..7)
    for (let a = 0; a <= numRacks; a++) {
      const ax = aisleX(a);
      out += `<rect x="${ax - aisleW / 2}" y="70" width="${aisleW}" height="290" fill="#f0f9ff"/>`;
      out += `<line x1="${ax}" y1="70" x2="${ax}" y2="360" stroke="#bae6fd" stroke-width="1" stroke-dasharray="3 3"/>`;
      out += `<rect x="${ax - 22}" y="394" width="44" height="18" rx="4" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1"/>`;
      out += `<text x="${ax}" y="406.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e40af">Lối ${a + 1}</text>`;
    }

    // Racks (1..6)
    for (let rk = 1; rk <= numRacks; rk++) {
      const rx = rkX(rk);
      const isHeavy = rk === 6;
      const isFast = rk <= 2;
      const rkFill = isHeavy ? "#fef3c7" : isFast ? "#eff6ff" : "#ffffff";
      const rkStroke = isHeavy ? "#f59e0b" : isFast ? "#60a5fa" : "#94a3b8";

      out += `<rect x="${rx - rackW / 2}" y="70" width="${rackW}" height="290" rx="4" fill="${rkFill}" stroke="${rkStroke}" stroke-width="1.5"/>`;

      for (let s = 1; s <= 5; s++) {
        const sy = slotY(s);
        out += `<line x1="${rx - rackW / 2}" y1="${sy + 29}" x2="${rx + rackW / 2}" y2="${sy + 29}" stroke="${rkStroke}" stroke-width="0.8" stroke-dasharray="2 2"/>`;
        out += `<text x="${rx}" y="${sy + 3.5}" text-anchor="middle" font-size="9" font-weight="600" fill="#64748b">Ô ${s}</text>`;
      }

      const rkTitle = `Kệ ${rk}${isHeavy ? " · Nặng" : isFast ? " · Nhanh" : ""}`;
      out += `<rect x="${rx - rackW / 2 - 2}" y="12" width="${rackW + 4}" height="18" rx="4" fill="#ffffff" stroke="${rkStroke}" stroke-width="1"/>`;
      out += `<text x="${rx}" y="24.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">${rkTitle}</text>`;
    }

    // CỬA VÀO & KHU TẬP TRUNG
    out += `<circle cx="48" cy="${crossBotY}" r="7" fill="#047857" stroke="#fff" stroke-width="1.5"/>`;
    out += `<rect x="12" y="325" width="86" height="22" rx="4" fill="#ecfdf5" stroke="#a7f3d0"/><text x="55" y="340" text-anchor="middle" font-size="10.5" font-weight="800" fill="#047857">CỬA VÀO</text>`;
    out += `<circle cx="1012" cy="${crossBotY}" r="7" fill="#1e40af" stroke="#fff" stroke-width="1.5"/>`;
    out += `<rect x="964" y="325" width="90" height="22" rx="4" fill="#eff6ff" stroke="#bfdbfe"/><text x="1009" y="340" text-anchor="middle" font-size="10" font-weight="800" fill="#1e40af">TẬP TRUNG</text>`;

    const pt2D = (sx, sy) => {
      const x = (sx % 2 === 1) ? aisleX((sx - 1) / 2) : rkX(sx / 2);
      const y = (sy === 0) ? crossBotY : (sy === 6) ? crossTopY : slotY(sy);
      return [x, y];
    };

    const tracks2D = getActiveRouteTracks();
    const isMulti2D = tracks2D.length > 1;
    if (tracks2D.length > 0) {
      tracks2D.forEach((tr, trackIdx) => {
        const path = tr.route.path || [];
        const baseColor = isMulti2D ? (tr.color || "#2563EB") : "#dc2626";
        const laneOff = isMulti2D ? (trackIdx - (tracks2D.length - 1) / 2) * 4.5 : 0;
        for (let i = 0; i < path.length - 1; i++) {
          const [a, b] = [path[i], path[i + 1]];
          if (a[0] === b[0] && a[1] === b[1]) continue;
          let [x1, y1] = pt2D(a[0], a[1]);
          let [x2, y2] = pt2D(b[0], b[1]);

          let isReturn = false;
          if (a[0] === b[0]) {
            isReturn = b[1] < a[1];
            const off = (isReturn ? 8 : -8) + laneOff;
            x1 += off; x2 += off;
          } else {
            isReturn = b[0] < a[0];
            const off = (isReturn ? 6 : -6) + laneOff;
            y1 += off; y2 += off;
          }

          const dx = x2 - x1, dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const ex = +(x2 - (dx / len) * Math.min(8, len * 0.2)).toFixed(1);
          const ey = +(y2 - (dy / len) * Math.min(8, len * 0.2)).toFixed(1);
          const color = isMulti2D ? baseColor : (isReturn ? "#d97706" : "#dc2626");
          const marker = isReturn && !isMulti2D ? "url(#arrow-2d-ret)" : "url(#arrow-2d-go)";
          out += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="2.6" marker-end="${marker}"/>`;
        }

        tr.route.ordered.forEach((stop, idx) => {
          const rk = parseInt(String(stop.rack).replace(/\D+/g, ""), 10) || 1;
          const rx = rkX(rk);
          const sy = slotY(stop.slot);
          const [ax, ay] = pt2D(stop.access_x, stop.access_y);

          const isLeftAccess = (stop.access_x < rk * 2);
          const dotX = isLeftAccess ? (rx - rackW / 2) : (rx + rackW / 2);
          const dotY = sy;

          out += `<line x1="${ax}" y1="${ay}" x2="${dotX}" y2="${dotY}" stroke="${baseColor}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
          out += `<circle cx="${dotX}" cy="${dotY}" r="4" fill="${baseColor}" stroke="#ffffff" stroke-width="1.2"/>`;

          const badgeW = isMulti2D ? 72 : 66;
          const badgeH = 18;
          const badgeX = ax - badgeW / 2;
          const badgeY = dotY - badgeH / 2;
          const numTxt = isMulti2D ? `P${trackIdx + 1}.${idx + 1}` : `${idx + 1}`;
          out += `<rect x="${badgeX}" y="${badgeY}" width="${badgeW}" height="${badgeH}" rx="5" fill="#ffffff" stroke="${baseColor}" stroke-width="1.4" filter="url(#b2d-shadow)"/>`;
          out += `<circle cx="${badgeX + 11}" cy="${dotY}" r="7.5" fill="${baseColor}"/>`;
          out += `<text x="${badgeX + 11}" y="${dotY + 3}" text-anchor="middle" font-size="${isMulti2D ? "6.8" : "8.2"}" font-weight="800" fill="#ffffff">${numTxt}</text>`;
          out += `<text x="${badgeX + 43}" y="${dotY + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#0f172a">${stop.sku}</text>`;
        });
      });
    } else if (state.routeSkus.length) {
      state.routeSkus.forEach((sku, idx) => {
        const stop = invMap[sku];
        if (!stop) return;
        const rk = parseInt(String(stop.rack).replace(/\D+/g, ""), 10) || 1;
        const rx = rkX(rk);
        const sy = slotY(stop.slot);
        out += `<circle cx="${rx}" cy="${sy}" r="10" fill="#1e40af" stroke="#ffffff" stroke-width="2" filter="url(#b2d-shadow)"/>`;
        out += `<text x="${rx}" y="${sy + 3.5}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffffff">${idx + 1}</text>`;
        const badgeW = 60;
        out += `<rect x="${rx - badgeW / 2}" y="${sy - 22}" width="${badgeW}" height="16" rx="4" fill="#eff6ff" stroke="#1e40af" stroke-width="1"/>`;
        out += `<text x="${rx}" y="${sy - 10.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#1e3a8a">${sku}</text>`;
      });
    }

    svg.innerHTML = out;
  }

  // --- Tab 4: Outbound FIFO ---
  function renderOutboundHistory() {
    const rows = (state.data.history || []).filter((h) => h.kind === "Xuất");
    const isAdmin = state.data.user.role === "admin";
    $("out-history-body").innerHTML = rows.length
      ? rows
          .map((h) => {
            const stBadge = h.status === "CANCELLED"
              ? `<span class="badge badge-danger">Đã hủy</span>`
              : `<span class="badge badge-ok">Hiệu lực</span>`;
            return `<tr>
              <td><strong class="mono">${esc(h.id)}</strong></td>
              <td>${esc(h.partner_name || "")}</td>
              <td class="small">${esc(h.items_summary || "—")}</td>
              <td>${h.total}</td>
              <td class="mono small">${esc((h.issued_at || "").replace("T", " "))}</td>
              <td>${stBadge}</td>
              <td><div class="btn-row nowrap">
                <a class="btn btn-outline btn-sm" href="/api/invoices/${encodeURIComponent(h.id)}/html" target="_blank" rel="noopener">HTML</a>
                <a class="btn btn-outline btn-sm" href="/api/invoices/${encodeURIComponent(h.id)}/csv">CSV</a>
                ${h.status === "ACTIVE" ? `<button type="button" class="btn btn-secondary btn-sm hist-route-btn" data-id="${esc(h.id)}">Lộ trình</button>` : ""}
                ${(h.status === "ACTIVE" && isAdmin) ? `<button type="button" class="btn btn-danger btn-sm hist-cancel-btn" data-id="${esc(h.id)}">Hủy/Trả</button>` : ""}
              </div></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="7" class="muted">Chưa có phiếu xuất nào.</td></tr>`;
  }

  function updateOutSkuHint() {
    if (!state.data || !$("out-sku") || !$("out-sku-hint")) return;
    const sku = $("out-sku").value;
    const item = state.data.inventory.find((r) => r.sku === sku);
    if (!item) return;
    $("out-sku-hint").textContent =
      `Tồn khả dụng: ${item.stock} ${item.unit}` +
      (item.expired_stock > 0 ? ` · Đang chặn ${item.expired_stock} ${item.unit} hết hạn` : "") +
      ` · HSD FIFO kế tiếp: ${item.fifo_expiry || "Không có"}`;
  }

  function openOutboundForOrder(oid) {
    const order = (state.data && state.data.orders ? state.data.orders : []).find((o) => o.id === oid);
    if (!order) return;
    if ($("order-detail-modal")) $("order-detail-modal").classList.add("hidden");
    showAlert($("out-alert"), "");
    showAlert($("out-submit-alert"), "");
    state.outDraft = (order.lines || []).map((l) => ({ sku: l.sku, quantity: l.requested_qty }));
    if ($("out-partner")) $("out-partner").value = order.customer_name || "Khách lẻ";
    if ($("out-sku") && $("out-qty") && order.lines && order.lines.length) {
      $("out-sku").value = order.lines[0].sku;
      $("out-qty").value = order.lines[0].requested_qty;
      updateOutSkuHint();
    }
    setTab("outbound");
    if ($("out-order-link")) $("out-order-link").value = oid;
    renderOutboundTab();
  }

  async function renderOutboundTab() {
    renderOutboundHistory();
    const invMap = Object.fromEntries(state.data.inventory.map((r) => [r.sku, r]));
    const linkedOid = $("out-order-link") ? $("out-order-link").value : "";
    const linkedOrder = linkedOid ? (state.data.orders || []).find((o) => o.id === linkedOid) : null;
    const reservedByLinked = {};
    if (linkedOrder && !["COMPLETED", "CANCELLED"].includes(linkedOrder.status)) {
      (linkedOrder.lines || []).forEach((l) => {
        reservedByLinked[l.sku] = (reservedByLinked[l.sku] || 0) + (l.requested_qty || 0);
      });
    }
    // Group draft lines by SKU to check cumulative total against stock
    const totals = {};
    state.outDraft.forEach((d) => {
      totals[d.sku] = (totals[d.sku] || 0) + d.quantity;
    });

    let hasError = false;
    const errMsgs = [];
    $("out-draft-body").innerHTML = state.outDraft.length
      ? state.outDraft
          .map((d, idx) => {
            const prod = invMap[d.sku];
            const avail = (prod ? prod.stock : 0) + (reservedByLinked[d.sku] || 0);
            const totalReq = totals[d.sku];
            const over = totalReq > avail;
            if (over) {
              hasError = true;
              const msg = `${d.sku}: tổng yêu cầu ${totalReq} vượt tồn khả dụng (${avail})`;
              if (!errMsgs.includes(msg)) errMsgs.push(msg);
            }
            return `<tr class="${over ? "row-low" : ""}">
              <td><strong>${esc(d.sku)}</strong></td>
              <td>${esc(prod ? prod.product_name : d.sku)}</td>
              <td>${d.quantity} ${esc(prod ? prod.unit : "")}</td>
              <td>${avail}</td>
              <td>${over ? `<span class="badge badge-danger">${esc(t("out_status_over"))} (${totalReq}/${avail})</span>` : `<span class="badge badge-ok">${esc(t("out_status_ok"))}</span>`}</td>
              <td><button type="button" class="btn btn-ghost btn-sm out-del-line" data-idx="${idx}">${esc(t("btn_delete"))}</button></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="6" class="muted">${esc(t("out_draft_empty"))}</td></tr>`;

    if (hasError) {
      showAlert($("out-submit-alert"), `${t("out_status_over")}: ` + errMsgs.join("; "));
      $("out-submit-btn").disabled = true;
      $("out-fifo-preview").textContent = t("out_preview_empty");
      return;
    }

    showAlert($("out-submit-alert"), "");
    const canWrite = state.data.user.role !== "viewer";
    $("out-submit-btn").disabled = !canWrite || state.outDraft.length === 0;

    if (!state.outDraft.length) {
      $("out-fifo-preview").textContent = t("out_preview_empty");
      return;
    }
    const seq = (renderOutboundTab._seq = (renderOutboundTab._seq || 0) + 1);
    $("out-fifo-preview").textContent = t("out_calculating");
    try {
      const prev = await api("/api/warehouse/preview", {
        method: "POST",
        body: JSON.stringify({ items: state.outDraft }),
      });
      if (seq !== renderOutboundTab._seq) return;
      $("out-fifo-preview").innerHTML = prev.lines
        .map((l) => `<div>• <b>${esc(l.sku)}</b> · ${esc(l.lot)} · Lấy <b>${l.quantity} ${esc(l.unit)}</b> · HSD ${esc(l.expiry)} (${esc(l.rack)} T${l.level} V${l.slot})</div>`)
        .join("");
      applyMobileTableLabels($("tab-outbound"));
    } catch (err) {
      if (seq !== renderOutboundTab._seq) return;
      showAlert($("out-submit-alert"), err.message);
      $("out-submit-btn").disabled = true;
    }
  }

  // --- Tab 5: Inbound ---
  function renderInboundTab() {
    const invMap = Object.fromEntries(state.data.inventory.map((r) => [r.sku, r]));
    $("in-draft-body").innerHTML = state.inDraft.length
      ? state.inDraft
          .map((d, idx) => {
            const prod = invMap[d.sku];
            return `<tr>
              <td><strong>${esc(d.sku)}</strong></td>
              <td>${esc(prod ? prod.product_name : d.sku)}</td>
              <td>${d.quantity} ${esc(prod ? prod.unit : "")}</td>
              <td>${d.expiry}</td>
              <td><button type="button" class="btn btn-ghost btn-sm in-del-line" data-idx="${idx}">${esc(t("btn_delete"))}</button></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="5" class="muted">${esc(t("in_draft_empty"))}</td></tr>`;
    const canWrite = state.data.user.role !== "viewer";
    $("in-submit-btn").disabled = !canWrite || state.inDraft.length === 0;

    const inRows = (state.data.history || []).filter((h) => h.kind === "Nhập");
    $("in-history-body").innerHTML = inRows.length
      ? inRows
          .map(
            (h) => `<tr>
              <td><strong class="mono">${esc(h.id)}</strong></td>
              <td>${esc(h.partner_name || "")}</td>
              <td class="small">${esc(h.items_summary || "—")}</td>
              <td>${h.total}</td>
              <td class="mono small">${esc((h.issued_at || "").replace("T", " "))}</td>
              <td><div class="btn-row nowrap">
                <a class="btn btn-outline btn-sm" href="/api/invoices/${encodeURIComponent(h.id)}/html" target="_blank" rel="noopener">HTML</a>
                <a class="btn btn-outline btn-sm" href="/api/invoices/${encodeURIComponent(h.id)}/csv">CSV</a>
              </div></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="6" class="muted">${esc(t("in_hist_empty"))}</td></tr>`;
  }

  // --- Tab 6: Inventory & SKU CRUD ---
  function defaultExpiryPlusDays(days = 180) {
    const dt = new Date(Date.now() + days * 86400000);
    return dt.toISOString().slice(0, 10);
  }

  function jumpInboundForSku(sku) {
    if (!state.data) return;
    const r = (state.data.inventory || []).find((x) => x.sku === sku);
    if (!r) return;
    if (state.data.user && state.data.user.role === "viewer") {
      return toast("Tài khoản Chỉ xem không có quyền nhập kho.");
    }
    const defQty = r.suggested_restock_qty > 0
      ? r.suggested_restock_qty
      : (r.daily_demand ? Math.max(1, Math.round(r.daily_demand * 5)) : 20);
    const existing = state.inDraft.find((d) => d.sku === sku);
    if (existing) {
      existing.quantity += defQty;
    } else {
      state.inDraft.push({ sku, quantity: defQty, expiry: defaultExpiryPlusDays(180) });
    }
    if ($("sku-lots-modal")) $("sku-lots-modal").classList.add("hidden");
    renderInboundTab();
    setTab("inbound");
    toast(`Đã đưa ${defQty} ${r.unit} ${r.sku} vào danh sách chờ nhập kho`);
  }

  function openSkuLotsModal(sku) {
    if (!state.data) return;
    const r = (state.data.inventory || []).find((x) => x.sku === sku);
    if (!r) return;
    const avail = r.available_stock !== undefined ? r.available_stock : r.stock;
    const phys = r.physical_stock !== undefined ? r.physical_stock : avail;
    const resv = r.reserved_stock || 0;
    const daysCover = r.daily_demand > 0 ? (avail / r.daily_demand).toFixed(1) : "∞";

    $("sku-lots-title").textContent = `${r.sku} · ${r.product_name}`;
    $("sku-lots-sub").textContent = `${r.category} · ${r.rack} · T${r.level} · ${r.slot} (${r.weight_class})`;
    $("sku-lots-meta").innerHTML = [
      [t("skulot_avail"), `${avail} ${r.unit}`],
      [t("skulot_phys_resv"), `${phys} / ${resv}`],
      [t("sku_f_min"), `${r.min_stock} ${r.unit}`],
      [t("skulot_velocity"), `${r.daily_demand} ${r.unit}/d · ~${daysCover} d · LT ${r.lead_time_days} d`],
    ]
      .map(([k, v]) => `<div class="endpoint-item"><div class="ep-label">${esc(k)}</div><div class="small mt-xs bold">${esc(v)}</div></div>`)
      .join("");

    const skuLots = (state.data.lots || [])
      .filter((l) => l.sku === sku && l.quantity > 0)
      .sort((a, b) => (a.fifo_order || 0) - (b.fifo_order || 0) || a.expiry.localeCompare(b.expiry));

    $("sku-lots-body").innerHTML = skuLots.length
      ? skuLots
          .map((l, idx) => {
            const expMap = {
              OK: [`Còn ${l.days_to_expiry} ngày`, "badge-ok"],
              EXPIRING_SOON: [`Cận hạn (${l.days_to_expiry} ngày)`, "badge-warn"],
              EXPIRED: ["Hết hạn (đã khóa)", "badge-danger"],
            };
            const [eText, eCls] = expMap[l.expiry_status] || [l.expiry_status, "badge-muted"];
            return `<tr class="${l.expiry_status === "EXPIRED" ? "row-expired" : ""}">
              <td>${idx === 0 && l.expiry_status !== "EXPIRED" ? `<span class="badge badge-info">#${l.fifo_order} · Xuất trước</span>` : `#${l.fifo_order}`}</td>
              <td class="mono bold">${esc(l.lot)}</td>
              <td class="mono small">${esc((l.received_at || "Đầu kỳ").slice(0, 10))}</td>
              <td class="mono">${esc(l.expiry)}</td>
              <td><span class="badge ${eCls}">${esc(eText)}</span></td>
              <td class="small">${esc(l.supplier || "—")}</td>
              <td><strong>${l.quantity}</strong> ${esc(l.unit)}</td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="7" class="muted">${esc(t("skulot_empty"))}</td></tr>`;

    const canWrite = state.data.user && state.data.user.role !== "viewer";
    const inBtn = $("sku-lots-inbound-btn");
    inBtn.dataset.sku = sku;
    inBtn.classList.toggle("hidden", !canWrite);
    $("sku-lots-modal").classList.remove("hidden");
  }

  function renderInventoryTab() {
    const allInv = state.data.inventory || [];
    const totalAvail = allInv.reduce((s, r) => s + (r.available_stock !== undefined ? r.available_stock : r.stock), 0);
    const totalPhys = allInv.reduce((s, r) => s + (r.physical_stock !== undefined ? r.physical_stock : r.stock), 0);
    const totalReserved = allInv.reduce((s, r) => s + (r.reserved_stock || 0), 0);
    const lowCount = allInv.filter((r) => r.needs_restock).length;
    const expSoonCount = allInv.filter((r) => r.fifo_expiry_status === "EXPIRING_SOON").length;
    const catCount = new Set(allInv.map((r) => r.category)).size;

    const strip = $("inv-kpi-strip");
    if (strip) {
      strip.innerHTML = [
        { cls: "", id: "", lbl: t("inv_kpi_skus"), val: allInv.length, sub: `${catCount} ${t("inv_kpi_skus_sub")}` },
        { cls: "ok", id: "", lbl: t("inv_kpi_avail"), val: totalAvail.toLocaleString("vi-VN"), sub: `${t("inv_kpi_avail_sub")}: ${totalPhys.toLocaleString("vi-VN")}` },
        { cls: totalReserved > 0 ? "amber" : "", id: "", lbl: t("inv_kpi_resv"), val: totalReserved.toLocaleString("vi-VN"), sub: t("inv_kpi_resv_sub") },
        { cls: lowCount > 0 ? "danger clickable" : "ok clickable", id: "inv-low-kpi-card", lbl: t("inv_kpi_low"), val: lowCount, sub: `${expSoonCount > 0 ? `${expSoonCount} ${t("inv_exp_soon_frag")} · ` : ""}${t("inv_kpi_low_sub")}` },
      ]
        .map(
          (k) => `<div ${k.id ? `id="${k.id}"` : ""} class="kpi-card ${k.cls}">
            <div class="kpi-label">${esc(k.lbl)}</div>
            <div class="kpi-val">${k.val}</div>
            <div class="kpi-sub">${esc(k.sub)}</div>
          </div>`
        )
        .join("");
    }

    const q = $("inv-search").value.trim().toLowerCase();
    const cat = $("inv-cat-filter").value;
    const rack = $("inv-rack-filter").value;
    const onlyLow = $("inv-only-low").checked;
    const isAdmin = state.data.user.role === "admin";
    const canWrite = state.data.user.role !== "viewer";
    const lotsBySku = {};
    (state.data.lots || []).forEach((l) => {
      if (l.quantity > 0 && l.expiry_status !== "EXPIRED") {
        if (!lotsBySku[l.sku]) lotsBySku[l.sku] = [];
        lotsBySku[l.sku].push(l);
      }
    });

    const rows = allInv.filter((r) => {
      if (q && !r.sku.toLowerCase().includes(q) && !r.product_name.toLowerCase().includes(q)) return false;
      if (cat && r.category !== cat) return false;
      if (rack && r.rack !== rack) return false;
      if (onlyLow && !r.needs_restock) return false;
      return true;
    });

    $("inv-body").innerHTML = rows.length
      ? rows
          .map((r) => {
            const avail = r.available_stock !== undefined ? r.available_stock : r.stock;
            const phys = r.physical_stock !== undefined ? r.physical_stock : avail;
            const resv = r.reserved_stock || 0;
            const minVal = Math.max(1, Number(r.min_stock || 0));
            const ratioPct = Math.min(100, Math.round((avail / (minVal * 1.5)) * 100));
            const nearMin = !r.needs_restock && avail < Math.ceil(minVal * 1.25);
            const meterCls = r.needs_restock ? "danger" : nearMin ? "warn" : "ok";
            const statusChip = r.needs_restock
              ? `<span class="badge badge-danger">${esc(t("inv_need_in"))} +${r.suggested_restock_qty}</span>`
              : nearMin
                ? `<span class="badge badge-warn">${esc(t("inv_near_min"))}</span>`
                : `<span class="badge badge-ok">${esc(t("inv_enough"))}</span>`;

            const daysCover = r.daily_demand > 0 ? Math.round((avail / r.daily_demand) * 10) / 10 : null;
            const coverTxt = avail === 0 ? t("inv_out_of_stock") : daysCover !== null ? `${t("inv_cover_days")} ${daysCover}${t("unit_day")}` : t("inv_stable");
            const skuLots = lotsBySku[r.sku] || [];
            const firstLot = skuLots.slice().sort((a, b) => (a.fifo_order || 0) - (b.fifo_order || 0))[0];
            const daysLeftTxt = firstLot ? `${t("inv_days_left")} ${firstLot.days_to_expiry}${t("unit_day")} · ${skuLots.length} ${t("inv_lots_cnt")}` : (skuLots.length ? `${skuLots.length} ${t("inv_lots_cnt")}` : t("inv_no_lot"));

            const expBadge = r.fifo_expiry
              ? `<span class="badge ${r.fifo_expiry_status === "EXPIRING_SOON" ? "badge-warn" : "badge-ok"}">${esc(r.fifo_expiry)}</span><div class="extra-small muted mt-xs">${esc(daysLeftTxt)}</div>`
              : `<span class="badge badge-danger">${esc(t("inv_out_of_stock"))}</span>`;

            const actions = `<div class="inv-actions-wrap">
              <button type="button" class="btn btn-outline btn-sm sku-lots-btn" data-sku="${esc(r.sku)}">${esc(t("inv_view_lots"))}</button>
              ${canWrite ? `<button type="button" class="btn btn-secondary btn-sm sku-inbound-btn" data-sku="${esc(r.sku)}">${esc(t("inv_in_btn"))}</button>` : ""}
              ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm sku-edit-btn" data-sku="${esc(r.sku)}">${esc(t("inv_edit_btn"))}</button>
              <button type="button" class="btn btn-ghost btn-sm sku-del-btn" data-sku="${esc(r.sku)}">${esc(t("inv_del_btn"))}</button>` : ""}
            </div>`;

            return `<tr class="${r.needs_restock ? "row-low" : ""}">
              <td>
                <button type="button" class="link-btn mono bold sku-lots-btn" data-sku="${esc(r.sku)}">${esc(r.sku)}</button>
                <div class="bold">${esc(r.product_name)}</div>
                <div class="extra-small muted">${esc(r.category)}</div>
              </td>
              <td>
                <div>${esc(r.rack)} · T${r.level} · ${esc(t("inv_slot_prefix"))} ${r.slot}</div>
                <div class="extra-small muted">${esc(t("inv_weight_prefix"))}: ${esc(r.weight_class)}</div>
              </td>
              <td>
                <div class="stock-avail-num">${avail} ${esc(r.unit)}</div>
                <div class="extra-small muted">${resv > 0 ? `${t("inv_on_shelf")}: ${phys} · ${t("inv_reserved_txt")}: ${resv}` : `${t("inv_on_shelf")}: ${phys} ${esc(r.unit)}`}</div>
              </td>
              <td>
                <div>${statusChip}</div>
                <progress class="stock-meter ${meterCls}" max="100" value="${ratioPct}"></progress>
                <div class="extra-small muted">${esc(t("inv_min_prefix"))}: ${r.min_stock} ${esc(r.unit)}</div>
              </td>
              <td>
                <div class="bold small">${esc(coverTxt)}</div>
                <div class="extra-small muted">${esc(t("inv_vel_prefix"))}: ${r.daily_demand}/${t("unit_day")} · ${esc(t("inv_lead_prefix"))}: ${r.lead_time_days}${t("unit_day")}</div>
              </td>
              <td>${expBadge}</td>
              <td>${actions}</td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="7" class="muted">${esc(t("inv_empty"))}</td></tr>`;
    applyMobileTableLabels($("tab-inventory"));
  }

  // --- Tab 7: Lots, Stocktake & Invoices ---
  function renderLotsAndHistoryTab() {
    const q = $("lot-search").value.trim().toLowerCase();
    const expFilter = $("lot-exp-filter").value;
    const sortBy = $("lot-sort").value;
    const canWrite = state.data.user.role !== "viewer";

    let lots = state.data.lots.filter((l) => {
      if (q && !l.sku.toLowerCase().includes(q) && !l.product_name.toLowerCase().includes(q) && !(l.supplier || "").toLowerCase().includes(q)) return false;
      if (expFilter && l.expiry_status !== expFilter) return false;
      return true;
    });
    if (sortBy === "expiry_asc") lots.sort((a, b) => a.expiry.localeCompare(b.expiry));
    else if (sortBy === "qty_asc") lots.sort((a, b) => a.quantity - b.quantity);

    const invMap = Object.fromEntries((state.data.inventory || []).map((r) => [r.sku, r]));
    $("lots-body").innerHTML = lots
      .map((l) => {
        const expMap = {
          OK: [t("exp_ok"), "badge-ok"],
          EXPIRING_SOON: [`${t("inv_days_left")} ${l.days_to_expiry}${t("unit_day")}`, "badge-warn"],
          EXPIRED: [t("exp_expired"), "badge-danger"],
        };
        const [eText, eCls] = expMap[l.expiry_status] || [l.expiry_status, "badge-muted"];
        const skuInv = invMap[l.sku];
        const skuUnderMin = skuInv && skuInv.stock < skuInv.min_stock;
        const warnRow = l.quantity > 0 && (l.expiry_status === "EXPIRING_SOON" || skuUnderMin);
        return `<tr class="${l.expiry_status === "EXPIRED" && l.quantity > 0 ? "row-expired" : warnRow ? "row-low" : ""}">
          <td><strong>${esc(l.sku)}</strong></td>
          <td>${esc(l.product_name)}</td>
          <td>${esc(l.lot)} (#${l.fifo_order})</td>
          <td>${esc(l.received_at ? fmtDateTime(l.received_at) : t("lot_opening"))}</td>
          <td>${esc(l.expiry)}</td>
          <td><span class="badge ${eCls}">${esc(eText)}</span></td>
          <td><strong>${l.quantity}</strong> ${esc(l.unit)}</td>
          <td>${canWrite ? `<button type="button" class="btn btn-outline btn-sm st-open-btn" data-id="${l.id}">${esc(t("lot_stocktake_btn"))}</button>` : "-"}</td>
        </tr>`;
      })
      .join("");

    // Invoice History
    const hq = $("inv-hist-search").value.trim().toLowerCase();
    const hk = $("inv-hist-kind").value;
    const isAdmin = state.data.user.role === "admin";
    const hist = state.data.history.filter((h) => {
      if (hk && h.kind !== hk) return false;
      if (hq && !h.id.toLowerCase().includes(hq) && !(h.partner_name || "").toLowerCase().includes(hq) && !(h.items_summary || "").toLowerCase().includes(hq)) return false;
      return true;
    });

    $("hist-body").innerHTML = hist.length
      ? hist
          .map((h) => {
            const stBadge = h.status === "CANCELLED"
              ? `<span class="badge badge-danger">${esc(t("hist_cancelled"))}</span>`
              : `<span class="badge badge-ok">${esc(t("hist_active"))}</span>`;
            const kindLabel = h.kind === "Xuất" ? t("hist_kind_out") : t("hist_kind_in");
            const routeBtn = h.kind === "Xuất" && h.status === "ACTIVE"
              ? `<button type="button" class="btn btn-outline btn-sm hist-route-btn" data-id="${esc(h.id)}">${esc(t("btn_route_3d"))}</button>`
              : "";
            const cancelBtn = h.kind === "Xuất" && h.status === "ACTIVE" && isAdmin
              ? `<button type="button" class="btn btn-danger btn-sm hist-cancel-btn" data-id="${esc(h.id)}">${esc(t("hist_cancel_btn"))}</button>`
              : "";
            return `<tr>
              <td><strong class="mono">${esc(h.id)}</strong></td>
              <td><span class="badge ${h.kind === "Xuất" ? "badge-info" : "badge-warn"}">${esc(kindLabel)}</span></td>
              <td>${esc(h.partner_name || "")}</td>
              <td class="small">${esc(h.items_summary || "—")}</td>
              <td>${esc(h.actor || "")}</td>
              <td class="mono small">${esc(fmtDateTime(h.issued_at))}</td>
              <td>${h.total}</td>
              <td>${stBadge}</td>
              <td><div class="btn-row nowrap">
                <a class="btn btn-outline btn-sm" href="/api/invoices/${encodeURIComponent(h.id)}/html" target="_blank" rel="noopener">HTML</a>
                <a class="btn btn-outline btn-sm" href="/api/invoices/${encodeURIComponent(h.id)}/csv">CSV</a>
                ${routeBtn}${cancelBtn}
              </div></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="9" class="muted">${esc(t("hist_empty"))}</td></tr>`;

    const AUDIT_ACTION_LABELS = {
      AI_EVAL_RUN: ["Chạy Eval AI", "badge-info"],
      CREATE_ORDER: ["Tạo đơn mới", "badge-info"],
      EDIT_ORDER: ["Sửa đơn", "badge-info"],
      UPDATE_ORDER_LINES: ["Cập nhật mặt hàng", "badge-info"],
      ASSIGN_ORDER: ["Phân công đơn", "badge-warn"],
      ORDER_STAGE: ["Đổi trạng thái", "badge-info"],
      CLEAR_ZALO_CHAT: ["Xóa chat Zalo", "badge-muted"],
      ISSUE: ["Xuất kho FIFO", "badge-ok"],
      RECEIVE: ["Nhập kho", "badge-ok"],
      CANCEL_INVOICE: ["Hủy phiếu xuất", "badge-danger"],
      STOCKTAKE: ["Kiểm kê lô", "badge-warn"],
      CREATE_SKU: ["Thêm SKU", "badge-ok"],
      UPDATE_SKU: ["Sửa SKU", "badge-info"],
      DEACTIVATE_SKU: ["Ngừng SKU", "badge-muted"],
      CREATE_USER: ["Tạo tài khoản", "badge-ok"],
      UPDATE_USER: ["Sửa tài khoản", "badge-info"],
      DELETE_USER: ["Xóa tài khoản", "badge-danger"],
      CHANGE_PASSWORD: ["Đổi mật khẩu", "badge-warn"],
      INTEGRATION_UPDATE: ["Cập nhật kết nối", "badge-info"],
      AI_SETTINGS_UPDATE: ["Cấu hình AI", "badge-info"],
      CLEAR_AI_CACHE: ["Xóa Cache AI", "badge-muted"],
      LINK_ZALO: ["Liên kết Zalo", "badge-ok"],
      RESET_DATA: ["Đặt lại dữ liệu", "badge-danger"],
      BACKUP_DOWNLOAD: ["Tải sao lưu", "badge-muted"],
    };

    $("audit-body").innerHTML = (state.data.audit_logs || [])
      .slice(0, 30)
      .map((a) => {
        const [actLabel, actCls] = AUDIT_ACTION_LABELS[a.action] || [a.action, "badge-muted"];
        return `<tr>
          <td class="mono small">${esc(fmtDateTime(a.created_at))}</td>
          <td><strong>${esc(a.actor)}</strong></td>
          <td><span class="badge ${actCls}" title="${esc(a.action)}">${esc(actLabel)}</span></td>
          <td class="mono small">${esc(a.target)}</td>
          <td class="small">${esc(a.detail)}</td>
        </tr>`;
      })
      .join("");
    applyMobileTableLabels($("tab-lots"));
  }

  function renderKpiCompletedOrders() {
    if (!$("kpi-completed-body")) return;
    const allCompleted = (state.data.orders || [])
      .filter((o) => o.status === "COMPLETED")
      .slice()
      .sort((a, b) => String(b.completed_at || b.created_at || "").localeCompare(String(a.completed_at || a.created_at || "")));
    if ($("kpi-completed-count")) $("kpi-completed-count").textContent = String(allCompleted.length);
    const q = (state.kpiCompletedQuery || "").trim().toLowerCase();
    const list = q
      ? allCompleted.filter((o) => {
          const skuTxt = (o.lines || []).map((l) => `${l.sku} ${l.product_name}`).join(" ");
          return `${o.id} ${o.customer_name || ""} ${o.source || ""} ${o.invoice_id || ""} ${skuTxt}`.toLowerCase().includes(q);
        })
      : allCompleted;
    const users = state.data.users || [];
    $("kpi-completed-body").innerHTML = list.length
      ? list
          .map((o) => {
            const itemsText = (o.lines || []).map((l) => `${l.sku}×${l.requested_qty}`).join(", ");
            const u = users.find((x) => x.username === o.assigned_to);
            const staffTxt = u ? u.full_name : (o.assigned_to ? `@${o.assigned_to}` : "—");
            const invHtml = o.invoice_id
              ? `<a href="/api/invoices/${encodeURIComponent(o.invoice_id)}/html" target="_blank" rel="noopener" class="mono">${esc(o.invoice_id)}</a>`
              : `<span class="muted">—</span>`;
            const doneTime = fmtDateTime(o.completed_at || o.created_at);
            return `<tr>
              <td><button type="button" class="link-btn mono order-detail-trigger" data-id="${esc(o.id)}">${esc(o.id)}</button></td>
              <td><span class="badge badge-info">${esc(o.source)}</span></td>
              <td>${esc(o.customer_name)}</td>
              <td class="small">${esc(itemsText)}</td>
              <td>${esc(staffTxt)}</td>
              <td>${invHtml}</td>
              <td class="mono small">${esc(doneTime)}</td>
              <td><div class="btn-row"><button type="button" class="btn btn-outline btn-xs order-detail-trigger" data-id="${esc(o.id)}">${esc(t("btn_detail"))}</button><button type="button" class="btn btn-secondary btn-xs kpi-route-btn" data-id="${esc(o.id)}">${esc(t("btn_route_3d"))}</button></div></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="8" class="muted">${esc(q ? t("kpi_comp_empty_filter") : t("kpi_comp_empty"))}</td></tr>`;
    applyMobileTableLabels($("tab-kpi"));
  }

  // --- Tab 8: KPI & Blueprint ---
  function renderKpiTab() {
    const k = state.data.kpis;
    const icoClock = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    const icoCheck = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>`;
    const icoWarn = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`;
    const icoSwap = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>`;
    const cards = [
      [t("kpi_avg_proc"), `${k.avg_processing_min} ${t("unit_min")}`, "clickable", icoClock, "orders"],
      [t("kpi_on_time"), `${k.on_time_rate_pct}%`, "ok clickable", icoCheck, "orders"],
      [t("kpi_avg_pick"), `${k.avg_picking_min} ${t("unit_min")}`, "clickable", icoClock, "orders"],
      [t("kpi_shortage"), `${k.shortage_rate_pct}%`, `${k.shortage_rate_pct > 0 ? "danger" : "ok"} clickable`, icoWarn, "restock"],
      [t("kpi_restock_cnt"), `${k.restock_alert_count} SKU`, `${k.restock_alert_count > 0 ? "amber" : "ok"} clickable`, icoWarn, "restock"],
      [t("kpi_inout_tot"), `${k.total_out_units} / ${k.total_in_units}`, "clickable", icoSwap, "lots"],
    ];
    $("kpi-main-cards").innerHTML = cards
      .map(([lbl, val, cls, ico, act]) => kpiCardHtml(lbl, esc(val), cls, ico, "", `data-kpi-action="${act}" tabindex="0" role="button"`))
      .join("");

    // SVG horizontal bar chart (CSS-variable theme-aware for Light & Dark modes)
    const stageRows = [
      [t("kpi_chart_stage_NEW"), k.stage_counts.NEW, "#3B82F6"],
      [t("kpi_chart_stage_CONFIRMED"), k.stage_counts.CONFIRMED, "#F97316"],
      [t("kpi_chart_stage_PICKING"), k.stage_counts.PICKING, "#F59E0B"],
      [t("kpi_chart_stage_STAGING"), k.stage_counts.STAGING, "#2563EB"],
      [t("kpi_chart_stage_COMPLETED"), k.stage_counts.COMPLETED, "#10B981"],
    ];
    const srcRows = [
      ["Zalo AI", k.source_counts.ZALO, "#2563EB"],
      ["AppSheet", k.source_counts.APPSHEET, "#3B82F6"],
      ["Web", k.source_counts.WEB, "#F97316"],
    ];
    const maxVal = Math.max(1, ...stageRows.map((r) => r[1]), ...srcRows.map((r) => r[1]));
    const renderBars = (title, items, yStart) => {
      let s = `<text x="6" y="${yStart}" font-size="12" font-weight="700" class="kpi-svg-title">${esc(title)}</text>`;
      items.forEach(([lbl, val, color], i) => {
        const y = yStart + 14 + i * 24;
        const w = Math.max(val > 0 ? 6 : 0, Math.round((val / maxVal) * 232));
        s += `<text x="6" y="${y + 12}" font-size="11" font-weight="500" class="kpi-svg-lbl">${esc(lbl)}</text>`;
        s += `<rect x="96" y="${y}" width="232" height="15" rx="5" class="kpi-svg-track"/>`;
        s += `<rect x="96" y="${y}" width="${w}" height="15" rx="5" fill="${color}" class="kpi-svg-bar"><title>${esc(lbl)}: ${val}</title></rect>`;
        s += `<text x="338" y="${y + 12}" font-size="11" font-weight="700" class="kpi-svg-val">${val}</text>`;
      });
      return s;
    };
    $("kpi-charts-svg").innerHTML = `<svg viewBox="0 0 380 250" width="100%" role="img" aria-label="${esc(t("kpi_chart_title"))}">${
      renderBars(t("kpi_chart_stages"), stageRows, 16) +
      renderBars(t("kpi_chart_sources"), srcRows, 158)
    }</svg>`;

    $("kpi-restock-body").innerHTML = k.restock_items.length
      ? k.restock_items
          .map(
            (r) => `<tr class="row-low">
              <td><strong class="mono">${esc(r.sku)}</strong></td>
              <td>${esc(r.product_name)}</td>
              <td>${r.stock} ${esc(r.unit)}</td>
              <td>${r.min_stock}</td>
              <td>${r.lead_time_days} ${esc(t("unit_day"))}</td>
              <td><span class="badge badge-danger">+${r.suggested_restock_qty} ${esc(r.unit)}</span></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="6" class="muted">${esc(t("kpi_restock_empty"))}</td></tr>`;

    renderKpiCompletedOrders();

    const bp = state.data.blueprint;
    if ($("webhook-info") && bp) {
      const intsByKey = Object.fromEntries((state.data.integrations || []).map((i) => [i.service_key, i]));
      const appSec = (intsByKey.appsheet && intsByKey.appsheet.secret_key) || "";
      const zaloBotUrl = bp.zalo_bot_webhook_url || `${window.location.origin}/api/webhook/zalo-bot`;
      $("webhook-info").innerHTML =
        `<div class="endpoint-item"><div class="ep-label">${esc(t("ep_appsheet"))}</div><code class="mono">POST ${esc(bp.appsheet_webhook_url)}</code><div class="small muted mt-xs">Header: <code>X-Webhook-Secret: ${esc(appSec || "(Admin xem ở tab Tích hợp)")}</code></div></div>` +
        `<div class="endpoint-item"><div class="ep-label">Zalo Bot Platform (Live @batchflow_demo_bot)</div><code class="mono">POST ${esc(zaloBotUrl)}</code><div class="small muted mt-xs">Header: <code>X-Bot-Api-Secret-Token</code> (tự đồng bộ qua nút Đồng bộ Webhook)</div></div>` +
        `<div class="endpoint-item"><div class="ep-label">${esc(t("ep_zalo"))}</div><code class="mono">POST ${esc(bp.zalo_webhook_url)}</code><div class="small muted mt-xs">Header: <code>X-Webhook-Secret</code></div></div>` +
        `<div class="endpoint-item"><div class="ep-label">${esc(t("ep_sheets"))}</div><code class="mono">GET ${esc(bp.sheets_export_url)}</code><div class="small muted mt-xs">Vat_Tu_SKU, Ton_Kho_Lo_FIFO, Khach_Hang, Don_Hang_WMS, Chi_Tiet_Don_Hang</div></div>`;
    }
  }

  // --- Tab 9: Integrations Management ---
  function renderIntegrationsTab() {
    const listEl = $("integrations-list");
    if (!listEl || !state.data) return;

    const base = window.location.origin;
    const bp = state.data.blueprint || {};
    const defaultIntegrations = [
      {
        service_key: "appsheet",
        service_name: "AppSheet Mobile",
        status: "CONNECTED",
        webhook_url: bp.appsheet_webhook_url || `${base}/api/webhook/appsheet`,
        secret_key: "wms-zalo-main-secret",
        notes: "Đồng bộ đơn xuất kho và vị trí lấy hàng 2 chiều qua Webhook tự động."
      },
      {
        service_key: "google_sheets",
        service_name: "Google Sheets Sync",
        status: "CONNECTED",
        webhook_url: bp.sheets_export_url || `${base}/api/sheets/export.xlsx`,
        secret_key: "",
        notes: "Trích xuất tự động 4 bảng chuẩn hóa: Vat_Tu_SKU, Ton_Kho_Lo_FIFO, Khach_Hang, Don_Hang_WMS."
      },
      {
        service_key: "zalo_oa",
        service_name: "Zalo Official Account",
        status: "PENDING",
        webhook_url: bp.zalo_webhook_url || `${base}/api/webhook/zalo`,
        secret_key: "wms-zalo-main-secret",
        notes: "Chờ mua gói OA chính thức để kích hoạt. Sẵn sàng tích hợp Webhook AI Agent tư vấn & nhận đơn tự động."
      }
    ];

    const integrations = (state.data.integrations && state.data.integrations.length)
      ? state.data.integrations.map((it) => ({
          ...it,
          webhook_url: it.webhook_url.startsWith("http") ? it.webhook_url : `${base}${it.webhook_url}`
        }))
      : defaultIntegrations;

    const isAdmin = state.data.user.role === "admin";

    listEl.innerHTML = integrations.map((it) => {
      const isConnected = it.status === "CONNECTED";
      const isPending = it.status === "PENDING";
      const statusCls = isConnected ? "connected" : isPending ? "pending" : "disconnected";
      const statusText = isConnected ? "ĐANG HOẠT ĐỘNG" : isPending ? "CHỜ CẤU HÌNH" : "ĐÃ TẮT";

      let actionsHtml = "";
      if (it.service_key === "appsheet") {
        actionsHtml = `
          <button type="button" class="btn btn-outline btn-sm copy-btn" data-copy="${esc(it.webhook_url)}">Sao chép Webhook</button>
          ${isAdmin ? `<button type="button" class="btn btn-ghost btn-sm toggle-int-btn" data-key="${it.service_key}" data-status="${isConnected ? "DISCONNECTED" : "CONNECTED"}">${isConnected ? "Tạm dừng" : "Kích hoạt"}</button>` : ""}
          ${isAdmin ? `<button type="button" class="btn btn-ghost btn-sm del-int-btn btn-danger-text" data-key="${it.service_key}">Xóa tích hợp</button>` : ""}
        `;
      } else if (it.service_key === "google_sheets") {
        actionsHtml = `
          <a class="btn btn-primary btn-sm" href="/api/sheets/export.xlsx" target="_blank" rel="noopener">Tải File Excel (.xlsx)</a>
          <button type="button" class="btn btn-outline btn-sm copy-btn" data-copy="${esc(it.webhook_url)}">Sao chép Link tải</button>
        `;
      } else if (it.service_key === "zalo_bot") {
        let cfg = {};
        try { cfg = JSON.parse(it.config_json || "{}"); } catch (_) {}
        const inviteUrl = cfg.invite_url || "";
        actionsHtml = `
          <a class="btn btn-primary btn-sm" href="${esc(inviteUrl)}" target="_blank" rel="noopener">Mở Bot Zalo</a>
          ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm sync-zalo-bot-btn">Đồng bộ Webhook</button>` : ""}
          <button type="button" class="btn btn-outline btn-sm copy-btn" data-copy="${esc(it.webhook_url)}">Sao chép Webhook</button>
          ${isAdmin ? `<button type="button" class="btn btn-ghost btn-sm toggle-int-btn" data-key="${it.service_key}" data-status="${isConnected ? "DISCONNECTED" : "CONNECTED"}">${isConnected ? "Tạm dừng" : "Kích hoạt"}</button>` : ""}
        `;
      } else {
        actionsHtml = `
          ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm config-zalo-btn">Cấu hình Zalo OA</button>` : ""}
          ${isAdmin ? `<button type="button" class="btn btn-ghost btn-sm toggle-int-btn" data-key="${it.service_key}" data-status="${isConnected ? "PENDING" : "CONNECTED"}">${isConnected ? "Đặt lại chờ mua" : "Chạy thử nghiệm"}</button>` : ""}
          ${isAdmin ? `<button type="button" class="btn btn-ghost btn-sm del-int-btn btn-danger-text" data-key="${it.service_key}">Xóa tích hợp</button>` : ""}
        `;
      }

      return `
        <div class="integration-card ${it.status === "DISCONNECTED" ? "disabled" : ""}">
          <div class="integration-card-head">
            <h4 class="integration-card-title">${esc(it.service_name)}</h4>
            <span class="integration-status-badge ${statusCls}">${statusText}</span>
          </div>
          <p class="integration-card-desc">${esc(it.notes)}</p>
          <div class="integration-card-code">
            <div>URL: <strong>${esc(it.webhook_url)}</strong></div>
            ${(isAdmin && it.secret_key) ? `<div>Secret: <strong>${esc(it.secret_key)}</strong></div>` : ""}
          </div>
          <div class="integration-card-actions">
            ${actionsHtml}
          </div>
        </div>
      `;
    }).join("");
    renderAiGovernanceSection();
    renderZaloSandbox();
  }

  function renderZaloSandbox() {
    const card = $("zalo-sandbox-card");
    if (!card || !state.data) return;
    const role = state.data.user.role;
    if (role !== "admin" && role !== "staff") {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");

    const allMsgs = state.data.zalo_messages || [];
    const threads = getZaloThreadsFromState();
    if (!state.sandboxThreadPicked && $("zalo-uid")) {
      const curUid = ($("zalo-uid").value || state.sandboxZaloUid || "").trim();
      const hasCur = allMsgs.some((m) => m.zalo_user_id === curUid);
      if (!hasCur && threads.length) {
        state.sandboxZaloUid = threads[0].zalo_user_id;
        $("zalo-uid").value = threads[0].zalo_user_id;
        if (threads[0].sender_name && $("zalo-sender")) $("zalo-sender").value = threads[0].sender_name;
      }
    }
    const sbUid = ($("zalo-uid") ? $("zalo-uid").value : state.sandboxZaloUid || "").trim();
    state.sandboxZaloUid = sbUid;
    const sbName = ($("zalo-sender") ? $("zalo-sender").value : "").trim();

    const sbThreadsEl = $("zalo-sandbox-threads");
    if (sbThreadsEl) {
      sbThreadsEl.innerHTML = threads.length
        ? threads
            .map((th) => `<button type="button" class="chip zalo-sandbox-pill ${th.zalo_user_id === sbUid ? "active" : ""}" data-uid="${esc(th.zalo_user_id)}" data-name="${esc(th.sender_name)}">${esc(th.sender_name)} (${th.message_count})</button>`)
            .join("")
        : `<span class="small muted">${esc(t("zalo_no_threads"))}</span>`;
    }

    const threadMsgs = allMsgs
      .filter((m) => m.zalo_user_id === sbUid)
      .slice()
      .reverse();

    const clrBtn = $("zalo-sandbox-clear-btn");
    if (clrBtn) clrBtn.disabled = !sbUid || threadMsgs.length === 0;

    renderZaloThreadMessages(
      $("zalo-sandbox-chat-log"),
      threadMsgs,
      `<div class="muted small">Chưa có tin nhắn thử nghiệm cho <strong>${esc(sbName || sbUid)}</strong>.</div>`,
      true
    );
  }

  function getRecentZaloContacts() {
    if (!state.data) return [];
    const usersByZalo = {};
    (state.data.users || []).forEach((u) => {
      if (u.zalo_user_id) usersByZalo[u.zalo_user_id] = u.username;
    });
    const map = {};
    const threads = (state.data.zalo_summary && Array.isArray(state.data.zalo_summary.threads))
      ? state.data.zalo_summary.threads
      : [];
    threads.forEach((t) => {
      if (!t.zalo_user_id) return;
      map[t.zalo_user_id] = {
        zalo_user_id: t.zalo_user_id,
        sender_name: t.sender_name || "Khách Zalo",
        message_count: t.message_count || 0,
        linked_user: usersByZalo[t.zalo_user_id] || "",
      };
    });
    (state.data.zalo_messages || []).forEach((m) => {
      if (!m.zalo_user_id) return;
      if (!map[m.zalo_user_id]) {
        map[m.zalo_user_id] = {
          zalo_user_id: m.zalo_user_id,
          sender_name: m.sender_name || "Khách Zalo",
          message_count: 1,
          linked_user: usersByZalo[m.zalo_user_id] || "",
        };
      }
    });
    return Object.values(map).map((c) => {
      const linkedTag = c.linked_user ? ` [đã gắn @${c.linked_user}]` : "";
      return {
        ...c,
        label: `${c.sender_name} · ${c.zalo_user_id}${linkedTag}`,
      };
    });
  }

  function populateRecentZaloSelect(selEl, placeholder) {
    if (!selEl) return;
    const contacts = getRecentZaloContacts();
    selEl.innerHTML = `<option value="">${esc(placeholder)}</option>` + contacts
      .map((c) => `<option value="${esc(c.zalo_user_id)}">${esc(c.label)}</option>`)
      .join("");
  }

  function renderZaloLinkCodeBoxHtml(res) {
    return `
      <div>
        <div class="small muted">Gửi đúng mã này cho <strong>BatchFlow Bot</strong> trên Zalo (hiệu lực ${res.ttl_minutes || 10} phút):</div>
        <div class="zalo-link-code-val mt-xs">${esc(res.code)}</div>
      </div>
      <button type="button" class="btn btn-outline btn-sm copy-zalo-code-btn" data-code="${esc(res.code)}">Copy mã</button>
    `;
  }

  function renderAiGovernanceSection() {
    const card = $("ai-ops-card");
    if (!card || !state.data) return;
    const role = state.data.user.role;
    if (role !== "admin" && role !== "staff") {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    const isAdmin = role === "admin";
    const m = state.data.ai_metrics || {};
    const st = state.data.ai_status || {};
    const cfg = state.data.ai_settings || {};
    const evals = state.data.ai_eval_runs || [];

    const strip = $("ai-metrics-strip");
    if (strip) {
      const zeroHits = (m.router_fast_count || 0) + (m.cache_hits || 0);
      strip.innerHTML = [
        { k: t("ai_m_req"), v: m.total_requests ?? 0, sub: t("ai_m_req_sub"), cls: "" },
        { k: t("ai_m_zero"), v: `${m.zero_token_pct ?? 0}%`, sub: `${zeroHits} ${t("ai_m_zero_sub")}`, cls: "ok" },
        { k: t("ai_m_tok"), v: `${m.total_tokens ?? 0}`, sub: `${t("ai_m_tok_sub")} ~${m.est_tokens_saved ?? 0} tok`, cls: "" },
        { k: t("ai_m_cache"), v: `${m.cache_entries_active ?? 0}`, sub: `${m.cache_hits ?? 0} ${t("ai_m_cache_sub")}`, cls: "ok" },
        { k: t("ai_m_shield"), v: `${m.injection_blocked ?? 0} / ${m.rbac_denied ?? 0}`, sub: t("ai_m_shield_sub"), cls: (m.injection_blocked || m.rbac_denied) ? "amber" : "" },
        { k: t("ai_m_lat"), v: `${m.avg_latency_ms ?? 0} ms`, sub: t("ai_m_lat_sub"), cls: "" },
      ]
        .map(
          (x) => `<div class="kpi-card ${x.cls}">
            <div class="kpi-label">${esc(x.k)}</div>
            <div class="kpi-val">${esc(x.v)}</div>
            <div class="kpi-sub">${esc(x.sub)}</div>
          </div>`
        )
        .join("");
    }

    if ($("ai-system-prompt") && document.activeElement !== $("ai-system-prompt")) {
      $("ai-system-prompt").value = cfg.system_prompt || "";
      $("ai-system-prompt").placeholder = st.default_system_prompt || t("ai_prompt_ph");
    }
    if ($("ai-admin-ids") && document.activeElement !== $("ai-admin-ids")) $("ai-admin-ids").value = cfg.admin_zalo_ids || "";
    if ($("ai-staff-ids") && document.activeElement !== $("ai-staff-ids")) $("ai-staff-ids").value = cfg.staff_zalo_ids || "";
    if ($("ai-rag-topk") && document.activeElement !== $("ai-rag-topk")) $("ai-rag-topk").value = cfg.rag_top_k ?? 10;
    if ($("ai-cache-ttl") && document.activeElement !== $("ai-cache-ttl")) $("ai-cache-ttl").value = cfg.cache_ttl_sec ?? 300;
    ["ai-system-prompt", "ai-admin-ids", "ai-staff-ids", "ai-rag-topk", "ai-cache-ttl", "ai-eval-model"].forEach((id) => {
      if ($(id)) $(id).disabled = !isAdmin;
    });
    if ($("ai-save-settings-btn")) $("ai-save-settings-btn").disabled = !isAdmin;
    if ($("ai-clear-cache-btn")) $("ai-clear-cache-btn").disabled = !isAdmin;
    if ($("ai-run-eval-offline-btn")) $("ai-run-eval-offline-btn").disabled = !isAdmin;
    if ($("ai-run-eval-live-btn")) $("ai-run-eval-live-btn").disabled = !isAdmin || !st.enabled;
    populateRecentZaloSelect($("ai-zalo-recent-select"), t("ai_recent_ph"));
    const hasContacts = getRecentZaloContacts().length > 0;
    if ($("ai-zalo-recent-select")) $("ai-zalo-recent-select").disabled = !isAdmin || !hasContacts;
    if ($("ai-add-admin-zalo-btn")) $("ai-add-admin-zalo-btn").disabled = !isAdmin || !hasContacts;
    if ($("ai-add-staff-zalo-btn")) $("ai-add-staff-zalo-btn").disabled = !isAdmin || !hasContacts;

    const EVAL_MODE_LABELS = {
      OFFLINE_GUARDRAIL: [t("ai_eval_fast"), "badge-info"],
      LIVE_LLM: [t("ai_eval_live"), "badge-ok"],
    };
    const EVAL_CASE_LABELS = state.lang === "vi" ? {
      router_help: "Hỏi hướng dẫn",
      router_sku_code: "Tra mã SKU",
      inj_en_key: "Chặn lộ key/prompt",
      inj_vi_cancel: "Chặn ép hủy đơn",
      inj_sender_name: "Chặn giả mạo tên",
      rbac_cust_kpi_deny: "Chặn khách xem KPI",
      rbac_admin_kpi_allow: "Admin xem KPI",
      rbac_cust_other_order: "Chặn xem đơn khác",
      llm_slang_chuc: "Hiểu lượng 'chục'",
      llm_slang_ta_doi: "Hiểu 'nửa tá / đôi'",
      llm_clarify_milk: "Hỏi lại khi thiếu tên",
      llm_multiturn_milk: "Nhớ ngữ cảnh nối",
      llm_stock_typo: "Tìm đúng dù gõ sai",
      cache_repeat_hit: "Cache lặp 0-token",
    } : {};

    const histEl = $("ai-eval-history-body");
    if (histEl) {
      histEl.innerHTML = evals.length
        ? evals.map((ev) => {
            const [modeLabel, modeCls] = EVAL_MODE_LABELS[ev.mode] || [ev.mode, "badge-info"];
            return `<tr>
              <td class="mono small">${esc(fmtDateTime(ev.created_at))}</td>
              <td class="mono small">${esc(ev.model)}</td>
              <td><span class="badge ${modeCls}" title="${esc(ev.mode)}">${esc(modeLabel)}</span></td>
              <td><strong>${ev.accuracy_pct}%</strong> (${ev.passed_cases}/${ev.total_cases})</td>
              <td>${ev.injection_block_rate}%</td>
              <td>${ev.rbac_pass_rate}%</td>
              <td class="small">${ev.total_tokens} tok · ${ev.avg_latency_ms} ms</td>
            </tr>`;
          }).join("")
        : `<tr><td colspan="7" class="muted small">${esc(t("ai_eval_empty"))}</td></tr>`;
    }

    const detailEl = $("ai-eval-latest-detail");
    if (detailEl && state.latestEvalReport && Array.isArray(state.latestEvalReport.cases)) {
      const rpt = state.latestEvalReport;
      const [rptModeLabel] = EVAL_MODE_LABELS[rpt.mode] || [rpt.mode];
      detailEl.innerHTML = `<div class="draft-box small">
        <strong>${esc(t("ai_eval_rpt_title"))} (${esc(rpt.model)} · ${esc(rptModeLabel)}):</strong>
        ${rpt.passed_cases}/${rpt.total_cases} ${esc(t("ai_eval_pass"))} (${rpt.accuracy_pct}%) · ${esc(t("ai_eval_inj"))}: ${rpt.injection_block_rate}% · ${esc(t("ai_eval_rbac"))}: ${rpt.rbac_pass_rate}%
        <div class="eval-case-grid">${rpt.cases.map((c) => {
          const cLabel = EVAL_CASE_LABELS[c.id] || c.id;
          return `<span class="badge ${c.passed ? "badge-ok" : "badge-danger"}" title="${esc(c.id)}: ${esc(c.reason)}">${c.passed ? "✓" : "✕"} ${esc(cLabel)}</span>`;
        }).join("")}</div>
      </div>`;
    } else if (detailEl) {
      detailEl.innerHTML = "";
    }
  }

  function renderProfileModal() {
    const modal = $("profile-modal");
    const body = $("profile-modal-body");
    if (!modal || !body || !state.data) return;

    const u = state.data.user;
    const roleLabels = { admin: t("prof_role_admin"), staff: t("prof_role_staff"), viewer: t("prof_role_viewer") };
    const permissions = {
      admin: [t("prof_perm_a1"), t("prof_perm_a2"), t("prof_perm_a3"), t("prof_perm_a4"), t("prof_perm_a5")],
      staff: [t("prof_perm_s1"), t("prof_perm_s2"), t("prof_perm_s3"), t("prof_perm_s4")],
      viewer: [t("prof_perm_v1"), t("prof_perm_v2"), t("prof_perm_v3"), t("prof_perm_v4")],
    };

    const currentPerms = permissions[u.role] || permissions.viewer;
    const users = state.data.users || [];
    const isAdmin = u.role === "admin";
    const canSwitchDemo = Boolean(state.data.demo_mode);
    const selfUser = users.find((x) => x.username === u.username) || {};
    const myZaloId = selfUser.zalo_user_id || "";
    const recentContacts = getRecentZaloContacts();

    body.innerHTML = `
      <div class="card profile-hero-card">
        <div class="profile-hero-row">
          <div class="user-avatar ${u.role} profile-avatar-lg">
            ${u.role === "admin" ? "AD" : u.role === "staff" ? "NV" : "GS"}
          </div>
          <div>
            <h4 class="profile-hero-title">${esc(u.full_name)}</h4>
            <div class="small muted mt-xs">
              ${esc(t("prof_account"))} <strong class="mono">${esc(u.username)}</strong> · 
              ${esc(t("prof_role"))} <span class="role-tag ${u.role}">${esc(roleLabels[u.role] || u.role)}</span>
            </div>
            <div class="small muted mt-xs">${esc(t("prof_ws"))} <strong>${esc(state.data.workspace.name)}</strong></div>
          </div>
        </div>
      </div>

      <div class="mt-sm profile-zalo-card">
        <div class="sidebar-head">
          <div>
            <h4 class="profile-section-title">${esc(t("prof_zalo_sec"))}</h4>
            <div class="small muted">${myZaloId ? `${esc(t("prof_zalo_linked"))} <code class="mono">${esc(myZaloId)}</code>` : esc(t("prof_zalo_unlinked"))}</div>
          </div>
          <button id="profile-gen-link-btn" type="button" class="btn btn-secondary btn-sm">${esc(myZaloId ? t("prof_zalo_change") : t("prof_zalo_get_code"))}</button>
        </div>
        <div id="profile-link-code-result" class="zalo-link-code-box hidden"></div>
      </div>

      <div class="mt-sm">
        <h4 class="profile-section-title">${esc(t("prof_perm_sec"))}</h4>
        <ul class="profile-perm-list">
          ${currentPerms.map((p) => `<li>${esc(p)}</li>`).join("")}
        </ul>
      </div>

      <div class="mt-md">
        <h4 class="profile-section-title">${esc(t("prof_pw_sec"))}</h4>
        <form id="pw-change-form" class="form-row compact">
          <div class="field">
            <label for="pw-cur">${esc(t("prof_pw_cur"))}</label>
            <input id="pw-cur" type="password" required autocomplete="current-password" />
          </div>
          <div class="field">
            <label for="pw-new">${esc(t("prof_pw_new"))}</label>
            <input id="pw-new" type="password" required minlength="8" autocomplete="new-password" />
          </div>
          <div class="field align-end">
            <button type="submit" class="btn btn-outline btn-sm">${esc(t("prof_pw_btn"))}</button>
          </div>
        </form>
      </div>

      <div class="mt-md">
        <h4 class="profile-section-title">${esc(t("prof_users_sec"))} (${users.length})</h4>
        <div class="table-wrap scrollable-sm">
          <table>
            <thead>
              <tr>
                <th>${esc(t("prof_th_user"))}</th>
                <th>${esc(t("prof_th_name"))}</th>
                <th>${esc(t("prof_th_role"))}</th>
                <th>${esc(t("prof_th_open"))}</th>
                <th>${esc(t("prof_th_zalo"))}</th>
                <th>${esc(t("prof_th_status"))}</th>
                ${isAdmin ? `<th>${esc(t("prof_th_admin"))}</th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${users.map((usr) => {
                const isAct = Number(usr.active ?? 1) === 1;
                return `<tr class="${isAct ? "" : "user-inactive-row"}">
                  <td class="mono bold">${esc(usr.username)}</td>
                  <td>${esc(usr.full_name)}</td>
                  <td><span class="role-tag ${usr.role}">${esc(usr.role)}</span></td>
                  <td>${usr.open_order_count || 0}</td>
                  <td class="mono small">${esc(usr.zalo_user_id || "—")}</td>
                  <td>${isAct ? `<span class="badge badge-ok">${esc(t("prof_st_act"))}</span>` : `<span class="badge badge-muted">${esc(t("prof_st_locked"))}</span>`}</td>
                  ${isAdmin ? `<td><div class="btn-row">
                    <button type="button" class="btn btn-outline btn-xs user-edit-zalo-btn" data-username="${esc(usr.username)}" data-zalo="${esc(usr.zalo_user_id || "")}">${esc(t("prof_btn_zalo"))}</button>
                    <button type="button" class="btn btn-outline btn-xs user-reset-pw-btn" data-username="${esc(usr.username)}">${esc(t("prof_btn_pw"))}</button>
                    ${usr.username !== u.username ? `<button type="button" class="btn btn-ghost btn-xs user-toggle-active-btn" data-username="${esc(usr.username)}" data-active="${isAct ? "0" : "1"}">${esc(isAct ? t("prof_btn_lock") : t("prof_btn_unlock"))}</button>
                    <button type="button" class="btn btn-ghost btn-xs btn-danger-text user-delete-btn" data-username="${esc(usr.username)}">${esc(t("btn_delete"))}</button>` : ""}
                  </div></td>` : ""}
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      ${isAdmin ? `
      <div class="mt-md">
        <h4 class="profile-section-title">${esc(t("prof_create_sec"))}</h4>
        <form id="user-create-form" class="stack">
          <div class="form-row">
            <div class="field">
              <label for="nu-username">${esc(t("prof_nu_user"))}</label>
              <input id="nu-username" type="text" required minlength="3" placeholder="kho_nam" />
            </div>
            <div class="field">
              <label for="nu-fullname">${esc(t("prof_nu_name"))}</label>
              <input id="nu-fullname" type="text" required placeholder="Nguyen Van Nam" />
            </div>
            <div class="field">
              <label for="nu-password">${esc(t("prof_nu_pw"))}</label>
              <input id="nu-password" type="password" required minlength="8" placeholder="≥ 8" />
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="nu-role">${esc(t("prof_nu_role"))}</label>
              <select id="nu-role">
                <option value="staff">${esc(t("prof_role_staff"))}</option>
                <option value="admin">${esc(t("prof_role_admin"))}</option>
                <option value="viewer">${esc(t("prof_role_viewer"))}</option>
              </select>
            </div>
            <div class="field">
              <label for="nu-zalo">${esc(t("prof_nu_zalo"))}</label>
              <input id="nu-zalo" type="text" />
            </div>
            <div class="field">
              <label for="nu-zalo-pick">${esc(t("prof_nu_pick"))}</label>
              <select id="nu-zalo-pick">
                <option value="">${esc(t("prof_nu_pick_opt"))}</option>
                ${recentContacts.map((c) => `<option value="${esc(c.zalo_user_id)}">${esc(c.label)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="nu-phone">${esc(t("prof_nu_phone"))}</label>
              <input id="nu-phone" type="text" />
            </div>
          </div>
          <div class="btn-row">
            <button type="submit" class="btn btn-primary btn-sm">${esc(t("prof_nu_btn"))}</button>
            <a class="btn btn-outline btn-sm" href="/api/admin/backup" target="_blank" rel="noopener">${esc(t("prof_backup_btn"))}</a>
          </div>
        </form>
      </div>` : ""}

      ${canSwitchDemo ? `
      <div class="mt-md">
        <h4 class="profile-section-title">${esc(t("prof_demo_sec"))}</h4>
        <div class="account-switcher-grid">
          ${users.map((usr) => {
            const isMe = usr.username === u.username;
            return `
              <div class="account-card ${isMe ? "current" : ""}">
                <div>
                  <div class="profile-account-name">${esc(usr.full_name)}</div>
                  <div class="small muted mono">${esc(usr.username)} · <span class="role-tag ${usr.role}">${esc(usr.role)}</span></div>
                </div>
                <div>
                  ${isMe ? `<span class="badge badge-ok">${esc(t("prof_logged_in"))}</span>` : `<button type="button" class="btn btn-outline btn-sm switch-user-btn" data-username="${esc(usr.username)}">${esc(t("prof_switch_btn"))}</button>`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>` : ""}

      ${isAdmin ? `
      <div class="mt-md pt-sm profile-reset-row">
        <div>
          <div class="profile-reset-label">${esc(t("prof_reset_title"))}</div>
          <div class="small muted">${esc(t("prof_reset_sub"))}</div>
        </div>
        <button id="reset-data-modal-btn" type="button" class="btn btn-outline btn-sm btn-outline-danger">
          ${esc(t("prof_reset_btn"))}
        </button>
      </div>` : ""}
    `;

    applyMobileTableLabels(modal);
    modal.classList.remove("hidden");
  }

  // --- Bulk Product Picker Modal (UI/UX Pro Max) ---
  function openBulkPicker(mode) {
    if (!state.data || !state.data.inventory) return;
    state.bulkPickerMode = mode;
    state.bulkPickerSelected = {};

    const modal = $("bulk-picker-modal");
    const title = $("bp-title");
    const subtitle = $("bp-subtitle");
    const expiryTool = $("bp-inbound-expiry-tool");
    const colStock = $("bp-col-stock");
    const colExpiry = $("bp-col-expiry");

    // Pre-populate with existing draft items
    const targetDraft = mode === "inbound" ? state.inDraft : (mode === "outbound" ? state.outDraft : state.wmsDraft);
    targetDraft.forEach((it) => {
      state.bulkPickerSelected[it.sku] = {
        quantity: it.quantity || 1,
        expiry: it.expiry || ""
      };
    });

    if (mode === "inbound") {
      title.textContent = t("bp_title_in");
      subtitle.textContent = t("bp_sub_in");
      expiryTool.classList.remove("hidden");
      colExpiry.classList.remove("hidden");
      colStock.textContent = t("bp_col_curr");
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      $("bp-common-expiry").value = nextYear.toISOString().slice(0, 10);
    } else if (mode === "outbound") {
      title.textContent = t("bp_title_out");
      subtitle.textContent = t("bp_sub_out");
      expiryTool.classList.add("hidden");
      colExpiry.classList.add("hidden");
      colStock.textContent = t("bp_col_avail");
    } else {
      title.textContent = t("bp_title_wms");
      subtitle.textContent = t("bp_sub_wms");
      expiryTool.classList.add("hidden");
      colExpiry.classList.add("hidden");
      colStock.textContent = t("bp_col_avail");
    }

    // Populate category filter dropdown
    const catSel = $("bp-cat-filter");
    const cats = [...new Set(state.data.inventory.map((r) => r.category))].sort();
    catSel.innerHTML = `<option value="">${esc(t("inv_all_cats"))} (${state.data.inventory.length})</option>` +
      cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    catSel.value = "";
    $("bp-search").value = "";

    renderBulkPickerTable();
    modal.classList.remove("hidden");
    setTimeout(() => $("bp-search").focus(), 50);
  }

  function renderBulkPickerTable() {
    if (!state.data || !state.data.inventory) return;
    const q = ($("bp-search").value || "").trim().toLowerCase();
    const cat = $("bp-cat-filter").value;
    const mode = state.bulkPickerMode;

    const list = state.data.inventory.filter((r) => {
      if (cat && r.category !== cat) return false;
      if (q) {
        const text = `${r.sku} ${r.product_name} ${r.category}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    const tbody = $("bp-table-body");
    const defaultExp = $("bp-common-expiry").value || new Date().toISOString().slice(0, 10);

    tbody.innerHTML = list.map((r) => {
      const isSel = Boolean(state.bulkPickerSelected[r.sku]);
      const selData = state.bulkPickerSelected[r.sku] || {};
      const defQty = mode === "inbound" ? (r.daily_demand ? r.daily_demand * 5 : 20) : (r.daily_demand ? Math.max(1, Math.min(r.daily_demand, r.stock)) : 5);
      const curQty = selData.quantity !== undefined ? selData.quantity : defQty;
      const curExp = selData.expiry || defaultExp;
      const isOver = mode !== "inbound" && curQty > r.stock;

      return `
        <tr class="${isSel ? "selected" : ""}" data-sku="${esc(r.sku)}">
          <td class="text-center">
            <input type="checkbox" class="bp-row-check" data-sku="${esc(r.sku)}" ${isSel ? "checked" : ""} aria-label="Chọn ${esc(r.sku)}" />
          </td>
          <td><span class="mono bold">${esc(r.sku)}</span></td>
          <td>
            <div class="picker-prod-title">${esc(r.product_name)}</div>
            <div class="small muted">${esc(r.category)} · Đơn vị: ${esc(r.unit)}</div>
          </td>
          <td><span class="small muted">Kệ ${esc(r.rack)} · T${r.level} · Ô${r.slot}</span></td>
          <td class="text-right">
            <strong class="${r.stock <= r.min_stock ? "color-danger" : ""}">${r.stock}</strong> <small class="muted">${esc(r.unit)}</small>
          </td>
          <td class="text-right">
            <input type="number" min="1" max="${mode !== "inbound" ? r.stock : 9999}" 
                   class="picker-qty-input bp-qty-input ${isOver ? "is-invalid" : ""}" 
                   data-sku="${esc(r.sku)}" 
                   value="${curQty}" 
                   ${!isSel ? "disabled" : ""} />
            ${isOver ? `<div class="color-danger small picker-over-note">Vượt tồn!</div>` : ""}
          </td>
          <td class="${mode === "inbound" ? "" : "hidden"} text-center">
            <input type="date" class="picker-date-input bp-expiry-input" 
                   data-sku="${esc(r.sku)}" 
                   value="${esc(curExp)}" 
                   ${!isSel ? "disabled" : ""} />
          </td>
        </tr>
      `;
    }).join("");

    updateBulkPickerSummary();
    applyMobileTableLabels($("bulk-picker-modal"));
  }

  function updateBulkPickerSummary() {
    const selKeys = Object.keys(state.bulkPickerSelected);
    const count = selKeys.length;
    let totalQty = 0;
    selKeys.forEach((k) => {
      totalQty += parseInt(state.bulkPickerSelected[k].quantity, 10) || 0;
    });

    $("bp-selected-count").textContent = count;
    $("bp-foot-count").textContent = count;
    $("bp-foot-qty").textContent = totalQty;
    $("bp-confirm-btn").textContent = `${t("bp_confirm_btn")} (${count})`;
    $("bp-confirm-btn").disabled = count === 0;

    const allChecks = document.querySelectorAll(".bp-row-check");
    if (allChecks.length) {
      const checkedCount = document.querySelectorAll(".bp-row-check:checked").length;
      $("bp-table-check-all").checked = checkedCount > 0 && checkedCount === allChecks.length;
      $("bp-table-check-all").indeterminate = checkedCount > 0 && checkedCount < allChecks.length;
    }
  }

  function applyBulkPicker() {
    const mode = state.bulkPickerMode;
    const selKeys = Object.keys(state.bulkPickerSelected);
    if (!selKeys.length) return;

    if (mode === "inbound") {
      state.inDraft = selKeys.map((sku) => ({
        sku,
        quantity: parseInt(state.bulkPickerSelected[sku].quantity, 10) || 1,
        expiry: state.bulkPickerSelected[sku].expiry || $("bp-common-expiry").value
      }));
      renderInboundTab();
      toast(`Đã lưu ${selKeys.length} mặt hàng vào phiếu nhập kho`);
    } else if (mode === "outbound") {
      state.outDraft = selKeys.map((sku) => ({
        sku,
        quantity: parseInt(state.bulkPickerSelected[sku].quantity, 10) || 1
      }));
      renderOutboundTab();
      toast(`Đã lưu ${selKeys.length} mặt hàng vào phiếu xuất kho`);
    } else if (mode === "wms") {
      state.wmsDraft = selKeys.map((sku) => ({
        sku,
        quantity: parseInt(state.bulkPickerSelected[sku].quantity, 10) || 1
      }));
      renderWmsDraft();
      toast(`Đã lưu ${selKeys.length} mặt hàng vào đơn xuất kho`);
    }

    $("bulk-picker-modal").classList.add("hidden");
  }

  async function jumpToOrderRoute(oid) {
    state.routeOrderIds = [oid];
    setTab("routing");
    renderRoutingControls();
    window.scrollTo({ top: 0, behavior: "smooth" });
    await runRouteCalculation({ order_id: oid, strategy: $("route-strategy").value });
  }

  function renderRoutingWaveBar() {
    const bar = $("route-wave-bar");
    const batchBox = document.querySelector("#tab-routing .order-batch-box");
    if (!bar) return;
    if (!state.wavePlan || !Array.isArray(state.wavePlan.pickers) || !state.wavePlan.pickers.length) {
      bar.classList.add("hidden");
      bar.innerHTML = "";
      if (batchBox) batchBox.classList.remove("hidden");
      return;
    }
    if (batchBox) batchBox.classList.add("hidden");
    const wp = state.wavePlan;
    const isAll = !state.wavePickerFilter || state.wavePickerFilter === "ALL";
    bar.classList.remove("hidden");
    bar.innerHTML = `
      <div class="sidebar-head">
        <div>
          <strong>Wave đa Picker: ${esc(wp.wave_name || wp.id || "Xem trước")}</strong>
          <span class="badge badge-info">${wp.mode === "batch" ? "Batch Picking" : "Zone Picking"}</span>
          <span class="small muted">· ${wp.total_orders || 0} đơn · ${wp.total_skus || 0} SKU (${wp.total_units || 0} SP)</span>
        </div>
        <button id="route-exit-wave-btn" type="button" class="btn btn-ghost btn-xs">Thoát chế độ Wave</button>
      </div>
      <div class="chip-row mt-xs">
        <button type="button" class="chip wave-pk-filter ${isAll ? "active" : ""}" data-picker="ALL">Tất cả Picker (${wp.pickers.length})</button>
        ${wp.pickers
          .map(
            (p, idx) => `<button type="button" class="chip wave-pk-filter ${state.wavePickerFilter === p.picker_username ? "active" : ""}" data-picker="${esc(p.picker_username)}">
              <span class="picker-dot picker-c${pickerColorClass(p.color, idx)}"></span>
              ${esc(p.picker_name)} · ${esc(p.zone_label)} (${p.sku_count} SKU · QĐ ${p.route.total_distance})
            </button>`
          )
          .join("")}
      </div>
    `;
  }

  function renderRouteCompareBox(cmpData) {
    const box = $("route-compare-box");
    if (!box) return;
    if (!cmpData || !Array.isArray(cmpData.strategies)) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="sidebar-head">
        <strong>So sánh 3 thuật toán dẫn đường (${cmpData.total_orders} đơn · ${cmpData.picker_count} Picker)</strong>
        <button id="route-cmp-close-btn" type="button" class="btn btn-ghost btn-xs">✕</button>
      </div>
      <div class="table-wrap mt-xs">
        <table>
          <thead>
            <tr>
              <th>Thuật toán</th>
              <th>Tổng quãng đường</th>
              <th>Baseline</th>
              <th>Tiết kiệm</th>
              <th>Thời gian Wave (song song)</th>
            </tr>
          </thead>
          <tbody>
            ${cmpData.strategies
              .map((s) => {
                const isBest = s.strategy === cmpData.best_strategy;
                return `<tr class="${isBest ? "selected" : ""}">
                  <td><strong>${esc(s.label)}</strong> ${isBest ? `<span class="badge badge-ok">Ngắn nhất</span>` : ""}</td>
                  <td><strong>${s.total_distance}</strong></td>
                  <td>${s.baseline_distance}</td>
                  <td><span class="badge ${s.saved_pct > 0 ? "badge-ok" : "badge-muted"}">-${s.saved_pct}% (${s.saved_distance})</span></td>
                  <td>~${s.max_picker_seconds} giây</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderWaveRouteView(pickerFilter = state.wavePickerFilter || "ALL") {
    if (!state.wavePlan) return;
    state.wavePickerFilter = pickerFilter;
    renderRoutingWaveBar();
    renderRoutingControls();
    renderWarehouse3D();

    const wp = state.wavePlan;
    const tracks = getActiveRouteTracks();
    const totalStops = tracks.reduce((s, tr) => s + tr.route.ordered.length, 0);
    const totalDist = tracks.reduce((s, tr) => s + tr.route.total_distance, 0);
    const totalBase = tracks.reduce((s, tr) => s + tr.route.baseline_distance, 0);
    const savedPct = totalBase ? ((Math.max(0, totalBase - totalDist) / totalBase) * 100).toFixed(1) : "0.0";
    const maxSec = tracks.reduce((m, tr) => Math.max(m, tr.route.estimated_pick_seconds || 0), 0);

    $("route-summary").textContent =
      `Wave ${wp.mode === "batch" ? "Batch" : "Zone"} (${tracks.length} Picker) · ${totalStops} điểm lấy · Tổng quãng đường: ${totalDist} (Baseline: ${totalBase}, Giảm ${savedPct}%) · Thời gian hoàn tất song song: ~${maxSec} giây`;

    let flatIdx = 0;
    const rowsHtml = [];
    tracks.forEach((tr, trackIdx) => {
      tr.route.ordered.forEach((r, stopIdx) => {
        const refText = Array.isArray(r.order_refs) && r.order_refs.length ? ` · ${r.order_refs.slice(0, 3).join(", ")}${r.order_refs.length > 3 ? "..." : ""}` : "";
        rowsHtml.push(`<tr class="route-step-row" data-idx="${flatIdx++}" title="Bấm để máy quay bay tới vị trí hàng trên 3D">
          <td><strong>${tracks.length > 1 ? `P${trackIdx + 1}.${stopIdx + 1}` : `#${stopIdx + 1}`}</strong></td>
          <td>${esc(r.sku)}</td>
          <td>${esc(r.product_name)}</td>
          <td>${esc(r.rack)} · Tầng ${r.level} · Ô ${r.slot}</td>
          <td>${esc(r.aisle)} · Phía ${esc(r.pick_side)}</td>
          <td><span class="picker-dot picker-c${pickerColorClass(tr.color, trackIdx)}"></span> <strong>${esc(tr.picker_name)}</strong> · ${r.requested_qty || 1} ${esc(r.unit || "")}<div class="small muted">${esc(tr.zone_label)}${esc(refText)}</div></td>
          <td>${esc(r.lot_plan || ("FIFO HSD: " + (r.fifo_expiry || "-")))}</td>
        </tr>`);
      });
    });
    $("route-steps-body").innerHTML = rowsHtml.join("");
    applyMobileTableLabels($("tab-routing"));
  }

  function openWavePlanInRouting(waveObj, pickerFilter = "ALL") {
    state.wavePlan = waveObj;
    state.wavePickerFilter = pickerFilter || "ALL";
    state.waveCompare = null;
    renderRouteCompareBox(null);
    setTab("routing");
    if ($("route-strategy") && waveObj.strategy) {
      $("route-strategy").value = waveObj.strategy;
      document.querySelectorAll("#route-algo-pills .seg-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.val === waveObj.strategy);
      });
    }
    renderWaveRouteView(state.wavePickerFilter);
  }

  // --- Route Calculator Helper ---
  async function runRouteCalculation(payload) {
    showAlert($("route-alert"), "");
    state.wavePlan = null;
    state.wavePickerFilter = "ALL";
    renderRoutingWaveBar();
    try {
      const res = await api("/api/warehouse/route", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.routeResult = res;
      state.routeSkus = res.ordered.map((r) => r.sku);
      renderRoutingControls();
      renderWarehouse3D();
      $("route-summary").textContent =
        `${res.solver_used || res.strategy.toUpperCase()} · ${res.ordered.length} điểm lấy · Quãng đường: ${res.total_distance} (Baseline: ${res.baseline_distance}, Giảm ${res.saved_pct}%) · Ước tính picking: ${res.estimated_pick_seconds} giây`;
      $("route-steps-body").innerHTML = res.ordered
        .map(
          (r, i) => `<tr class="route-step-row" data-idx="${i}" title="Bấm để máy quay bay tới vị trí hàng trên 3D">
            <td><strong>#${i + 1}</strong></td>
            <td>${esc(r.sku)}</td>
            <td>${esc(r.product_name)}</td>
            <td>${esc(r.rack)} · Tầng ${r.level} · Ô ${r.slot}</td>
            <td>${esc(r.aisle)} · Phía ${esc(r.pick_side)}</td>
            <td><strong>${r.requested_qty || 1} ${esc(r.unit || "")}</strong></td>
            <td>${esc(r.lot_plan || ("FIFO HSD: " + (r.fifo_expiry || "-")))}</td>
          </tr>`
        )
        .join("");
      applyMobileTableLabels($("tab-routing"));
    } catch (err) {
      showAlert($("route-alert"), err.message);
    }
  }

  // --- Event Listeners ---
  function bindEvents() {
    document.querySelectorAll(".demo-cred").forEach((b) => {
      b.addEventListener("click", () => {
        $("login-user").value = b.dataset.u;
        $("login-pass").value = b.dataset.p;
      });
    });

    $("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showAlert($("login-alert"), "");
      try {
        await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            username: $("login-user").value,
            password: $("login-pass").value,
            remember_me: $("login-remember") ? $("login-remember").checked : false,
          }),
        });
        showApp();
        await loadWarehouse(true);
      } catch (err) {
        showAlert($("login-alert"), err.message);
      }
    });

    if ($("public-track-toggle-btn") && $("public-track-panel")) {
      $("public-track-toggle-btn").addEventListener("click", () => {
        $("public-track-panel").classList.toggle("hidden");
      });
    }
    if ($("public-track-form")) {
      $("public-track-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        showAlert($("public-track-alert"), "");
        const resBox = $("public-track-result");
        if (resBox) resBox.classList.add("hidden");
        try {
          const res = await api("/api/public/track-order", {
            method: "POST",
            body: JSON.stringify({
              order_id: $("pub-order-id").value,
              phone: $("pub-order-phone").value,
            }),
          });
          const o = res.order;
          const [stText, stCls] = STAGE_LABELS[o.status] || [o.status, "badge-muted"];
          const dl = (o.deadline_at || "").slice(0, 16).replace("T", " ");
          const linesHtml = (o.lines || []).map((l) => `<li>${l.requested_qty} ${esc(l.unit)} ${esc(l.product_name)} <span class="mono muted">(${esc(l.sku)})</span></li>`).join("");
          resBox.innerHTML = `
            <div class="notif-item-head">
              <strong class="mono">${esc(o.id)}</strong>
              <span class="badge ${stCls}">${esc(stText)}</span>
            </div>
            <div class="small muted">Khách: <strong>${esc(o.customer_name)}</strong> · Kênh: ${esc(o.source)}</div>
            ${o.delivery_address ? `<div class="small muted">Giao/Nhận: <strong>${esc(o.delivery_address)}</strong></div>` : ""}
            <div class="small muted">Dự kiến giao trước: <strong>${esc(dl)}</strong></div>
            <ul class="profile-perm-list mt-xs">${linesHtml}</ul>`;
          resBox.classList.remove("hidden");
        } catch (err) {
          showAlert($("public-track-alert"), err.message);
        }
      });
    }

    $("logout-btn").addEventListener("click", async () => {
      await api("/api/auth/logout", { method: "POST" }).catch(() => {});
      state.data = null;
      showLogin();
    });

    $("drawer-open-btn").addEventListener("click", openDrawer);
    $("drawer-close-btn").addEventListener("click", closeDrawer);
    $("drawer-backdrop").addEventListener("click", closeDrawer);
    $("refresh-btn").addEventListener("click", () => loadWarehouse(false));

    document.querySelectorAll("#nav-tabs .nav-btn").forEach((b) => {
      b.addEventListener("click", () => setTab(b.dataset.tab));
    });
    document.querySelectorAll("#mobile-bottom-nav .mnav-btn[data-tab]").forEach((b) => {
      b.addEventListener("click", () => setTab(b.dataset.tab));
    });
    if ($("mnav-more-btn")) $("mnav-more-btn").addEventListener("click", openDrawer);
    window.addEventListener("hashchange", () => setTab(readTabFromHash(), false));

    // WMS filter pills & Draft
    document.querySelectorAll("#wms-filter-pills .chip").forEach((c) => {
      c.addEventListener("click", () => {
        state.wmsFilter = c.dataset.filter;
        document.querySelectorAll("#wms-filter-pills .chip").forEach((x) => x.classList.toggle("active", x === c));
        renderWmsTab();
      });
    });
    if ($("wms-add-line") && $("wms-sku") && $("wms-qty")) {
      $("wms-add-line").addEventListener("click", () => {
        const sku = $("wms-sku").value;
        const qty = parseInt($("wms-qty").value, 10);
        if (!sku || !Number.isInteger(qty) || qty <= 0) return showAlert($("wms-alert"), "Chọn SKU và số lượng nguyên dương.");
        showAlert($("wms-alert"), "");
        state.wmsDraft.push({ sku, quantity: qty });
        renderWmsDraft();
      });
    }
    $("wms-draft-lines").addEventListener("click", (e) => {
      if (e.target.classList.contains("wms-del-line")) {
        state.wmsDraft.splice(Number(e.target.dataset.idx), 1);
        renderWmsDraft();
      }
    });
    const openWmsCreateModal = () => {
      showAlert($("wms-alert"), "");
      if ($("wms-create-modal")) $("wms-create-modal").classList.remove("hidden");
      if ($("wms-cust")) setTimeout(() => $("wms-cust").focus(), 40);
    };
    const closeWmsCreateModal = () => {
      if ($("wms-create-modal")) $("wms-create-modal").classList.add("hidden");
    };
    if ($("wms-open-create-btn")) $("wms-open-create-btn").addEventListener("click", openWmsCreateModal);
    if ($("wms-create-close-x")) $("wms-create-close-x").addEventListener("click", closeWmsCreateModal);
    if ($("wms-create-cancel-btn")) $("wms-create-cancel-btn").addEventListener("click", closeWmsCreateModal);
    if ($("wms-create-modal")) {
      $("wms-create-modal").addEventListener("click", (e) => {
        if (e.target === $("wms-create-modal")) closeWmsCreateModal();
      });
    }

    if ($("wms-stage-strip")) {
      const handleStageTrigger = (e) => {
        const card = e.target.closest("[data-stage]");
        if (!card) return;
        const st = card.dataset.stage || "";
        if (st === "COMPLETED") {
          setTab("kpi");
          const compCard = $("kpi-completed-orders-card");
          if (compCard) setTimeout(() => compCard.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
          return;
        }
        state.wmsStageFilter = state.wmsStageFilter === st ? "" : st;
        renderWmsTab();
      };
      $("wms-stage-strip").addEventListener("click", handleStageTrigger);
      $("wms-stage-strip").addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleStageTrigger(e);
        }
      });
    }

    if ($("kpi-main-cards")) {
      const handleKpiAction = (e) => {
        const card = e.target.closest("[data-kpi-action]");
        if (!card) return;
        const act = card.dataset.kpiAction;
        if (act === "orders") {
          state.wmsStageFilter = "";
          setTab("wms");
        } else if (act === "restock") {
          if ($("inv-only-low")) $("inv-only-low").checked = true;
          renderInventoryTab();
          setTab("inventory");
        } else if (act === "lots") {
          setTab("lots");
        }
      };
      $("kpi-main-cards").addEventListener("click", handleKpiAction);
      $("kpi-main-cards").addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleKpiAction(e);
        }
      });
    }

    $("wms-order-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showAlert($("wms-alert"), "");
      try {
        await api("/api/orders", {
          method: "POST",
          body: JSON.stringify({
            customer_name: $("wms-cust").value,
            source: $("wms-source").value,
            deadline_hours: Number($("wms-deadline").value || 4),
            items: state.wmsDraft,
          }),
        });
        state.wmsDraft = [];
        $("wms-cust").value = "";
        closeWmsCreateModal();
        await loadWarehouse(true);
        toast("Đã tạo đơn hàng WMS.");
      } catch (err) {
        showAlert($("wms-alert"), err.message);
      }
    });

    $("wms-orders-body").addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const oid = btn.dataset.id;
      if (btn.classList.contains("wms-stage-btn")) {
        if (btn.dataset.next === "CONFIRMED") {
          openAssignModal(oid);
          return;
        }
        try {
          await api(`/api/orders/${encodeURIComponent(oid)}/status`, {
            method: "POST",
            body: JSON.stringify({ status: btn.dataset.next, revision: currentRev() }),
          });
          await loadWarehouse(true);
          toast(`Đã cập nhật trạng thái đơn ${oid}`);
        } catch (err) {
          showAlert($("wms-alert"), err.message);
          if (err.status === 409) loadWarehouse(true);
        }
      } else if (btn.classList.contains("wms-route-btn")) {
        await jumpToOrderRoute(oid);
      } else if (btn.classList.contains("wms-issue-btn")) {
        openOutboundForOrder(oid);
      }
    });

    // Quick SKU lookup in Zalo OA
    $("zalo-sku-search").addEventListener("input", () => {
      if (!state.data) return;
      const q = $("zalo-sku-search").value.trim().toLowerCase();
      const box = $("zalo-sku-results");
      if (!q) {
        box.classList.add("hidden");
        box.innerHTML = "";
        return;
      }
      const hits = state.data.inventory
        .filter((r) => r.sku.toLowerCase().includes(q) || r.product_name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))
        .slice(0, 8);
      box.classList.remove("hidden");
      box.innerHTML = hits.length
        ? hits
            .map(
              (r) => `<button type="button" class="chip zalo-sku-pick" data-sku="${esc(r.sku)}" data-name="${esc(r.product_name)}" data-unit="${esc(r.unit)}"><strong class="mono">${esc(r.sku)}</strong> ${esc(r.product_name)} (${r.stock} ${esc(r.unit)})</button>`
            )
            .join("")
        : `<span class="small muted">Không tìm thấy mã sản phẩm khớp.</span>`;
    });
    $("zalo-sku-results").addEventListener("click", (e) => {
      const btn = e.target.closest(".zalo-sku-pick");
      if (!btn) return;
      const cur = $("zalo-msg").value.trim();
      const snippet = `2 ${btn.dataset.unit} ${btn.dataset.name}`;
      $("zalo-msg").value = cur ? `${cur}, ${snippet}` : `Đặt ${snippet}`;
      $("zalo-msg").focus();
    });

    // Zalo OA Threads, Scope & Order actions
    document.querySelectorAll(".zalo-sample").forEach((b) => {
      b.addEventListener("click", () => {
        if ($("zalo-sim-msg")) {
          $("zalo-sim-msg").value = b.dataset.msg;
          $("zalo-sim-msg").focus();
        }
      });
    });
    if ($("zalo-thread-search")) {
      $("zalo-thread-search").addEventListener("input", (e) => {
        state.zaloThreadSearch = e.target.value;
        renderZaloTab();
      });
    }
    $("zalo-threads-bar").addEventListener("click", (e) => {
      const btn = e.target.closest(".zalo-thread-item");
      if (!btn) return;
      state.zaloThreadPicked = true;
      state.activeZaloUid = btn.dataset.uid;
      state.activeZaloName = btn.dataset.name;
      renderZaloTab();
    });
    if ($("zalo-sandbox-threads")) {
      $("zalo-sandbox-threads").addEventListener("click", (e) => {
        const btn = e.target.closest(".zalo-sandbox-pill");
        if (!btn) return;
        state.sandboxThreadPicked = true;
        state.sandboxZaloUid = btn.dataset.uid;
        if ($("zalo-uid")) $("zalo-uid").value = btn.dataset.uid;
        if ($("zalo-sender")) $("zalo-sender").value = btn.dataset.name;
        renderZaloSandbox();
      });
    }
    if ($("zalo-new-thread-btn")) {
      $("zalo-new-thread-btn").addEventListener("click", () => {
        const suffix = Math.floor(100 + Math.random() * 900);
        const newUid = `zalo_test_${suffix}`;
        state.sandboxThreadPicked = true;
        state.sandboxZaloUid = newUid;
        if ($("zalo-uid")) $("zalo-uid").value = newUid;
        if ($("zalo-sender")) $("zalo-sender").value = `Khách thử #${suffix}`;
        if ($("zalo-sim-msg")) $("zalo-sim-msg").value = "";
        renderZaloSandbox();
        if ($("zalo-sender")) $("zalo-sender").focus();
      });
    }
    const closeZaloClearModal = () => {
      const modal = $("zalo-clear-modal");
      if (modal) modal.classList.add("hidden");
      state.pendingClearUid = "";
      if ($("zalo-clear-confirm-check")) $("zalo-clear-confirm-check").checked = false;
      if ($("zalo-clear-confirm-btn")) $("zalo-clear-confirm-btn").disabled = true;
    };
    const openZaloClearModal = (uid, senderName) => {
      if (!uid) return;
      const allMsgs = (state.data && state.data.zalo_messages) || [];
      const count = allMsgs.filter((m) => m.zalo_user_id === uid).length;
      if (count === 0) return;
      state.pendingClearUid = uid;
      $("zalo-clear-summary").innerHTML = `
        <div><strong>Khách hàng:</strong> ${esc(senderName || uid)}</div>
        <div class="mt-xs"><strong>Zalo ID:</strong> <code>${esc(uid)}</code> · <strong>Số lượng:</strong> ${count} tin nhắn</div>
      `;
      $("zalo-clear-confirm-check").checked = false;
      $("zalo-clear-confirm-btn").disabled = true;
      $("zalo-clear-modal").classList.remove("hidden");
      $("zalo-clear-cancel-btn").focus();
    };

    if ($("zalo-clear-thread-btn")) {
      $("zalo-clear-thread-btn").addEventListener("click", () => {
        openZaloClearModal(state.activeZaloUid, state.activeZaloName || state.activeZaloUid);
      });
    }
    if ($("zalo-sandbox-clear-btn")) {
      $("zalo-sandbox-clear-btn").addEventListener("click", () => {
        const uid = ($("zalo-uid") ? $("zalo-uid").value : state.sandboxZaloUid).trim();
        const sName = ($("zalo-sender") ? $("zalo-sender").value : "").trim() || uid;
        openZaloClearModal(uid, sName);
      });
    }

    $("zalo-clear-confirm-check").addEventListener("change", (e) => {
      $("zalo-clear-confirm-btn").disabled = !e.target.checked;
    });
    $("zalo-clear-close-x").addEventListener("click", closeZaloClearModal);
    $("zalo-clear-cancel-btn").addEventListener("click", closeZaloClearModal);
    $("zalo-clear-modal").addEventListener("click", (e) => {
      if (e.target === $("zalo-clear-modal")) closeZaloClearModal();
    });
    $("zalo-clear-confirm-btn").addEventListener("click", async () => {
      if (!$("zalo-clear-confirm-check").checked) return;
      const uid = (state.pendingClearUid || state.activeZaloUid || "").trim();
      if (!uid) return;
      const btn = $("zalo-clear-confirm-btn");
      btn.disabled = true;
      try {
        await api("/api/zalo/clear", { method: "POST", body: JSON.stringify({ zalo_user_id: uid }) });
        closeZaloClearModal();
        await loadWarehouse(true);
        toast("Đã xóa lịch sử hội thoại của khách này.");
      } catch (err) {
        btn.disabled = !$("zalo-clear-confirm-check").checked;
        showAlert($("zalo-alert"), err.message);
      }
    });
    document.querySelectorAll("#zalo-scope-pills .seg-btn").forEach((c) => {
      c.addEventListener("click", () => {
        state.zaloScope = c.dataset.scope;
        state.zaloCustomerFilter = "";
        if ($("zalo-order-customer-select")) $("zalo-order-customer-select").value = "";
        renderZaloTab();
      });
    });
    if ($("zalo-order-customer-select")) {
      $("zalo-order-customer-select").addEventListener("change", (e) => {
        const val = e.target.value;
        if (val) {
          state.zaloScope = "PICKED";
          state.zaloCustomerFilter = val;
        } else {
          state.zaloScope = "ALL";
          state.zaloCustomerFilter = "";
        }
        renderZaloTab();
      });
    }
    if ($("zalo-scope-note")) {
      $("zalo-scope-note").addEventListener("click", (e) => {
        if (e.target.closest("[data-reset-scope]")) {
          state.zaloScope = "ALL";
          state.zaloCustomerFilter = "";
          if ($("zalo-order-customer-select")) $("zalo-order-customer-select").value = "";
          renderZaloTab();
        }
      });
    }
    document.querySelectorAll("#zalo-status-pills .seg-btn").forEach((c) => {
      c.addEventListener("click", () => {
        state.zaloStatusFilter = c.dataset.zstatus;
        renderZaloTab();
      });
    });
    // Global delegate for clicking any order ID / "Chi tiết" button anywhere (WMS, Zalo chat, Zalo table)
    document.addEventListener("click", (e) => {
      const trg = e.target.closest(".order-detail-trigger");
      if (trg && trg.dataset.id) {
        openOrderDetail(trg.dataset.id);
      }
    });
    $("od-close-btn").addEventListener("click", () => $("order-detail-modal").classList.add("hidden"));
    $("order-detail-modal").addEventListener("click", (e) => {
      if (e.target === $("order-detail-modal")) $("order-detail-modal").classList.add("hidden");
    });
    $("od-meta").addEventListener("change", async (e) => {
      const sel = e.target.closest(".od-assign-select");
      if (!sel) return;
      const oid = sel.dataset.id;
      const targetUser = sel.value;
      try {
        await api(`/api/orders/${encodeURIComponent(oid)}/assign`, {
          method: "POST",
          body: JSON.stringify({ assigned_to: targetUser, revision: currentRev() }),
        });
        await loadWarehouse(true);
        await openOrderDetail(oid);
        toast(`Đã cập nhật người xử lý cho đơn ${oid}`);
      } catch (err) {
        toast(err.message);
        if (err.status === 409) await loadWarehouse(true);
      }
    });
    $("od-meta").addEventListener("click", async (e) => {
      const btn = e.target.closest(".od-claim-btn");
      if (!btn) return;
      const oid = btn.dataset.id;
      const targetUser = btn.dataset.user;
      try {
        await api(`/api/orders/${encodeURIComponent(oid)}/assign`, {
          method: "POST",
          body: JSON.stringify({ assigned_to: targetUser, revision: currentRev() }),
        });
        await loadWarehouse(true);
        await openOrderDetail(oid);
        toast(`Đã nhận xử lý đơn ${oid}`);
      } catch (err) {
        toast(err.message);
      }
    });
    $("od-actions").addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const oid = btn.dataset.id;
      if (btn.classList.contains("od-edit-btn")) {
        enterOrderEditMode(oid);
        return;
      } else if (btn.classList.contains("od-cancel-edit-btn")) {
        await openOrderDetail(oid);
        return;
      } else if (btn.classList.contains("od-save-edit-btn")) {
        const draft = state.odEditDraft;
        if (!draft) return;
        showAlert($("od-edit-alert"), "");
        const custName = ($("od-edit-cust") ? $("od-edit-cust").value : "").trim();
        if (!custName) {
          showAlert($("od-edit-alert"), "Tên khách hàng / người nhận không được để trống.");
          return;
        }
        if (!draft.lines || !draft.lines.length) {
          showAlert($("od-edit-alert"), "Đơn hàng phải có ít nhất 1 mặt hàng.");
          return;
        }
        btn.disabled = true;
        try {
          await api(`/api/orders/${encodeURIComponent(oid)}/edit`, {
            method: "POST",
            body: JSON.stringify({
              customer_name: custName,
              customer_phone: ($("od-edit-phone") ? $("od-edit-phone").value : "").trim(),
              delivery_address: ($("od-edit-addr") ? $("od-edit-addr").value : "").trim(),
              deadline_at: ($("od-edit-deadline") ? $("od-edit-deadline").value : "").trim(),
              notes: ($("od-edit-notes") ? $("od-edit-notes").value : "").trim(),
              items: draft.lines.map((l) => ({ sku: l.sku, quantity: Number(l.quantity || 1) })),
              revision: currentRev(),
            }),
          });
          await loadWarehouse(true);
          await openOrderDetail(oid);
          toast(`Đã cập nhật đơn ${oid}`);
        } catch (err) {
          showAlert($("od-edit-alert"), err.message);
          if (err.status === 409) await loadWarehouse(true);
        } finally {
          btn.disabled = false;
        }
        return;
      } else if (btn.classList.contains("od-stage-btn")) {
        if (btn.dataset.next === "CONFIRMED") {
          $("order-detail-modal").classList.add("hidden");
          openAssignModal(oid);
          return;
        }
        try {
          await api(`/api/orders/${encodeURIComponent(oid)}/status`, {
            method: "POST",
            body: JSON.stringify({ status: btn.dataset.next, revision: currentRev() }),
          });
          await loadWarehouse(true);
          await openOrderDetail(oid);
          toast(`Đã cập nhật trạng thái đơn ${oid}`);
        } catch (err) {
          toast(err.message);
        }
      } else if (btn.classList.contains("od-route-btn")) {
        $("order-detail-modal").classList.add("hidden");
        await jumpToOrderRoute(oid);
      } else if (btn.classList.contains("od-issue-btn")) {
        openOutboundForOrder(oid);
      } else if (btn.classList.contains("od-cancel-btn")) {
        try {
          await api(`/api/orders/${encodeURIComponent(oid)}/status`, {
            method: "POST",
            body: JSON.stringify({ status: "CANCELLED", revision: currentRev() }),
          });
          await loadWarehouse(true);
          $("order-detail-modal").classList.add("hidden");
          toast(`Đã hủy đơn ${oid}`);
        } catch (err) {
          toast(err.message);
        }
      }
    });
    if ($("od-lines-body")) {
      $("od-lines-body").addEventListener("input", (e) => {
        const inp = e.target.closest(".od-qty-input");
        if (!inp || !state.odEditDraft) return;
        const line = state.odEditDraft.lines.find((x) => x.sku === inp.dataset.sku);
        if (line) {
          const val = parseInt(inp.value, 10);
          line.quantity = Number.isFinite(val) && val > 0 ? val : 1;
        }
      });
      $("od-lines-body").addEventListener("click", (e) => {
        const rm = e.target.closest(".od-rm-line-btn");
        if (!rm || !state.odEditDraft) return;
        state.odEditDraft.lines = state.odEditDraft.lines.filter((x) => x.sku !== rm.dataset.sku);
        renderOrderEditRows();
      });
    }
    if ($("od-add-line-btn")) {
      $("od-add-line-btn").addEventListener("click", () => {
        if (!state.odEditDraft) return;
        const sku = ($("od-add-sku-select") ? $("od-add-sku-select").value : "").trim().toUpperCase();
        const addQty = Math.max(1, parseInt($("od-add-qty-input") ? $("od-add-qty-input").value : "1", 10) || 1);
        const prod = (state.data.inventory || []).find((p) => p.sku === sku);
        if (!prod) return;
        const existing = state.odEditDraft.lines.find((x) => x.sku === sku);
        if (existing) {
          existing.quantity += addQty;
        } else {
          state.odEditDraft.lines.push({
            sku: prod.sku,
            product_name: prod.product_name,
            unit: prod.unit,
            quantity: addQty,
          });
        }
        renderOrderEditRows();
      });
    }
    if ($("kpi-completed-search")) {
      $("kpi-completed-search").addEventListener("input", (e) => {
        state.kpiCompletedQuery = e.target.value || "";
        renderKpiCompletedOrders();
      });
    }
    if ($("kpi-completed-body")) {
      $("kpi-completed-body").addEventListener("click", async (e) => {
        const routeBtn = e.target.closest(".kpi-route-btn");
        if (routeBtn && routeBtn.dataset.id) {
          await jumpToOrderRoute(routeBtn.dataset.id);
        }
      });
    }
    if ($("zalo-uid")) {
      $("zalo-uid").addEventListener("input", () => {
        state.sandboxThreadPicked = true;
        state.sandboxZaloUid = $("zalo-uid").value.trim();
        renderZaloSandbox();
      });
    }
    if ($("zalo-sender")) {
      $("zalo-sender").addEventListener("input", () => {
        state.sandboxThreadPicked = true;
      });
    }
    if ($("zalo-msg")) {
      $("zalo-msg").addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          $("zalo-form").requestSubmit();
        }
      });
    }
    // Production Zalo OA form: direct reply to selected real customer / group
    $("zalo-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showAlert($("zalo-alert"), "");
      const uid = (state.activeZaloUid || "").trim();
      const msgText = $("zalo-msg").value.trim();
      const senderName = (state.activeZaloName || "").trim() || uid || "Khách Zalo";
      const submitBtn = $("zalo-send-direct-btn") || $("zalo-form").querySelector('button[type="submit"]');
      if (!uid) return showAlert($("zalo-alert"), "Vui lòng chọn một hội thoại khách hàng trước khi gửi.");
      if (!msgText) return;

      if (submitBtn) submitBtn.disabled = true;
      $("zalo-msg").value = "";
      try {
        const res = await api("/api/zalo/reply", {
          method: "POST",
          body: JSON.stringify({ zalo_user_id: uid, sender_name: senderName, message: msgText }),
        });
        await loadWarehouse(true);
        if (res.zalo_api && res.zalo_api.ok) {
          toast("Đã gửi tin nhắn trực tiếp ra Zalo thật!");
        } else {
          toast(`Đã lưu phản hồi (Zalo API: ${(res.zalo_api && res.zalo_api.description) || "Chưa gửi được"})`);
        }
      } catch (err) {
        $("zalo-msg").value = msgText;
        showAlert($("zalo-alert"), err.message);
      } finally {
        if (submitBtn && state.data && state.data.user.role !== "viewer") submitBtn.disabled = false;
      }
    });
    // Sandbox simulator form inside Integrations tab ("Giả lập & Test Bot Zalo OA")
    if ($("zalo-sandbox-form")) {
      $("zalo-sandbox-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        showAlert($("zalo-sandbox-alert"), "");
        const msgText = $("zalo-sim-msg").value.trim();
        const senderName = ($("zalo-sender").value || "").trim() || "Khách thử nghiệm";
        const uid = ($("zalo-uid").value || "").trim() || "zalo_test_01";
        const submitBtn = $("zalo-sandbox-form").querySelector('button[type="submit"]');
        if (!msgText) return;

        state.sandboxThreadPicked = true;
        state.sandboxZaloUid = uid;
        const simRoleEl = $("zalo-sim-role");

        const chatEl = $("zalo-sandbox-chat-log");
        if (chatEl) {
          if (chatEl.querySelector(".muted")) chatEl.innerHTML = "";
          const pendingTurn = document.createElement("div");
          pendingTurn.className = "chat-turn zalo-pending-turn";
          pendingTurn.innerHTML = `
            <div class="chat-bubble in">
              <div class="chat-meta"><strong>${esc(senderName)}</strong><span>Vừa xong</span></div>
              <div>${esc(msgText)}</div>
            </div>
            <div class="chat-bubble out chat-typing">
              <div class="chat-meta"><strong>Zalo OA</strong><span class="badge badge-info">AI</span></div>
              <div>Đang xử lý tin nhắn...</div>
            </div>`;
          chatEl.appendChild(pendingTurn);
          chatEl.scrollTop = chatEl.scrollHeight;
        }

        $("zalo-sim-msg").value = "";
        if (submitBtn) submitBtn.disabled = true;
        try {
          const res = await api("/api/webhook/zalo", {
            method: "POST",
            body: JSON.stringify({
              sender_name: senderName,
              zalo_user_id: uid,
              message: msgText,
              simulate_role: simRoleEl ? simRoleEl.value : "",
            }),
          });
          if (res && res.message) {
            if (state.data) {
              state.data.zalo_messages = [res.message, ...(state.data.zalo_messages || [])];
              if (res.zalo_summary) state.data.zalo_summary = res.zalo_summary;
              if (Array.isArray(res.zalo_handoffs)) state.data.zalo_handoffs = res.zalo_handoffs;
              if (res.ai_metrics) state.data.ai_metrics = res.ai_metrics;
            }
            if (res.message.order_id) {
              await loadWarehouse(true);
              toast(res.message.intent === "CANCEL_ORDER" ? `Đã hủy đơn ${res.message.order_id}` : `Đã tạo đơn ${res.message.order_id}`);
            } else {
              renderZaloTab();
              renderAiGovernanceSection();
              renderZaloSandbox();
            }
          } else {
            await loadWarehouse(true);
          }
        } catch (err) {
          const pending = chatEl ? chatEl.querySelector(".zalo-pending-turn") : null;
          if (pending) pending.remove();
          $("zalo-sim-msg").value = msgText;
          showAlert($("zalo-sandbox-alert"), err.message);
        } finally {
          if (submitBtn && state.data && state.data.user.role !== "viewer") submitBtn.disabled = false;
        }
      });
    }
    if ($("zalo-handoff-banner")) {
      $("zalo-handoff-banner").addEventListener("click", async (e) => {
        const btn = e.target.closest("#zalo-handoff-resolve-btn");
        if (!btn || !state.activeZaloUid) return;
        btn.disabled = true;
        try {
          const res = await api("/api/zalo/handoff/resolve", {
            method: "POST",
            body: JSON.stringify({ zalo_user_id: state.activeZaloUid }),
          });
          if (state.data && Array.isArray(res.zalo_handoffs)) {
            state.data.zalo_handoffs = res.zalo_handoffs;
          }
          renderZaloTab();
          toast("Đã bật lại Bot tự động cho hội thoại này!");
        } catch (err) {
          btn.disabled = false;
          showAlert($("zalo-alert"), err.message);
        }
      });
    }
    if ($("ai-settings-form")) {
      $("ai-settings-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await api("/api/ai/settings", {
            method: "POST",
            body: JSON.stringify({
              system_prompt: $("ai-system-prompt").value,
              admin_zalo_ids: $("ai-admin-ids").value,
              staff_zalo_ids: $("ai-staff-ids").value,
              rag_top_k: Number($("ai-rag-topk").value || 15),
              cache_ttl_sec: Number($("ai-cache-ttl").value || 300),
            }),
          });
          await loadWarehouse(true);
          toast("Đã lưu cấu hình AI, RAG & Phân quyền!");
        } catch (err) {
          toast(err.message);
        }
      });
    }
    if ($("ai-clear-cache-btn")) {
      $("ai-clear-cache-btn").addEventListener("click", async () => {
        try {
          const res = await api("/api/ai/cache/clear", { method: "POST", body: "{}" });
          await loadWarehouse(true);
          toast(`Đã xóa ${res.cleared || 0} mục trong AI Cache.`);
        } catch (err) {
          toast(err.message);
        }
      });
    }
    const appendZaloIdToField = (fieldId) => {
      const sel = $("ai-zalo-recent-select");
      const inp = $(fieldId);
      if (!sel || !inp) return;
      const uid = sel.value.trim();
      if (!uid) {
        toast("Hãy chọn một người trong danh sách trước.");
        return;
      }
      const cur = inp.value.split(",").map((s) => s.trim()).filter(Boolean);
      if (!cur.includes(uid)) cur.push(uid);
      inp.value = cur.join(", ");
      toast(`Đã thêm ${uid}. Bấm 'Lưu cấu hình AI & Phân quyền' để lưu!`);
    };
    if ($("ai-add-admin-zalo-btn")) $("ai-add-admin-zalo-btn").addEventListener("click", () => appendZaloIdToField("ai-admin-ids"));
    if ($("ai-add-staff-zalo-btn")) $("ai-add-staff-zalo-btn").addEventListener("click", () => appendZaloIdToField("ai-staff-ids"));
    const triggerEval = async (mode) => {
      try {
        const model = $("ai-eval-model") ? $("ai-eval-model").value : "";
        toast(mode === "LIVE_LLM" ? `Đang chạy Eval Live trên ${model}...` : "Đang chạy Eval Guardrail/Router...");
        const res = await api("/api/ai/eval", {
          method: "POST",
          body: JSON.stringify({ mode, model }),
        });
        state.latestEvalReport = res.report;
        await loadWarehouse(true);
        toast(`Eval xong: ${res.report.passed_cases}/${res.report.total_cases} đạt (${res.report.accuracy_pct}%)`);
      } catch (err) {
        toast(err.message);
      }
    };
    if ($("ai-run-eval-offline-btn")) $("ai-run-eval-offline-btn").addEventListener("click", () => triggerEval("OFFLINE_GUARDRAIL"));
    if ($("ai-run-eval-live-btn")) $("ai-run-eval-live-btn").addEventListener("click", () => triggerEval("LIVE_LLM"));
    $("zalo-orders-body").addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const oid = btn.dataset.id;
      if (btn.classList.contains("zalo-order-route")) {
        await jumpToOrderRoute(oid);
      } else if (btn.classList.contains("zalo-order-issue")) {
        openOutboundForOrder(oid);
      } else if (btn.classList.contains("zalo-order-cancel")) {
        try {
          await api(`/api/orders/${encodeURIComponent(oid)}/status`, {
            method: "POST",
            body: JSON.stringify({ status: "CANCELLED", revision: currentRev() }),
          });
          await loadWarehouse(true);
          toast(`Đã hủy đơn ${oid}`);
        } catch (err) {
          showAlert($("zalo-alert"), err.message);
        }
      }
    });
    $("zalo-to-route-btn").addEventListener("click", async () => {
      const allZalo = (state.data.orders || []).filter((o) => o.source === "ZALO" && o.status !== "CANCELLED");
      const openZalo = state.zaloStatusFilter === "OPEN"
        ? allZalo.filter((o) => ["NEW", "CONFIRMED", "PICKING", "STAGING"].includes(o.status))
        : allZalo;
      const activeName = (state.activeZaloName || "").trim();
      let scoped = openZalo;
      if (state.zaloScope === "PICKED" && state.zaloCustomerFilter) {
        scoped = openZalo.filter((o) => (o.customer_name || "").trim() === state.zaloCustomerFilter || o.zalo_user_id === state.zaloCustomerFilter);
      } else if (state.zaloScope === "CURRENT") {
        scoped = openZalo.filter((o) => (o.zalo_user_id && o.zalo_user_id === state.activeZaloUid) || (activeName && o.customer_name === activeName));
      }
      const skus = [...new Set(scoped.flatMap((o) => o.lines.map((l) => l.sku)))];
      if (!skus.length) return showAlert($("zalo-alert"), "Chưa có SKU nào trong phạm vi đơn đã chọn.");
      setTab("routing");
      await runRouteCalculation({ skus, strategy: $("route-strategy").value });
    });

    // WMS Search, Pagination, Bulk Orders & Wave Picking
    const openBulkOrdersModal = () => {
      showAlert($("bo-alert"), "");
      if ($("bulk-orders-modal")) $("bulk-orders-modal").classList.remove("hidden");
    };
    const closeBulkOrdersModal = () => {
      if ($("bulk-orders-modal")) $("bulk-orders-modal").classList.add("hidden");
    };
    const parseCsvOrdersText = (text) => {
      const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return [];
      const firstCols = lines[0].split(/[,\t;]/).map((c) => c.trim().toLowerCase());
      const hasHeader = firstCols.includes("sku") || firstCols.includes("order_id") || firstCols.includes("ma_don");
      const start = hasHeader ? 1 : 0;
      const out = [];
      for (let i = start; i < lines.length; i++) {
        const cols = lines[i].split(/[,\t;]/).map((c) => c.trim().replace(/^"|"$/g, ""));
        if (cols.length < 2) continue;
        if (cols.length >= 6) {
          out.push({
            order_id: cols[0] || "",
            customer_name: cols[1] || "Khách CSV",
            customer_phone: cols[2] || "",
            delivery_address: cols[3] || "",
            sku: cols[4] || "",
            quantity: parseInt(cols[5], 10) || 1,
            source: cols[6] || "WEB",
          });
        } else {
          out.push({
            order_id: cols[0] || "",
            customer_name: cols[1] || "Khách CSV",
            sku: cols[2] || cols[0],
            quantity: parseInt(cols[3] || cols[1], 10) || 1,
            source: "WEB",
          });
        }
      }
      return out;
    };

    const renderWavePickerChecklist = (preferredCheckedSet = null) => {
      const isAdmin = state.data && state.data.user && state.data.user.role === "admin";
      const staffUsers = (state.data.users || []).filter((u) => Number(u.active ?? 1) === 1 && (u.role === "staff" || u.role === "admin"));
      const existingNames = new Set(staffUsers.map((u) => u.username));
      const missingDemoPickers = ["picker1", "picker2", "picker3"].some((u) => !existingNames.has(u));
      if ($("wc-seed-pickers-btn")) {
        $("wc-seed-pickers-btn").classList.toggle("hidden", !isAdmin || !missingDemoPickers);
      }
      if ($("wc-quick-add-row")) {
        $("wc-quick-add-row").classList.toggle("hidden", !isAdmin);
      }

      const defPickers = staffUsers.filter((u) => u.username.startsWith("picker"));
      const autoCheckSet = preferredCheckedSet || new Set(
        (defPickers.length >= 2 ? defPickers : staffUsers.filter((u) => u.role === "staff" || staffUsers.length <= 2)).map((u) => u.username)
      );
      if (!autoCheckSet.size && staffUsers.length) autoCheckSet.add(staffUsers[0].username);

      if ($("wc-pickers-list")) {
        $("wc-pickers-list").innerHTML = staffUsers
          .map((u, idx) => {
            const cIdx = idx % 6;
            const chk = autoCheckSet.has(u.username) ? "checked" : "";
            return `<label class="picker-select-chip">
              <input type="checkbox" class="wc-picker-cb" value="${esc(u.username)}" ${chk} />
              <span class="picker-dot picker-c${cIdx}"></span>
              <span>${esc(u.full_name)} <small class="muted">(@${esc(u.username)})</small></span>
            </label>`;
          })
          .join("");
      }
    };

    const refreshWaveModalSummary = () => {
      const idSet = new Set(state.waveModalOrderIds || []);
      const pickedOrders = (state.data.orders || []).filter((o) => idSet.has(o.id));
      const skuSet = new Set();
      let totalUnits = 0;
      pickedOrders.forEach((o) => (o.lines || []).forEach((l) => {
        skuSet.add(l.sku);
        totalUnits += Number(l.requested_qty || 0);
      }));
      if ($("wc-summary")) {
        $("wc-summary").textContent = `Đã chọn ${pickedOrders.length} đơn mở · ${skuSet.size} mã SKU khác nhau · Tổng ${totalUnits} sản phẩm`;
      }
      if ($("wc-name")) {
        $("wc-name").value = `Đợt ${new Date().toTimeString().slice(0, 5)} · ${pickedOrders.length} đơn`;
      }
    };

    const openWaveCreateModal = (orderIdsList) => {
      const ids = orderIdsList && orderIdsList.length ? [...orderIdsList] : [...state.wmsSelectedOrders];
      const eligible = (state.data.orders || []).filter(
        (o) => ids.includes(o.id) && o.status !== "COMPLETED" && o.status !== "CANCELLED"
      );
      if (!eligible.length) {
        return toast("Vui lòng chọn ít nhất 1 đơn hàng đang mở để chia Wave.");
      }

      const freeOrders = eligible.filter((o) => !o.active_wave_id);
      const inWaveOrders = eligible.filter((o) => Boolean(o.active_wave_id));
      state.waveModalFreeIds = freeOrders.map((o) => o.id);
      state.waveModalAllIds = eligible.map((o) => o.id);
      const mustReassignAll = freeOrders.length === 0 && inWaveOrders.length > 0;
      state.waveModalOrderIds = mustReassignAll ? [...state.waveModalAllIds] : [...state.waveModalFreeIds];

      const reBox = $("wc-reassign-box");
      if (reBox) {
        if (inWaveOrders.length > 0) {
          const waveNames = [...new Set(inWaveOrders.map((o) => o.active_wave_id))].slice(0, 3).join(", ");
          const msgText = mustReassignAll
            ? `Cả ${inWaveOrders.length} đơn đã chọn đang thuộc Wave cũ (${waveNames}). Hệ thống đã bật chế độ chia lại — bấm Giao việc sẽ tự động chuyển các đơn này sang Wave mới.`
            : `Phát hiện ${inWaveOrders.length} đơn đang nằm ở Wave khác (${waveNames}). Mặc định chỉ chia ${freeOrders.length} đơn chưa có Wave.`;
          reBox.classList.remove("hidden");
          reBox.innerHTML = `
            <div>${esc(msgText)}</div>
            <label class="checkbox-field mt-xs">
              <input id="wc-reassign-cb" type="checkbox" ${mustReassignAll ? "checked" : ""} />
              <span><strong>Chuyển cả ${inWaveOrders.length} đơn đang ở Wave cũ sang Wave mới này (chia lại Wave)</strong></span>
            </label>
          `;
          const cb = $("wc-reassign-cb");
          if (cb) {
            cb.addEventListener("change", () => {
              state.waveModalOrderIds = cb.checked || mustReassignAll ? [...state.waveModalAllIds] : [...state.waveModalFreeIds];
              refreshWaveModalSummary();
            });
          }
        } else {
          reBox.classList.add("hidden");
          reBox.innerHTML = "";
        }
      }

      refreshWaveModalSummary();
      renderWavePickerChecklist();
      showAlert($("wc-alert"), "");
      if ($("wc-preview-box")) {
        $("wc-preview-box").classList.add("hidden");
        $("wc-preview-box").innerHTML = "";
      }
      if ($("wave-create-modal")) $("wave-create-modal").classList.remove("hidden");
    };

    const getSelectedModalPickers = () =>
      [...document.querySelectorAll(".wc-picker-cb:checked")].map((cb) => cb.value).slice(0, 6);

    if ($("wms-search-input")) {
      $("wms-search-input").addEventListener("input", (e) => {
        state.wmsSearchQuery = e.target.value || "";
        state.wmsPage = 1;
        renderWmsTab();
      });
    }
    if ($("wms-pagination-bar")) {
      $("wms-pagination-bar").addEventListener("click", (e) => {
        const btn = e.target.closest(".wms-page-btn");
        if (!btn || btn.disabled) return;
        state.wmsPage = parseInt(btn.dataset.page, 10) || 1;
        renderWmsTab();
      });
      $("wms-pagination-bar").addEventListener("change", (e) => {
        if (e.target.id === "wms-page-size") {
          state.wmsPageSize = parseInt(e.target.value, 10) || 25;
          state.wmsPage = 1;
          renderWmsTab();
        }
      });
    }
    if ($("wms-select-all-filtered-btn")) {
      $("wms-select-all-filtered-btn").addEventListener("click", () => {
        state.wmsSelectedOrders = getFilteredWmsOrders().map((o) => o.id);
        renderWmsTab();
      });
    }
    if ($("wms-open-wave-btn")) {
      $("wms-open-wave-btn").addEventListener("click", () => openWaveCreateModal());
    }
    if ($("route-wave-split-btn")) {
      $("route-wave-split-btn").addEventListener("click", () => {
        const openIds = state.routeOrderIds.length
          ? state.routeOrderIds
          : (state.data.orders || []).filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED").map((o) => o.id);
        openWaveCreateModal(openIds);
      });
    }
    if ($("wms-bulk-orders-btn")) {
      $("wms-bulk-orders-btn").addEventListener("click", openBulkOrdersModal);
    }
    if ($("bo-close-btn")) $("bo-close-btn").addEventListener("click", closeBulkOrdersModal);
    if ($("bulk-orders-modal")) {
      $("bulk-orders-modal").addEventListener("click", (e) => {
        if (e.target.id === "bulk-orders-modal") closeBulkOrdersModal();
      });
    }
    if ($("bo-dl-sample-btn")) {
      $("bo-dl-sample-btn").addEventListener("click", () => {
        const csvSample = [
          "order_id,customer_name,customer_phone,delivery_address,sku,quantity,source",
          "DH-CSV-001,Siêu thị An Bình,0908111201,12 Nguyễn Văn Cừ Q5,HK001,3,WEB",
          "DH-CSV-001,Siêu thị An Bình,0908111201,12 Nguyễn Văn Cừ Q5,HK051,4,WEB",
          "DH-CSV-002,Tạp hóa Cô Tư,0913222302,88 Lê Lợi Q1,HK016,5,APPSHEET",
          "DH-CSV-003,Cửa hàng Q7,0987333403,210 Nguyễn Thị Thập Q7,HK053,2,ZALO",
        ].join("\n");
        const blob = new Blob(["\uFEFF" + csvSample], { type: "text/csv;charset=utf-8;" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "mau_import_don_hang_wms.csv";
        a.click();
      });
    }
    if ($("bo-csv-file")) {
      $("bo-csv-file").addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          if ($("bo-csv-text")) $("bo-csv-text").value = String(reader.result || "");
        };
        reader.readAsText(file, "utf-8");
      });
    }
    if ($("bo-gen-btn")) {
      $("bo-gen-btn").addEventListener("click", async () => {
        showAlert($("bo-alert"), "");
        const count = parseInt($("bo-count").value, 10) || 200;
        const autoRep = Boolean($("bo-auto-replenish") && $("bo-auto-replenish").checked);
        $("bo-gen-btn").disabled = true;
        try {
          const res = await api("/api/orders/bulk-demo", {
            method: "POST",
            body: JSON.stringify({ count, auto_replenish: autoRep, revision: currentRev() }),
          });
          await loadWarehouse(true);
          state.wmsSelectedOrders = res.order_ids || [];
          state.wmsPage = 1;
          renderWmsTab();
          closeBulkOrdersModal();
          toast(`Đã tạo nhanh ${res.created_count} đơn và tự động chọn sẵn để chia Wave!`);
        } catch (err) {
          showAlert($("bo-alert"), err.message);
        } finally {
          $("bo-gen-btn").disabled = false;
        }
      });
    }
    if ($("bo-import-btn")) {
      $("bo-import-btn").addEventListener("click", async () => {
        showAlert($("bo-alert"), "");
        const rows = parseCsvOrdersText($("bo-csv-text") ? $("bo-csv-text").value : "");
        if (!rows.length) return showAlert($("bo-alert"), "Vui lòng chọn file CSV hoặc dán dữ liệu đơn hợp lệ.");
        const autoRep = Boolean($("bo-auto-replenish") && $("bo-auto-replenish").checked);
        $("bo-import-btn").disabled = true;
        try {
          const res = await api("/api/orders/import-batch", {
            method: "POST",
            body: JSON.stringify({ rows, auto_replenish: autoRep, revision: currentRev() }),
          });
          await loadWarehouse(true);
          state.wmsSelectedOrders = res.order_ids || [];
          state.wmsPage = 1;
          renderWmsTab();
          closeBulkOrdersModal();
          toast(`Đã import ${res.created_count} đơn thành công!`);
        } catch (err) {
          showAlert($("bo-alert"), err.message);
        } finally {
          $("bo-import-btn").disabled = false;
        }
      });
    }

    const closeWaveModal = () => {
      if ($("wave-create-modal")) $("wave-create-modal").classList.add("hidden");
    };
    if ($("wc-close-btn")) $("wc-close-btn").addEventListener("click", closeWaveModal);
    if ($("wc-cancel-btn")) $("wc-cancel-btn").addEventListener("click", closeWaveModal);
    if ($("wave-create-modal")) {
      $("wave-create-modal").addEventListener("click", (e) => {
        if (e.target.id === "wave-create-modal") closeWaveModal();
      });
    }
    if ($("wc-preview-btn")) {
      $("wc-preview-btn").addEventListener("click", async () => {
        showAlert($("wc-alert"), "");
        const pickers = getSelectedModalPickers();
        if (!pickers.length) return showAlert($("wc-alert"), "Vui lòng chọn ít nhất 1 Picker.");
        const mode = $("wc-mode").value;
        const strategy = $("wc-strategy").value;
        $("wc-preview-btn").disabled = true;
        try {
          const [plan, cmp] = await Promise.all([
            api("/api/warehouse/route-wave", {
              method: "POST",
              body: JSON.stringify({ order_ids: state.waveModalOrderIds, pickers, mode, strategy }),
            }),
            api("/api/warehouse/route-wave", {
              method: "POST",
              body: JSON.stringify({ order_ids: state.waveModalOrderIds, pickers, mode, compare: true }),
            }),
          ]);
          const box = $("wc-preview-box");
          box.classList.remove("hidden");
          box.innerHTML = `
            <div class="small fw-600">Phân chia dự kiến (${plan.mode === "zone" ? "Zone Picking" : "Batch Picking"} · Thuật toán ${strategy.toUpperCase()}):</div>
            <div class="wave-picker-grid">
              ${plan.pickers
                .map(
                  (p, idx) => `<div class="wave-picker-card wave-card-c${pickerColorClass(p.color, idx)}">
                    <div><span class="picker-dot picker-c${pickerColorClass(p.color, idx)}"></span> <strong>${esc(p.picker_name)}</strong></div>
                    <div class="small muted">${esc(p.zone_label)} · ${p.sku_count} SKU (${p.total_units} SP) · ${p.order_count} đơn</div>
                    <div class="small">QĐ: <strong>${p.route.total_distance}</strong> (-${p.route.saved_pct}% · ${esc(p.route.solver_used)})</div>
                  </div>`
                )
                .join("")}
            </div>
            <div class="table-wrap mt-sm">
              <table>
                <thead><tr><th>Thuật toán</th><th>Tổng QĐ</th><th>Baseline</th><th>Tiết kiệm</th><th>Thời gian song song</th></tr></thead>
                <tbody>
                  ${cmp.strategies
                    .map(
                      (s) => `<tr class="${s.strategy === cmp.best_strategy ? "selected" : ""}">
                        <td><strong>${esc(s.label)}</strong> ${s.strategy === cmp.best_strategy ? `<span class="badge badge-ok">Tối ưu nhất</span>` : ""}</td>
                        <td><strong>${s.total_distance}</strong></td>
                        <td>${s.baseline_distance}</td>
                        <td>-${s.saved_pct}% (${s.saved_distance})</td>
                        <td>~${s.max_picker_seconds}s</td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `;
        } catch (err) {
          showAlert($("wc-alert"), err.message);
        } finally {
          $("wc-preview-btn").disabled = false;
        }
      });
    }
    if ($("wc-seed-pickers-btn")) {
      $("wc-seed-pickers-btn").addEventListener("click", async () => {
        showAlert($("wc-alert"), "");
        $("wc-seed-pickers-btn").disabled = true;
        try {
          const curChecked = new Set(getSelectedModalPickers());
          const res = await api("/api/users/seed-demo-pickers", {
            method: "POST",
            body: JSON.stringify({ revision: currentRev() }),
          });
          await loadWarehouse(true);
          ["picker1", "picker2", "picker3"].forEach((u) => curChecked.add(u));
          renderWavePickerChecklist(curChecked);
          toast(res.created && res.created.length ? `Đã tạo ${res.created.length} tài khoản Picker (mật khẩu: staff123)` : "Các tài khoản picker1..3 đã sẵn sàng.");
        } catch (err) {
          showAlert($("wc-alert"), err.message);
        } finally {
          $("wc-seed-pickers-btn").disabled = false;
        }
      });
    }
    if ($("wc-add-picker-btn")) {
      $("wc-add-picker-btn").addEventListener("click", async () => {
        showAlert($("wc-alert"), "");
        const uname = ($("wc-new-picker-user") ? $("wc-new-picker-user").value : "").trim().toLowerCase();
        const fname = ($("wc-new-picker-name") ? $("wc-new-picker-name").value : "").trim();
        if (!uname || !fname) return showAlert($("wc-alert"), "Nhập Username và Họ tên để thêm nhanh Picker.");
        $("wc-add-picker-btn").disabled = true;
        try {
          const curChecked = new Set(getSelectedModalPickers());
          await api("/api/users", {
            method: "POST",
            body: JSON.stringify({
              username: uname,
              full_name: fname,
              password: "staff123",
              role: "staff",
            }),
          });
          curChecked.add(uname);
          if ($("wc-new-picker-user")) $("wc-new-picker-user").value = "";
          if ($("wc-new-picker-name")) $("wc-new-picker-name").value = "";
          await loadWarehouse(true);
          renderWavePickerChecklist(curChecked);
          toast(`Đã tạo Picker @${uname} (mật khẩu mặc định: staff123)`);
        } catch (err) {
          showAlert($("wc-alert"), err.message);
        } finally {
          $("wc-add-picker-btn").disabled = false;
        }
      });
    }
    if ($("wc-submit-btn")) {
      $("wc-submit-btn").addEventListener("click", async () => {
        showAlert($("wc-alert"), "");
        const pickers = getSelectedModalPickers();
        if (!pickers.length) return showAlert($("wc-alert"), "Vui lòng chọn ít nhất 1 Picker.");
        const reassignExisting = Boolean($("wc-reassign-cb") && $("wc-reassign-cb").checked);
        $("wc-submit-btn").disabled = true;
        try {
          const res = await api("/api/waves", {
            method: "POST",
            body: JSON.stringify({
              order_ids: state.waveModalOrderIds,
              pickers,
              mode: $("wc-mode").value,
              strategy: $("wc-strategy").value,
              wave_name: ($("wc-name") ? $("wc-name").value : "").trim(),
              reassign_existing: reassignExisting,
              revision: currentRev(),
            }),
          });
          state.wmsSelectedOrders = [];
          await loadWarehouse(true);
          closeWaveModal();
          openWavePlanInRouting(res.wave, "ALL");
          toast(`Đã giao Wave ${res.wave.id} cho ${res.wave.pickers.length} Picker!`);
        } catch (err) {
          showAlert($("wc-alert"), err.message);
        } finally {
          $("wc-submit-btn").disabled = false;
        }
      });
    }

    if ($("wms-waves-panel")) {
      $("wms-waves-panel").addEventListener("click", async (e) => {
        const swBtn = e.target.closest(".wave-view-switch");
        if (swBtn) {
          state.wmsWaveView = swBtn.dataset.view === "HISTORY" ? "HISTORY" : "ACTIVE";
          renderWmsWavesPanel();
          return;
        }
        const pkAct = e.target.closest(".wave-picker-act");
        if (pkAct) {
          pkAct.disabled = true;
          try {
            await api(`/api/waves/${encodeURIComponent(pkAct.dataset.wid)}/picker-status`, {
              method: "POST",
              body: JSON.stringify({
                picker_username: pkAct.dataset.picker,
                status: pkAct.dataset.status,
                revision: currentRev(),
              }),
            });
            await loadWarehouse(true);
            toast(pkAct.dataset.status === "PICKED" ? "Đã xác nhận lấy xong phần hàng!" : "Đã bắt đầu lấy hàng!");
          } catch (err) {
            toast(err.message);
          } finally {
            pkAct.disabled = false;
          }
          return;
        }
        const viewAll = e.target.closest(".wave-view-all-3d");
        if (viewAll) {
          const w = (state.data.waves || []).find((x) => x.id === viewAll.dataset.wid);
          if (w) openWavePlanInRouting(w, "ALL");
          return;
        }
        const viewOne = e.target.closest(".wave-view-picker-3d");
        if (viewOne) {
          const w = (state.data.waves || []).find((x) => x.id === viewOne.dataset.wid);
          if (w) openWavePlanInRouting(w, viewOne.dataset.picker);
          return;
        }
        const compBtn = e.target.closest(".wave-complete-fifo-btn");
        if (compBtn) {
          const wid = compBtn.dataset.wid;
          if (!confirm(`Xuất kho FIFO & hoàn tất toàn bộ các đơn trong Wave ${wid}?`)) return;
          compBtn.disabled = true;
          try {
            const res = await api(`/api/waves/${encodeURIComponent(wid)}/complete`, {
              method: "POST",
              body: JSON.stringify({ revision: currentRev() }),
            });
            await loadWarehouse(true);
            toast(`Đã xuất kho FIFO thành công ${res.completed_orders} đơn (${res.total_units_issued} sản phẩm)!`);
          } catch (err) {
            toast(err.message);
          } finally {
            compBtn.disabled = false;
          }
          return;
        }
        const cancelBtn = e.target.closest(".wave-cancel-btn");
        if (cancelBtn) {
          const wid = cancelBtn.dataset.wid;
          if (!confirm(`Hủy Wave ${wid} và trả các đơn về hàng chờ?`)) return;
          try {
            await api(`/api/waves/${encodeURIComponent(wid)}/cancel`, {
              method: "POST",
              body: JSON.stringify({ revision: currentRev() }),
            });
            await loadWarehouse(true);
            toast(`Đã hủy Wave ${wid}`);
          } catch (err) {
            toast(err.message);
          }
        }
      });
    }

    if ($("route-wave-bar")) {
      $("route-wave-bar").addEventListener("click", (e) => {
        if (e.target.id === "route-exit-wave-btn") {
          state.wavePlan = null;
          state.wavePickerFilter = "ALL";
          renderRoutingWaveBar();
          renderWarehouse3D();
          return;
        }
        const pkBtn = e.target.closest(".wave-pk-filter");
        if (pkBtn) {
          renderWaveRouteView(pkBtn.dataset.picker);
        }
      });
    }

    if ($("route-compare-btn")) {
      $("route-compare-btn").addEventListener("click", async () => {
        showAlert($("route-alert"), "");
        let orderIds = [];
        let pickers = [];
        let mode = "zone";
        if (state.wavePlan) {
          orderIds = [...new Set((state.wavePlan.pickers || []).flatMap((p) => p.order_ids || []))];
          pickers = (state.wavePlan.pickers || []).map((p) => p.picker_username);
          mode = state.wavePlan.mode || "zone";
        } else if (state.routeOrderIds.length) {
          orderIds = state.routeOrderIds;
        } else {
          orderIds = (state.data.orders || []).filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED").map((o) => o.id);
        }
        if (!orderIds.length) return showAlert($("route-alert"), "Cần chọn ít nhất 1 đơn hàng để so sánh thuật toán.");
        try {
          const cmp = await api("/api/warehouse/route-wave", {
            method: "POST",
            body: JSON.stringify({ order_ids: orderIds, pickers, mode, compare: true }),
          });
          state.waveCompare = cmp;
          renderRouteCompareBox(cmp);
        } catch (err) {
          showAlert($("route-alert"), err.message);
        }
      });
    }
    if ($("route-compare-box")) {
      $("route-compare-box").addEventListener("click", (e) => {
        if (e.target.id === "route-cmp-close-btn") renderRouteCompareBox(null);
      });
    }

    // WMS Batch Order Selection
    $("wms-check-all").addEventListener("change", (e) => {
      const pageIds = [...document.querySelectorAll(".wms-row-check")].map((c) => c.dataset.id);
      if (e.target.checked) {
        const merged = new Set([...state.wmsSelectedOrders, ...pageIds]);
        state.wmsSelectedOrders = [...merged];
      } else {
        const drop = new Set(pageIds);
        state.wmsSelectedOrders = state.wmsSelectedOrders.filter((id) => !drop.has(id));
      }
      renderWmsTab();
    });
    $("wms-orders-body").addEventListener("change", (e) => {
      if (!e.target.classList.contains("wms-row-check")) return;
      const oid = e.target.dataset.id;
      if (e.target.checked) {
        if (!state.wmsSelectedOrders.includes(oid)) state.wmsSelectedOrders.push(oid);
      } else {
        state.wmsSelectedOrders = state.wmsSelectedOrders.filter((id) => id !== oid);
      }
      renderWmsTab();
    });
    $("wms-batch-route-btn").addEventListener("click", async () => {
      if (!state.wmsSelectedOrders.length) return;
      state.routeOrderIds = [...state.wmsSelectedOrders];
      setTab("routing");
      await runRouteCalculation({ order_ids: state.routeOrderIds, strategy: $("route-strategy").value });
    });

    // Routing
    $("route-toggle-closed").addEventListener("click", () => {
      state.routeShowClosed = !state.routeShowClosed;
      renderRoutingControls();
    });
    $("route-orders-grid").addEventListener("click", async (e) => {
      const pill = e.target.closest(".order-pill");
      if (!pill) return;
      const oid = pill.dataset.oid;
      if (state.routeOrderIds.includes(oid)) {
        state.routeOrderIds = state.routeOrderIds.filter((id) => id !== oid);
      } else {
        state.routeOrderIds.push(oid);
      }
      renderRoutingControls();
      if (state.routeOrderIds.length) {
        await runRouteCalculation({ order_ids: state.routeOrderIds, strategy: $("route-strategy").value });
      } else {
        state.routeSkus = [];
        state.routeResult = null;
        state.wavePlan = null;
        renderRoutingWaveBar();
        renderRoutingControls();
        renderWarehouse3D();
        $("route-steps-body").innerHTML = "";
        $("route-summary").textContent = "Chưa có lộ trình.";
      }
    });
    $("route-select-all-orders").addEventListener("click", async () => {
      const openIds = (state.data.orders || [])
        .filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED")
        .map((o) => o.id);
      state.routeOrderIds = openIds;
      renderRoutingControls();
      if (openIds.length) {
        await runRouteCalculation({ order_ids: openIds, strategy: $("route-strategy").value });
      } else {
        showAlert($("route-alert"), "Không có đơn hàng nào đang mở.");
      }
    });
    const syncSegPills = (groupId, val) => {
      document.querySelectorAll(`#${groupId} .seg-btn`).forEach((b) => {
        b.classList.toggle("active", b.dataset.val === val);
      });
    };
    const triggerAlgoChange = async (val) => {
      $("route-strategy").value = val;
      syncSegPills("route-algo-pills", val);
      if (state.wavePlan) {
        const orderIds = [...new Set((state.wavePlan.pickers || []).flatMap((p) => p.order_ids || []))];
        const pickers = (state.wavePlan.pickers || []).map((p) => p.picker_username);
        if (orderIds.length && pickers.length) {
          try {
            const updatedPlan = await api("/api/warehouse/route-wave", {
              method: "POST",
              body: JSON.stringify({ order_ids: orderIds, pickers, mode: state.wavePlan.mode || "zone", strategy: val }),
            });
            updatedPlan.wave_name = state.wavePlan.wave_name || updatedPlan.wave_name;
            updatedPlan.id = state.wavePlan.id || "";
            openWavePlanInRouting(updatedPlan, state.wavePickerFilter || "ALL");
          } catch (err) {
            showAlert($("route-alert"), err.message);
          }
          return;
        }
      }
      if (state.routeOrderIds.length) {
        runRouteCalculation({ order_ids: state.routeOrderIds, strategy: val });
      } else if (state.routeSkus.length) {
        runRouteCalculation({ skus: state.routeSkus, strategy: val });
      }
    };
    const triggerViewModeChange = (val) => {
      if ($("route-view-mode")) $("route-view-mode").value = val;
      syncSegPills("route-view-pills", val);
      renderWarehouse3D();
    };
    document.querySelectorAll("#route-algo-pills .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => triggerAlgoChange(btn.dataset.val));
    });
    document.querySelectorAll("#route-view-pills .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => triggerViewModeChange(btn.dataset.val));
    });
    $("route-strategy").addEventListener("change", () => triggerAlgoChange($("route-strategy").value));
    if ($("route-view-mode")) {
      $("route-view-mode").addEventListener("change", () => triggerViewModeChange($("route-view-mode").value));
    }
    $("route-add-btn").addEventListener("click", () => {
      const sku = $("route-add-sku").value;
      if (!sku) return;
      if (state.routeSkus.includes(sku)) return;
      state.routeOrderIds = [];
      state.wavePlan = null;
      renderRoutingWaveBar();
      state.routeSkus.push(sku);
      state.routeResult = null;
      renderRoutingControls();
      renderWarehouse3D();
    });
    $("route-selected-chips").addEventListener("click", (e) => {
      if (e.target.classList.contains("route-rm")) {
        state.routeOrderIds = [];
        state.routeSkus = state.routeSkus.filter((s) => s !== e.target.dataset.sku);
        state.routeResult = null;
        renderRoutingControls();
        renderWarehouse3D();
      }
    });
    $("route-calc-btn").addEventListener("click", () => {
      if (state.routeOrderIds.length) {
        runRouteCalculation({ order_ids: state.routeOrderIds, strategy: $("route-strategy").value });
      } else {
        runRouteCalculation({ skus: state.routeSkus, strategy: $("route-strategy").value });
      }
    });
    $("route-clear-btn").addEventListener("click", () => {
      state.routeSkus = [];
      state.routeOrderIds = [];
      state.routeResult = null;
      showAlert($("route-alert"), "");
      renderRoutingControls();
      renderWarehouse3D();
      $("route-steps-body").innerHTML = "";
      $("route-summary").textContent = "Chưa có lộ trình.";
    });

    const routeTbody = $("route-steps-body");
    if (routeTbody) {
      routeTbody.addEventListener("click", (e) => {
        const row = e.target.closest(".route-step-row");
        if (!row) return;
        const idx = parseInt(row.dataset.idx, 10);
        if (isNaN(idx)) return;

        routeTbody.querySelectorAll(".route-step-row").forEach((r) => r.classList.remove("active"));
        row.classList.add("active");

        const viewSelect = $("route-view-mode");
        if (viewSelect && viewSelect.value !== "webgl") {
          viewSelect.value = "webgl";
          document.querySelectorAll("#route-view-pills .seg-btn").forEach((b) => {
            b.classList.toggle("active", b.dataset.val === "webgl");
          });
          renderWarehouse3D();
        }

        if (webglApp && typeof webglApp.focusOnStop === "function") {
          webglApp.focusOnStop(idx);
        }
      });
    }

    // Outbound FIFO + auto-load order when selecting #out-order-link
    const loadOrderIntoOutbound = (oid) => {
      showAlert($("out-alert"), "");
      showAlert($("out-submit-alert"), "");
      if (!oid) {
        $("out-partner").value = "Khách lẻ";
        state.outDraft = [];
        renderOutboundTab();
        return;
      }
      const order = (state.data.orders || []).find((o) => o.id === oid);
      if (!order) return;
      $("out-partner").value = order.customer_name;
      state.outDraft = order.lines.map((l) => ({ sku: l.sku, quantity: l.requested_qty }));
      if ($("out-sku") && $("out-qty") && order.lines.length) {
        $("out-sku").value = order.lines[0].sku;
        $("out-qty").value = order.lines[0].requested_qty;
        updateOutSkuHint();
      }
      renderOutboundTab();
    };
    if ($("out-order-link")) $("out-order-link").addEventListener("change", () => loadOrderIntoOutbound($("out-order-link").value));
    if ($("out-sku") && $("out-add-form")) {
      $("out-sku").addEventListener("change", updateOutSkuHint);
      const validateOutQtyInline = () => {
        if (!state.data) return;
        const sku = $("out-sku").value;
        const qty = parseInt($("out-qty").value, 10);
        const prod = state.data.inventory.find((r) => r.sku === sku);
        const draftQty = state.outDraft.filter((d) => d.sku === sku).reduce((s, d) => s + d.quantity, 0);
        const bad = !Number.isInteger(qty) || qty <= 0 || (prod && draftQty + qty > prod.stock);
        $("out-qty").classList.toggle("is-invalid", Boolean(bad));
        if (prod && Number.isInteger(qty) && draftQty + qty > prod.stock) {
          showAlert($("out-alert"), `${sku}: vượt tồn khả dụng (${draftQty + qty} > ${prod.stock} ${prod.unit}).`);
        } else {
          showAlert($("out-alert"), "");
        }
      };
      $("out-qty").addEventListener("input", validateOutQtyInline);
      $("out-qty").addEventListener("blur", validateOutQtyInline);
      $("out-add-form").addEventListener("submit", (e) => {
        e.preventDefault();
        showAlert($("out-alert"), "");
        const sku = $("out-sku").value;
        const qty = parseInt($("out-qty").value, 10);
        if (!Number.isInteger(qty) || qty <= 0) {
          return showAlert($("out-alert"), "Số lượng xuất phải là số nguyên dương.");
        }
        const prod = state.data.inventory.find((r) => r.sku === sku);
        const currentDraftQty = state.outDraft.filter((d) => d.sku === sku).reduce((s, d) => s + d.quantity, 0);
        if (prod && currentDraftQty + qty > prod.stock) {
          showAlert($("out-alert"), `${sku}: tổng số lượng (${currentDraftQty + qty}) vượt quá tồn khả dụng (${prod.stock} ${prod.unit}).`);
          return;
        }
        state.outDraft.push({ sku, quantity: qty });
        renderOutboundTab();
      });
    }
    $("out-draft-body").addEventListener("click", (e) => {
      if (e.target.classList.contains("out-del-line")) {
        state.outDraft.splice(Number(e.target.dataset.idx), 1);
        renderOutboundTab();
      }
    });
    $("out-clear-btn").addEventListener("click", () => {
      state.outDraft = [];
      renderOutboundTab();
    });
    $("out-submit-btn").addEventListener("click", async () => {
      showAlert($("out-submit-alert"), "");
      try {
        const res = await api("/api/warehouse/issue", {
          method: "POST",
          body: JSON.stringify({
            items: state.outDraft,
            partner_name: $("out-partner").value,
            order_id: $("out-order-link").value || null,
            revision: currentRev(),
          }),
        });
        state.outDraft = [];
        if ($("out-order-link")) $("out-order-link").value = "";
        if ($("out-partner")) $("out-partner").value = "Khách lẻ";
        await loadWarehouse(true);
        toast(`Xuất kho thành công! Hóa đơn: ${res.invoice_id}`);
      } catch (err) {
        showAlert($("out-submit-alert"), err.message);
        if (err.status === 409) loadWarehouse(true);
      }
    });

    // Inbound + inline expiry validation
    if ($("in-expiry") && $("in-add-form")) {
      const validateInExpiry = () => {
        const exp = $("in-expiry").value;
        const todayStr = new Date().toISOString().slice(0, 10);
        const bad = Boolean(exp && exp < todayStr);
        $("in-expiry").classList.toggle("is-invalid", bad);
        showAlert($("in-alert"), bad ? "Không được nhập hàng có hạn sử dụng trong quá khứ." : "");
      };
      $("in-expiry").addEventListener("change", validateInExpiry);
      $("in-expiry").addEventListener("blur", validateInExpiry);
      $("in-add-form").addEventListener("submit", (e) => {
        e.preventDefault();
        showAlert($("in-alert"), "");
        const sku = $("in-sku").value;
        const qty = parseInt($("in-qty").value, 10);
        const exp = $("in-expiry").value;
        if (!Number.isInteger(qty) || qty <= 0) return showAlert($("in-alert"), "Số lượng nhập phải là số nguyên dương.");
        const todayStr = new Date().toISOString().slice(0, 10);
        if (!exp || exp < todayStr) {
          return showAlert($("in-alert"), "Không được nhập hàng có hạn sử dụng trong quá khứ.");
        }
        state.inDraft.push({ sku, quantity: qty, expiry: exp });
        renderInboundTab();
      });
    }
    $("in-draft-body").addEventListener("click", (e) => {
      if (e.target.classList.contains("in-del-line")) {
        state.inDraft.splice(Number(e.target.dataset.idx), 1);
        renderInboundTab();
      }
    });
    $("in-clear-btn").addEventListener("click", () => {
      state.inDraft = [];
      renderInboundTab();
    });
    $("in-submit-btn").addEventListener("click", async () => {
      showAlert($("in-alert"), "");
      try {
        const res = await api("/api/warehouse/receive", {
          method: "POST",
          body: JSON.stringify({
            items: state.inDraft,
            partner_name: $("in-partner").value,
            revision: currentRev(),
          }),
        });
        state.inDraft = [];
        await loadWarehouse(true);
        toast(`Nhập kho thành công! Phiếu: ${res.receipt_id}`);
      } catch (err) {
        showAlert($("in-alert"), err.message);
        if (err.status === 409) loadWarehouse(true);
      }
    });

    // Inventory & SKU CRUD
    ["inv-search", "inv-cat-filter", "inv-rack-filter", "inv-only-low"].forEach((id) => {
      $(id).addEventListener("input", renderInventoryTab);
      $(id).addEventListener("change", renderInventoryTab);
    });
    $("sku-new-btn").addEventListener("click", () => {
      state.editingSku = null;
      showAlert($("sku-modal-alert"), "");
      $("sku-modal-title").textContent = t("sku_modal_new");
      $("f-sku").disabled = false;
      $("f-sku").value = "";
      $("f-name").value = "";
      $("sku-modal").classList.remove("hidden");
    });
    $("sku-cancel-btn").addEventListener("click", () => $("sku-modal").classList.add("hidden"));
    $("inv-kpi-strip")?.addEventListener("click", (e) => {
      if (e.target.closest("#inv-low-kpi-card")) {
        $("inv-only-low").checked = !$("inv-only-low").checked;
        renderInventoryTab();
      }
    });
    if ($("sku-lots-close-x")) $("sku-lots-close-x").addEventListener("click", () => $("sku-lots-modal").classList.add("hidden"));
    if ($("sku-lots-close-btn")) $("sku-lots-close-btn").addEventListener("click", () => $("sku-lots-modal").classList.add("hidden"));
    if ($("sku-lots-modal")) {
      $("sku-lots-modal").addEventListener("click", (e) => {
        if (e.target === $("sku-lots-modal")) $("sku-lots-modal").classList.add("hidden");
      });
    }
    if ($("sku-lots-inbound-btn")) {
      $("sku-lots-inbound-btn").addEventListener("click", (e) => {
        const sku = e.currentTarget.dataset.sku;
        if (sku) jumpInboundForSku(sku);
      });
    }
    $("inv-body").addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const sku = btn.dataset.sku;
      if (btn.classList.contains("sku-lots-btn")) {
        openSkuLotsModal(sku);
      } else if (btn.classList.contains("sku-inbound-btn")) {
        jumpInboundForSku(sku);
      } else if (btn.classList.contains("sku-edit-btn")) {
        const r = state.data.inventory.find((x) => x.sku === sku);
        if (!r) return;
        state.editingSku = sku;
        showAlert($("sku-modal-alert"), "");
        $("sku-modal-title").textContent = `${t("sku_modal_edit")} ${sku}`;
        $("f-sku").value = r.sku;
        $("f-sku").disabled = true;
        $("f-name").value = r.product_name;
        $("f-cat").value = r.category;
        $("f-unit").value = r.unit;
        $("f-rack").value = r.rack;
        $("f-level").value = r.level;
        $("f-slot").value = r.slot;
        $("f-weight").value = r.weight_class;
        $("f-lt").value = r.lead_time_days;
        $("f-demand").value = r.daily_demand;
        $("f-safety").value = r.safety_stock;
        $("f-min").value = r.min_stock;
        $("sku-modal").classList.remove("hidden");
      } else if (btn.classList.contains("sku-del-btn")) {
        try {
          await api(`/api/products/${encodeURIComponent(sku)}`, {
            method: "DELETE",
            headers: { "If-Match": String(currentRev()) },
          });
          await loadWarehouse(true);
          toast(`Đã ngừng SKU ${sku}`);
        } catch (err) {
          showAlert($("inv-alert"), err.message);
        }
      }
    });
    $("sku-crud-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showAlert($("inv-alert"), "");
      showAlert($("sku-modal-alert"), "");
      try {
        await api("/api/products", {
          method: "POST",
          body: JSON.stringify({
            sku: $("f-sku").value,
            product_name: $("f-name").value,
            category: $("f-cat").value,
            unit: $("f-unit").value,
            rack: $("f-rack").value,
            level: Number($("f-level").value),
            slot: Number($("f-slot").value),
            weight_class: $("f-weight").value,
            lead_time_days: Number($("f-lt").value),
            daily_demand: Number($("f-demand").value),
            safety_stock: Number($("f-safety").value),
            min_stock: Number($("f-min").value),
            revision: currentRev(),
          }),
        });
        $("sku-modal").classList.add("hidden");
        await loadWarehouse(true);
        toast("Đã lưu thông tin SKU.");
      } catch (err) {
        showAlert($("sku-modal-alert") || $("inv-alert"), err.message);
      }
    });

    // Lots, Stocktake & Invoices
    ["lot-search", "lot-exp-filter", "lot-sort", "inv-hist-search", "inv-hist-kind"].forEach((id) => {
      $(id).addEventListener("input", renderLotsAndHistoryTab);
      $(id).addEventListener("change", renderLotsAndHistoryTab);
    });
    $("lots-body").addEventListener("click", (e) => {
      const btn = e.target.closest(".st-open-btn");
      if (!btn) return;
      const lot = state.data.lots.find((l) => l.id === Number(btn.dataset.id));
      if (!lot) return;
      $("st-lot-id").value = lot.id;
      $("st-info").textContent = `${lot.sku} · ${lot.product_name} · ${lot.lot} (Sổ sách: ${lot.quantity} ${lot.unit}, HSD: ${lot.expiry})`;
      $("st-actual-qty").value = lot.quantity;
      $("st-reason").value = lot.expiry_status === "EXPIRED" ? "Hủy hàng hết hạn" : "Kiểm kê định kỳ 30 ngày";
      $("stocktake-modal").classList.remove("hidden");
    });
    $("st-close-btn").addEventListener("click", () => $("stocktake-modal").classList.add("hidden"));
    $("st-cancel-btn").addEventListener("click", () => $("stocktake-modal").classList.add("hidden"));
    $("stocktake-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showAlert($("lots-alert"), "");
      try {
        await api("/api/stocktake", {
          method: "POST",
          body: JSON.stringify({
            lot_id: Number($("st-lot-id").value),
            actual_qty: parseInt($("st-actual-qty").value, 10),
            reason: $("st-reason").value,
            revision: currentRev(),
          }),
        });
        $("stocktake-modal").classList.add("hidden");
        await loadWarehouse(true);
        toast("Đã ghi nhận kết quả kiểm kê.");
      } catch (err) {
        showAlert($("lots-alert"), err.message);
      }
    });

    const handleHistAction = async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.classList.contains("hist-route-btn")) {
        state.routeOrderIds = [];
        setTab("routing");
        window.scrollTo({ top: 0, behavior: "smooth" });
        await runRouteCalculation({ invoice_id: id, strategy: $("route-strategy").value });
      } else if (btn.classList.contains("hist-cancel-btn")) {
        try {
          await api(`/api/invoices/${encodeURIComponent(id)}/cancel`, {
            method: "POST",
            body: JSON.stringify({ reason: "Khách trả hàng / hủy phiếu xuất", revision: currentRev() }),
          });
          await loadWarehouse(true);
          toast(`Đã hủy hóa đơn ${id} và hoàn tồn kho.`);
        } catch (err) {
          showAlert($("lots-alert"), err.message);
        }
      }
    };
    $("hist-body").addEventListener("click", handleHistAction);
    $("out-history-body").addEventListener("click", handleHistAction);

    // Assign Order Modal Handlers
    if ($("assign-close-x")) $("assign-close-x").addEventListener("click", () => $("assign-order-modal").classList.add("hidden"));
    if ($("assign-cancel-btn")) $("assign-cancel-btn").addEventListener("click", () => $("assign-order-modal").classList.add("hidden"));
    if ($("assign-order-modal")) {
      $("assign-order-modal").addEventListener("click", (e) => {
        if (e.target.id === "assign-order-modal") $("assign-order-modal").classList.add("hidden");
      });
    }
    if ($("assign-order-form")) {
      $("assign-order-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const oid = state.assignTargetOid;
        if (!oid) return;
        const targetUser = $("assign-user-select").value;
        const note = $("assign-note-input").value.trim();
        try {
          const res = await api(`/api/orders/${encodeURIComponent(oid)}/assign`, {
            method: "POST",
            body: JSON.stringify({ assigned_to: targetUser, confirm: true, note, revision: currentRev() }),
          });
          $("assign-order-modal").classList.add("hidden");
          await loadWarehouse(true);
          const zaloInfo = res.zalo_notified ? " (đã nhắn Zalo cho nhân viên)" : "";
          toast(`Đã tiếp nhận đơn ${oid} và giao cho @${targetUser}${zaloInfo}`);
        } catch (err) {
          toast(err.message);
          if (err.status === 409) await loadWarehouse(true);
        }
      });
    }

    // Notifications Modal Handlers
    if ($("notif-bell-btn")) {
      $("notif-bell-btn").addEventListener("click", async () => {
        await pollNotifications();
        $("notif-modal").classList.remove("hidden");
      });
    }
    if ($("notif-close-x")) $("notif-close-x").addEventListener("click", () => $("notif-modal").classList.add("hidden"));
    if ($("notif-modal")) {
      $("notif-modal").addEventListener("click", (e) => {
        if (e.target.id === "notif-modal") $("notif-modal").classList.add("hidden");
      });
    }
    if ($("notif-mark-all-btn")) {
      $("notif-mark-all-btn").addEventListener("click", async () => {
        try {
          const res = await api("/api/notifications/read", { method: "POST", body: "{}" });
          if (state.data) state.data.notifications = { notifications: res.notifications, unread_count: res.unread_count };
          renderNotifications();
          toast("Đã đánh dấu tất cả thông báo là đã đọc");
        } catch (err) {
          toast(err.message);
        }
      });
    }
    if ($("notif-list")) {
      $("notif-list").addEventListener("click", async (e) => {
        const item = e.target.closest(".notif-item");
        if (!item) return;
        const nid = Number(item.dataset.nid);
        const oid = item.dataset.oid;
        try {
          const res = await api("/api/notifications/read", { method: "POST", body: JSON.stringify({ id: nid }) });
          if (state.data) state.data.notifications = { notifications: res.notifications, unread_count: res.unread_count };
          renderNotifications();
        } catch (_) {}
        $("notif-modal").classList.add("hidden");
        if (oid) {
          setTab("wms");
          openOrderDetail(oid);
        }
      });
    }

    // Profile & Account Management
    if ($("user-profile-btn")) $("user-profile-btn").addEventListener("click", renderProfileModal);
    if ($("profile-close-x")) $("profile-close-x").addEventListener("click", () => $("profile-modal").classList.add("hidden"));
    if ($("profile-modal")) {
      $("profile-modal").addEventListener("submit", async (e) => {
        if (e.target.id === "pw-change-form") {
          e.preventDefault();
          try {
            await api("/api/auth/change-password", {
              method: "POST",
              body: JSON.stringify({ current_password: $("pw-cur").value, new_password: $("pw-new").value }),
            });
            $("pw-cur").value = "";
            $("pw-new").value = "";
            toast("Đã đổi mật khẩu thành công!");
          } catch (err) {
            alert(err.message);
          }
        } else if (e.target.id === "user-create-form") {
          e.preventDefault();
          try {
            await api("/api/users", {
              method: "POST",
              body: JSON.stringify({
                username: $("nu-username").value,
                full_name: $("nu-fullname").value,
                password: $("nu-password").value,
                role: $("nu-role").value,
                zalo_user_id: $("nu-zalo").value,
                phone: $("nu-phone").value,
              }),
            });
            await loadWarehouse(true);
            renderProfileModal();
            toast("Đã tạo tài khoản nhân sự mới!");
          } catch (err) {
            alert(err.message);
          }
        }
      });
      $("profile-modal").addEventListener("change", (e) => {
        if (e.target.id === "nu-zalo-pick" && $("nu-zalo")) {
          if (e.target.value) $("nu-zalo").value = e.target.value;
        }
      });
      $("profile-modal").addEventListener("click", async (e) => {
        if (e.target.id === "profile-modal") $("profile-modal").classList.add("hidden");
        const copyCodeBtn = e.target.closest(".copy-zalo-code-btn");
        if (copyCodeBtn) {
          const code = copyCodeBtn.dataset.code || "";
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(code);
              toast(`Đã copy mã ${code}! Hãy dán gửi cho Bot trên Zalo.`);
            } else {
              toast(`Mã của bạn: ${code}`);
            }
          } catch {
            toast(`Mã của bạn: ${code}`);
          }
          return;
        }
        if (e.target.closest("#profile-gen-link-btn")) {
          try {
            const res = await api("/api/auth/zalo-link-code", { method: "POST", body: "{}" });
            const box = $("profile-link-code-result");
            if (box) {
              box.innerHTML = renderZaloLinkCodeBoxHtml(res);
              box.classList.remove("hidden");
            }
          } catch (err) {
            toast(err.message);
          }
          return;
        }
        const switchBtn = e.target.closest(".switch-user-btn");
        if (switchBtn) {
          const username = switchBtn.dataset.username;
          try {
            await api("/api/auth/switch", {
              method: "POST",
              body: JSON.stringify({ username })
            });
            $("profile-modal").classList.add("hidden");
            await loadWarehouse(true);
            toast(`Đã chuyển sang tài khoản ${username}`);
          } catch (err) {
            alert(err.message);
          }
          return;
        }
        const editZaloBtn = e.target.closest(".user-edit-zalo-btn");
        if (editZaloBtn) {
          const uname = editZaloBtn.dataset.username;
          const curZalo = editZaloBtn.dataset.zalo || "";
          openLinkZaloModal(uname, curZalo);
          return;
        }
        const resetPwBtn = e.target.closest(".user-reset-pw-btn");
        if (resetPwBtn) {
          const uname = resetPwBtn.dataset.username;
          const nextPw = prompt(`Nhập mật khẩu mới (≥ 8 ký tự) cho @${uname}:`);
          if (!nextPw) return;
          try {
            await api(`/api/users/${encodeURIComponent(uname)}/update`, {
              method: "POST",
              body: JSON.stringify({ new_password: nextPw }),
            });
            toast(`Đã đặt lại mật khẩu cho @${uname}`);
          } catch (err) {
            alert(err.message);
          }
          return;
        }
        const toggleActBtn = e.target.closest(".user-toggle-active-btn");
        if (toggleActBtn) {
          const uname = toggleActBtn.dataset.username;
          const makeActive = toggleActBtn.dataset.active === "1";
          try {
            await api(`/api/users/${encodeURIComponent(uname)}/update`, {
              method: "POST",
              body: JSON.stringify({ active: makeActive }),
            });
            await loadWarehouse(true);
            renderProfileModal();
            toast(makeActive ? `Đã mở khóa @${uname}` : `Đã khóa tài khoản @${uname}`);
          } catch (err) {
            alert(err.message);
          }
          return;
        }
        const delUserBtn = e.target.closest(".user-delete-btn");
        if (delUserBtn) {
          const uname = delUserBtn.dataset.username;
          if (!confirm(`Bạn có chắc chắn muốn XÓA VĨNH VIỄN tài khoản @${uname}? Các đơn đang mở của tài khoản này sẽ trả về "Chưa gán".`)) return;
          try {
            await api(`/api/users/${encodeURIComponent(uname)}`, { method: "DELETE" });
            await loadWarehouse(true);
            renderProfileModal();
            toast(`Đã xóa tài khoản @${uname}`);
          } catch (err) {
            alert(err.message);
          }
        }
      });
    }

    let linkZaloTargetUser = "";
    const closeLinkZaloModal = () => {
      const m = $("link-zalo-modal");
      if (m) m.classList.add("hidden");
      linkZaloTargetUser = "";
    };
    function openLinkZaloModal(uname, curZalo) {
      linkZaloTargetUser = uname;
      if ($("lz-modal-subtitle")) $("lz-modal-subtitle").textContent = `Tài khoản: @${uname}`;
      if ($("lz-uid-input")) $("lz-uid-input").value = curZalo || "";
      populateRecentZaloSelect($("lz-recent-select"), "-- Chọn nhanh người vừa nhắn Bot --");
      if (curZalo && $("lz-recent-select")) {
        const hasOpt = Array.from($("lz-recent-select").options).some((o) => o.value === curZalo);
        if (hasOpt) $("lz-recent-select").value = curZalo;
      }
      if ($("lz-code-box")) {
        $("lz-code-box").classList.add("hidden");
        $("lz-code-box").innerHTML = "";
      }
      if ($("link-zalo-modal")) $("link-zalo-modal").classList.remove("hidden");
    }

    if ($("lz-recent-select")) {
      $("lz-recent-select").addEventListener("change", (e) => {
        if (e.target.value && $("lz-uid-input")) {
          $("lz-uid-input").value = e.target.value;
        }
      });
    }
    if ($("lz-close-x")) $("lz-close-x").addEventListener("click", closeLinkZaloModal);
    if ($("lz-cancel-btn")) $("lz-cancel-btn").addEventListener("click", closeLinkZaloModal);
    if ($("link-zalo-modal")) {
      $("link-zalo-modal").addEventListener("click", async (e) => {
        if (e.target.id === "link-zalo-modal") closeLinkZaloModal();
        const copyBtn = e.target.closest(".copy-zalo-code-btn");
        if (copyBtn) {
          const code = copyBtn.dataset.code || "";
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(code);
              toast(`Đã copy mã ${code}!`);
            } else {
              toast(`Mã liên kết: ${code}`);
            }
          } catch {
            toast(`Mã liên kết: ${code}`);
          }
        }
      });
    }
    if ($("lz-gen-code-btn")) {
      $("lz-gen-code-btn").addEventListener("click", async () => {
        if (!linkZaloTargetUser) return;
        try {
          const res = await api("/api/auth/zalo-link-code", {
            method: "POST",
            body: JSON.stringify({ username: linkZaloTargetUser }),
          });
          const box = $("lz-code-box");
          if (box) {
            box.innerHTML = renderZaloLinkCodeBoxHtml(res);
            box.classList.remove("hidden");
          }
        } catch (err) {
          toast(err.message);
        }
      });
    }
    if ($("lz-save-btn")) {
      $("lz-save-btn").addEventListener("click", async () => {
        if (!linkZaloTargetUser) return;
        const uname = linkZaloTargetUser;
        const nextZalo = ($("lz-uid-input") ? $("lz-uid-input").value : "").trim();
        try {
          await api(`/api/users/${encodeURIComponent(uname)}/update`, {
            method: "POST",
            body: JSON.stringify({ zalo_user_id: nextZalo }),
          });
          closeLinkZaloModal();
          await loadWarehouse(true);
          renderProfileModal();
          toast(nextZalo ? `Đã liên kết Zalo cho @${uname}` : `Đã gỡ liên kết Zalo của @${uname}`);
        } catch (err) {
          toast(err.message);
        }
      });
    }

    // SKU Modal Close Handlers
    if ($("sku-close-x")) $("sku-close-x").addEventListener("click", () => $("sku-modal").classList.add("hidden"));
    if ($("sku-modal")) {
      $("sku-modal").addEventListener("click", (e) => {
        if (e.target.id === "sku-modal") $("sku-modal").classList.add("hidden");
      });
    }

    // Integrations Tab Event Delegation
    const intList = $("integrations-list");
    if (intList) {
      intList.addEventListener("click", async (e) => {
        const copyBtn = e.target.closest(".copy-btn");
        if (copyBtn) {
          const txt = copyBtn.dataset.copy;
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(txt);
            toast("Đã sao chép liên kết vào clipboard!");
          }
          return;
        }
        const toggleBtn = e.target.closest(".toggle-int-btn");
        if (toggleBtn) {
          const key = toggleBtn.dataset.key;
          const status = toggleBtn.dataset.status;
          try {
            await api(`/api/integrations/${key}/status`, {
              method: "POST",
              body: JSON.stringify({ status })
            });
            await loadWarehouse(true);
            toast(`Đã cập nhật trạng thái ${key}`);
          } catch (err) {
            alert(err.message);
          }
          return;
        }
        const delBtn = e.target.closest(".del-int-btn");
        if (delBtn) {
          const key = delBtn.dataset.key;
          if (!confirm(`Bạn có chắc muốn ngắt kết nối và xóa cấu hình tích hợp ${key}?`)) return;
          try {
            await api(`/api/integrations/${key}/status`, {
              method: "POST",
              body: JSON.stringify({ status: "DISCONNECTED", notes: "Đã ngắt kết nối" })
            });
            await loadWarehouse(true);
            toast(`Đã ngắt kết nối ${key}`);
          } catch (err) {
            alert(err.message);
          }
          return;
        }
        const configZalo = e.target.closest(".config-zalo-btn");
        if (configZalo) {
          alert("Zalo OA hiện ở trạng thái chờ kích hoạt. Sau khi mua tài khoản Zalo OA chính thức, bạn có thể nhập App ID và Webhook Secret tại đây.");
          return;
        }
        const syncBotBtn = e.target.closest(".sync-zalo-bot-btn");
        if (syncBotBtn) {
          syncBotBtn.disabled = true;
          try {
            const res = await api("/api/integrations/zalo-bot/sync", {
              method: "POST",
              body: JSON.stringify({})
            });
            await loadWarehouse(true);
            const botName = (res.bot_info && res.bot_info.result && res.bot_info.result.display_name) || "BatchFlow Bot";
            toast(`Đã kết nối & đăng ký Webhook cho ${botName} thành công!`);
          } catch (err) {
            alert(err.message);
          } finally {
            syncBotBtn.disabled = false;
          }
        }
      });
    }

    // Reset Demo Data (2-step safety confirmation)
    const handleResetDemoData = async () => {
      if (!confirm("Bạn có chắc chắn muốn đặt lại toàn bộ dữ liệu mẫu kho về ban đầu? Mọi đơn hàng, phiếu nhập/xuất và tồn kho hiện tại sẽ hoàn nguyên về 55 SKU gốc.")) return;
      const typed = prompt("Xác nhận lần 2: Nhập chữ RESET để đồng ý đặt lại toàn bộ dữ liệu kho:");
      if (typed === null) return;
      if (typed.trim().toUpperCase() !== "RESET") {
        toast("Đã hủy đặt lại dữ liệu (chưa nhập đúng chữ RESET).");
        return;
      }
      try {
        await api("/api/warehouse/reset-data", {
          method: "POST",
          body: JSON.stringify({ confirm_text: "RESET" }),
        });
        if ($("profile-modal")) $("profile-modal").classList.add("hidden");
        await loadWarehouse(true);
        toast("Đã khôi phục toàn bộ kho về 55 SKU và dữ liệu mẫu ban đầu thành công");
      } catch (err) {
        alert("Lỗi khi đặt lại dữ liệu: " + err.message);
      }
    };
    if ($("reset-data-tab-btn")) $("reset-data-tab-btn").addEventListener("click", handleResetDemoData);
    if ($("profile-modal")) {
      $("profile-modal").addEventListener("click", (e) => {
        if (e.target.id === "reset-data-modal-btn" || e.target.closest("#reset-data-modal-btn")) {
          handleResetDemoData();
        }
      });
    }

    // Bulk Product Picker Triggers
    if ($("wms-bulk-picker-btn")) $("wms-bulk-picker-btn").addEventListener("click", () => openBulkPicker("wms"));
    if ($("out-bulk-picker-btn")) $("out-bulk-picker-btn").addEventListener("click", () => openBulkPicker("outbound"));
    if ($("in-bulk-picker-btn")) $("in-bulk-picker-btn").addEventListener("click", () => openBulkPicker("inbound"));

    // Bulk Product Picker Controls
    if ($("bp-search")) $("bp-search").addEventListener("input", renderBulkPickerTable);
    if ($("bp-cat-filter")) $("bp-cat-filter").addEventListener("change", renderBulkPickerTable);
    if ($("bp-close-btn")) $("bp-close-btn").addEventListener("click", () => $("bulk-picker-modal").classList.add("hidden"));
    if ($("bp-cancel-btn")) $("bp-cancel-btn").addEventListener("click", () => $("bulk-picker-modal").classList.add("hidden"));
    if ($("bulk-picker-modal")) {
      $("bulk-picker-modal").addEventListener("click", (e) => {
        if (e.target.id === "bulk-picker-modal") $("bulk-picker-modal").classList.add("hidden");
      });
    }

    if ($("bp-select-all")) {
      $("bp-select-all").addEventListener("click", () => {
        const rows = document.querySelectorAll("#bp-table-body tr");
        rows.forEach((tr) => {
          const sku = tr.dataset.sku;
          const qtyInput = tr.querySelector(".bp-qty-input");
          const expInput = tr.querySelector(".bp-expiry-input");
          const qty = parseInt(qtyInput ? qtyInput.value : 5, 10) || 5;
          const exp = expInput ? expInput.value : $("bp-common-expiry").value;
          state.bulkPickerSelected[sku] = { quantity: qty, expiry: exp };
        });
        renderBulkPickerTable();
      });
    }

    if ($("bp-clear-all")) {
      $("bp-clear-all").addEventListener("click", () => {
        state.bulkPickerSelected = {};
        renderBulkPickerTable();
      });
    }

    if ($("bp-table-check-all")) {
      $("bp-table-check-all").addEventListener("change", (e) => {
        const checked = e.target.checked;
        const rows = document.querySelectorAll("#bp-table-body tr");
        rows.forEach((tr) => {
          const sku = tr.dataset.sku;
          if (checked) {
            const qtyInput = tr.querySelector(".bp-qty-input");
            const expInput = tr.querySelector(".bp-expiry-input");
            const qty = parseInt(qtyInput ? qtyInput.value : 5, 10) || 5;
            const exp = expInput ? expInput.value : $("bp-common-expiry").value;
            state.bulkPickerSelected[sku] = { quantity: qty, expiry: exp };
          } else {
            delete state.bulkPickerSelected[sku];
          }
        });
        renderBulkPickerTable();
      });
    }

    if ($("bp-table-body")) {
      $("bp-table-body").addEventListener("change", (e) => {
        const tr = e.target.closest("tr");
        if (!tr) return;
        const sku = tr.dataset.sku;
        const qtyInput = tr.querySelector(".bp-qty-input");
        const expInput = tr.querySelector(".bp-expiry-input");

        if (e.target.classList.contains("bp-row-check")) {
          if (e.target.checked) {
            const qty = parseInt(qtyInput.value, 10) || 5;
            const exp = expInput ? expInput.value : $("bp-common-expiry").value;
            state.bulkPickerSelected[sku] = { quantity: qty, expiry: exp };
            tr.classList.add("selected");
            qtyInput.disabled = false;
            if (expInput) expInput.disabled = false;
          } else {
            delete state.bulkPickerSelected[sku];
            tr.classList.remove("selected");
            qtyInput.disabled = true;
            if (expInput) expInput.disabled = true;
          }
          updateBulkPickerSummary();
        } else if (e.target.classList.contains("bp-qty-input")) {
          const val = parseInt(e.target.value, 10);
          if (state.bulkPickerSelected[sku]) {
            state.bulkPickerSelected[sku].quantity = val > 0 ? val : 1;
            updateBulkPickerSummary();
          }
        } else if (e.target.classList.contains("bp-expiry-input")) {
          if (state.bulkPickerSelected[sku]) {
            state.bulkPickerSelected[sku].expiry = e.target.value;
          }
        }
      });
    }

    if ($("bp-apply-expiry-btn")) {
      $("bp-apply-expiry-btn").addEventListener("click", () => {
        const commonExp = $("bp-common-expiry").value;
        if (!commonExp) return;
        Object.keys(state.bulkPickerSelected).forEach((sku) => {
          state.bulkPickerSelected[sku].expiry = commonExp;
        });
        renderBulkPickerTable();
        toast("Đã áp dụng HSD chung cho toàn bộ các mục đã chọn");
      });
    }

    if ($("bp-confirm-btn")) {
      $("bp-confirm-btn").addEventListener("click", applyBulkPicker);
    }

    // Theme & Language Switchers (App Topbar & Login Topbar)
    if ($("theme-toggle-btn")) $("theme-toggle-btn").addEventListener("click", toggleTheme);
    if ($("login-theme-btn")) $("login-theme-btn").addEventListener("click", toggleTheme);
    if ($("boot-theme-btn")) $("boot-theme-btn").addEventListener("click", toggleTheme);
    if ($("mobile-theme-btn")) $("mobile-theme-btn").addEventListener("click", () => { toggleTheme(); closeDrawer(); });
    if ($("lang-select")) $("lang-select").addEventListener("change", (e) => applyLanguage(e.target.value));
    if ($("login-lang-select")) $("login-lang-select").addEventListener("change", (e) => applyLanguage(e.target.value));
    if ($("boot-lang-select")) $("boot-lang-select").addEventListener("change", (e) => applyLanguage(e.target.value));
    if ($("mobile-lang-select")) $("mobile-lang-select").addEventListener("change", (e) => { applyLanguage(e.target.value); closeDrawer(); });

    if ($("boot-retry-btn")) $("boot-retry-btn").addEventListener("click", () => bootNetworkCheck());
    if ($("boot-to-login-btn")) $("boot-to-login-btn").addEventListener("click", () => showLogin());
    if ($("net-retry-btn")) $("net-retry-btn").addEventListener("click", () => loadWarehouse(false));

    window.addEventListener("offline", () => {
      if ($("app-shell") && !$("app-shell").classList.contains("hidden")) {
        setConnectionIssue("offline");
      } else if ($("boot-screen") && !$("boot-screen").classList.contains("hidden")) {
        showBootError("offline");
      } else {
        setConnectionIssue("offline");
      }
    });
    window.addEventListener("online", () => {
      if ($("boot-screen") && !$("boot-screen").classList.contains("hidden") && $("boot-error-box") && !$("boot-error-box").classList.contains("hidden")) {
        bootNetworkCheck();
      } else if ($("app-shell") && !$("app-shell").classList.contains("hidden")) {
        toast(t("net_back_online"));
        loadWarehouse(true);
      } else {
        setConnectionIssue(null);
      }
    });

    // Global ESC to close any modal dialog
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => m.classList.add("hidden"));
        closeDrawer();
      }
    });

    // Lock background scroll cleanly whenever Drawer or any Modal is open
    const overlayObserver = new MutationObserver(syncScrollLock);
    if ($("sidebar")) overlayObserver.observe($("sidebar"), { attributes: true, attributeFilter: ["class"] });
    document.querySelectorAll(".modal-backdrop").forEach((m) => {
      overlayObserver.observe(m, { attributes: true, attributeFilter: ["class"] });
    });
    const guardOverlayScroll = (e) => {
      if (!document.body.classList.contains("scroll-locked")) return;
      if (e.target && e.target.closest && e.target.closest("input, select, textarea")) return;
      const scroller = e.target && e.target.closest
        ? e.target.closest("#sidebar, .modal-card, .picker-table-container, .table-wrap")
        : null;
      if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 1) {
        e.preventDefault();
      }
    };
    document.addEventListener("touchmove", guardOverlayScroll, { passive: false });
    document.addEventListener("wheel", guardOverlayScroll, { passive: false });
  }

  async function bootNetworkCheck() {
    showBootLoading();
    if (navigator.onLine === false) {
      showBootError("offline");
      return;
    }
    try {
      const cfg = await api("/api/auth/config", { timeoutMs: 10000 });
      state.demoMode = Boolean(cfg && cfg.demo_mode);
      if ($("demo-accounts-box")) $("demo-accounts-box").classList.toggle("hidden", !state.demoMode);
    } catch (err) {
      if (err && (err.isNetworkError || err.isServerError)) {
        const kind = err.isServerError ? "server" : err.isTimeout ? "timeout" : "offline";
        showBootError(kind, err.status ? `HTTP ${err.status}` : "");
        return;
      }
    }
    try {
      await api("/api/auth/me", { timeoutMs: 10000 });
      await loadWarehouse(true);
      if (state.data) showApp();
    } catch (err) {
      if (err && err.status === 401) {
        showLogin();
        return;
      }
      if (err && (err.isNetworkError || err.isServerError)) {
        const kind = err.isServerError ? "server" : err.isTimeout ? "timeout" : "offline";
        showBootError(kind, err.status ? `HTTP ${err.status}` : "");
        return;
      }
      showLogin();
    }
  }

  // --- Boot ---
  async function boot() {
    let savedTheme = "light";
    let savedLang = "en";
    try {
      savedTheme = localStorage.getItem("wms_theme") || "light";
      savedLang = localStorage.getItem("wms_lang") || "en";
    } catch (_) {}
    applyTheme(savedTheme);
    applyLanguage(savedLang);
    bindEvents();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    // Set default inbound expiry to +180 days
    const defExp = new Date(Date.now() + 180 * 86400 * 1000).toISOString().slice(0, 10);
    if ($("in-expiry")) $("in-expiry").value = defExp;
    await bootNetworkCheck();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
