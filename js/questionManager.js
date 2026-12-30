/**
 * QuestionManager - Quản lý ngân hàng câu hỏi, nhập từ file (.docx, .pdf, .xlsx, .csv, .txt, .json),
 * phân loại mức độ Nhận biết / Thông hiểu / Vận dụng cho từng màn (1..5),
 * và hiển thị hộp thoại câu hỏi trong game.
 */
(function (global) {
    'use strict';

    var STORAGE_QUESTIONS_KEY = 'tholan_question_bank_v1';
    var STORAGE_SETTINGS_KEY = 'tholan_level_settings_v1';

    var DIFFICULTY_LABELS = {
        nb: 'Nhận biết',
        th: 'Thông hiểu',
        vd: 'Vận dụng'
    };

    var DEFAULT_LEVEL_MATRIX = {
        1: { nb: 3, th: 2, vd: 0 },
        2: { nb: 2, th: 2, vd: 1 },
        3: { nb: 2, th: 2, vd: 1 },
        4: { nb: 1, th: 2, vd: 2 },
        5: { nb: 1, th: 2, vd: 2 }
    };

    var DEFAULT_QUESTIONS = [
        {
            id: 'def-1',
            level: 0,
            difficulty: 'nb',
            question: 'Hệ điều hành nào được phát triển từ mã nguồn mở và ra mắt lần đầu năm 1991?',
            options: ['Windows', 'Linux', 'macOS', 'Android'],
            answer: 'B'
        },
        {
            id: 'def-2',
            level: 0,
            difficulty: 'th',
            question: 'Chức năng chính của hệ điều hành là gì?',
            options: [
                'Quản lý các thiết bị của hệ thống',
                'Soạn thảo văn bản và duyệt web',
                'Tạo giao diện trung gian giữa phần mềm và phần cứng',
                'Viết chương trình bằng ngôn ngữ Python'
            ],
            answer: 'C'
        },
        {
            id: 'def-3',
            level: 0,
            difficulty: 'nb',
            question: 'Hệ soạn thảo văn bản là một phần mềm ứng dụng cho phép thực hiện?',
            options: [
                'Nhập văn bản',
                'Sửa đổi, trình bày văn bản, kết hợp với các văn bản khác',
                'Lưu trữ và in văn bản',
                'Các ý trên đều đúng'
            ],
            answer: 'D'
        },
        {
            id: 'def-4',
            level: 0,
            difficulty: 'nb',
            question: 'Chức năng chính của phần mềm trình chiếu là gì?',
            options: [
                'Tạo các bài trình chiếu',
                'Trình chiếu các trang của bài trình chiếu',
                'Soạn thảo văn bản',
                'Câu A và B đúng'
            ],
            answer: 'D'
        },
        {
            id: 'def-5',
            level: 0,
            difficulty: 'th',
            question: 'Thông số kĩ thuật của CPU gồm những yếu tố nào?',
            options: [
                'Tốc độ xung nhịp và số lượng nhân',
                'Dung lượng và loại ổ cứng',
                'Độ phân giải và kích thước màn hình',
                'Hệ điều hành và RAM'
            ],
            answer: 'A'
        },
        {
            id: 'def-6',
            level: 0,
            difficulty: 'nb',
            question: 'RAM là viết tắt của cụm từ nào sau đây?',
            options: [
                'Read Access Memory',
                'Random Access Memory',
                'Run Application Memory',
                'Rapid Action Module'
            ],
            answer: 'B'
        },
        {
            id: 'def-7',
            level: 0,
            difficulty: 'nb',
            question: 'Thiết bị nào sau đây là thiết bị ra (Output device)?',
            options: ['Bàn phím', 'Chuột máy tính', 'Màn hình', 'Máy quét (Scanner)'],
            answer: 'C'
        },
        {
            id: 'def-8',
            level: 0,
            difficulty: 'th',
            question: 'Phần mềm nguồn mở (Open Source Software) có đặc điểm nào sau đây?',
            options: [
                'Luôn phải trả phí bản quyền cao',
                'Không được phép chỉnh sửa mã nguồn',
                'Công khai mã nguồn, cho phép xem, sửa đổi và phân phối lại',
                'Chỉ chạy được trên hệ điều hành Windows'
            ],
            answer: 'C'
        },
        {
            id: 'def-9',
            level: 0,
            difficulty: 'vd',
            question: 'Khi cần soạn báo cáo có bảng biểu và trình chiếu trước lớp, cặp phần mềm nào phù hợp nhất?',
            options: ['Word và PowerPoint', 'Paint và Calculator', 'Notepad và WinRAR', 'Unikey và Chrome'],
            answer: 'A'
        },
        {
            id: 'def-10',
            level: 0,
            difficulty: 'vd',
            question: 'Để truy cập trang web ngân hàng an toàn trên Internet, nên kiểm tra giao thức nào ở thanh địa chỉ?',
            options: ['FTP', 'SMTP', 'HTTPS', 'POP3'],
            answer: 'C'
        }
    ];

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function generateId() {
        return 'q-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function normalizeDifficulty(raw) {
        if (raw === undefined || raw === null || raw === '') return 'nb';
        var s = String(raw).trim().toLowerCase();
        if (s === 'vd' || s === '3' || /vận dụng|van dung|ứng dụng|ung dung|khó|kho|hard|apply/.test(s)) return 'vd';
        if (s === 'th' || s === '2' || /thông hiểu|thong hieu|trung bình|trung binh|medium|understand/.test(s)) return 'th';
        return 'nb';
    }

    function getDifficultyLabel(code) {
        return DIFFICULTY_LABELS[normalizeDifficulty(code)] || 'Nhận biết';
    }

    function normalizeAnswer(raw, options) {
        if (raw === undefined || raw === null) return '';
        var s = String(raw).trim().toUpperCase();
        if (!s) return '';

        var letterMatch = s.match(/^(?:ĐÁP ÁN\s*:?\s*)?([ABCD])(?:\b|\.)/);
        if (letterMatch) return letterMatch[1];

        if (s === '1') return 'A';
        if (s === '2') return 'B';
        if (s === '3') return 'C';
        if (s === '4') return 'D';

        if (Array.isArray(options)) {
            var lowerRaw = String(raw).trim().toLowerCase();
            for (var i = 0; i < options.length; i++) {
                if (String(options[i] || '').trim().toLowerCase() === lowerRaw) {
                    return ['A', 'B', 'C', 'D'][i];
                }
            }
        }
        return '';
    }

    function normalizeLevel(raw) {
        if (raw === undefined || raw === null || raw === '') return 0;
        var s = String(raw).trim().toLowerCase();
        if (s === '0' || s === 'all' || s === 'tất cả' || s === 'tat ca') return 0;
        var m = s.match(/([1-5])/);
        if (m) return parseInt(m[1], 10);
        return 0;
    }

    function cleanOptionPrefix(text) {
        return String(text || '').trim().replace(/^[A-Da-d][\.\)\:\-]\s*/, '').trim();
    }

    function normalizeQuestion(item) {
        if (!item || typeof item !== 'object') return null;

        var qText = item.question || item.cauHoi || item.cau_hoi || item['Câu hỏi'] || item['cau hoi'] || item.text || '';
        qText = String(qText).trim();
        if (!qText) return null;

        var options = [];
        if (Array.isArray(item.options) && item.options.length >= 2) {
            options = item.options.slice(0, 4).map(cleanOptionPrefix);
        } else {
            var optA = item.a || item.A || item.optionA || item['Đáp án A'] || item['Dap an A'] || item['A.'] || '';
            var optB = item.b || item.B || item.optionB || item['Đáp án B'] || item['Dap an B'] || item['B.'] || '';
            var optC = item.c || item.C || item.optionC || item['Đáp án C'] || item['Dap an C'] || item['C.'] || '';
            var optD = item.d || item.D || item.optionD || item['Đáp án D'] || item['Dap an D'] || item['D.'] || '';
            options = [optA, optB, optC, optD].map(cleanOptionPrefix);
        }

        while (options.length < 4) options.push('');
        if (!options[0] || !options[1]) return null;

        var rawAns = item.answer !== undefined ? item.answer :
            (item.dapAn !== undefined ? item.dapAn :
            (item.dap_an !== undefined ? item.dap_an :
            (item['Đáp án đúng'] !== undefined ? item['Đáp án đúng'] :
            (item['Đáp án'] !== undefined ? item['Đáp án'] :
            (item['Dap an dung'] !== undefined ? item['Dap an dung'] :
            (item['Dap an'] !== undefined ? item['Dap an'] : item.correct))))));

        var ans = normalizeAnswer(rawAns, options);
        if (!ans) return null;

        var rawLevel = item.level !== undefined ? item.level :
            (item.man !== undefined ? item.man :
            (item['Màn'] !== undefined ? item['Màn'] :
            (item['Cấp độ'] !== undefined ? item['Cấp độ'] :
            (item['Cap do'] !== undefined ? item['Cap do'] : 0))));

        var rawDiff = item.difficulty !== undefined ? item.difficulty :
            (item.mucDo !== undefined ? item.mucDo :
            (item.muc_do !== undefined ? item.muc_do :
            (item['Mức độ'] !== undefined ? item['Mức độ'] :
            (item['Muc do'] !== undefined ? item['Muc do'] : 'nb'))));

        return {
            id: item.id ? String(item.id) : generateId(),
            level: normalizeLevel(rawLevel),
            difficulty: normalizeDifficulty(rawDiff),
            question: qText,
            options: options,
            answer: ans
        };
    }

    // ---- Storage (Scoped per Teacher via AuthManager) ----

    function getQuestionsKey() {
        var ns = (global.AuthManager && global.AuthManager.getActiveNamespace)
            ? global.AuthManager.getActiveNamespace()
            : 'default';
        return STORAGE_QUESTIONS_KEY + '_' + ns;
    }

    function getSettingsKey() {
        var ns = (global.AuthManager && global.AuthManager.getActiveNamespace)
            ? global.AuthManager.getActiveNamespace()
            : 'default';
        return STORAGE_SETTINGS_KEY + '_' + ns;
    }

    function loadQuestions() {
        if (global.AuthManager && global.AuthManager.getSharedSession) {
            var shared = global.AuthManager.getSharedSession();
            if (shared && Array.isArray(shared.questions) && shared.questions.length > 0) {
                return clone(shared.questions);
            }
        }
        try {
            var key = getQuestionsKey();
            var raw = localStorage.getItem(key);
            if (!raw && key === STORAGE_QUESTIONS_KEY + '_giaovien') {
                raw = localStorage.getItem(STORAGE_QUESTIONS_KEY);
            }
            if (!raw) return clone(DEFAULT_QUESTIONS);
            var parsed = JSON.parse(raw);
            if (!Array.isArray(parsed) || parsed.length === 0) return clone(DEFAULT_QUESTIONS);
            return parsed.map(function (q) {
                q.difficulty = normalizeDifficulty(q.difficulty);
                return q;
            });
        } catch (e) {
            console.warn('Không thể đọc ngân hàng câu hỏi từ localStorage:', e);
            return clone(DEFAULT_QUESTIONS);
        }
    }

    function saveQuestions(list) {
        try {
            localStorage.setItem(getQuestionsKey(), JSON.stringify(list));
        } catch (e) {
            console.error('Lỗi lưu ngân hàng câu hỏi:', e);
        }
        dispatchChangeEvent();
    }

    function normalizeMatrixEntry(entry, fallback) {
        if (typeof entry === 'number') {
            var total = Math.max(1, Math.min(100, parseInt(entry, 10) || 5));
            var nb = Math.ceil(total * 0.4);
            var th = Math.ceil((total - nb) * 0.6);
            var vd = Math.max(0, total - nb - th);
            return { nb: nb, th: th, vd: vd };
        }
        if (entry && typeof entry === 'object') {
            var n1 = Math.max(0, Math.min(100, parseInt(entry.nb, 10) || 0));
            var n2 = Math.max(0, Math.min(100, parseInt(entry.th, 10) || 0));
            var n3 = Math.max(0, Math.min(100, parseInt(entry.vd, 10) || 0));
            if (n1 + n2 + n3 === 0) return clone(fallback);
            return { nb: n1, th: n2, vd: n3 };
        }
        return clone(fallback);
    }

    function loadLevelMatrix() {
        if (global.AuthManager && global.AuthManager.getSharedSession) {
            var shared = global.AuthManager.getSharedSession();
            if (shared && shared.levelMatrix) {
                return clone(shared.levelMatrix);
            }
        }
        try {
            var key = getSettingsKey();
            var raw = localStorage.getItem(key);
            if (!raw && key === STORAGE_SETTINGS_KEY + '_giaovien') {
                raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
            }
            if (!raw) return clone(DEFAULT_LEVEL_MATRIX);
            var parsed = JSON.parse(raw);
            var result = {};
            for (var lvl = 1; lvl <= 5; lvl++) {
                result[lvl] = normalizeMatrixEntry(parsed[lvl], DEFAULT_LEVEL_MATRIX[lvl]);
            }
            return result;
        } catch (e) {
            return clone(DEFAULT_LEVEL_MATRIX);
        }
    }

    function saveLevelMatrix(matrix) {
        var clean = {};
        for (var lvl = 1; lvl <= 5; lvl++) {
            clean[lvl] = normalizeMatrixEntry(matrix && matrix[lvl], DEFAULT_LEVEL_MATRIX[lvl]);
        }
        try {
            localStorage.setItem(getSettingsKey(), JSON.stringify(clean));
        } catch (e) {
            console.error('Lỗi lưu cài đặt màn chơi:', e);
        }
        dispatchChangeEvent();
        return clean;
    }

    function loadLevelCounts() {
        var matrix = loadLevelMatrix();
        var counts = {};
        for (var lvl = 1; lvl <= 5; lvl++) {
            counts[lvl] = Math.max(1, (matrix[lvl].nb || 0) + (matrix[lvl].th || 0) + (matrix[lvl].vd || 0));
        }
        return counts;
    }

    function saveLevelCounts(counts) {
        var matrix = {};
        for (var lvl = 1; lvl <= 5; lvl++) {
            matrix[lvl] = normalizeMatrixEntry(counts && counts[lvl], DEFAULT_LEVEL_MATRIX[lvl]);
        }
        saveLevelMatrix(matrix);
        return loadLevelCounts();
    }

    function dispatchChangeEvent() {
        try {
            window.dispatchEvent(new CustomEvent('tholan:dataChanged'));
        } catch (e) {}
    }

    // ---- File Parsers (.docx, .pdf, .xlsx, .xls, .csv, .txt, .json) ----

    function parseCSVLine(line, delimiter) {
        var result = [];
        var current = '';
        var inQuotes = false;
        for (var i = 0; i < line.length; i++) {
            var ch = line[i];
            if (inQuotes) {
                if (ch === '"') {
                    if (i + 1 < line.length && line[i + 1] === '"') {
                        current += '"';
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current += ch;
                }
            } else {
                if (ch === '"') {
                    inQuotes = true;
                } else if (ch === delimiter) {
                    result.push(current);
                    current = '';
                } else {
                    current += ch;
                }
            }
        }
        result.push(current);
        return result;
    }

    function parseCSV(text) {
        text = text.replace(/^\uFEFF/, '');
        var lines = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
        if (lines.length === 0) return { questions: [], errors: ['File CSV trống.'] };

        var headerLine = lines[0];
        var commaCount = (headerLine.match(/,/g) || []).length;
        var semiCount = (headerLine.match(/;/g) || []).length;
        var tabCount = (headerLine.match(/\t/g) || []).length;
        var delimiter = ',';
        if (semiCount > commaCount && semiCount >= tabCount) delimiter = ';';
        else if (tabCount > commaCount && tabCount > semiCount) delimiter = '\t';

        var rows = lines.map(function (l) { return parseCSVLine(l, delimiter); });
        return parseTabularRows(rows);
    }

    function parseTabularRows(rows) {
        if (!rows || rows.length === 0) return { questions: [], errors: ['Không có dữ liệu.'] };

        var firstRowJoined = rows[0].map(function (c) { return String(c || '').toLowerCase(); }).join('|');
        var hasHeader = /câu hỏi|cau hoi|question|đáp án|dap an|answer|màn|level|mức độ|muc do/.test(firstRowJoined);
        var startIdx = hasHeader ? 1 : 0;
        var headers = hasHeader ? rows[0].map(function (h) { return String(h || '').trim().toLowerCase(); }) : null;

        var questions = [];
        var errors = [];

        for (var r = startIdx; r < rows.length; r++) {
            var cols = rows[r];
            if (!cols || cols.every(function (c) { return !String(c || '').trim(); })) continue;

            var obj = {};
            if (headers) {
                var mapped = false;
                for (var c = 0; c < headers.length; c++) {
                    var h = headers[c];
                    var val = cols[c] !== undefined ? cols[c] : '';
                    if (/câu hỏi|cau hoi|cau_hoi|question|nội dung/.test(h)) { obj.question = val; mapped = true; }
                    else if (/^(a|đáp án a|dap an a|option\s*a|lựa chọn a)$/.test(h)) { obj.A = val; mapped = true; }
                    else if (/^(b|đáp án b|dap an b|option\s*b|lựa chọn b)$/.test(h)) { obj.B = val; mapped = true; }
                    else if (/^(c|đáp án c|dap an c|option\s*c|lựa chọn c)$/.test(h)) { obj.C = val; mapped = true; }
                    else if (/^(d|đáp án d|dap an d|option\s*d|lựa chọn d)$/.test(h)) { obj.D = val; mapped = true; }
                    else if (/đáp án đúng|dap an dung|đáp án|dap an|answer|correct|kết quả/.test(h)) { obj.answer = val; mapped = true; }
                    else if (/mức độ|muc do|difficulty|loại câu|loai cau/.test(h)) { obj.difficulty = val; mapped = true; }
                    else if (/màn|man|cấp độ|cap do|level/.test(h)) { obj.level = val; mapped = true; }
                }
                if (!mapped || !obj.question) {
                    obj = mapPositionalRow(cols);
                }
            } else {
                obj = mapPositionalRow(cols);
            }

            var norm = normalizeQuestion(obj);
            if (norm) {
                questions.push(norm);
            } else {
                errors.push('Dòng ' + (r + 1) + ': thiếu câu hỏi, đáp án A/B hoặc đáp án đúng (A/B/C/D).');
            }
        }

        return { questions: questions, errors: errors };
    }

    function mapPositionalRow(cols) {
        var offset = 0;
        if (cols.length >= 7 && /^\d+$/.test(String(cols[0] || '').trim())) {
            offset = 1;
        }
        // Detect if col[offset+6] is difficulty or level
        var c6 = cols[offset + 6];
        var c7 = cols[offset + 7];
        var diff = 'nb';
        var lvl = 0;
        if (c7 !== undefined && String(c7).trim() !== '') {
            diff = c6;
            lvl = c7;
        } else if (c6 !== undefined) {
            if (/nhận|nhan|thông|thong|vận|van|nb|th|vd/i.test(String(c6))) diff = c6;
            else lvl = c6;
        }
        return {
            question: cols[offset] || '',
            A: cols[offset + 1] || '',
            B: cols[offset + 2] || '',
            C: cols[offset + 3] || '',
            D: cols[offset + 4] || '',
            answer: cols[offset + 5] || '',
            difficulty: diff,
            level: lvl
        };
    }

    function parseJSON(text) {
        try {
            text = text.replace(/^\uFEFF/, '');
            var data = JSON.parse(text);
            var list = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : null);
            if (!list) return { questions: [], errors: ['File JSON cần là một mảng câu hỏi [...] hoặc object có thuộc tính "questions".'] };

            var questions = [];
            var errors = [];
            for (var i = 0; i < list.length; i++) {
                var norm = normalizeQuestion(list[i]);
                if (norm) questions.push(norm);
                else errors.push('Mục #' + (i + 1) + ': cấu trúc câu hỏi không hợp lệ.');
            }
            return { questions: questions, errors: errors };
        } catch (e) {
            return { questions: [], errors: ['Lỗi cú pháp JSON: ' + e.message] };
        }
    }

    function parseTXT(text) {
        text = text.replace(/^\uFEFF/, '').trim();
        if (!text) return { questions: [], errors: ['Nội dung file trống.'] };

        // Normalize inline options if PDF/Word merged lines (e.g., "Câu 1: ... A. ... B. ...")
        var blocks = text.split(/(?=(?:^|\r?\n)\s*(?:Câu|Cau|Question|Q)\s*\d+\s*[:\.\-])/i);
        if (blocks.length <= 1) {
            blocks = text.split(/\r?\n\s*\r?\n/);
        }

        var questions = [];
        var errors = [];

        for (var b = 0; b < blocks.length; b++) {
            var block = blocks[b].trim();
            if (!block) continue;
            var lines = block.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
            if (lines.length < 3) continue;

            var qLines = [];
            var opts = { A: '', B: '', C: '', D: '' };
            var ans = '';
            var lvl = 0;
            var diff = 'nb';
            var startedOptions = false;

            for (var i = 0; i < lines.length; i++) {
                var line = lines[i];
                var ansMatch = line.match(/^(?:Đáp án(?:\s*đúng)?|Dap an(?:\s*dung)?|Answer|ĐA|DA)\s*[:\.\-]\s*(.+)$/i);
                if (ansMatch) {
                    ans = ansMatch[1].trim();
                    continue;
                }
                var diffMatch = line.match(/^(?:Mức độ|Muc do|Mức|Muc|Difficulty)\s*[:\.\-]\s*(.+)$/i);
                if (diffMatch) {
                    diff = diffMatch[1].trim();
                    continue;
                }
                var lvlMatch = line.match(/^(?:Màn|Man|Cấp độ|Cap do|Level)\s*[:\.\-]\s*(.+)$/i);
                if (lvlMatch) {
                    lvl = lvlMatch[1].trim();
                    continue;
                }
                var optMatch = line.match(/^(\*?)\s*([A-Da-d])\s*[\.\)\:\-]\s*(.+)$/);
                if (optMatch) {
                    startedOptions = true;
                    var isStarred = optMatch[1] === '*';
                    var letter = optMatch[2].toUpperCase();
                    opts[letter] = optMatch[3].trim();
                    if (isStarred && !ans) ans = letter;
                    continue;
                }
                if (!startedOptions) {
                    // Ignore document title headers like "MẪU CÂU HỎI..."
                    if (/^MẪU CÂU HỎI|^MAU CAU HOI/i.test(line)) continue;
                    qLines.push(line.replace(/^(?:Câu|Cau|Question|Q)\s*\d*\s*[:\.\-]\s*/i, '').trim());
                }
            }

            if (qLines.length === 0) continue;

            var norm = normalizeQuestion({
                question: qLines.join(' '),
                A: opts.A,
                B: opts.B,
                C: opts.C,
                D: opts.D,
                answer: ans,
                difficulty: diff,
                level: lvl
            });

            if (norm) {
                questions.push(norm);
            } else {
                errors.push('Khối câu hỏi #' + (b + 1) + ': thiếu câu hỏi, đáp án A–D hoặc Đáp án đúng.');
            }
        }

        return { questions: questions, errors: errors };
    }

    function parseDOCX(file) {
        return new Promise(function (resolve) {
            if (typeof global.mammoth === 'undefined') {
                resolve({
                    questions: [],
                    errors: ['Thư viện đọc Word (Mammoth.js) chưa tải được. Kiểm tra kết nối mạng hoặc lưu file thành .txt / .csv.']
                });
                return;
            }
            var reader = new FileReader();
            reader.onload = function (e) {
                global.mammoth.extractRawText({ arrayBuffer: e.target.result })
                    .then(function (result) {
                        resolve(parseTXT(result.value || ''));
                    })
                    .catch(function (err) {
                        resolve({ questions: [], errors: ['Lỗi đọc file Word (.docx): ' + (err.message || err)] });
                    });
            };
            reader.onerror = function () {
                resolve({ questions: [], errors: ['Không thể đọc file Word.'] });
            };
            reader.readAsArrayBuffer(file);
        });
    }

    function parsePDF(file) {
        return new Promise(function (resolve) {
            if (typeof global.pdfjsLib === 'undefined') {
                resolve({
                    questions: [],
                    errors: ['Thư viện đọc PDF (PDF.js) chưa tải được. Kiểm tra kết nối mạng hoặc lưu file thành .docx / .txt.']
                });
                return;
            }
            var reader = new FileReader();
            reader.onload = function (e) {
                var data = new Uint8Array(e.target.result);
                global.pdfjsLib.getDocument({ data: data }).promise.then(function (pdf) {
                    var pagePromises = [];
                    for (var p = 1; p <= pdf.numPages; p++) {
                        pagePromises.push(pdf.getPage(p).then(function (page) {
                            return page.getTextContent().then(function (tc) {
                                // Reconstruct line breaks using Y coordinates of text items
                                var lines = [];
                                var curLine = '';
                                var lastY = null;
                                tc.items.forEach(function (item) {
                                    var y = item.transform ? Math.round(item.transform[5]) : null;
                                    if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
                                        if (curLine.trim()) lines.push(curLine.trim());
                                        curLine = item.str;
                                    } else {
                                        curLine += (curLine && !curLine.endsWith(' ') && item.str && !item.str.startsWith(' ') ? ' ' : '') + item.str;
                                    }
                                    lastY = y;
                                });
                                if (curLine.trim()) lines.push(curLine.trim());
                                return lines.join('\n');
                            });
                        }));
                    }
                    return Promise.all(pagePromises).then(function (pagesText) {
                        resolve(parseTXT(pagesText.join('\n\n')));
                    });
                }).catch(function (err) {
                    resolve({ questions: [], errors: ['Lỗi đọc file PDF: ' + (err.message || err)] });
                });
            };
            reader.onerror = function () {
                resolve({ questions: [], errors: ['Không thể đọc file PDF.'] });
            };
            reader.readAsArrayBuffer(file);
        });
    }

    function parseFile(file) {
        return new Promise(function (resolve) {
            if (!file) {
                resolve({ questions: [], errors: ['Chưa chọn file nào.'] });
                return;
            }
            var ext = (file.name.split('.').pop() || '').toLowerCase();

            if (ext === 'docx') {
                parseDOCX(file).then(resolve);
                return;
            }
            if (ext === 'pdf') {
                parsePDF(file).then(resolve);
                return;
            }
            if (ext === 'xlsx' || ext === 'xls') {
                if (typeof global.XLSX === 'undefined') {
                    resolve({
                        questions: [],
                        errors: ['Thư viện đọc Excel (SheetJS) chưa tải được. Hãy thử file .docx / .pdf / .csv / .txt.']
                    });
                    return;
                }
                var readerBin = new FileReader();
                readerBin.onload = function (e) {
                    try {
                        var data = new Uint8Array(e.target.result);
                        var workbook = global.XLSX.read(data, { type: 'array' });
                        var firstSheetName = workbook.SheetNames[0];
                        var worksheet = workbook.Sheets[firstSheetName];
                        var rows = global.XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
                        resolve(parseTabularRows(rows));
                    } catch (err) {
                        resolve({ questions: [], errors: ['Lỗi đọc file Excel: ' + err.message] });
                    }
                };
                readerBin.onerror = function () {
                    resolve({ questions: [], errors: ['Không thể đọc file Excel.'] });
                };
                readerBin.readAsArrayBuffer(file);
                return;
            }

            var reader = new FileReader();
            reader.onload = function (e) {
                var text = e.target.result || '';
                if (ext === 'json') resolve(parseJSON(text));
                else if (ext === 'csv') resolve(parseCSV(text));
                else if (ext === 'txt') resolve(parseTXT(text));
                else {
                    var res = parseJSON(text);
                    if (res.questions.length > 0) resolve(res);
                    else {
                        res = parseTXT(text);
                        if (res.questions.length > 0) resolve(res);
                        else resolve(parseCSV(text));
                    }
                }
            };
            reader.onerror = function () {
                resolve({ questions: [], errors: ['Không thể đọc file đã chọn.'] });
            };
            reader.readAsText(file, 'UTF-8');
        });
    }

    // ---- Template Downloads (.docx, .pdf, .xlsx, .csv, .txt, .json) ----

    function triggerDownload(blob, filename) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    }

    function downloadStaticFile(relativePath, filename) {
        var a = document.createElement('a');
        a.href = relativePath;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            document.body.removeChild(a);
        }, 100);
    }

    function downloadTemplate(format) {
        if (format === 'docx') {
            downloadStaticFile('mau_cau_hoi/mau_cau_hoi_tholan.docx', 'mau_cau_hoi_tholan.docx');
            return;
        }
        if (format === 'pdf') {
            downloadStaticFile('mau_cau_hoi/mau_cau_hoi_tholan.pdf', 'mau_cau_hoi_tholan.pdf');
            return;
        }

        var sample = clone(DEFAULT_QUESTIONS).slice(0, 5);
        sample[0].level = 1; sample[0].difficulty = 'nb';
        sample[1].level = 1; sample[1].difficulty = 'th';
        sample[2].level = 2; sample[2].difficulty = 'nb';
        sample[3].level = 0; sample[3].difficulty = 'th';
        sample[4].level = 0; sample[4].difficulty = 'vd';

        if (format === 'json') {
            var jsonData = sample.map(function (q) {
                return {
                    level: q.level,
                    difficulty: getDifficultyLabel(q.difficulty),
                    question: q.question,
                    options: q.options,
                    answer: q.answer
                };
            });
            triggerDownload(
                new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json;charset=utf-8' }),
                'mau_cau_hoi_tholan.json'
            );
            return;
        }

        if (format === 'csv') {
            var header = 'Câu hỏi,A,B,C,D,Đáp án đúng,Mức độ,Màn\n';
            var rows = sample.map(function (q) {
                var cols = [q.question, q.options[0], q.options[1], q.options[2], q.options[3], q.answer, getDifficultyLabel(q.difficulty), q.level];
                return cols.map(function (c) {
                    var s = String(c === undefined ? '' : c).replace(/"/g, '""');
                    return '"' + s + '"';
                }).join(',');
            }).join('\n');
            triggerDownload(
                new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8' }),
                'mau_cau_hoi_tholan.csv'
            );
            return;
        }

        if (format === 'txt') {
            var txt = sample.map(function (q, idx) {
                return [
                    'Câu ' + (idx + 1) + ': ' + q.question,
                    'A. ' + q.options[0],
                    'B. ' + q.options[1],
                    'C. ' + q.options[2],
                    'D. ' + q.options[3],
                    'Đáp án: ' + q.answer,
                    'Mức độ: ' + getDifficultyLabel(q.difficulty),
                    'Màn: ' + q.level
                ].join('\n');
            }).join('\n\n');
            triggerDownload(
                new Blob([txt], { type: 'text/plain;charset=utf-8' }),
                'mau_cau_hoi_tholan.txt'
            );
            return;
        }

        if (format === 'xlsx') {
            if (typeof global.XLSX === 'undefined') {
                alert('Thư viện Excel chưa sẵn sàng. Bạn có thể tải mẫu .docx, .pdf hoặc .csv!');
                return;
            }
            var sheetRows = [['Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án đúng', 'Mức độ', 'Màn']];
            sample.forEach(function (q) {
                sheetRows.push([q.question, q.options[0], q.options[1], q.options[2], q.options[3], q.answer, getDifficultyLabel(q.difficulty), q.level]);
            });
            var ws = global.XLSX.utils.aoa_to_sheet(sheetRows);
            ws['!cols'] = [{ wch: 48 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 14 }, { wch: 14 }, { wch: 10 }];
            var wb = global.XLSX.utils.book_new();
            global.XLSX.utils.book_append_sheet(wb, ws, 'CauHoi');
            global.XLSX.writeFile(wb, 'mau_cau_hoi_tholan.xlsx');
        }
    }

    // ---- Level Session with Nhận biết / Thông hiểu / Vận dụng Matrix ----

    function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
        }
        return a;
    }

    function getQuestionsForLevel(levelNumber) {
        var all = loadQuestions();
        var specific = all.filter(function (q) { return q.level === levelNumber; });
        var shared = all.filter(function (q) { return q.level === 0; });
        var others = all.filter(function (q) { return q.level !== levelNumber && q.level !== 0; });
        var available = specific.concat(shared);
        var byDifficulty = {
            nb: available.filter(function (q) { return normalizeDifficulty(q.difficulty) === 'nb'; }),
            th: available.filter(function (q) { return normalizeDifficulty(q.difficulty) === 'th'; }),
            vd: available.filter(function (q) { return normalizeDifficulty(q.difficulty) === 'vd'; })
        };
        return {
            specific: specific,
            shared: shared,
            available: available,
            fallback: others,
            byDifficulty: byDifficulty
        };
    }

    function pickFromPool(pool, fallbackPool, count, usedIds) {
        var picked = [];
        var candidates = shuffle(pool);
        for (var i = 0; i < candidates.length && picked.length < count; i++) {
            if (!usedIds[candidates[i].id]) {
                picked.push(candidates[i]);
                usedIds[candidates[i].id] = true;
            }
        }
        // Fallback to any unused questions if not enough of this difficulty
        if (picked.length < count) {
            var fb = shuffle(fallbackPool);
            for (var j = 0; j < fb.length && picked.length < count; j++) {
                if (!usedIds[fb[j].id]) {
                    picked.push(fb[j]);
                    usedIds[fb[j].id] = true;
                }
            }
        }
        // If bank still smaller than count, allow recycling
        var recycleSource = pool.length > 0 ? pool : fallbackPool;
        while (picked.length < count && recycleSource.length > 0) {
            picked.push(recycleSource[picked.length % recycleSource.length]);
        }
        return picked;
    }

    function createLevelSession(levelNumber) {
        var matrix = loadLevelMatrix()[levelNumber] || DEFAULT_LEVEL_MATRIX[levelNumber] || { nb: 2, th: 2, vd: 1 };
        var targetCount = Math.max(1, (matrix.nb || 0) + (matrix.th || 0) + (matrix.vd || 0));
        var pools = getQuestionsForLevel(levelNumber);
        var allFallback = pools.available.length > 0 ? pools.available : (pools.fallback.length > 0 ? pools.fallback : clone(DEFAULT_QUESTIONS));

        var usedIds = {};
        var qNB = pickFromPool(pools.byDifficulty.nb, allFallback, matrix.nb || 0, usedIds);
        var qTH = pickFromPool(pools.byDifficulty.th, allFallback, matrix.th || 0, usedIds);
        var qVD = pickFromPool(pools.byDifficulty.vd, allFallback, matrix.vd || 0, usedIds);

        // Order progressively: Nhận biết -> Thông hiểu -> Vận dụng (shuffled within each tier)
        var queue = qNB.concat(qTH).concat(qVD);
        if (queue.length === 0) {
            queue = shuffle(allFallback).slice(0, targetCount);
        }

        var answeredCorrect = 0;

        return {
            level: levelNumber,
            matrix: clone(matrix),
            targetCount: targetCount,
            getAnsweredCount: function () { return answeredCorrect; },
            getRemainingCount: function () { return Math.max(0, targetCount - answeredCorrect); },
            isCompleted: function () { return answeredCorrect >= targetCount; },
            nextQuestion: function () {
                if (queue.length === 0) {
                    queue = shuffle(allFallback);
                }
                return queue.shift();
            },
            markResult: function (question, isCorrect) {
                if (isCorrect) {
                    answeredCorrect++;
                } else {
                    queue.push(question);
                }
                return {
                    answeredCorrect: answeredCorrect,
                    targetCount: targetCount,
                    completed: answeredCorrect >= targetCount
                };
            }
        };
    }

    // ---- In-Game Question Modal UI ----

    var activeModalResolve = null;

    function ensureQuestionModalDOM() {
        var existing = document.getElementById('tholan-quiz-overlay');
        if (existing) return existing;

        var overlay = document.createElement('div');
        overlay.id = 'tholan-quiz-overlay';
        overlay.className = 'tholan-modal-backdrop';
        overlay.style.display = 'none';
        overlay.innerHTML = [
            '<div class="tholan-quiz-card" role="dialog" aria-modal="true">',
            '  <div class="tholan-quiz-header">',
            '    <span class="tholan-quiz-badge" id="tholan-quiz-badge">Màn 1 • Câu 1 / 5</span>',
            '    <span class="tholan-quiz-hint" id="tholan-quiz-diff">Mức độ: Nhận biết</span>',
            '  </div>',
            '  <div class="tholan-quiz-question" id="tholan-quiz-question"></div>',
            '  <div class="tholan-quiz-options" id="tholan-quiz-options"></div>',
            '  <div class="tholan-quiz-feedback" id="tholan-quiz-feedback"></div>',
            '</div>'
        ].join('');
        document.body.appendChild(overlay);
        ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (evName) {
            overlay.addEventListener(evName, function (e) { e.stopPropagation(); });
        });
        return overlay;
    }

    function showQuestionModal(question, meta) {
        var overlay = ensureQuestionModalDOM();
        var badgeEl = document.getElementById('tholan-quiz-badge');
        var diffEl = document.getElementById('tholan-quiz-diff');
        var qEl = document.getElementById('tholan-quiz-question');
        var optsEl = document.getElementById('tholan-quiz-options');
        var fbEl = document.getElementById('tholan-quiz-feedback');

        var lvl = (meta && meta.level) ? meta.level : 1;
        var current = (meta && meta.current) ? meta.current : 1;
        var total = (meta && meta.total) ? meta.total : 5;

        badgeEl.textContent = 'Màn ' + lvl + '  •  Câu ' + current + ' / ' + total;
        if (diffEl) {
            diffEl.textContent = 'Mức độ: ' + getDifficultyLabel(question.difficulty);
        }
        qEl.textContent = question.question;
        fbEl.textContent = '';
        fbEl.className = 'tholan-quiz-feedback';
        optsEl.innerHTML = '';

        overlay.style.display = 'flex';
        if (global.syncGameModalLock) global.syncGameModalLock();

        return new Promise(function (resolve) {
            activeModalResolve = resolve;
            var locked = false;
            var letters = ['A', 'B', 'C', 'D'];

            function handleSelect(letter, btnEl) {
                if (locked) return;
                locked = true;
                var isCorrect = letter === question.answer;

                var allBtns = optsEl.querySelectorAll('button');
                allBtns.forEach(function (b) {
                    b.disabled = true;
                });

                if (isCorrect) {
                    btnEl.classList.add('is-correct');
                    fbEl.textContent = 'Chính xác! +500 điểm & tiếp thêm năng lượng!';
                    fbEl.className = 'tholan-quiz-feedback is-correct';
                } else {
                    btnEl.classList.add('is-wrong');
                    fbEl.textContent = 'Chưa đúng!';
                    fbEl.className = 'tholan-quiz-feedback is-wrong';
                }

                setTimeout(function () {
                    overlay.style.display = 'none';
                    if (global.syncGameModalLock) global.syncGameModalLock();
                    activeModalResolve = null;
                    resolve(isCorrect);
                }, isCorrect ? 850 : 1000);
            }

            letters.forEach(function (letter, idx) {
                var text = question.options[idx];
                if (!text && idx >= 2) return;
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'tholan-quiz-option';
                btn.dataset.letter = letter;
                btn.innerHTML = '<span class="tholan-opt-letter">' + letter + '</span><span class="tholan-opt-text"></span>';
                btn.querySelector('.tholan-opt-text').textContent = text || '';
                btn.addEventListener('click', function () {
                    handleSelect(letter, btn);
                });
                optsEl.appendChild(btn);
            });
        });
    }

    function forceCloseQuestionModal() {
        var overlay = document.getElementById('tholan-quiz-overlay');
        if (overlay) overlay.style.display = 'none';
        if (global.syncGameModalLock) global.syncGameModalLock();
        if (activeModalResolve) {
            var fn = activeModalResolve;
            activeModalResolve = null;
            fn(false);
        }
    }

    // ---- Dynamic Diver HUD Tracker ----
    function createDiverTracker(scene, totalCount) {
        totalCount = Math.max(1, parseInt(totalCount, 10) || 5);
        var tex = scene.textures.get('Nguoinhienlieu');
        if (tex) {
            if (!tex.has('singleDiverSaved')) {
                tex.add('singleDiverSaved', 0, 0, 0, 64, 64);
            }
            if (!tex.has('singleDiverEmpty')) {
                tex.add('singleDiverEmpty', 0, 0, 320, 64, 64);
            }
        }

        var y = scene.game.config.height - 50;
        var rightEdge = scene.game.config.width - 45;
        var icons = [];
        var countText = null;

        if (totalCount <= 10) {
            var scale = totalCount <= 5 ? 1.15 : (totalCount <= 7 ? 1.0 : 0.85);
            var step = Math.round(64 * scale * 0.98);
            var totalWidth = (totalCount - 1) * step;
            var startX = rightEdge - totalWidth - Math.round(32 * scale);

            for (var i = 0; i < totalCount; i++) {
                var img = scene.add.image(startX + i * step, y, 'Nguoinhienlieu', 'singleDiverEmpty')
                    .setScale(scale)
                    .setDepth(2);
                icons.push(img);
            }
        } else {
            scene.add.image(rightEdge - 200, y, 'Nguoinhienlieu', 'singleDiverSaved')
                .setScale(1.15)
                .setDepth(2);
            countText = scene.add.text(rightEdge - 140, y, '0 / ' + totalCount, {
                fontSize: '48px',
                fill: '#f7e3b5',
                stroke: '#031224',
                strokeThickness: 6,
                fontFamily: '"Baloo 2", "Nunito", sans-serif',
                fontStyle: 'bold'
            }).setOrigin(0, 0.5).setDepth(2);
        }

        return {
            update: function (savedCount) {
                var clamped = Math.max(0, Math.min(totalCount, savedCount));
                if (icons.length > 0) {
                    for (var i = 0; i < icons.length; i++) {
                        if (icons[i] && icons[i].active) {
                            icons[i].setFrame(i < clamped ? 'singleDiverSaved' : 'singleDiverEmpty');
                        }
                    }
                } else if (countText && countText.active) {
                    countText.setText(clamped + ' / ' + totalCount);
                }
            }
        };
    }

    global.QuestionManager = {
        DIFFICULTY_LABELS: DIFFICULTY_LABELS,
        normalizeDifficulty: normalizeDifficulty,
        getDifficultyLabel: getDifficultyLabel,
        getQuestions: loadQuestions,
        saveQuestions: saveQuestions,
        addQuestion: function (item) {
            var norm = normalizeQuestion(item);
            if (!norm) return null;
            var list = loadQuestions();
            list.push(norm);
            saveQuestions(list);
            return norm;
        },
        deleteQuestion: function (id) {
            var list = loadQuestions().filter(function (q) { return q.id !== id; });
            saveQuestions(list);
            return list;
        },
        resetDefaultQuestions: function () {
            var defs = clone(DEFAULT_QUESTIONS);
            saveQuestions(defs);
            return defs;
        },
        getLevelMatrix: loadLevelMatrix,
        saveLevelMatrix: saveLevelMatrix,
        resetDefaultLevelMatrix: function () {
            return saveLevelMatrix(clone(DEFAULT_LEVEL_MATRIX));
        },
        getLevelCounts: loadLevelCounts,
        getLevelCount: function (levelNumber) {
            return loadLevelCounts()[levelNumber] || 5;
        },
        saveLevelCounts: saveLevelCounts,
        resetDefaultLevelCounts: function () {
            saveLevelMatrix(clone(DEFAULT_LEVEL_MATRIX));
            return loadLevelCounts();
        },
        getQuestionsForLevel: getQuestionsForLevel,
        createLevelSession: createLevelSession,
        parseFile: parseFile,
        downloadTemplate: downloadTemplate,
        showQuestionModal: showQuestionModal,
        forceCloseQuestionModal: forceCloseQuestionModal,
        createDiverTracker: createDiverTracker
    };
})(window);
