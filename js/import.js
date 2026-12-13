(function attachImportModule(global) {
  "use strict";

  const MucGame = (global.MucGame = global.MucGame || {});

  const HEADER_KEYWORDS = new Set([
    "stt",
    "so thu tu",
    "ho ten",
    "ho va ten",
    "ho dem",
    "ho",
    "ten",
    "hoc sinh",
    "ten hoc sinh",
    "name",
    "full name",
    "student",
    "student name",
    "cau hoi",
    "noi dung",
    "thu thach",
    "question",
  ]);

  function normalizeHeader(text) {
    return String(text || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/\s+/g, " ");
  }

  function isNumericCell(val) {
    return /^\d+([.,]\d+)?$/.test(String(val || "").trim());
  }

  function columnLettersToIndex(letters) {
    let idx = 0;
    for (let i = 0; i < letters.length; i += 1) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  }

  /**
   * Parses CSV / TSV lines with quoted-field support and auto-detected delimiter.
   */
  function parseDelimitedText(rawText) {
    const cleaned = String(rawText || "").replace(/^\uFEFF/, "");
    const sampleLines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 5);
    const sample = sampleLines.join("\n");

    const tabCount = (sample.match(/\t/g) || []).length;
    const semiCount = (sample.match(/;/g) || []).length;
    const commaCount = (sample.match(/,/g) || []).length;

    let delimiter = ",";
    if (tabCount >= semiCount && tabCount >= commaCount && tabCount > 0) {
      delimiter = "\t";
    } else if (semiCount > commaCount) {
      delimiter = ";";
    }

    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < cleaned.length; i += 1) {
      const ch = cleaned[i];
      const next = cleaned[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = "";
        i += 1;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }

    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      rows.push(row);
    }

    return rows.filter((r) => r.some((val) => val.length > 0));
  }

  function parseRangeRef(ref) {
    const match = String(ref || "").match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/i);
    if (!match) return null;
    return {
      c1: columnLettersToIndex(match[1].toUpperCase()),
      r1: Number(match[2]) - 1,
      c2: columnLettersToIndex(match[3].toUpperCase()),
      r2: Number(match[4]) - 1,
    };
  }

  function joinNonEmptyParts(row, startCol, endCol) {
    const parts = [];
    for (let c = startCol; c <= endCol; c += 1) {
      const val = (row[c] || "").trim();
      if (val) parts.push(val);
    }
    return parts.join(" ");
  }

  function hasTextDataInColumn(dataRows, colIdx) {
    let textCount = 0;
    const sampleLimit = Math.min(dataRows.length, 15);
    for (let r = 0; r < sampleLimit; r += 1) {
      const val = (dataRows[r][colIdx] || "").trim();
      if (val && !isNumericCell(val)) {
        textCount += 1;
      }
    }
    return textCount > 0;
  }

  /**
   * Detects the primary text column (e.g., "Họ và tên", merged "Tên" across B:C, or "Họ" + "Tên").
   */
  function extractEntriesFromRows(rows, mode, merges) {
    if (!Array.isArray(rows) || rows.length === 0) return [];

    const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    if (maxCols === 0) return [];

    // Locate header row within the first 4 rows (handles optional sheet title banner above headers).
    let headerRowIdx = -1;
    const scanLimit = Math.min(rows.length, 4);
    for (let r = 0; r < scanLimit; r += 1) {
      const norm = rows[r].map(normalizeHeader);
      if (norm.some((cell) => HEADER_KEYWORDS.has(cell))) {
        headerRowIdx = r;
        break;
      }
    }

    const hasHeader = headerRowIdx !== -1;
    const startIdx = hasHeader ? headerRowIdx + 1 : 0;
    const dataRows = rows.slice(startIdx);
    if (dataRows.length === 0) return [];

    if (mode !== "questions" && hasHeader) {
      const headerNorm = rows[headerRowIdx].map(normalizeHeader);
      const headerSourceRowIdx = rows[headerRowIdx]._sheetRowIdx ?? headerRowIdx;

      // 1. Combined "Họ" / "Họ đệm" + "Tên" columns when both headers are explicitly present.
      const lastIdx = headerNorm.findIndex((h) => h === "ho" || h === "ho dem");
      const firstIdx = headerNorm.findIndex((h) => h === "ten" || h === "name");
      if (lastIdx !== -1 && firstIdx !== -1 && lastIdx !== firstIdx) {
        return dataRows
          .map((r) => `${(r[lastIdx] || "").trim()} ${(r[firstIdx] || "").trim()}`.trim())
          .filter(Boolean);
      }

      // 2. Single or merged name header ("Họ và tên", "Tên" merged over B1:C1, etc.)
      const nameIdx = headerNorm.findIndex(
        (h) =>
          h === "ho va ten" ||
          h === "ho ten" ||
          h === "ten" ||
          h === "name" ||
          h === "full name" ||
          h === "student name" ||
          h === "hoc sinh" ||
          h === "ten hoc sinh"
      );

      if (nameIdx !== -1) {
        let endCol = nameIdx;

        // Check explicit XLSX merged header range (e.g. B1:C1).
        if (Array.isArray(merges)) {
          const mergedHeader = merges.find(
            (m) => m.r1 <= headerSourceRowIdx && m.r2 >= headerSourceRowIdx && m.c1 === nameIdx && m.c2 > nameIdx
          );
          if (mergedHeader) {
            endCol = mergedHeader.c2;
          }
        }

        // Fallback for CSV/TSV/pasted merged cells where adjacent header cells are blank but hold text names.
        if (endCol === nameIdx) {
          while (
            endCol + 1 < maxCols &&
            !headerNorm[endCol + 1] &&
            hasTextDataInColumn(dataRows, endCol + 1)
          ) {
            endCol += 1;
          }
        }

        return dataRows
          .map((r) => joinNonEmptyParts(r, nameIdx, endCol))
          .filter((val) => val.length > 0 && !isNumericCell(val));
      }
    }

    // Fallback: pick the column with the most non-empty non-numeric text entries.
    let bestCol = 0;
    let bestScore = -1;

    for (let col = 0; col < maxCols; col += 1) {
      let score = 0;
      for (let r = 0; r < dataRows.length; r += 1) {
        const val = (dataRows[r][col] || "").trim();
        if (!val) continue;
        score += isNumericCell(val) ? 0.1 : 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }

    const nonMergeValues = new Set(["nam", "nu", "male", "female", "x", "co", "vang"]);
    const nextColSamples = bestCol + 1 < maxCols
      ? dataRows.slice(0, 15).map((r) => (r[bestCol + 1] || "").trim()).filter(Boolean)
      : [];
    const shouldMergeAdjacent =
      mode !== "questions" &&
      !hasHeader &&
      bestCol + 1 < maxCols &&
      nextColSamples.length > 0 &&
      nextColSamples.every(
        (v) => /^[\p{L}'.-]+$/u.test(v) && !nonMergeValues.has(normalizeHeader(v))
      );

    return dataRows
      .map((r) => (shouldMergeAdjacent ? joinNonEmptyParts(r, bestCol, bestCol + 1) : (r[bestCol] || "").trim()))
      .filter((val) => val.length > 0 && !(mode !== "questions" && isNumericCell(val)));
  }

  /**
   * Inflates raw DEFLATE bytes using browser-native DecompressionStream.
   */
  async function inflateRaw(compressedBytes) {
    if (typeof global.DecompressionStream !== "function") {
      throw new Error("Trình duyệt chưa hỗ trợ giải nén .xlsx trực tiếp. Hãy lưu sang .csv hoặc copy-dán từ Excel.");
    }
    const stream = new global.Blob([compressedBytes]).stream().pipeThrough(new global.DecompressionStream("deflate-raw"));
    const buf = await new global.Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  /**
   * Reads files needed for XLSX parsing from a ZIP byte array using its Central Directory.
   */
  async function readZipEntries(buffer, targetPredicate) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);

    let eocdOffset = -1;
    const minOffset = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error("File .xlsx không hợp lệ hoặc bị hỏng cấu trúc ZIP.");
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);

    const decoder = new global.TextDecoder("utf-8");
    const files = {};
    let ptr = cdOffset;

    for (let i = 0; i < totalEntries && ptr + 46 <= bytes.length; i += 1) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;

      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);
      const fileName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

      ptr += 46 + nameLen + extraLen + commentLen;

      if (!targetPredicate(fileName)) continue;
      if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressed = bytes.subarray(dataStart, dataStart + compSize);

      if (method === 0) {
        files[fileName] = decoder.decode(compressed);
      } else if (method === 8) {
        const plain = await inflateRaw(compressed);
        files[fileName] = decoder.decode(plain);
      }
    }

    return files;
  }

  function parseSharedStringsXml(xmlText) {
    if (!xmlText) return [];
    const doc = new global.DOMParser().parseFromString(xmlText, "application/xml");
    const siNodes = Array.from(doc.getElementsByTagName("si"));
    return siNodes.map((si) => {
      const tNodes = Array.from(si.getElementsByTagName("t"));
      return tNodes.map((t) => t.textContent || "").join("");
    });
  }

  function parseWorksheetXml(xmlText, sharedStrings) {
    const doc = new global.DOMParser().parseFromString(xmlText, "application/xml");
    const mergeNodes = Array.from(doc.getElementsByTagName("mergeCell"));
    const merges = mergeNodes.map((m) => parseRangeRef(m.getAttribute("ref"))).filter(Boolean);

    const rowNodes = Array.from(doc.getElementsByTagName("row"));
    const rows = [];

    rowNodes.forEach((rowNode) => {
      const sheetRowAttr = Number(rowNode.getAttribute("r"));
      const cells = Array.from(rowNode.getElementsByTagName("c"));
      const rowValues = [];

      cells.forEach((cellNode, fallbackIdx) => {
        const ref = cellNode.getAttribute("r") || "";
        const colMatch = ref.match(/^([A-Z]+)\d+$/i);
        const colIdx = colMatch ? columnLettersToIndex(colMatch[1].toUpperCase()) : fallbackIdx;
        const type = cellNode.getAttribute("t") || "";

        let val = "";
        if (type === "inlineStr") {
          val = Array.from(cellNode.getElementsByTagName("t"))
            .map((n) => n.textContent || "")
            .join("");
        } else {
          const vNode = cellNode.getElementsByTagName("v")[0];
          const raw = vNode ? vNode.textContent || "" : "";
          if (type === "s") {
            val = sharedStrings[Number(raw)] || "";
          } else {
            val = raw;
          }
        }

        rowValues[colIdx] = val.trim();
      });

      if (rowValues.some((v) => v && v.length > 0)) {
        const normalizedRow = Array.from(rowValues, (v) => v || "");
        if (Number.isFinite(sheetRowAttr) && sheetRowAttr > 0) {
          normalizedRow._sheetRowIdx = sheetRowAttr - 1;
        }
        rows.push(normalizedRow);
      }
    });

    return { rows, merges };
  }

  /**
   * Parses an uploaded File (.xlsx, .csv, .txt) into clean string entries.
   */
  async function parseFile(file, mode) {
    if (!file) {
      throw new Error("Chưa chọn file để tải lên.");
    }

    const fileName = file.name || "danh-sach";
    const lower = fileName.toLowerCase();

    if (lower.endsWith(".xls")) {
      throw new Error("Định dạng .xls cũ (Excel 97-2003) chưa hỗ trợ trực tiếp. Hãy lưu lại dưới dạng .xlsx hoặc .csv rồi tải lên!");
    }

    if (lower.endsWith(".xlsx")) {
      const buffer = await file.arrayBuffer();
      const entries = await readZipEntries(buffer, (name) => {
        return name === "xl/sharedStrings.xml" || /^xl\/worksheets\/sheet\d+\.xml$/i.test(name);
      });

      const sheetNames = Object.keys(entries)
        .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

      if (sheetNames.length === 0) {
        throw new Error("Không tìm thấy sheet dữ liệu trong file Excel.");
      }

      const sharedStrings = parseSharedStringsXml(entries["xl/sharedStrings.xml"]);
      for (let i = 0; i < sheetNames.length; i += 1) {
        const parsedSheet = parseWorksheetXml(entries[sheetNames[i]], sharedStrings);
        const extracted = extractEntriesFromRows(parsedSheet.rows, mode, parsedSheet.merges);
        if (extracted.length > 0) {
          return { entries: extracted, fileName };
        }
      }

      return { entries: [], fileName };
    }

    if (lower.endsWith(".csv") || lower.endsWith(".tsv") || lower.endsWith(".txt")) {
      const text = await file.text();
      if (lower.endsWith(".txt") && !text.includes("\t")) {
        const lines = text
          .replace(/^\uFEFF/, "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        return { entries: lines, fileName };
      }
      const rows = parseDelimitedText(text);
      return {
        entries: extractEntriesFromRows(rows, mode),
        fileName,
      };
    }

    throw new Error("Định dạng không hỗ trợ. Vui lòng chọn file .xlsx, .csv hoặc .txt.");
  }

  /**
   * Cleans pasted multi-column Excel/tabbed text if tabs or CSV delimiters are detected.
   */
  function parseInputText(rawText, mode) {
    const text = String(rawText || "").replace(/^\uFEFF/, "");
    if (text.includes("\t")) {
      return extractEntriesFromRows(parseDelimitedText(text), mode);
    }
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  MucGame.Import = {
    parseFile,
    parseDelimitedText,
    extractEntriesFromRows,
    parseInputText,
  };
})(window);
