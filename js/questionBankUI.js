/**
 * QuestionBankUI - Giao diện Ngân hàng câu hỏi, Cài đặt mức độ Nhận biết / Thông hiểu / Vận dụng
 * cho từng màn (1..5), Nhập câu hỏi từ Word (.docx) / PDF (.pdf) / Excel / CSV / TXT / JSON,
 * và Bảng Quản trị Tài khoản + Dung lượng (MB) dành riêng cho Admin.
 */
(function (global) {
    'use strict';

    var overlayEl = null;
    var activeTab = 'settings'; // 'settings' | 'import' | 'list' | 'admin'
    var filterLevel = 'all';
    var filterDiff = 'all';
    var searchKeyword = '';
    var onCloseCallback = null;

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function ensureOverlayDOM() {
        if (overlayEl) return overlayEl;

        overlayEl = document.createElement('div');
        overlayEl.id = 'tholan-bank-overlay';
        overlayEl.className = 'tholan-modal-backdrop';
        overlayEl.style.display = 'none';
        overlayEl.innerHTML = [
            '<div class="tholan-bank-panel" role="dialog" aria-modal="true">',
            '  <div class="tholan-bank-header">',
            '    <div class="tholan-bank-title-wrap">',
            '      <h2>Ngân Hàng Câu Hỏi &amp; Cài Đặt Màn Chơi</h2>',
            '      <p class="tholan-bank-sub" id="tholan-bank-teacher-sub"></p>',
            '    </div>',
            '    <div class="tholan-header-actions">',
            '      <button type="button" class="tholan-btn tholan-btn-share" id="tholan-share-link-btn">Tạo link cho học sinh</button>',
            '      <button type="button" class="tholan-btn tholan-btn-ghost" id="tholan-logout-btn">Đăng xuất</button>',
            '      <button type="button" class="tholan-close-btn" id="tholan-bank-close" title="Đóng">&times;</button>',
            '    </div>',
            '  </div>',
            '  <div id="tholan-share-box" class="tholan-share-box" style="display:none;"></div>',
            '  <div class="tholan-tabs">',
            '    <button type="button" class="tholan-tab is-active" data-tab="settings">Phân bổ mức độ mỗi màn</button>',
            '    <button type="button" class="tholan-tab" data-tab="import">Nhập file (Word / PDF / Excel)</button>',
            '    <button type="button" class="tholan-tab" data-tab="list">Danh sách câu hỏi (<span id="tholan-q-count-badge">0</span>)</button>',
            '    <button type="button" class="tholan-tab tholan-tab-admin" data-tab="admin" id="tholan-tab-admin" style="display:none;">Quản trị Admin (Tài khoản &amp; MB)</button>',
            '  </div>',
            '  <div class="tholan-bank-body">',
            '    <div class="tholan-tab-pane" id="tholan-pane-settings"></div>',
            '    <div class="tholan-tab-pane" id="tholan-pane-import" style="display:none;"></div>',
            '    <div class="tholan-tab-pane" id="tholan-pane-list" style="display:none;"></div>',
            '    <div class="tholan-tab-pane" id="tholan-pane-admin" style="display:none;"></div>',
            '  </div>',
            '  <div class="tholan-bank-footer">',
            '    <div id="tholan-bank-toast" class="tholan-toast"></div>',
            '    <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-bank-done">Hoàn tất &amp; Quay lại game</button>',
            '  </div>',
            '</div>'
        ].join('');

        document.body.appendChild(overlayEl);

        overlayEl.querySelector('#tholan-bank-close').addEventListener('click', close);
        overlayEl.querySelector('#tholan-bank-done').addEventListener('click', close);
        ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (evName) {
            overlayEl.addEventListener(evName, function (e) { e.stopPropagation(); });
        });

        overlayEl.querySelector('#tholan-share-link-btn').addEventListener('click', function () {
            if (!global.AuthManager) return;
            var link = global.AuthManager.createShareLink(
                global.QuestionManager.getQuestions(),
                global.QuestionManager.getLevelMatrix()
            );
            var box = document.getElementById('tholan-share-box');
            box.style.display = 'flex';
            box.innerHTML = [
                '<span class="tholan-share-label">Link gửi học sinh (chứa bộ đề &amp; ma trận mức độ của bạn):</span>',
                '<input type="text" class="tholan-input tholan-share-input" id="tholan-share-url-input" readonly value="' + escapeHtml(link) + '" />',
                '<button type="button" class="tholan-btn tholan-btn-primary" id="tholan-copy-share-btn">Sao chép</button>'
            ].join('');
            var inp = document.getElementById('tholan-share-url-input');
            var copyBtn = document.getElementById('tholan-copy-share-btn');
            copyBtn.addEventListener('click', function () {
                inp.select();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(link).then(function () {
                        showToast('Đã sao chép link chia sẻ cho học sinh!', 'success');
                    }).catch(function () {
                        document.execCommand('copy');
                        showToast('Đã sao chép link chia sẻ cho học sinh!', 'success');
                    });
                } else {
                    document.execCommand('copy');
                    showToast('Đã sao chép link chia sẻ cho học sinh!', 'success');
                }
            });
            showToast('Đã tạo link chia sẻ bộ đề cho học sinh!', 'success');
        });

        overlayEl.querySelector('#tholan-logout-btn').addEventListener('click', function () {
            if (global.AuthManager) {
                global.AuthManager.logout();
            }
            close();
        });

        overlayEl.querySelectorAll('.tholan-tab').forEach(function (btn) {
            btn.addEventListener('click', function () {
                switchTab(btn.dataset.tab);
            });
        });

        return overlayEl;
    }

    var toastTimer = null;
    function showToast(msg, type) {
        var el = document.getElementById('tholan-bank-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'tholan-toast is-visible ' + (type === 'error' ? 'is-error' : 'is-success');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            el.className = 'tholan-toast';
        }, 4200);
    }

    function switchTab(tab) {
        activeTab = tab;
        overlayEl.querySelectorAll('.tholan-tab').forEach(function (btn) {
            btn.classList.toggle('is-active', btn.dataset.tab === tab);
        });
        document.getElementById('tholan-pane-settings').style.display = tab === 'settings' ? 'block' : 'none';
        document.getElementById('tholan-pane-import').style.display = tab === 'import' ? 'block' : 'none';
        document.getElementById('tholan-pane-list').style.display = tab === 'list' ? 'block' : 'none';
        document.getElementById('tholan-pane-admin').style.display = tab === 'admin' ? 'block' : 'none';

        if (tab === 'settings') renderSettingsPane();
        if (tab === 'import') renderImportPane();
        if (tab === 'list') renderListPane();
        if (tab === 'admin') renderAdminPane();
    }

    function updateBadge() {
        var badge = document.getElementById('tholan-q-count-badge');
        if (badge) badge.textContent = String(global.QuestionManager.getQuestions().length);
    }

    // ---- Tab 1: Per-Level Difficulty Matrix (Nhận biết / Thông hiểu / Vận dụng) ----

    function renderSettingsPane() {
        var pane = document.getElementById('tholan-pane-settings');
        var matrix = global.QuestionManager.getLevelMatrix();
        var levelNames = {
            1: 'Màn 1 – Khởi động đại dương',
            2: 'Màn 2 – Vượt bẫy tốc độ',
            3: 'Màn 3 – Đại dương sâu thẳm',
            4: 'Màn 4 – Thả bom tầm sâu',
            5: 'Màn 5 – Đối đầu Thủy Quái Boss'
        };

        var rowsHtml = '';
        for (var lvl = 1; lvl <= 5; lvl++) {
            var cfg = matrix[lvl] || { nb: 2, th: 2, vd: 1 };
            var total = (cfg.nb || 0) + (cfg.th || 0) + (cfg.vd || 0);
            var pool = global.QuestionManager.getQuestionsForLevel(lvl);
            var availNB = pool.byDifficulty.nb.length;
            var availTH = pool.byDifficulty.th.length;
            var availVD = pool.byDifficulty.vd.length;
            var unit = lvl === 4 ? 'mục tiêu' : 'thợ lặn';

            rowsHtml += [
                '<div class="tholan-matrix-row">',
                '  <div class="tholan-matrix-info">',
                '    <div class="tholan-level-title">' + levelNames[lvl] + ' <span class="tholan-total-pill">Tổng: ' + total + ' ' + unit + '</span></div>',
                '    <div class="tholan-level-meta">Kho sẵn có: ',
                '      <span class="' + (availNB < cfg.nb ? 'tholan-warn-tag' : 'tholan-ok-tag') + '">NB: ' + availNB + '</span> · ',
                '      <span class="' + (availTH < cfg.th ? 'tholan-warn-tag' : 'tholan-ok-tag') + '">TH: ' + availTH + '</span> · ',
                '      <span class="' + (availVD < cfg.vd ? 'tholan-warn-tag' : 'tholan-ok-tag') + '">VD: ' + availVD + '</span>',
                '    </div>',
                '  </div>',
                '  <div class="tholan-matrix-controls">',
                '    <div class="tholan-diff-box is-nb">',
                '      <span class="tholan-diff-label">Nhận biết</span>',
                '      <div class="tholan-stepper">',
                '        <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-diff="nb" data-delta="-1">−</button>',
                '        <input type="number" min="0" max="50" class="tholan-level-input" data-lvl="' + lvl + '" data-diff="nb" value="' + cfg.nb + '" />',
                '        <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-diff="nb" data-delta="1">+</button>',
                '      </div>',
                '    </div>',
                '    <div class="tholan-diff-box is-th">',
                '      <span class="tholan-diff-label">Thông hiểu</span>',
                '      <div class="tholan-stepper">',
                '        <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-diff="th" data-delta="-1">−</button>',
                '        <input type="number" min="0" max="50" class="tholan-level-input" data-lvl="' + lvl + '" data-diff="th" value="' + cfg.th + '" />',
                '        <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-diff="th" data-delta="1">+</button>',
                '      </div>',
                '    </div>',
                '    <div class="tholan-diff-box is-vd">',
                '      <span class="tholan-diff-label">Vận dụng</span>',
                '      <div class="tholan-stepper">',
                '        <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-diff="vd" data-delta="-1">−</button>',
                '        <input type="number" min="0" max="50" class="tholan-level-input" data-lvl="' + lvl + '" data-diff="vd" value="' + cfg.vd + '" />',
                '        <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-diff="vd" data-delta="1">+</button>',
                '      </div>',
                '    </div>',
                '  </div>',
                '</div>'
            ].join('');
        }

        pane.innerHTML = [
            '<div class="tholan-quick-bar">',
            '  <span>Mẫu phân bổ nhanh cho cả 5 màn (Tổng số câu = Số thợ lặn cần rước):</span>',
            '  <div class="tholan-quick-btns">',
            '    <button type="button" class="tholan-chip" data-preset="3,2,0">Cơ bản (3 NB · 2 TH · 0 VD)</button>',
            '    <button type="button" class="tholan-chip" data-preset="2,2,1">Cân bằng (2 NB · 2 TH · 1 VD)</button>',
            '    <button type="button" class="tholan-chip" data-preset="2,3,3">Nâng cao (2 NB · 3 TH · 3 VD)</button>',
            '  </div>',
            '</div>',
            '<div class="tholan-level-list">' + rowsHtml + '</div>',
            '<div class="tholan-action-row">',
            '  <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-save-settings">Lưu ma trận câu hỏi</button>',
            '  <button type="button" class="tholan-btn tholan-btn-ghost" id="tholan-reset-settings">Đặt lại mặc định</button>',
            '</div>'
        ].join('');

        function collectAndSave(notify) {
            var nextMatrix = {};
            for (var l = 1; l <= 5; l++) {
                var nb = parseInt(pane.querySelector('.tholan-level-input[data-lvl="' + l + '"][data-diff="nb"]').value, 10) || 0;
                var th = parseInt(pane.querySelector('.tholan-level-input[data-lvl="' + l + '"][data-diff="th"]').value, 10) || 0;
                var vd = parseInt(pane.querySelector('.tholan-level-input[data-lvl="' + l + '"][data-diff="vd"]').value, 10) || 0;
                if (nb + th + vd === 0) nb = 1;
                nextMatrix[l] = { nb: nb, th: th, vd: vd };
            }
            global.QuestionManager.saveLevelMatrix(nextMatrix);
            renderSettingsPane();
            if (notify) showToast('Đã lưu phân bổ Nhận biết / Thông hiểu / Vận dụng cho 5 màn!', 'success');
        }

        pane.querySelectorAll('.tholan-step-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var inp = pane.querySelector('.tholan-level-input[data-lvl="' + btn.dataset.lvl + '"][data-diff="' + btn.dataset.diff + '"]');
                var delta = parseInt(btn.dataset.delta, 10);
                var val = Math.max(0, Math.min(50, (parseInt(inp.value, 10) || 0) + delta));
                inp.value = val;
                collectAndSave(false);
            });
        });

        pane.querySelectorAll('.tholan-level-input').forEach(function (inp) {
            inp.addEventListener('change', function () {
                inp.value = Math.max(0, Math.min(50, parseInt(inp.value, 10) || 0));
                collectAndSave(false);
            });
        });

        pane.querySelectorAll('[data-preset]').forEach(function (chip) {
            chip.addEventListener('click', function () {
                var parts = chip.dataset.preset.split(',').map(function (x) { return parseInt(x, 10); });
                for (var l = 1; l <= 5; l++) {
                    pane.querySelector('.tholan-level-input[data-lvl="' + l + '"][data-diff="nb"]').value = parts[0];
                    pane.querySelector('.tholan-level-input[data-lvl="' + l + '"][data-diff="th"]').value = parts[1];
                    pane.querySelector('.tholan-level-input[data-lvl="' + l + '"][data-diff="vd"]').value = parts[2];
                }
                collectAndSave(true);
            });
        });

        pane.querySelector('#tholan-save-settings').addEventListener('click', function () {
            collectAndSave(true);
        });

        pane.querySelector('#tholan-reset-settings').addEventListener('click', function () {
            global.QuestionManager.resetDefaultLevelMatrix();
            renderSettingsPane();
            showToast('Đã khôi phục phân bổ mặc định cho 5 màn.', 'success');
        });
    }

    // ---- Tab 2: Import from Word (.docx), PDF (.pdf), Excel, CSV, TXT, JSON ----

    function renderImportPane() {
        var pane = document.getElementById('tholan-pane-import');
        pane.innerHTML = [
            '<div class="tholan-import-mode">',
            '  <label><input type="radio" name="tholan-import-mode" value="replace" checked /> Thay thế toàn bộ câu hỏi hiện tại</label>',
            '  <label><input type="radio" name="tholan-import-mode" value="append" /> Thêm vào ngân hàng hiện có</label>',
            '</div>',
            '<div class="tholan-dropzone" id="tholan-dropzone">',
            '  <div class="tholan-drop-icon">📂</div>',
            '  <div class="tholan-drop-title">Kéo thả file đề vào đây hoặc bấm để chọn file</div>',
            '  <div class="tholan-drop-hint">Hỗ trợ đầy đủ: <strong>Word (.docx)</strong>, <strong>PDF (.pdf)</strong>, <strong>Excel (.xlsx, .xls)</strong>, <strong>.csv</strong>, <strong>.txt</strong>, <strong>.json</strong></div>',
            '  <input type="file" id="tholan-file-input" accept=".docx,.pdf,.xlsx,.xls,.csv,.txt,.json" style="display:none;" />',
            '  <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-pick-file-btn">Chọn file từ máy tính</button>',
            '</div>',
            '<div id="tholan-import-result" class="tholan-import-result"></div>',
            '<div class="tholan-template-box">',
            '  <div class="tholan-template-title">Tải file mẫu chuẩn (có sẵn cột Mức độ: Nhận biết / Thông hiểu / Vận dụng):</div>',
            '  <div class="tholan-template-btns">',
            '    <button type="button" class="tholan-btn tholan-btn-word" data-tpl="docx">Tải mẫu Word (.docx)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-pdf" data-tpl="pdf">Tải mẫu PDF (.pdf)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="xlsx">Tải mẫu Excel (.xlsx)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="csv">Tải mẫu CSV (.csv)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="txt">Tải mẫu Text (.txt)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="json">Tải mẫu JSON (.json)</button>',
            '  </div>',
            '  <div class="tholan-format-guide">',
            '    <strong>Quy ước định dạng:</strong>',
            '    <ul>',
            '      <li><strong>Word (.docx) / PDF (.pdf) / TXT:</strong> Mỗi câu gồm <code>Câu 1: ...</code>, các dòng <code>A.</code> <code>B.</code> <code>C.</code> <code>D.</code>, dòng <code>Đáp án: B</code>, tùy chọn <code>Mức độ: Nhận biết / Thông hiểu / Vận dụng</code> và <code>Màn: 1</code> (hoặc <code>0</code> cho tất cả).</li>',
            '      <li><strong>Excel / CSV:</strong> Các cột <code>Câu hỏi | A | B | C | D | Đáp án đúng | Mức độ | Màn</code>.</li>',
            '      <li><strong>JSON:</strong> Mảng đối tượng <code>[{"question":"...","options":[...],"answer":"B","difficulty":"Thông hiểu","level":1}]</code>.</li>',
            '    </ul>',
            '  </div>',
            '</div>'
        ].join('');

        var dropzone = pane.querySelector('#tholan-dropzone');
        var fileInput = pane.querySelector('#tholan-file-input');
        var pickBtn = pane.querySelector('#tholan-pick-file-btn');
        var resultBox = pane.querySelector('#tholan-import-result');

        pickBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            fileInput.click();
        });
        dropzone.addEventListener('click', function () {
            fileInput.click();
        });

        dropzone.addEventListener('dragover', function (e) {
            e.preventDefault();
            dropzone.classList.add('is-dragover');
        });
        dropzone.addEventListener('dragleave', function () {
            dropzone.classList.remove('is-dragover');
        });
        dropzone.addEventListener('drop', function (e) {
            e.preventDefault();
            dropzone.classList.remove('is-dragover');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFile(e.dataTransfer.files[0]);
            }
        });

        fileInput.addEventListener('change', function () {
            if (fileInput.files && fileInput.files[0]) {
                handleFile(fileInput.files[0]);
                fileInput.value = '';
            }
        });

        pane.querySelectorAll('[data-tpl]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                global.QuestionManager.downloadTemplate(btn.dataset.tpl);
            });
        });

        function handleFile(file) {
            resultBox.innerHTML = '<div class="tholan-status-info">Đang đọc và phân tích file <strong>' + escapeHtml(file.name) + '</strong>...</div>';
            global.QuestionManager.parseFile(file).then(function (res) {
                if (res.questions.length === 0) {
                    var errHtml = res.errors.slice(0, 6).map(function (er) { return '<li>' + escapeHtml(er) + '</li>'; }).join('');
                    resultBox.innerHTML = '<div class="tholan-status-error"><strong>Không nhập được câu hỏi nào từ file "' + escapeHtml(file.name) + '".</strong><ul>' + errHtml + '</ul></div>';
                    showToast('Nhập file thất bại. Vui lòng kiểm tra định dạng!', 'error');
                    return;
                }

                var mode = pane.querySelector('input[name="tholan-import-mode"]:checked').value;
                var finalList = mode === 'append'
                    ? global.QuestionManager.getQuestions().concat(res.questions)
                    : res.questions;

                global.QuestionManager.saveQuestions(finalList);
                updateBadge();

                var nbC = res.questions.filter(function (q) { return q.difficulty === 'nb'; }).length;
                var thC = res.questions.filter(function (q) { return q.difficulty === 'th'; }).length;
                var vdC = res.questions.filter(function (q) { return q.difficulty === 'vd'; }).length;

                var warnPart = res.errors.length > 0
                    ? '<div class="tholan-status-warn">Bỏ qua ' + res.errors.length + ' đoạn không hợp lệ.</div>'
                    : '';

                resultBox.innerHTML = '<div class="tholan-status-ok">Đã nhập thành công <strong>' + res.questions.length + ' câu hỏi</strong> (Nhận biết: ' + nbC + ' · Thông hiểu: ' + thC + ' · Vận dụng: ' + vdC + ') từ <em>' + escapeHtml(file.name) + '</em>. Tổng ngân hàng: <strong>' + finalList.length + ' câu</strong>.' + warnPart + '</div>';
                showToast('Nhập thành công ' + res.questions.length + ' câu hỏi!', 'success');
            });
        }
    }

    // ---- Tab 3: Question List (with Level + Difficulty filters) ----

    function renderListPane() {
        var pane = document.getElementById('tholan-pane-list');
        var allQuestions = global.QuestionManager.getQuestions();

        var filtered = allQuestions.filter(function (q) {
            var matchLvl = filterLevel === 'all' || String(q.level) === String(filterLevel);
            var matchDiff = filterDiff === 'all' || q.difficulty === filterDiff;
            var matchKw = !searchKeyword || q.question.toLowerCase().indexOf(searchKeyword.toLowerCase()) !== -1;
            return matchLvl && matchDiff && matchKw;
        });

        var itemsHtml = filtered.length === 0
            ? '<div class="tholan-empty">Không có câu hỏi nào khớp với bộ lọc.</div>'
            : filtered.map(function (q, idx) {
                var lvlLabel = q.level === 0 ? 'Tất cả màn' : 'Màn ' + q.level;
                var diffLabel = global.QuestionManager.getDifficultyLabel(q.difficulty);
                var optsHtml = ['A', 'B', 'C', 'D'].map(function (lt, i) {
                    if (!q.options[i]) return '';
                    var cls = q.answer === lt ? 'tholan-mini-opt is-ans' : 'tholan-mini-opt';
                    return '<span class="' + cls + '"><strong>' + lt + '.</strong> ' + escapeHtml(q.options[i]) + '</span>';
                }).join('');

                return [
                    '<div class="tholan-q-item">',
                    '  <div class="tholan-q-top">',
                    '    <span class="tholan-q-tag">' + lvlLabel + '</span>',
                    '    <span class="tholan-diff-pill is-' + escapeHtml(q.difficulty || 'nb') + '">' + diffLabel + '</span>',
                    '    <span class="tholan-q-text"><strong>#' + (idx + 1) + '</strong> ' + escapeHtml(q.question) + '</span>',
                    '    <button type="button" class="tholan-del-btn" data-id="' + escapeHtml(q.id) + '">Xóa</button>',
                    '  </div>',
                    '  <div class="tholan-q-opts">' + optsHtml + '</div>',
                    '</div>'
                ].join('');
            }).join('');

        pane.innerHTML = [
            '<div class="tholan-list-toolbar">',
            '  <select id="tholan-filter-level" class="tholan-input">',
            '    <option value="all"' + (filterLevel === 'all' ? ' selected' : '') + '>Tất cả màn (' + allQuestions.length + ')</option>',
            '    <option value="0"' + (filterLevel === '0' ? ' selected' : '') + '>Dùng chung mọi màn</option>',
            '    <option value="1"' + (filterLevel === '1' ? ' selected' : '') + '>Màn 1</option>',
            '    <option value="2"' + (filterLevel === '2' ? ' selected' : '') + '>Màn 2</option>',
            '    <option value="3"' + (filterLevel === '3' ? ' selected' : '') + '>Màn 3</option>',
            '    <option value="4"' + (filterLevel === '4' ? ' selected' : '') + '>Màn 4</option>',
            '    <option value="5"' + (filterLevel === '5' ? ' selected' : '') + '>Màn 5</option>',
            '  </select>',
            '  <select id="tholan-filter-diff" class="tholan-input">',
            '    <option value="all"' + (filterDiff === 'all' ? ' selected' : '') + '>Tất cả mức độ</option>',
            '    <option value="nb"' + (filterDiff === 'nb' ? ' selected' : '') + '>Nhận biết</option>',
            '    <option value="th"' + (filterDiff === 'th' ? ' selected' : '') + '>Thông hiểu</option>',
            '    <option value="vd"' + (filterDiff === 'vd' ? ' selected' : '') + '>Vận dụng</option>',
            '  </select>',
            '  <input type="text" id="tholan-search-q" class="tholan-input" placeholder="Tìm kiếm nội dung câu hỏi..." value="' + escapeHtml(searchKeyword) + '" />',
            '  <button type="button" class="tholan-btn tholan-btn-secondary" id="tholan-toggle-add">+ Thêm câu hỏi</button>',
            '  <button type="button" class="tholan-btn tholan-btn-ghost" id="tholan-reset-default-q">Khôi phục mặc định</button>',
            '</div>',
            '<form id="tholan-add-form" class="tholan-add-form" style="display:none;">',
            '  <div class="tholan-form-grid">',
            '    <input type="text" id="tholan-new-q" class="tholan-input tholan-span-2" placeholder="Nhập nội dung câu hỏi..." required />',
            '    <input type="text" id="tholan-new-a" class="tholan-input" placeholder="Đáp án A" required />',
            '    <input type="text" id="tholan-new-b" class="tholan-input" placeholder="Đáp án B" required />',
            '    <input type="text" id="tholan-new-c" class="tholan-input" placeholder="Đáp án C" />',
            '    <input type="text" id="tholan-new-d" class="tholan-input" placeholder="Đáp án D" />',
            '    <select id="tholan-new-ans" class="tholan-input">',
            '      <option value="A">Đáp án đúng: A</option>',
            '      <option value="B">Đáp án đúng: B</option>',
            '      <option value="C">Đáp án đúng: C</option>',
            '      <option value="D">Đáp án đúng: D</option>',
            '    </select>',
            '    <select id="tholan-new-diff" class="tholan-input">',
            '      <option value="nb">Mức độ: Nhận biết</option>',
            '      <option value="th">Mức độ: Thông hiểu</option>',
            '      <option value="vd">Mức độ: Vận dụng</option>',
            '    </select>',
            '    <select id="tholan-new-lvl" class="tholan-input tholan-span-2">',
            '      <option value="0">Áp dụng: Tất cả các màn</option>',
            '      <option value="1">Áp dụng: Màn 1</option>',
            '      <option value="2">Áp dụng: Màn 2</option>',
            '      <option value="3">Áp dụng: Màn 3</option>',
            '      <option value="4">Áp dụng: Màn 4</option>',
            '      <option value="5">Áp dụng: Màn 5</option>',
            '    </select>',
            '  </div>',
            '  <div class="tholan-action-row">',
            '    <button type="submit" class="tholan-btn tholan-btn-primary">Lưu câu hỏi</button>',
            '    <button type="button" class="tholan-btn tholan-btn-ghost" id="tholan-cancel-add">Hủy</button>',
            '  </div>',
            '</form>',
            '<div class="tholan-q-list">' + itemsHtml + '</div>'
        ].join('');

        pane.querySelector('#tholan-filter-level').addEventListener('change', function (e) {
            filterLevel = e.target.value;
            renderListPane();
        });
        pane.querySelector('#tholan-filter-diff').addEventListener('change', function (e) {
            filterDiff = e.target.value;
            renderListPane();
        });

        var searchEl = pane.querySelector('#tholan-search-q');
        searchEl.addEventListener('input', function (e) {
            searchKeyword = e.target.value;
            renderListPane();
            var nextInput = document.getElementById('tholan-search-q');
            if (nextInput) {
                nextInput.focus();
                nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
            }
        });

        var addForm = pane.querySelector('#tholan-add-form');
        pane.querySelector('#tholan-toggle-add').addEventListener('click', function () {
            addForm.style.display = addForm.style.display === 'none' ? 'block' : 'none';
        });
        pane.querySelector('#tholan-cancel-add').addEventListener('click', function () {
            addForm.style.display = 'none';
        });

        addForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var added = global.QuestionManager.addQuestion({
                question: document.getElementById('tholan-new-q').value,
                A: document.getElementById('tholan-new-a').value,
                B: document.getElementById('tholan-new-b').value,
                C: document.getElementById('tholan-new-c').value,
                D: document.getElementById('tholan-new-d').value,
                answer: document.getElementById('tholan-new-ans').value,
                difficulty: document.getElementById('tholan-new-diff').value,
                level: document.getElementById('tholan-new-lvl').value
            });
            if (added) {
                updateBadge();
                renderListPane();
                showToast('Đã thêm câu hỏi mới vào ngân hàng!', 'success');
            } else {
                showToast('Vui lòng nhập đầy đủ nội dung câu hỏi và ít nhất 2 đáp án.', 'error');
            }
        });

        pane.querySelector('#tholan-reset-default-q').addEventListener('click', function () {
            if (confirm('Khôi phục lại 10 câu hỏi Tin học mặc định?')) {
                global.QuestionManager.resetDefaultQuestions();
                updateBadge();
                renderListPane();
                showToast('Đã khôi phục bộ câu hỏi mặc định.', 'success');
            }
        });

        pane.querySelectorAll('.tholan-del-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                global.QuestionManager.deleteQuestion(btn.dataset.id);
                updateBadge();
                renderListPane();
                showToast('Đã xóa câu hỏi.', 'success');
            });
        });
    }

    // ---- Tab 4: Admin Dashboard (Manage Accounts & Storage Usage in MB) ----

    function renderAdminPane() {
        var pane = document.getElementById('tholan-pane-admin');
        if (!global.AuthManager || !global.AuthManager.isAdminLoggedIn()) {
            pane.innerHTML = '<div class="tholan-empty">Chỉ tài khoản Admin mới có quyền truy cập khu vực này.</div>';
            return;
        }

        var report = global.AuthManager.getAdminAccountsReport();
        var rowsHtml = report.accounts.map(function (acc) {
            var isAdm = acc.role === 'admin';
            var dateStr = new Date(acc.createdAt).toLocaleDateString('vi-VN');
            var actionsHtml = isAdm
                ? '<span class="tholan-admin-protected">Tài khoản hệ thống</span>'
                : [
                    '<button type="button" class="tholan-btn tholan-btn-ghost tholan-btn-sm" data-adm-reset="' + escapeHtml(acc.username) + '">Đặt lại MK (123456)</button>',
                    '<button type="button" class="tholan-btn tholan-btn-ghost tholan-btn-sm" data-adm-clear="' + escapeHtml(acc.username) + '">Xóa dữ liệu</button>',
                    '<button type="button" class="tholan-del-btn" data-adm-del="' + escapeHtml(acc.username) + '">Xóa TK</button>'
                ].join(' ');

            return [
                '<tr>',
                '  <td><strong>' + escapeHtml(acc.displayName) + '</strong><br/><span class="tholan-sub-muted">@' + escapeHtml(acc.username) + '</span></td>',
                '  <td><span class="tholan-role-pill ' + (isAdm ? 'is-admin' : 'is-teacher') + '">' + (isAdm ? 'Admin' : 'Giáo viên') + '</span></td>',
                '  <td><strong>' + acc.questionCount + '</strong> câu</td>',
                '  <td><strong class="tholan-mb-val">' + acc.labelSmart + '</strong></td>',
                '  <td>' + dateStr + '</td>',
                '  <td class="tholan-admin-actions">' + actionsHtml + '</td>',
                '</tr>'
            ].join('');
        }).join('');

        pane.innerHTML = [
            '<div class="tholan-admin-summary">',
            '  <div class="tholan-stat-card">',
            '    <div class="tholan-stat-label">Tổng tài khoản</div>',
            '    <div class="tholan-stat-val">' + report.accounts.length + '</div>',
            '  </div>',
            '  <div class="tholan-stat-card tholan-stat-wide">',
            '    <div class="tholan-stat-label">Tổng dung lượng đã sử dụng (ước tính hạn mức trình duyệt ~' + report.quotaMB + ' MB)</div>',
            '    <div class="tholan-stat-val">' + report.totalLabel + ' <span class="tholan-stat-pct">(' + report.percentUsed.toFixed(2) + '%)</span></div>',
            '    <div class="tholan-storage-bar"><div class="tholan-storage-fill" style="width:' + Math.max(1, report.percentUsed).toFixed(2) + '%"></div></div>',
            '  </div>',
            '</div>',
            '<div class="tholan-admin-create-bar">',
            '  <form id="tholan-admin-create-form" class="tholan-admin-create-form">',
            '    <input type="text" id="tholan-adm-new-name" class="tholan-input" placeholder="Họ tên giáo viên mới" required />',
            '    <input type="text" id="tholan-adm-new-user" class="tholan-input" placeholder="Tên đăng nhập (vd: colan)" required />',
            '    <input type="password" id="tholan-adm-new-pass" class="tholan-input" placeholder="Mật khẩu (>= 4 ký tự)" required />',
            '    <button type="submit" class="tholan-btn tholan-btn-primary">+ Tạo tài khoản GV</button>',
            '  </form>',
            '</div>',
            '<div class="tholan-table-wrap">',
            '  <table class="tholan-admin-table">',
            '    <thead><tr><th>Tài khoản</th><th>Vai trò</th><th>Số câu hỏi</th><th>Dung lượng sử dụng (MB)</th><th>Ngày tạo</th><th>Thao tác quản trị</th></tr></thead>',
            '    <tbody>' + rowsHtml + '</tbody>',
            '  </table>',
            '</div>'
        ].join('');

        pane.querySelector('#tholan-admin-create-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var name = document.getElementById('tholan-adm-new-name').value;
            var user = document.getElementById('tholan-adm-new-user').value;
            var pass = document.getElementById('tholan-adm-new-pass').value;
            var res = global.AuthManager.register(user, name, pass, false);
            if (!res.ok) {
                showToast(res.error, 'error');
                return;
            }
            renderAdminPane();
            showToast('Đã tạo tài khoản giáo viên "' + res.teacher.displayName + '"!', 'success');
        });

        pane.querySelectorAll('[data-adm-reset]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var u = btn.dataset.admReset;
                if (confirm('Đặt lại mật khẩu tài khoản @' + u + ' thành "123456"?')) {
                    global.AuthManager.adminResetPassword(u, '123456');
                    showToast('Đã đặt lại mật khẩu của @' + u + ' thành 123456.', 'success');
                }
            });
        });

        pane.querySelectorAll('[data-adm-clear]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var u = btn.dataset.admClear;
                if (confirm('Xóa toàn bộ câu hỏi và cài đặt màn chơi của @' + u + '?')) {
                    global.AuthManager.adminClearAccountData(u);
                    renderAdminPane();
                    showToast('Đã giải phóng dữ liệu của @' + u + '.', 'success');
                }
            });
        });

        pane.querySelectorAll('[data-adm-del]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var u = btn.dataset.admDel;
                if (confirm('Xóa vĩnh viễn tài khoản @' + u + ' và toàn bộ dữ liệu của họ?')) {
                    var res = global.AuthManager.adminDeleteAccount(u);
                    if (!res.ok) showToast(res.error, 'error');
                    else {
                        renderAdminPane();
                        showToast('Đã xóa tài khoản @' + u + '.', 'success');
                    }
                }
            });
        });
    }

    function open(initialTab, onClose) {
        ensureOverlayDOM();
        onCloseCallback = typeof onClose === 'function' ? onClose : null;
        var teacher = global.AuthManager && global.AuthManager.getCurrentTeacher();
        var isAdmin = !!(global.AuthManager && global.AuthManager.isAdminLoggedIn());

        var adminTabBtn = document.getElementById('tholan-tab-admin');
        if (adminTabBtn) adminTabBtn.style.display = isAdmin ? 'inline-block' : 'none';

        var sub = document.getElementById('tholan-bank-teacher-sub');
        if (sub) {
            sub.textContent = teacher
                ? (isAdmin
                    ? 'Đang đăng nhập: Quản trị viên (@admin) — Toàn quyền quản lý tài khoản, dung lượng & ngân hàng câu hỏi'
                    : 'Đang đăng nhập: ' + teacher.displayName + ' (@' + teacher.username + ') — Dữ liệu lưu riêng cho tài khoản này')
                : 'Nhập câu hỏi từ Word, PDF, Excel và phân bổ mức độ Nhận biết / Thông hiểu / Vận dụng';
        }
        var shareBox = document.getElementById('tholan-share-box');
        if (shareBox) shareBox.style.display = 'none';
        updateBadge();
        overlayEl.style.display = 'flex';
        if (global.syncGameModalLock) global.syncGameModalLock();
        switchTab(initialTab || (isAdmin ? 'admin' : 'settings'));
    }

    function close() {
        if (overlayEl) overlayEl.style.display = 'none';
        if (global.syncGameModalLock) global.syncGameModalLock();
        if (onCloseCallback) {
            var cb = onCloseCallback;
            onCloseCallback = null;
            cb();
        }
    }

    global.QuestionBankUI = {
        open: open,
        close: close
    };
})(window);
