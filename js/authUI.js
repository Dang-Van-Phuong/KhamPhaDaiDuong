/**
 * AuthUI - Hộp thoại Đăng nhập / Đăng ký Giáo viên và tạo link chia sẻ lớp học.
 */
(function (global) {
    'use strict';

    var overlayEl = null;
    var activeMode = 'login'; // 'login' | 'register'
    var onSuccessCallback = null;
    var onCancelCallback = null;

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function ensureDOM() {
        if (overlayEl) return overlayEl;

        overlayEl = document.createElement('div');
        overlayEl.id = 'tholan-auth-overlay';
        overlayEl.className = 'tholan-modal-backdrop';
        overlayEl.style.display = 'none';
        overlayEl.innerHTML = [
            '<div class="tholan-auth-card" role="dialog" aria-modal="true">',
            '  <div class="tholan-bank-header">',
            '    <div>',
            '      <h2>Tài Khoản Giáo Viên</h2>',
            '      <p class="tholan-bank-sub">Mỗi giáo viên có ngân hàng câu hỏi và cài đặt số câu mỗi màn riêng biệt</p>',
            '    </div>',
            '    <button type="button" class="tholan-close-btn" id="tholan-auth-close" title="Đóng">&times;</button>',
            '  </div>',
            '  <div class="tholan-tabs">',
            '    <button type="button" class="tholan-tab is-active" data-auth-tab="login">Đăng nhập</button>',
            '    <button type="button" class="tholan-tab" data-auth-tab="register">Đăng ký giáo viên mới</button>',
            '  </div>',
            '  <div class="tholan-auth-body">',
            '    <div id="tholan-auth-error" class="tholan-auth-error" style="display:none;"></div>',
            '    <form id="tholan-login-form">',
            '      <label class="tholan-field-label">Tên đăng nhập</label>',
            '      <input type="text" id="tholan-login-user" class="tholan-input tholan-full" placeholder="Ví dụ: giaovien" autocomplete="username" required />',
            '      <label class="tholan-field-label">Mật khẩu</label>',
            '      <input type="password" id="tholan-login-pass" class="tholan-input tholan-full" placeholder="Nhập mật khẩu" autocomplete="current-password" required />',
            '      <div class="tholan-auth-demo-note">',
            '        Tài khoản dùng thử có sẵn: <code>giaovien</code> / <code>123456</code><br/>',
            '        Hoặc chuyển sang tab <strong>Đăng ký giáo viên mới</strong> để tạo kho câu hỏi riêng.',
            '      </div>',
            '      <div class="tholan-action-row">',
            '        <button type="submit" class="tholan-btn tholan-btn-primary tholan-full">Đăng nhập</button>',
            '      </div>',
            '    </form>',
            '    <form id="tholan-register-form" style="display:none;">',
            '      <label class="tholan-field-label">Tên hiển thị (Họ tên giáo viên)</label>',
            '      <input type="text" id="tholan-reg-name" class="tholan-input tholan-full" placeholder="Ví dụ: Thầy Phương / Cô Lan" required />',
            '      <label class="tholan-field-label">Tên đăng nhập (viết liền không dấu)</label>',
            '      <input type="text" id="tholan-reg-user" class="tholan-input tholan-full" placeholder="Ví dụ: thayphuong" autocomplete="username" required />',
            '      <label class="tholan-field-label">Mật khẩu (tối thiểu 4 ký tự)</label>',
            '      <input type="password" id="tholan-reg-pass" class="tholan-input tholan-full" placeholder="Nhập mật khẩu" autocomplete="new-password" required />',
            '      <label class="tholan-field-label">Nhập lại mật khẩu</label>',
            '      <input type="password" id="tholan-reg-pass2" class="tholan-input tholan-full" placeholder="Xác nhận mật khẩu" autocomplete="new-password" required />',
            '      <div class="tholan-action-row">',
            '        <button type="submit" class="tholan-btn tholan-btn-primary tholan-full">Tạo tài khoản &amp; Đăng nhập</button>',
            '      </div>',
            '    </form>',
            '    <div id="tholan-existing-teachers" class="tholan-existing-teachers"></div>',
            '  </div>',
            '</div>'
        ].join('');

        document.body.appendChild(overlayEl);

        overlayEl.querySelector('#tholan-auth-close').addEventListener('click', cancel);
        ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (evName) {
            overlayEl.addEventListener(evName, function (e) { e.stopPropagation(); });
        });

        overlayEl.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                switchMode(btn.dataset.authTab);
            });
        });

        overlayEl.querySelector('#tholan-login-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var u = document.getElementById('tholan-login-user').value;
            var p = document.getElementById('tholan-login-pass').value;
            var res = global.AuthManager.login(u, p);
            if (!res.ok) {
                showError(res.error);
                return;
            }
            finishSuccess(res.teacher);
        });

        overlayEl.querySelector('#tholan-register-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var name = document.getElementById('tholan-reg-name').value;
            var u = document.getElementById('tholan-reg-user').value;
            var p1 = document.getElementById('tholan-reg-pass').value;
            var p2 = document.getElementById('tholan-reg-pass2').value;
            if (p1 !== p2) {
                showError('Mật khẩu nhập lại không khớp.');
                return;
            }
            var res = global.AuthManager.register(u, name, p1);
            if (!res.ok) {
                showError(res.error);
                return;
            }
            finishSuccess(res.teacher);
        });

        return overlayEl;
    }

    function showError(msg) {
        var el = document.getElementById('tholan-auth-error');
        if (!el) return;
        if (!msg) {
            el.style.display = 'none';
            el.textContent = '';
        } else {
            el.style.display = 'block';
            el.textContent = msg;
        }
    }

    function renderExistingTeachers() {
        var box = document.getElementById('tholan-existing-teachers');
        if (!box) return;
        var list = global.AuthManager.listTeachers();
        if (!list || list.length === 0) {
            box.innerHTML = '';
            return;
        }
        var chips = list.map(function (t) {
            return '<button type="button" class="tholan-chip" data-fill-user="' + escapeHtml(t.username) + '">' + escapeHtml(t.displayName) + ' (@' + escapeHtml(t.username) + ')</button>';
        }).join('');
        box.innerHTML = '<div class="tholan-existing-label">Tài khoản đã tạo trên máy này (bấm để điền nhanh):</div><div class="tholan-quick-btns" style="flex-wrap:wrap;">' + chips + '</div>';
        box.querySelectorAll('[data-fill-user]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                switchMode('login');
                var uInp = document.getElementById('tholan-login-user');
                var pInp = document.getElementById('tholan-login-pass');
                if (uInp) uInp.value = btn.dataset.fillUser;
                if (pInp) { pInp.value = ''; pInp.focus(); }
            });
        });
    }

    function switchMode(mode) {
        activeMode = mode;
        showError('');
        overlayEl.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
            btn.classList.toggle('is-active', btn.dataset.authTab === mode);
        });
        document.getElementById('tholan-login-form').style.display = mode === 'login' ? 'block' : 'none';
        document.getElementById('tholan-register-form').style.display = mode === 'register' ? 'block' : 'none';
    }

    function finishSuccess(teacher) {
        overlayEl.style.display = 'none';
        if (global.syncGameModalLock) global.syncGameModalLock();
        var cb = onSuccessCallback;
        onSuccessCallback = null;
        onCancelCallback = null;
        if (typeof cb === 'function') cb(teacher);
    }

    function cancel() {
        if (overlayEl) overlayEl.style.display = 'none';
        if (global.syncGameModalLock) global.syncGameModalLock();
        var cb = onCancelCallback;
        onSuccessCallback = null;
        onCancelCallback = null;
        if (typeof cb === 'function') cb();
    }

    function open(options) {
        ensureDOM();
        options = options || {};
        onSuccessCallback = options.onSuccess || null;
        onCancelCallback = options.onCancel || null;

        document.getElementById('tholan-login-form').reset();
        document.getElementById('tholan-register-form').reset();
        renderExistingTeachers();
        switchMode(options.mode || 'login');
        overlayEl.style.display = 'flex';
        if (global.syncGameModalLock) global.syncGameModalLock();

        var focusEl = activeMode === 'login'
            ? document.getElementById('tholan-login-user')
            : document.getElementById('tholan-reg-name');
        if (focusEl) setTimeout(function () { focusEl.focus(); }, 50);
    }

    /**
     * Require teacher login before running an action (e.g., opening Question Bank).
     */
    function requireTeacher(action) {
        if (global.AuthManager && global.AuthManager.isTeacherLoggedIn()) {
            action(global.AuthManager.getCurrentTeacher());
            return;
        }
        open({
            mode: 'login',
            onSuccess: function (teacher) {
                action(teacher);
            }
        });
    }

    global.AuthUI = {
        open: open,
        close: cancel,
        requireTeacher: requireTeacher
    };
})(window);
