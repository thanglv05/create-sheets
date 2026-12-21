const XLSX = require("xlsx");
const { google } = require("googleapis");
const { getAuthClient } = require("./auth.service");
const { loadConfig } = require("../config/settings");

function extractFolderId(input) {
  if (!input) return "";
  input = input.trim();
  const match = input.match(/folders\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  return input;
}

function norm(str) {
  if (!str) return "";
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Thuật toán ghép nối thông minh giữa prefix file Excel và tên Google Sheet đích
 */
function smartMatchSheet(prefix, sheets) {
  const pNorm = norm(prefix);
  if (!pNorm) return null;

  // 1. So khớp trực tiếp chuỗi không dấu/ký tự đặc biệt trong tên sheet
  // Ví dụ: "xehyundai" nằm trong "giaphatbatterycomacquyxehyundai"
  for (const sheet of sheets) {
    const sNorm = norm(sheet.name);
    if (sNorm.includes(pNorm)) {
      return sheet;
    }
  }

  // 2. Tách từ khóa sau tiền tố thường gặp ("tuongphatda", "tuongphat", "tuong", "quanam")
  const keyword = prefix
    .replace(/^tuongphatda/i, "")
    .replace(/^tuongphat/i, "")
    .replace(/^tuong/i, "")
    .replace(/^quanam/i, "");

  // Bảng ánh xạ viết tắt tiếng Việt thường gặp trong tên URL slug
  const ABBR_MAP = {
    dt: "dongthap",
    bent: "bentre",
    bentre: "bentre",
    kiengian: "kiengiang",
    tiengian: "tiengiang",
    diatangb: "diatang",
    quandung: "dung",
    taigia: "thotaigia",
  };

  const expanded = ABBR_MAP[keyword.toLowerCase()] || keyword;
  const expNorm = norm(expanded);

  if (expNorm.length >= 3) {
    for (const sheet of sheets) {
      const sNorm = norm(sheet.name);
      if (sNorm.includes(expNorm)) {
        return sheet;
      }
    }
  }

  // 3. Fallback: Nếu keyword gốc dài >= 4 ký tự
  const kwNorm = norm(keyword);
  if (kwNorm.length >= 4) {
    for (const sheet of sheets) {
      const sNorm = norm(sheet.name);
      if (sNorm.includes(kwNorm)) {
        return sheet;
      }
    }
  }

  return null;
}

/**
 * Quét thư mục Report trên Drive và đối soát với danh sách Google Sheets trong thư mục đích
 */
async function scanReportFolder({ reportFolderInput, targetFolderId }) {
  const cfg = loadConfig();
  const folderReportId = extractFolderId(reportFolderInput);
  if (!folderReportId) throw new Error("Chưa nhập Link hoặc ID Thư mục Report");

  const destFolderId = targetFolderId || cfg.folderId;
  const auth = await getAuthClient();
  const drive = google.drive({ version: "v3", auth });

  // 1. Quét toàn bộ file trong thư mục Report
  const reportRes = await drive.files.list({
    q: `'${folderReportId}' in parents and trashed=false`,
    fields: "files(id, name, mimeType, size)",
    pageSize: 1000,
    orderBy: "name asc",
  });
  const reportFiles = reportRes.data.files || [];

  // 2. Quét danh sách Google Sheets trong thư mục đích
  const sheetsRes = await drive.files.list({
    q: `'${destFolderId}' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
    fields: "files(id, name)",
    pageSize: 1000,
  });
  const sheets = sheetsRes.data.files || [];

  // 3. Khớp từng file
  const items = reportFiles.map((rf) => {
    // Tách prefix: ví dụ "tuonglongan_backlink-entity-41173542.xlsx" -> "tuonglongan"
    const prefix = rf.name
      .replace(/_backlink-entity-.*$/i, "")
      .replace(/\.xlsx$/i, "")
      .replace(/\.csv$/i, "")
      .trim();

    const matched = smartMatchSheet(prefix, sheets);

    return {
      fileId: rf.id,
      fileName: rf.name,
      fileSize: rf.size ? parseInt(rf.size, 10) : 0,
      prefix,
      matchedSheetId: matched ? matched.id : null,
      matchedSheetName: matched ? matched.name : null,
      matchedSheetUrl: matched ? `https://docs.google.com/spreadsheets/d/${matched.id}` : null,
      status: matched ? "matched" : "unmatched",
    };
  });

  const matchedCount = items.filter((i) => i.status === "matched").length;

  return {
    reportFolderId: folderReportId,
    targetFolderId: destFolderId,
    totalFiles: items.length,
    matchedCount,
    unmatchedCount: items.length - matchedCount,
    items,
  };
}

/**
 * Điền nội dung Excel vào tab tương ứng trong Google Sheet
 */
async function fillReportIntoSheet(sheets, spreadsheetId, targetTabPrefix, rows, log = () => {}) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });

  // Tìm tab bắt đầu bằng targetTabPrefix (mặc định ENTITY)
  let sheetObj = meta.data.sheets.find((s) =>
    s.properties.title.toUpperCase().startsWith(targetTabPrefix.toUpperCase())
  );

  let actualTitle = "";

  if (!sheetObj) {
    // Nếu chưa có tab, tạo tab mới
    actualTitle = targetTabPrefix.toUpperCase();
    log("info", `  ➕ Tab "${actualTitle}" chưa tồn tại, đang tạo mới...`);
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: {
                title: actualTitle,
              },
            },
          },
        ],
      },
    });
  } else {
    actualTitle = sheetObj.properties.title;
  }

  log("info", `  📝 Ghi dữ liệu vào tab: "${actualTitle}"`);

  // Clear nội dung cũ
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `'${actualTitle}'`,
  });

  // Ghi dữ liệu mới bắt đầu từ A1
  if (rows && rows.length > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${actualTitle}'!A1`,
      valueInputOption: "RAW",
      requestBody: { values: rows },
    });
  }

  return { actualTitle, rowCount: rows.length };
}

module.exports = {
  extractFolderId,
  smartMatchSheet,
  scanReportFolder,
  fillReportIntoSheet,
};

