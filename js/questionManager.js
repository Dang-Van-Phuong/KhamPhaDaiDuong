/**
 * QuestionManager - Quản lý ngân hàng câu hỏi, nhập từ file (.xlsx, .csv, .json, .txt),
 * cài đặt số lượng câu hỏi cho từng màn (1..5), và hiển thị hộp thoại câu hỏi trong game.
 */
(function (global) {
    'use strict';

    var STORAGE_QUESTIONS_KEY = 'tholan_question_bank_v1';
    var STORAGE_SETTINGS_KEY = 'tholan_level_settings_v1';

    var DEFAULT_LEVEL_COUNTS = {
        1: 5,
        2: 5,
        3: 5,
        4: 5,
        5: 5
    };

    var DEFAULT_QUESTIONS = [
        {
            id: 'def-1',
            level: 0,
            question: 'Hệ điều hành nào được phát triển từ mã nguồn mở và ra mắt lần đầu năm 1991?',
            options: ['Windows', 'Linux', 'macOS', 'Android'],
            answer: 'B'
        },
        {
            id: 'def-2',
            level: 0,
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
            question: 'Thiết bị nào sau đây là thiết bị ra (Output device)?',
            options: ['Bàn phím', 'Chuột máy tính', 'Màn hình', 'Máy quét (Scanner)'],
            answer: 'C'
        },
        {
            id: 'def-8',
            level: 0,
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
            question: 'Đơn vị cơ bản dùng để đo dung lượng bộ nhớ máy tính là gì?',
            options: ['Hertz (Hz)', 'Byte (B)', 'Pixel (px)', 'Watt (W)'],
            answer: 'B'
        },
        {
            id: 'def-10',
            level: 0,
            question: 'Giao thức nào thường được sử dụng để truyền tải trang web an toàn trên Internet?',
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

    function normalizeAnswer(raw, options) {
        if (raw === undefined || raw === null) return '';
        var s = String(raw).trim().toUpperCase();
        if (!s) return '';

        // Direct A / B / C / D or "A." or "Đáp án A"
        var letterMatch = s.match(/^(?:ĐÁP ÁN\s*:?\s*)?([ABCD])(?:\b|\.)/);
        if (letterMatch) return letterMatch[1];

        // Numeric 1..4
        if (s === '1') return 'A';
        if (s === '2') return 'B';
        if (s === '3') return 'C';
        if (s === '4') return 'D';

        // Match option text directly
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

        return {
            id: item.id ? String(item.id) : generateId(),
            level: normalizeLevel(rawLevel),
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
            // Migrate legacy unscoped data into 'giaovien' account if present
            if (!raw && key === STORAGE_QUESTIONS_KEY + '_giaovien') {
                raw = localStorage.getItem(STORAGE_QUESTIONS_KEY);
            }
            if (!raw) return clone(DEFAULT_QUESTIONS);
            var parsed = JSON.parse(raw);
            if (!Array.isArray(parsed) || parsed.length === 0) return clone(DEFAULT_QUESTIONS);
            return parsed;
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

    function loadLevelCounts() {
        if (global.AuthManager && global.AuthManager.getSharedSession) {
            var shared = global.AuthManager.getSharedSession();
            if (shared && shared.levelCounts) {
                return clone(shared.levelCounts);
            }
        }
        try {
            var key = getSettingsKey();
            var raw = localStorage.getItem(key);
            if (!raw && key === STORAGE_SETTINGS_KEY + '_giaovien') {
                raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
            }
            if (!raw) return clone(DEFAULT_LEVEL_COUNTS);
            var parsed = JSON.parse(raw);
            var result = clone(DEFAULT_LEVEL_COUNTS);
            for (var lvl = 1; lvl <= 5; lvl++) {
                var val = parseInt(parsed[lvl], 10);
                if (!isNaN(val) && val >= 1 && val <= 100) {
                    result[lvl] = val;
                }
            }
            return result;
        } catch (e) {
            return clone(DEFAULT_LEVEL_COUNTS);
        }
    }

    function saveLevelCounts(counts) {
        var clean = clone(DEFAULT_LEVEL_COUNTS);
        for (var lvl = 1; lvl <= 5; lvl++) {
            var val = parseInt(counts[lvl], 10);
            if (!isNaN(val) && val >= 1 && val <= 100) {
                clean[lvl] = val;
            }
        }
        try {
            localStorage.setItem(getSettingsKey(), JSON.stringify(clean));
        } catch (e) {
            console.error('Lỗi lưu cài đặt màn chơi:', e);
        }
        dispatchChangeEvent();
        return clean;
    }

    function dispatchChangeEvent() {
        try {
            window.dispatchEvent(new CustomEvent('tholan:dataChanged'));
        } catch (e) {}
    }

    // ---- File Parsers ----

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
        // Strip UTF-8 BOM
        text = text.replace(/^\uFEFF/, '');
        var lines = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
        if (lines.length === 0) return { questions: [], errors: ['File CSV trống.'] };

        // Auto-detect delimiter (, or ; or \t)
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

        // Detect if row 0 is a header row
        var firstRowJoined = rows[0].map(function (c) { return String(c || '').toLowerCase(); }).join('|');
        var hasHeader = /câu hỏi|cau hoi|question|đáp án|dap an|answer|màn|level/.test(firstRowJoined);
        var startIdx = hasHeader ? 1 : 0;
        var headers = hasHeader ? rows[0].map(function (h) { return String(h || '').trim().toLowerCase(); }) : null;

        var questions = [];
        var errors = [];

        for (var r = startIdx; r < rows.length; r++) {
            var cols = rows[r];
            if (!cols || cols.every(function (c) { return !String(c || '').trim(); })) continue;

            var obj = {};
            if (headers) {
                // Map by header name if possible, else fallback to column index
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
        // Support both:
        // [Question, A, B, C, D, Answer, Level?]
        // OR [STT, Question, A, B, C, D, Answer, Level?]
        var offset = 0;
        if (cols.length >= 7 && /^\d+$/.test(String(cols[0] || '').trim())) {
            offset = 1;
        }
        return {
            question: cols[offset] || '',
            A: cols[offset + 1] || '',
            B: cols[offset + 2] || '',
            C: cols[offset + 3] || '',
            D: cols[offset + 4] || '',
            answer: cols[offset + 5] || '',
            level: cols[offset + 6] !== undefined ? cols[offset + 6] : 0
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
        if (!text) return { questions: [], errors: ['File TXT trống.'] };

        // Split by blank lines OR by "Câu <number>:"
        var blocks = text.split(/\r?\n\s*\r?\n/);
        if (blocks.length === 1 && /(?:\r?\n)(?:Câu|Cau|Question|Q)\s*\d+\s*[:\.\-]/i.test(text)) {
            blocks = text.split(/(?=(?:^|\r?\n)(?:Câu|Cau|Question|Q)\s*\d+\s*[:\.\-])/i);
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
            var startedOptions = false;

            for (var i = 0; i < lines.length; i++) {
                var line = lines[i];
                var ansMatch = line.match(/^(?:Đáp án(?:\s*đúng)?|Dap an(?:\s*dung)?|Answer|ĐA|DA)\s*[:\.\-]\s*(.+)$/i);
                if (ansMatch) {
                    ans = ansMatch[1].trim();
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
                    qLines.push(line.replace(/^(?:Câu|Cau|Question|Q)\s*\d*\s*[:\.\-]\s*/i, '').trim());
                }
            }

            var norm = normalizeQuestion({
                question: qLines.join(' '),
                A: opts.A,
                B: opts.B,
                C: opts.C,
                D: opts.D,
                answer: ans,
                level: lvl
            });

            if (norm) {
                questions.push(norm);
            } else {
                errors.push('Khối câu hỏi #' + (b + 1) + ': không đọc được đầy đủ câu hỏi / đáp án A-D / Đáp án đúng.');
            }
        }

        return { questions: questions, errors: errors };
    }

    function parseFile(file) {
        return new Promise(function (resolve) {
            if (!file) {
                resolve({ questions: [], errors: ['Chưa chọn file nào.'] });
                return;
            }
            var ext = (file.name.split('.').pop() || '').toLowerCase();

            if (ext === 'xlsx' || ext === 'xls') {
                if (typeof global.XLSX === 'undefined') {
                    resolve({
                        questions: [],
                        errors: ['Thư viện đọc Excel (SheetJS) chưa tải được (kiểm tra kết nối mạng) hoặc hãy lưu file dưới dạng .csv / .txt / .json.']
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
                    // Fallback: try JSON then CSV then TXT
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

    // ---- Template Downloads ----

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

    function downloadTemplate(format) {
        var sample = clone(DEFAULT_QUESTIONS).slice(0, 5);
        sample[0].level = 1;
        sample[1].level = 2;
        sample[2].level = 0;

        if (format === 'json') {
            var jsonData = sample.map(function (q) {
                return {
                    level: q.level,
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
            var header = 'Câu hỏi,A,B,C,D,Đáp án đúng,Màn\n';
            var rows = sample.map(function (q) {
                var cols = [q.question, q.options[0], q.options[1], q.options[2], q.options[3], q.answer, q.level];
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
                alert('Thư viện Excel chưa sẵn sàng (cần kết nối Internet). Bạn có thể tải file mẫu .csv rồi mở bằng Excel!');
                return;
            }
            var sheetRows = [['Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án đúng', 'Màn']];
            sample.forEach(function (q) {
                sheetRows.push([q.question, q.options[0], q.options[1], q.options[2], q.options[3], q.answer, q.level]);
            });
            var ws = global.XLSX.utils.aoa_to_sheet(sheetRows);
            ws['!cols'] = [{ wch: 48 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 14 }, { wch: 10 }];
            var wb = global.XLSX.utils.book_new();
            global.XLSX.utils.book_append_sheet(wb, ws, 'CauHoi');
            global.XLSX.writeFile(wb, 'mau_cau_hoi_tholan.xlsx');
        }
    }

    // ---- Level Session & Shuffling ----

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
        return {
            specific: specific,
            shared: shared,
            available: specific.concat(shared),
            fallback: others
        };
    }

    function createLevelSession(levelNumber) {
        var targetCount = loadLevelCounts()[levelNumber] || 5;
        var pools = getQuestionsForLevel(levelNumber);

        // Priority: level-specific questions first, then shared (level=0), then other levels if bank is small
        var basePool = shuffle(pools.specific).concat(shuffle(pools.shared));
        if (basePool.length === 0) {
            basePool = shuffle(pools.fallback);
        }
        if (basePool.length === 0) {
            basePool = shuffle(clone(DEFAULT_QUESTIONS));
        }

        var queue = basePool.slice();
        var answeredCorrect = 0;

        return {
            level: levelNumber,
            targetCount: targetCount,
            getAnsweredCount: function () { return answeredCorrect; },
            getRemainingCount: function () { return Math.max(0, targetCount - answeredCorrect); },
            isCompleted: function () { return answeredCorrect >= targetCount; },
            nextQuestion: function () {
                if (queue.length === 0) {
                    queue = shuffle(basePool);
                }
                return queue.shift();
            },
            markResult: function (question, isCorrect) {
                if (isCorrect) {
                    answeredCorrect++;
                } else {
                    // Put missed question back near the end so the student can retry later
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

    // ---- In-Game Question Modal UI (HTML Overlay over Phaser Canvas) ----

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
            '    <span class="tholan-quiz-hint">Chọn đáp án đúng để tiếp tục!</span>',
            '  </div>',
            '  <div class="tholan-quiz-question" id="tholan-quiz-question"></div>',
            '  <div class="tholan-quiz-options" id="tholan-quiz-options"></div>',
            '  <div class="tholan-quiz-feedback" id="tholan-quiz-feedback"></div>',
            '</div>'
        ].join('');
        document.body.appendChild(overlay);
        return overlay;
    }

    function showQuestionModal(question, meta) {
        var overlay = ensureQuestionModalDOM();
        var badgeEl = document.getElementById('tholan-quiz-badge');
        var qEl = document.getElementById('tholan-quiz-question');
        var optsEl = document.getElementById('tholan-quiz-options');
        var fbEl = document.getElementById('tholan-quiz-feedback');

        var lvl = (meta && meta.level) ? meta.level : 1;
        var current = (meta && meta.current) ? meta.current : 1;
        var total = (meta && meta.total) ? meta.total : 5;

        badgeEl.textContent = 'Màn ' + lvl + '  •  Câu ' + current + ' / ' + total;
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
                if (!text && idx >= 2) return; // Allow 2-3 option questions gracefully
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

    // ---- Diver Atlas Helper ----
    function getDiverFrame(answered, total) {
        if (answered <= 0) return 'zeroDivers';
        if (answered >= total) return 'fiveDivers';
        var ratio = answered / Math.max(1, total);
        if (ratio < 0.25) return 'oneDivers';
        if (ratio < 0.5) return 'twoDivers';
        if (ratio < 0.75) return 'threeDivers';
        return 'fourDivers';
    }

    // ---- Dynamic Diver HUD Tracker (uses exact 64x64 diver art from Nguoinhienlieu) ----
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
            // Fit neatly inside the right side of the 100px bottom bar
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
            // For > 10 divers, show 1 colored diver icon + clean numeric progress
            scene.add.image(rightEdge - 200, y, 'Nguoinhienlieu', 'singleDiverSaved')
                .setScale(1.15)
                .setDepth(2);
            countText = scene.add.text(rightEdge - 140, y, '0 / ' + totalCount, {
                fontSize: '48px',
                fill: '#ffffff',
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
        getLevelCounts: loadLevelCounts,
        getLevelCount: function (levelNumber) {
            return loadLevelCounts()[levelNumber] || 5;
        },
        saveLevelCounts: saveLevelCounts,
        resetDefaultLevelCounts: function () {
            return saveLevelCounts(clone(DEFAULT_LEVEL_COUNTS));
        },
        getQuestionsForLevel: getQuestionsForLevel,
        createLevelSession: createLevelSession,
        parseFile: parseFile,
        downloadTemplate: downloadTemplate,
        showQuestionModal: showQuestionModal,
        forceCloseQuestionModal: forceCloseQuestionModal,
        getDiverFrame: getDiverFrame,
        createDiverTracker: createDiverTracker
    };
})(window);
