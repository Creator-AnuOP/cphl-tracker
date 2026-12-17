/**
 * CPHL Tracker v2 — Google Apps Script Backend
 * Sheet: JNU MA Philosophy — Master Tracker (1589kBzismUDYK-pDPDOSYH39_F81QzVoL4Mp5i1bEO4)
 * DayFlow Sheet: 1fk2W-EsGgjxD4KTOhpiWzBKCLr4y9Wx5eNaUs2RGL6c
 *
 * IMPORTANT (Galaxy Tab S9 FE): Deploy using Firefox Desktop Site to avoid Chrome multi-account OAuth bug.
 * Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone.
 */

const SECRET_KEY = "cphl-2027";
const DAYFLOW_SHEET_ID = "1fk2W-EsGgjxD4KTOhpiWzBKCLr4y9Wx5eNaUs2RGL6c";

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheetToObjects(ss, tabName) {
  const sh = ss.getSheetByName(tabName);
  if (!sh) return [];
  const vals = sh.getDataRange().getDisplayValues();
  if (vals.length < 2) return [];
  const headers = vals[0].map(h => String(h).trim());
  const out = [];
  for (let i = 1; i < vals.length; i++) {
    const row = vals[i];
    if (!row[0]) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      let v = row[idx];
      if (v === "TRUE" || v === "true") v = true;
      else if (v === "FALSE" || v === "false") v = false;
      else if (/^(credits|part_order|unit_order|unit_revisions|topic_revisions|reading_revisions)$/.test(h)) {
        v = Number(v || 0);
      }
      obj[h] = v;
    });
    out.push(obj);
  }
  return out;
}

function upsertRow(ss, tabName, idCol, rowObj) {
  const sh = ss.getSheetByName(tabName);
  if (!sh) throw new Error("Missing tab: " + tabName);
  const vals = sh.getDataRange().getValues();
  const headers = vals[0].map(h => String(h).trim());
  const idIdx = headers.indexOf(idCol);
  if (idIdx < 0) throw new Error("Missing idCol: " + idCol);

  let targetRow = -1;
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][idIdx]) === String(rowObj[idCol])) {
      targetRow = i + 1;
      break;
    }
  }
  const newRow = headers.map(h => (rowObj[h] === undefined || rowObj[h] === null) ? "" : rowObj[h]);
  if (targetRow === -1) {
    targetRow = sh.getLastRow() + 1;
  }
  const range = sh.getRange(targetRow, 1, 1, headers.length);
  // Keep date/history columns strictly Plain Text (@) so Sheets never corrupts ISO dates
  headers.forEach((h, idx) => {
    if (/date|history|revised/i.test(h)) {
      sh.getRange(targetRow, idx + 1).setNumberFormat("@");
    }
  });
  range.setValues([newRow]);
}

function doGet(e) {
  try {
    const key = (e && e.parameter && e.parameter.key) || "";
    if (key !== SECRET_KEY) return jsonOut({ ok: false, error: "Invalid key" });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    return jsonOut({
      ok: true,
      schema_version: "2.0",
      courses: sheetToObjects(ss, "CPHL_Courses"),
      parts: sheetToObjects(ss, "CPHL_Parts"),
      units: sheetToObjects(ss, "CPHL_Units"),
      topics: sheetToObjects(ss, "CPHL_Topics"),
      readings: sheetToObjects(ss, "CPHL_Readings")
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    if (body.key !== SECRET_KEY) return jsonOut({ ok: false, error: "Invalid key" });
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (body.action === "saveUnit") {
      upsertRow(ss, "CPHL_Units", "unit_id", body.row);
      return jsonOut({ ok: true });
    }
    if (body.action === "saveTopic") {
      upsertRow(ss, "CPHL_Topics", "topic_id", body.row);
      return jsonOut({ ok: true });
    }
    if (body.action === "saveReading") {
      upsertRow(ss, "CPHL_Readings", "reading_id", body.row);
      return jsonOut({ ok: true });
    }
    if (body.action === "upsertDayFlowTask" || body.action === "addToDayFlow") {
      const df = SpreadsheetApp.openById(DAYFLOW_SHEET_ID);
      const tSheet = df.getSheetByName("Tasks") || df.getSheets()[0];
      const vals = tSheet.getDataRange().getValues();
      const tid = body.task_id || ("CPHL-" + Date.now().toString().slice(-6));
      let rowNum = -1;
      for (let i = 1; i < vals.length; i++) {
        if (String(vals[i][0]) === String(tid)) { rowNum = i + 1; break; }
      }
      if (rowNum === -1) rowNum = tSheet.getLastRow() + 1;
      // Keep due_date column (col 5) Plain Text so ISO dates are never corrupted
      tSheet.getRange(rowNum, 5).setNumberFormat("@");
      tSheet.getRange(rowNum, 1, 1, 7).setValues([[
        tid,
        body.title || "CPHL Study Task",
        body.category || "JNU Studies",
        body.priority || "High",
        body.due_date || "",
        body.status || "Pending",
        "Synced from CPHL Tracker v2.1"
      ]]);
      return jsonOut({ ok: true, task_id: tid });
    }
    return jsonOut({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
