const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const { loadConfig } = require("../config/settings");

// ===== GET /api/tools/sheet-names =====
router.get("/sheet-names", async (req, res) => {
  try {
    const { getSpreadsheet } = require("../services/sheets.service");
    const spreadsheetId = req.query.sourceSheetId || loadConfig().sourceSheetId;
    if (!spreadsheetId) return res.status(400).json({ error: "Chưa cấu hình Source Sheet ID" });

    const ss = await getSpreadsheet(spreadsheetId);
    const sheetNames = ss.sheets.map((s) => s.properties.title);
    res.json({ success: true, sheetNames });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/sheet-urls =====
router.post("/sheet-urls", async (req, res) => {
  try {
    const cfg = loadConfig();
    const { items, folderId } = req.body;
    if (!items || !items.length) return res.status(400).json({ error: "Danh sách tên file là bắt buộc" });

    const { runGetUrl } = require("../services/getUrl.service");
    const results = await runGetUrl({
      folderId: folderId || cfg.folderId,
      items: Array.isArray(items) ? items : [items],
      log: (lvl, msg) => console.log(`[GetURL] ${msg}`)
    });

    res.json({ success: true, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/customer-confirmed =====
router.post("/customer-confirmed", async (req, res) => {
  try {
    const cfg = loadConfig();
    const { sheetName, sourceSheetId, folderId } = req.body;
    const { runCustomerConfirmed } = require("../services/customerConfirmed.service");

    const result = await runCustomerConfirmed({
      sourceSheetId: sourceSheetId || cfg.sourceSheetId,
      sheetName,
      folderId: folderId || cfg.folderId,
      log: (lvl, msg) => console.log(`[Tool-CC] ${msg}`)
    });

    res.json({ success: true, results: result.results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/push-data-groups =====
router.post("/push-data-groups", async (req, res) => {
  try {
    const cfg = loadConfig();
    const { apiKey, apiBase, groups, services } = req.body;
    
    if (!groups || !groups.length) {
      return res.status(400).json({ error: "Dữ liệu nhóm là bắt buộc" });
    }

    const { addJob, startQueue } = require("../core/jobQueue");
    
    const jobConfig = {
      type: "push-data",
      apiKey: apiKey || cfg.pushDataApiKey,
      apiBase: apiBase || cfg.pushDataApiBase,
      groups,
      services
    };

    const job = await addJob(jobConfig, `Push Data (${groups.length} nhóm)`);
    
    // Bắt đầu chạy queue
    await startQueue();

    res.json({ success: true, jobId: job.id, message: "Đã tạo job push data và bắt đầu xử lý" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/update-status =====
router.post("/update-status", async (req, res) => {
  try {
    const cfg = loadConfig();
    const { urls, sheetName, sourceSheetId, statusText, statusCol } = req.body;

    if (!urls || !urls.length) return res.status(400).json({ error: "Danh sách URL là bắt buộc" });

    const { runUpdateStatus } = require("../services/updateStatus.service");
    const result = await runUpdateStatus({
      sourceSheetId: sourceSheetId || cfg.sourceSheetId,
      sheetName,
      urls: Array.isArray(urls) ? urls : [urls],
      statusText: statusText || "Đang chạy",
      statusCol: statusCol || "L",
      log: (lvl, msg) => console.log(`[Tool-US] ${msg}`)
    });

    res.json({ success: true, updated: result.updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== GET /api/tools/confirmed-list =====
router.get("/confirmed-list", async (req, res) => {
  try {
    const cfg = loadConfig();
    const sourceSheetId = req.query.sourceSheetId || cfg.sourceSheetId;
    const sheetName = req.query.sheetName || "Tháng 5";

    const { runCustomerConfirmed } = require("../services/customerConfirmed.service");
    const result = await runCustomerConfirmed({
      sourceSheetId,
      sheetName,
      folderId: cfg.folderId,
      log: (lvl, msg) => console.log(`[ConfirmedList] ${msg}`)
    });

    res.json({ success: true, results: result.results, sheetName });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/confirm-to-running =====
router.post("/confirm-to-running", async (req, res) => {
  try {
    const cfg = loadConfig();
    const { urls, sheetName, sourceSheetId } = req.body;
    if (!urls || !urls.length) return res.status(400).json({ error: "Danh sách URL là bắt buộc" });

    const { runUpdateStatus } = require("../services/updateStatus.service");
    const result = await runUpdateStatus({
      sourceSheetId: sourceSheetId || cfg.sourceSheetId,
      sheetName: sheetName || "Tháng 5",
      urls: Array.isArray(urls) ? urls : [urls],
      statusText: "Đang chạy",
      statusCol: "L",
      log: (lvl, msg) => console.log(`[ToRunning] ${msg}`)
    });

    res.json({ success: true, updated: result.updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/scrape-info =====
// Bulk Scrape & Auto-fill (SSE streaming)
router.post("/scrape-info", async (req, res) => {
  const { urls, spreadsheetId: manualId } = req.body;
  if (!urls || !Array.isArray(urls)) return res.status(400).json({ error: "Danh sách URLs là bắt buộc" });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const { scrapeUrl, mapScrapeDataToSheet } = require("../services/scrape.service");
    const { batchWriteValues } = require("../services/sheets.service");
    const { listFiles } = require("../services/drive.service");
    const cfg = loadConfig();
    const total = urls.length;
    const results = [];

    send({ type: "start", total });

    for (let i = 0; i < total; i++) {
      let url = urls[i];
      if (!url) continue;
      if (!url.startsWith("http") && url.includes("_")) {
        url = "https://" + url.replace(/_/g, "/").replace(/\/+$/, "/");
      } else if (!url.startsWith("http")) {
        url = "https://" + url;
      }
      const result = { url, status: "pending" };
      send({ type: "progress", current: i + 1, total, url, status: "processing" });
      try {
        const data = await scrapeUrl(url);
        let finalSheetId = manualId;
        if (!finalSheetId) {
          const safeName = url.replace(/https?:\/\//, "").replace(/\//g, "_").toLowerCase().trim();
          const allFiles = await listFiles(cfg.folderId);
          const match = allFiles.find(f => {
            const fileName = f.name.toLowerCase().trim();
            return fileName === safeName || fileName === safeName.replace(/_$/, "");
          });
          if (!match) throw new Error(`Không tìm thấy file: ${safeName}`);
          finalSheetId = match.id;
        }
        const values = mapScrapeDataToSheet(data);
        await batchWriteValues(finalSheetId, [{ range: "THÔNG TIN!C2:C16", values }], "USER_ENTERED");
        result.status = "success";
        result.fileId = finalSheetId;
        result.fileUrl = `https://docs.google.com/spreadsheets/d/${finalSheetId}`;
        send({ type: "progress", current: i + 1, total, url, status: "success", fileUrl: result.fileUrl });
      } catch (err) {
        result.status = "error";
        result.error = err.message;
        send({ type: "progress", current: i + 1, total, url, status: "error", error: err.message });
        console.error(`[BulkScrape] Lỗi ${url}:`, err.message);
      }
      results.push(result);
    }
    send({ type: "done", results, totalProcessed: results.length });
  } catch (err) {
    send({ type: "error", error: err.message });
    console.error("[BulkScrape]", err);
  }
  res.end();
});

// ===== GET /api/tools/drive-files =====
router.get("/drive-files", async (req, res) => {
  try {
    const cfg = loadConfig();
    const folderId = req.query.folderId || cfg.folderId;
    if (!folderId) return res.status(400).json({ error: "Chưa cấu hình Folder ID" });

    const { listFiles } = require("../services/drive.service");
    const files = await listFiles(folderId, "mimeType = 'application/vnd.google-apps.spreadsheet'");
    res.json({ success: true, files });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== GET /api/tools/sheet-overview =====
// Đọc toàn bộ dữ liệu sheet nguồn, trả về danh sách URL groups với trạng thái
router.get("/sheet-overview", async (req, res) => {
  try {
    const cfg = loadConfig();
    const sourceSheetId = req.query.sourceSheetId || cfg.sourceSheetId;
    const sheetName = req.query.sheetName;

    if (!sourceSheetId) return res.status(400).json({ error: "Chưa cấu hình Source Sheet ID" });

    const { readRange, getSpreadsheet } = require("../services/sheets.service");

    // Nếu không truyền sheetName thì lấy tab đầu tiên
    let targetSheet = sheetName;
    if (!targetSheet) {
      const meta = await getSpreadsheet(sourceSheetId);
      targetSheet = meta.sheets[0]?.properties?.title;
    }
    if (!targetSheet) return res.status(400).json({ error: "Không tìm thấy tab sheet nào" });

    // Đọc từ A2 đến M để lấy đủ: A-G (các cột thông tin), H (URL), I (count), J (service), K (sheet name), L (status), M (...)
    const rows = await readRange(sourceSheetId, `${targetSheet}!A2:M`);

    // Parse thành danh sách URL groups
    const groups = [];
    let currentGroup = null;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const colH = (row[7] || "").trim();  // URL (cột H = index 7)
      const colI = (row[8] || "").trim();  // Count (cột I = index 8)
      const colJ = (row[9] || "").trim();  // Service (cột J = index 9)
      const colK = (row[10] || "").trim(); // Sheet name (cột K = index 10)
      const colL = (row[11] || "").trim(); // Status (cột L = index 11)

      if (colH.startsWith("http")) {
        // Bắt đầu group mới
        currentGroup = {
          rowIndex: i + 2,  // 1-indexed, bắt đầu từ dòng 2
          url: colH,
          sheetName: colK || null,
          sheetUrl: colK ? `https://docs.google.com/spreadsheets/d/${colK}`.includes('http') ? colK : null : null,
          status: colL || "pending",
          services: [],
          hasFile: !!colK && !colK.startsWith("http") ? false : !!colK,
        };

        // Nếu colK là một link Google Sheets thực sự
        if (colK && colK.startsWith("http")) {
          currentGroup.sheetUrl = colK;
          currentGroup.sheetName = null;
          currentGroup.hasFile = true;
        } else if (colK && !colK.startsWith("http")) {
          // colK là tên sheet
          currentGroup.sheetName = colK;
          currentGroup.sheetUrl = null;
          currentGroup.hasFile = false;
        }

        groups.push(currentGroup);
      }

      // Thêm dịch vụ vào group hiện tại
      if (currentGroup && colI && colJ) {
        currentGroup.services.push({ count: colI, name: colJ });
      }

      // Cập nhật status và sheetUrl từ các row con
      if (currentGroup && colL && !currentGroup.status) {
        currentGroup.status = colL;
      }
      if (currentGroup && colL) {
        // Lấy status từ dòng cuối cùng của group
        currentGroup.status = colL;
      }
    }

    // Thống kê tổng hợp
    const stats = {
      total: groups.length,
      hasFile: groups.filter(g => g.hasFile).length,
      noFile: groups.filter(g => !g.hasFile).length,
      byStatus: {},
    };
    groups.forEach(g => {
      const s = (g.status || "").toLowerCase() || "chưa có";
      stats.byStatus[s] = (stats.byStatus[s] || 0) + 1;
    });

    res.json({
      success: true,
      sheetName: targetSheet,
      sourceSheetId,
      groups,
      stats,
    });
  } catch (err) {
    console.error("[SheetOverview]", err);
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/add-single-tab =====
// SSE streaming
router.post("/add-single-tab", async (req, res) => {
  const { urlOrId, urlsOrIds, serviceName, serviceNames, count, templateId, folderId } = req.body;

  let targetInputs = [];
  if (Array.isArray(urlsOrIds)) targetInputs = urlsOrIds;
  else if (urlsOrIds && typeof urlsOrIds === "string") targetInputs = urlsOrIds.split("\n").map(u => u.trim()).filter(u => u);
  else if (urlOrId) targetInputs = [urlOrId.trim()];

  let targetServices = [];
  if (Array.isArray(serviceNames)) targetServices = serviceNames;
  else if (serviceNames && typeof serviceNames === "string") targetServices = [serviceNames];
  else if (serviceName) targetServices = [serviceName];

  if (targetInputs.length === 0 || targetServices.length === 0 || !count) {
    return res.status(400).json({ error: "Danh sách URL/ID, loại dịch vụ và count là bắt buộc." });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const cfg = loadConfig();
    const { addSingleTab } = require("../services/addTab.service");
    const total = targetInputs.length * targetServices.length;
    const results = [];
    let idx = 0;

    send({ type: "start", total });

    for (const input of targetInputs) {
      for (const service of targetServices) {
        idx++;
        const result = { input, serviceName: service, status: "pending" };
        send({ type: "progress", current: idx, total, input, url: input, serviceName: service, status: "processing" });
        try {
          const astRes = await addSingleTab({
            urlOrId: input, serviceName: service, count,
            templateId: templateId || cfg.templateId,
            folderId: folderId || cfg.folderId,
            nameMap: cfg.nameMap,
            log: (lvl, msg) => console.log(`[Tool-AST] [${lvl.toUpperCase()}] ${msg}`)
          });
          result.status = astRes.alreadyExists ? "already_exists" : "success";
          result.sheetTitle = astRes.sheetTitle;
          result.fileId = astRes.fileId;
          result.fileUrl = astRes.fileUrl;
          send({ type: "progress", current: idx, total, input, url: input, serviceName: service, status: result.status, fileUrl: result.fileUrl, sheetTitle: result.sheetTitle });
        } catch (err) {
          result.status = "error";
          result.error = err.message;
          send({ type: "progress", current: idx, total, input, url: input, serviceName: service, status: "error", error: err.message });
          console.error(`[AddSingleTab] Lỗi ${input} - ${service}:`, err.message);
        }
        results.push(result);
      }
    }
    send({ type: "done", results, totalProcessed: results.length });
  } catch (err) {
    send({ type: "error", error: err.message });
    console.error("[AddSingleTab]", err);
  }
  res.end();
});

// ===== POST /api/tools/insert-email =====
// SSE streaming
router.post("/insert-email", async (req, res) => {
  const {
    urls,
    emailText,
    entityMode = "One",
    defaultRecovery = "ilerarrewj7765754@hotmail.com",
    folderId,
    fillMode = "1-1",
    setsPerEmail = 2
  } = req.body;

  if (!urls || !emailText) {
    return res.status(400).json({ error: "Vui lòng nhập đầy đủ Danh sách URL và Nội dung Email." });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const cfg = loadConfig();
    const urlList = (Array.isArray(urls) ? urls : urls.split("\n")).map(u => u.trim()).filter(Boolean);
    const emailLines = emailText.split("\n").map(l => l.trim()).filter(Boolean);
    const parsedEmails = emailLines.map(line => {
      const parts = line.split(/\t+|\s{2,}/).map(p => p.trim());
      return { email: parts[0] || "", pass: parts[1] || "", appPassword: parts[2] || "", twoFA: parts[3] || "", recoveryEmail: parts[4] || defaultRecovery };
    });

    if (parsedEmails.length === 0) {
      throw new Error("Không có dòng email nào hợp lệ!");
    }

    const { resolveSpreadsheetId } = require("../core/processor");
    const { batchWriteValues } = require("../services/sheets.service");
    const targetFolderId = folderId || cfg.folderId;

    const total = urlList.length;
    const n = Math.max(1, parseInt(setsPerEmail, 10) || 2);

    const results = [];
    send({ type: "start", total });

    const emailUsageMap = {};

    for (let i = 0; i < total; i++) {
      const url = urlList[i];
      let mailInfo;

      if (fillMode === "all_same") {
        mailInfo = parsedEmails[0];
      } else if (fillMode === "custom_n") {
        const mailIndex = Math.floor(i / n);
        mailInfo = parsedEmails[mailIndex % parsedEmails.length];
      } else {
        // "1-1" default
        mailInfo = parsedEmails[i % parsedEmails.length];
      }

      let currentEntityMode = entityMode;
      if (fillMode === "custom_n" || fillMode === "all_same") {
        const count = emailUsageMap[mailInfo.email] || 0;
        currentEntityMode = count === 0 ? "One" : "Many";
        emailUsageMap[mailInfo.email] = count + 1;
      }

      const itemResult = { url, email: mailInfo.email, status: "pending" };
      send({ type: "progress", current: i + 1, total, url, email: mailInfo.email, status: "processing" });

      try {
        const spreadsheetId = await resolveSpreadsheetId(url, targetFolderId);

        const values = [
          [mailInfo.email],         // C11: GMAIL
          [currentEntityMode],      // C12: ENTITY EMAIL (One/Many)
          [mailInfo.pass],          // C13: PASS
          [mailInfo.appPassword],   // C14: APP PASSWORD
          [mailInfo.twoFA],         // C15: 2FA
          [mailInfo.recoveryEmail]  // C16: RECOVERY EMAIL
        ];

        await batchWriteValues(spreadsheetId, [
          {
            range: "THÔNG TIN!C11:C16",
            values: values
          }
        ], "USER_ENTERED");

        itemResult.status = "success";
        itemResult.fileId = spreadsheetId;
        itemResult.fileUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
        send({ type: "progress", current: i + 1, total, url, email: mailInfo.email, status: "success", fileUrl: itemResult.fileUrl });
      } catch (err) {
        itemResult.status = "error";
        itemResult.error = err.message;
        send({ type: "progress", current: i + 1, total, url, email: mailInfo.email, status: "error", error: err.message });
        console.error(`[InsertEmail] Lỗi URL ${url}:`, err.message);
      }

      results.push(itemResult);
    }

    send({ type: "done", results, totalProcessed: results.length });
  } catch (err) {
    send({ type: "error", error: err.message });
    console.error("[InsertEmail]", err);
  }
  res.end();
});

// ===== POST /api/tools/insert-target-url =====
// SSE streaming - tìm file Sheet và điền B1 (TARGET)
router.post("/insert-target-url", async (req, res) => {
  const { urls, folderId } = req.body;

  if (!urls) {
    return res.status(400).json({ error: "Vui lòng nhập danh sách URL." });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const cfg = loadConfig();
    const urlList = (Array.isArray(urls) ? urls : urls.split("\n")).map(u => u.trim()).filter(Boolean);
    const { resolveSpreadsheetId } = require("../core/processor");
    const { batchWriteValues } = require("../services/sheets.service");
    const targetFolderId = folderId || cfg.folderId;
    const total = urlList.length;
    const results = [];

    send({ type: "start", total });

    for (let i = 0; i < total; i++) {
      const url = urlList[i];
      const itemResult = { url, status: "pending" };
      send({ type: "progress", current: i + 1, total, url, status: "processing" });
      try {
        const spreadsheetId = await resolveSpreadsheetId(url, targetFolderId);
        await batchWriteValues(spreadsheetId, [{ range: "THÔNG TIN!B1", values: [[url]] }], "USER_ENTERED");
        itemResult.status = "success";
        itemResult.fileId = spreadsheetId;
        itemResult.fileUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
        send({ type: "progress", current: i + 1, total, url, status: "success", fileUrl: itemResult.fileUrl });
      } catch (err) {
        itemResult.status = "error";
        itemResult.error = err.message;
        send({ type: "progress", current: i + 1, total, url, status: "error", error: err.message });
        console.error(`[InsertTargetUrl] Lỗi ${url}:`, err.message);
      }
      results.push(itemResult);
    }
    send({ type: "done", results, totalProcessed: results.length });
  } catch (err) {
    send({ type: "error", error: err.message });
    console.error("[InsertTargetUrl]", err);
  }
  res.end();
});

// ===== POST /api/tools/scan-report-drive =====
router.post("/scan-report-drive", async (req, res) => {
  try {
    const { reportFolderInput, targetFolderId } = req.body;
    const { scanReportFolder } = require("../services/pushReportDrive.service");
    const result = await scanReportFolder({ reportFolderInput, targetFolderId });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error("[ScanReportDrive] Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ===== POST /api/tools/push-report-drive =====
// SSE streaming
router.post("/push-report-drive", async (req, res) => {
  const { reportFolderInput, targetFolderId, serviceName = "Entity", items: clientItems } = req.body;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const XLSX = require("xlsx");
    const { google } = require("googleapis");
    const { getAuthClient } = require("../services/auth.service");
    const { loadConfig } = require("../config/settings");
    const { scanReportFolder, fillReportIntoSheet } = require("../services/pushReportDrive.service");

    const cfg = loadConfig();
    const targetTabPrefix = (cfg.nameMap && cfg.nameMap[serviceName]) || serviceName.toUpperCase() || "ENTITY";

    let itemsToProcess = [];
    if (Array.isArray(clientItems) && clientItems.length > 0) {
      itemsToProcess = clientItems.filter(i => i.matchedSheetId);
    } else {
      const scanResult = await scanReportFolder({ reportFolderInput, targetFolderId });
      itemsToProcess = scanResult.items.filter(i => i.status === "matched" && i.matchedSheetId);
    }

    if (itemsToProcess.length === 0) {
      send({ type: "error", error: "Không có file report nào được khớp với Google Sheet đích để đẩy dữ liệu." });
      res.end();
      return;
    }

    const auth = await getAuthClient();
    const drive = google.drive({ version: "v3", auth });
    const sheets = google.sheets({ version: "v4", auth });

    const total = itemsToProcess.length;
    const results = [];
    send({ type: "start", total });

    for (let i = 0; i < total; i++) {
      const item = itemsToProcess[i];
      const itemResult = {
        fileName: item.fileName,
        sheetName: item.matchedSheetName,
        sheetUrl: item.matchedSheetUrl,
        status: "pending"
      };

      send({
        type: "progress",
        current: i + 1,
        total,
        url: item.matchedSheetUrl,
        input: item.fileName,
        serviceName,
        status: "processing"
      });

      try {
        // 1. Tải file từ Drive
        const fileRes = await drive.files.get(
          { fileId: item.fileId, alt: "media" },
          { responseType: "arraybuffer" }
        );

        // 2. Parse file Excel
        const wb = XLSX.read(fileRes.data, { type: "buffer" });
        const sheetName = wb.SheetNames[0];
        const sheet = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        // 3. Điền vào tab tương ứng trong Sheet
        const fillRes = await fillReportIntoSheet(
          sheets,
          item.matchedSheetId,
          targetTabPrefix,
          rows,
          (lvl, msg) => console.log(`[PushReportDrive] [${lvl}] ${msg}`)
        );

        itemResult.status = "success";
        itemResult.rows = fillRes.rowCount;
        itemResult.sheetTitle = fillRes.actualTitle;

        send({
          type: "progress",
          current: i + 1,
          total,
          url: item.matchedSheetUrl,
          fileUrl: item.matchedSheetUrl,
          input: `${item.fileName} (${fillRes.rowCount} dòng)`,
          serviceName,
          sheetTitle: fillRes.actualTitle,
          status: "success"
        });
      } catch (err) {
        itemResult.status = "error";
        itemResult.error = err.message;
        send({
          type: "progress",
          current: i + 1,
          total,
          url: item.matchedSheetUrl,
          fileUrl: item.matchedSheetUrl,
          input: item.fileName,
          serviceName,
          status: "error",
          error: err.message
        });
        console.error(`[PushReportDrive] Lỗi file ${item.fileName}:`, err.message);
      }

      results.push(itemResult);
      await new Promise(r => setTimeout(r, 200));
    }

    send({ type: "done", results, totalProcessed: results.length });
  } catch (err) {
    send({ type: "error", error: err.message });
    console.error("[PushReportDrive]", err);
  }
  res.end();
});

module.exports = router;
