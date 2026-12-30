/**
 * QuestionBankUI - Giao diện Ngân hàng câu hỏi & Cài đặt số lượng câu hỏi cho từng màn (1..5).
 * Mở trực tiếp từ nút "Ngân hàng câu hỏi" ở MenuScene hoặc từ LeverScene.
 */
(function (global) {
    'use strict';

    var overlayEl = null;
    var activeTab = 'settings'; // 'settings' | 'import' | 'list'
    var filterLevel = 'all';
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
            '    <div>',
            '      <h2>Ngân Hàng Câu Hỏi &amp; Cài Đặt Màn Chơi</h2>',
            '      <p class="tholan-bank-sub" id="tholan-bank-teacher-sub">Nhập câu hỏi từ file (.xlsx, .csv, .txt, .json) và tùy chỉnh số câu hỏi cho từng màn 1–5</p>',
            '    </div>',
            '    <div class="tholan-header-actions">',
            '      <button type="button" class="tholan-btn tholan-btn-share" id="tholan-share-link-btn" title="Tạo link chia sẻ bộ đề này cho học sinh chơi trên mọi thiết bị">Tạo link cho học sinh</button>',
            '      <button type="button" class="tholan-btn tholan-btn-ghost" id="tholan-logout-btn" title="Đăng xuất / Đổi giáo viên">Đăng xuất</button>',
            '      <button type="button" class="tholan-close-btn" id="tholan-bank-close" title="Đóng">&times;</button>',
            '    </div>',
            '  </div>',
            '  <div id="tholan-share-box" class="tholan-share-box" style="display:none;"></div>',
            '  <div class="tholan-tabs">',
            '    <button type="button" class="tholan-tab is-active" data-tab="settings">Số thợ lặn mỗi màn</button>',
            '    <button type="button" class="tholan-tab" data-tab="import">Nhập câu hỏi từ file</button>',
            '    <button type="button" class="tholan-tab" data-tab="list">Danh sách câu hỏi (<span id="tholan-q-count-badge">0</span>)</button>',
            '  </div>',
            '  <div class="tholan-bank-body">',
            '    <div class="tholan-tab-pane" id="tholan-pane-settings"></div>',
            '    <div class="tholan-tab-pane" id="tholan-pane-import" style="display:none;"></div>',
            '    <div class="tholan-tab-pane" id="tholan-pane-list" style="display:none;"></div>',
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
                global.QuestionManager.getLevelCounts()
            );
            var box = document.getElementById('tholan-share-box');
            box.style.display = 'flex';
            box.innerHTML = [
                '<span class="tholan-share-label">Link gửi học sinh (chứa bộ đề &amp; số câu của bạn):</span>',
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
        }, 4000);
    }

    function switchTab(tab) {
        activeTab = tab;
        overlayEl.querySelectorAll('.tholan-tab').forEach(function (btn) {
            btn.classList.toggle('is-active', btn.dataset.tab === tab);
        });
        document.getElementById('tholan-pane-settings').style.display = tab === 'settings' ? 'block' : 'none';
        document.getElementById('tholan-pane-import').style.display = tab === 'import' ? 'block' : 'none';
        document.getElementById('tholan-pane-list').style.display = tab === 'list' ? 'block' : 'none';

        if (tab === 'settings') renderSettingsPane();
        if (tab === 'import') renderImportPane();
        if (tab === 'list') renderListPane();
    }

    function updateBadge() {
        var badge = document.getElementById('tholan-q-count-badge');
        if (badge) badge.textContent = String(global.QuestionManager.getQuestions().length);
    }

    // ---- Tab 1: Per-Level Question Counts ----

    function renderSettingsPane() {
        var pane = document.getElementById('tholan-pane-settings');
        var counts = global.QuestionManager.getLevelCounts();
        var levelNames = {
            1: 'Màn 1 – Khởi động đại dương (cứu người tiếp nhiên liệu)',
            2: 'Màn 2 – Vượt bẫy tốc độ (đếm ngược thời gian)',
            3: 'Màn 3 – Đại dương sâu thẳm (ngư lôi & quái vật)',
            4: 'Màn 4 – Thả bom tầm sâu (tiêu diệt quái vật đáy biển)',
            5: 'Màn 5 – Đối đầu Thủy Quái Boss'
        };

        var rowsHtml = '';
        for (var lvl = 1; lvl <= 5; lvl++) {
            var poolInfo = global.QuestionManager.getQuestionsForLevel(lvl);
            var availableCount = poolInfo.available.length;
            var warnHtml = availableCount < counts[lvl]
                ? '<span class="tholan-warn-tag">Kho hiện có ' + availableCount + ' câu phù hợp (sẽ tự lặp lại nếu thiếu)</span>'
                : '<span class="tholan-ok-tag">Kho có sẵn ' + availableCount + ' câu phù hợp</span>';

            rowsHtml += [
                '<div class="tholan-level-row">',
                '  <div class="tholan-level-info">',
                '    <div class="tholan-level-title">' + levelNames[lvl] + '</div>',
                '    <div class="tholan-level-meta">' + warnHtml + '</div>',
                '  </div>',
                '  <div class="tholan-stepper">',
                '    <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-delta="-1">−</button>',
                '    <input type="number" min="1" max="100" class="tholan-level-input" data-lvl="' + lvl + '" value="' + counts[lvl] + '" />',
                '    <button type="button" class="tholan-step-btn" data-lvl="' + lvl + '" data-delta="1">+</button>',
                '    <span class="tholan-unit">' + (lvl === 4 ? 'mục tiêu' : 'thợ lặn') + '</span>',
                '  </div>',
                '</div>'
            ].join('');
        }

        pane.innerHTML = [
            '<div class="tholan-quick-bar">',
            '  <span>Đặt nhanh số thợ lặn cần rước (mỗi thợ lặn = 1 câu hỏi đúng):</span>',
            '  <div class="tholan-quick-btns">',
            '    <button type="button" class="tholan-chip" data-all="3">3 thợ lặn</button>',
            '    <button type="button" class="tholan-chip" data-all="5">5 thợ lặn</button>',
            '    <button type="button" class="tholan-chip" data-all="8">8 thợ lặn</button>',
            '    <button type="button" class="tholan-chip" data-all="10">10 thợ lặn</button>',
            '  </div>',
            '</div>',
            '<div class="tholan-level-list">' + rowsHtml + '</div>',
            '<div class="tholan-action-row">',
            '  <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-save-settings">Lưu cài đặt số thợ lặn</button>',
            '  <button type="button" class="tholan-btn tholan-btn-ghost" id="tholan-reset-settings">Mặc định (5 thợ lặn / màn)</button>',
            '</div>'
        ].join('');

        pane.querySelectorAll('.tholan-step-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var lvl = btn.dataset.lvl;
                var delta = parseInt(btn.dataset.delta, 10);
                var input = pane.querySelector('.tholan-level-input[data-lvl="' + lvl + '"]');
                var next = Math.max(1, Math.min(100, (parseInt(input.value, 10) || 1) + delta));
                input.value = next;
                saveFromInputs(false);
            });
        });

        pane.querySelectorAll('.tholan-level-input').forEach(function (input) {
            input.addEventListener('change', function () {
                var val = Math.max(1, Math.min(100, parseInt(input.value, 10) || 1));
                input.value = val;
                saveFromInputs(false);
            });
        });

        pane.querySelectorAll('.tholan-chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
                var val = parseInt(chip.dataset.all, 10);
                pane.querySelectorAll('.tholan-level-input').forEach(function (inp) {
                    inp.value = val;
                });
                saveFromInputs(true);
            });
        });

        pane.querySelector('#tholan-save-settings').addEventListener('click', function () {
            saveFromInputs(true);
        });

        pane.querySelector('#tholan-reset-settings').addEventListener('click', function () {
            global.QuestionManager.resetDefaultLevelCounts();
            renderSettingsPane();
            showToast('Đã đặt lại mặc định 5 câu hỏi cho mỗi màn.', 'success');
        });

        function saveFromInputs(notify) {
            var updated = {};
            pane.querySelectorAll('.tholan-level-input').forEach(function (inp) {
                updated[inp.dataset.lvl] = parseInt(inp.value, 10) || 5;
            });
            global.QuestionManager.saveLevelCounts(updated);
            renderSettingsPane();
            if (notify) showToast('Đã lưu số lượng câu hỏi cho các màn chơi!', 'success');
        }
    }

    // ---- Tab 2: Import from File ----

    function renderImportPane() {
        var pane = document.getElementById('tholan-pane-import');
        pane.innerHTML = [
            '<div class="tholan-import-mode">',
            '  <label><input type="radio" name="tholan-import-mode" value="replace" checked /> Thay thế toàn bộ câu hỏi hiện tại</label>',
            '  <label><input type="radio" name="tholan-import-mode" value="append" /> Thêm vào ngân hàng hiện có</label>',
            '</div>',
            '<div class="tholan-dropzone" id="tholan-dropzone">',
            '  <div class="tholan-drop-icon">📂</div>',
            '  <div class="tholan-drop-title">Kéo thả file câu hỏi vào đây hoặc bấm để chọn file</div>',
            '  <div class="tholan-drop-hint">Hỗ trợ: <strong>.xlsx, .xls (Excel)</strong>, <strong>.csv</strong>, <strong>.txt</strong>, <strong>.json</strong></div>',
            '  <input type="file" id="tholan-file-input" accept=".xlsx,.xls,.csv,.txt,.json" style="display:none;" />',
            '  <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-pick-file-btn">Chọn file từ máy tính</button>',
            '</div>',
            '<div id="tholan-import-result" class="tholan-import-result"></div>',
            '<div class="tholan-template-box">',
            '  <div class="tholan-template-title">Tải file mẫu để soạn câu hỏi nhanh:</div>',
            '  <div class="tholan-template-btns">',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="xlsx">Tải mẫu Excel (.xlsx)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="csv">Tải mẫu CSV (.csv)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="txt">Tải mẫu Word/Text (.txt)</button>',
            '    <button type="button" class="tholan-btn tholan-btn-secondary" data-tpl="json">Tải mẫu JSON (.json)</button>',
            '  </div>',
            '  <div class="tholan-format-guide">',
            '    <strong>Quy ước định dạng:</strong>',
            '    <ul>',
            '      <li><strong>Excel / CSV:</strong> Các cột <code>Câu hỏi | A | B | C | D | Đáp án đúng | Màn</code> (Cột <code>Màn</code> nhập <code>1</code>–<code>5</code> hoặc để trống / <code>0</code> để dùng chung cho tất cả các màn).</li>',
            '      <li><strong>TXT:</strong> Mỗi câu cách nhau 1 dòng trống gồm <code>Câu 1: ...</code>, <code>A. ...</code>, <code>B. ...</code>, <code>C. ...</code>, <code>D. ...</code>, <code>Đáp án: B</code>, tùy chọn <code>Màn: 1</code>.</li>',
            '      <li><strong>JSON:</strong> Mảng đối tượng <code>[{"question": "...", "options": ["...", "...", "...", "..."], "answer": "B", "level": 0}]</code>.</li>',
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
            resultBox.innerHTML = '<div class="tholan-status-info">Đang đọc file <strong>' + escapeHtml(file.name) + '</strong>...</div>';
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

                var warnPart = res.errors.length > 0
                    ? '<div class="tholan-status-warn">Bỏ qua ' + res.errors.length + ' dòng không hợp lệ: ' + escapeHtml(res.errors.slice(0, 3).join(' | ')) + '</div>'
                    : '';

                resultBox.innerHTML = '<div class="tholan-status-ok">Đã nhập thành công <strong>' + res.questions.length + ' câu hỏi</strong> từ <em>' + escapeHtml(file.name) + '</em> (Tổng ngân hàng: <strong>' + finalList.length + ' câu</strong>).' + warnPart + '</div>';
                showToast('Nhập thành công ' + res.questions.length + ' câu hỏi!', 'success');
            });
        }
    }

    // ---- Tab 3: View / Add / Delete Questions ----

    function renderListPane() {
        var pane = document.getElementById('tholan-pane-list');
        var allQuestions = global.QuestionManager.getQuestions();

        var filtered = allQuestions.filter(function (q) {
            var matchLvl = filterLevel === 'all' || String(q.level) === String(filterLevel);
            var matchKw = !searchKeyword || q.question.toLowerCase().indexOf(searchKeyword.toLowerCase()) !== -1;
            return matchLvl && matchKw;
        });

        var itemsHtml = filtered.length === 0
            ? '<div class="tholan-empty">Không có câu hỏi nào khớp với bộ lọc.</div>'
            : filtered.map(function (q, idx) {
                var lvlLabel = q.level === 0 ? 'Tất cả màn' : 'Màn ' + q.level;
                var optsHtml = ['A', 'B', 'C', 'D'].map(function (lt, i) {
                    if (!q.options[i]) return '';
                    var cls = q.answer === lt ? 'tholan-mini-opt is-ans' : 'tholan-mini-opt';
                    return '<span class="' + cls + '"><strong>' + lt + '.</strong> ' + escapeHtml(q.options[i]) + '</span>';
                }).join('');

                return [
                    '<div class="tholan-q-item">',
                    '  <div class="tholan-q-top">',
                    '    <span class="tholan-q-tag">' + lvlLabel + '</span>',
                    '    <span class="tholan-q-text"><strong>#' + (idx + 1) + '</strong> ' + escapeHtml(q.question) + '</span>',
                    '    <button type="button" class="tholan-del-btn" data-id="' + escapeHtml(q.id) + '" title="Xóa câu hỏi">Xóa</button>',
                    '  </div>',
                    '  <div class="tholan-q-opts">' + optsHtml + '</div>',
                    '</div>'
                ].join('');
            }).join('');

        pane.innerHTML = [
            '<div class="tholan-list-toolbar">',
            '  <select id="tholan-filter-level" class="tholan-input">',
            '    <option value="all"' + (filterLevel === 'all' ? ' selected' : '') + '>Tất cả (' + allQuestions.length + ')</option>',
            '    <option value="0"' + (filterLevel === '0' ? ' selected' : '') + '>Dùng chung mọi màn</option>',
            '    <option value="1"' + (filterLevel === '1' ? ' selected' : '') + '>Chỉ Màn 1</option>',
            '    <option value="2"' + (filterLevel === '2' ? ' selected' : '') + '>Chỉ Màn 2</option>',
            '    <option value="3"' + (filterLevel === '3' ? ' selected' : '') + '>Chỉ Màn 3</option>',
            '    <option value="4"' + (filterLevel === '4' ? ' selected' : '') + '>Chỉ Màn 4</option>',
            '    <option value="5"' + (filterLevel === '5' ? ' selected' : '') + '>Chỉ Màn 5</option>',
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
            '    <select id="tholan-new-lvl" class="tholan-input">',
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

    function open(initialTab, onClose) {
        ensureOverlayDOM();
        onCloseCallback = typeof onClose === 'function' ? onClose : null;
        var teacher = global.AuthManager && global.AuthManager.getCurrentTeacher();
        var sub = document.getElementById('tholan-bank-teacher-sub');
        if (sub) {
            sub.textContent = teacher
                ? 'Đang đăng nhập: ' + teacher.displayName + ' (@' + teacher.username + ') — Mọi câu hỏi & cài đặt được lưu riêng cho tài khoản này'
                : 'Nhập câu hỏi từ file (.xlsx, .csv, .txt, .json) và tùy chỉnh số câu hỏi cho từng màn 1–5';
        }
        var shareBox = document.getElementById('tholan-share-box');
        if (shareBox) shareBox.style.display = 'none';
        updateBadge();
        overlayEl.style.display = 'flex';
        if (global.syncGameModalLock) global.syncGameModalLock();
        switchTab(initialTab || 'settings');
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
