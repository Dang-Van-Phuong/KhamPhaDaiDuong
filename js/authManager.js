/**
 * AuthManager - Quản lý tài khoản Giáo viên & Admin (Đăng ký / Đăng nhập / Đăng xuất),
 * phân tách ngân hàng câu hỏi & cài đặt màn chơi theo từng giáo viên,
 * tính dung lượng bộ nhớ (KB/MB) từng tài khoản đang sử dụng (cho trang Admin),
 * và tạo link chia sẻ bộ đề trực tiếp cho học sinh (#share=...).
 */
(function (global) {
    'use strict';

    var ACCOUNTS_KEY = 'tholan_teacher_accounts_v1';
    var SESSION_KEY = 'tholan_current_teacher_v1';
    var LAST_TEACHER_KEY = 'tholan_last_active_teacher_v1';
    var STORAGE_QUESTIONS_KEY = 'tholan_question_bank_v1';
    var STORAGE_SETTINGS_KEY = 'tholan_level_settings_v1';

    var sharedSession = null; // { teacherName, questions, levelCounts, levelMatrix }

    function hashPassword(password, salt) {
        var str = String(salt || '') + ':' + String(password || '') + ':tholan_v1';
        var h1 = 0xdeadbeef ^ str.length;
        var h2 = 0x41c6ce57 ^ str.length;
        for (var i = 0; i < str.length; i++) {
            var ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
    }

    function normalizeUsername(raw) {
        return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    }

    function utf8ByteLength(str) {
        if (!str) return 0;
        try {
            return new TextEncoder().encode(String(str)).length;
        } catch (e) {
            return String(str).length * 2;
        }
    }

    function formatBytes(bytes) {
        var mb = bytes / (1024 * 1024);
        var kb = bytes / 1024;
        return {
            bytes: bytes,
            kb: kb,
            mb: mb,
            labelMB: mb.toFixed(4) + ' MB',
            labelSmart: mb >= 0.1 ? (mb.toFixed(2) + ' MB') : (kb.toFixed(2) + ' KB (' + mb.toFixed(4) + ' MB)')
        };
    }

    function loadAccounts() {
        try {
            var raw = localStorage.getItem(ACCOUNTS_KEY);
            var list = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(list)) list = [];

            var changed = false;
            // Ensure built-in admin account always exists
            var hasAdmin = list.some(function (a) { return a.username === 'admin'; });
            if (!hasAdmin) {
                list.unshift({
                    username: 'admin',
                    displayName: 'Quản trị viên (Admin)',
                    role: 'admin',
                    passwordHash: hashPassword('admin123', 'admin'),
                    createdAt: Date.now()
                });
                changed = true;
            }
            // Ensure demo teacher exists if no teacher accounts yet
            var hasAnyTeacher = list.some(function (a) { return a.role !== 'admin'; });
            if (!hasAnyTeacher) {
                list.push({
                    username: 'giaovien',
                    displayName: 'Giáo viên mẫu',
                    role: 'teacher',
                    passwordHash: hashPassword('123456', 'giaovien'),
                    createdAt: Date.now()
                });
                changed = true;
            }
            // Backfill role for existing accounts
            list.forEach(function (a) {
                if (!a.role) {
                    a.role = a.username === 'admin' ? 'admin' : 'teacher';
                    changed = true;
                }
            });
            if (changed) {
                localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
            }
            return list;
        } catch (e) {
            return [];
        }
    }

    function saveAccounts(list) {
        try {
            localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
        } catch (e) {
            console.error('Không thể lưu danh sách tài khoản:', e);
        }
    }

    function getCurrentTeacher() {
        try {
            var raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            var sess = JSON.parse(raw);
            if (!sess || !sess.username) return null;
            if (!sess.role) sess.role = sess.username === 'admin' ? 'admin' : 'teacher';
            return sess;
        } catch (e) {
            return null;
        }
    }

    function setCurrentTeacher(accountObj) {
        try {
            if (accountObj) {
                var clean = {
                    username: accountObj.username,
                    displayName: accountObj.displayName,
                    role: accountObj.role || (accountObj.username === 'admin' ? 'admin' : 'teacher')
                };
                localStorage.setItem(SESSION_KEY, JSON.stringify(clean));
                localStorage.setItem(LAST_TEACHER_KEY, JSON.stringify(clean));
                sharedSession = null;
            } else {
                localStorage.removeItem(SESSION_KEY);
            }
        } catch (e) {}
        dispatchAuthChanged();
    }

    function getLastActiveTeacher() {
        try {
            var raw = localStorage.getItem(LAST_TEACHER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function dispatchAuthChanged() {
        try {
            window.dispatchEvent(new CustomEvent('tholan:authChanged'));
        } catch (e) {}
    }

    function register(usernameRaw, displayNameRaw, password, autoLogin) {
        var username = normalizeUsername(usernameRaw);
        var displayName = String(displayNameRaw || '').trim();
        var pass = String(password || '');

        if (!username || username.length < 3) {
            return { ok: false, error: 'Tên đăng nhập cần ít nhất 3 ký tự (chữ không dấu, số, _, -, .).' };
        }
        if (username === 'admin') {
            return { ok: false, error: 'Tên đăng nhập "admin" được dành riêng cho hệ thống.' };
        }
        if (!displayName) {
            displayName = username;
        }
        if (pass.length < 4) {
            return { ok: false, error: 'Mật khẩu cần ít nhất 4 ký tự.' };
        }

        var accounts = loadAccounts();
        var exists = accounts.some(function (a) { return a.username === username; });
        if (exists) {
            return { ok: false, error: 'Tên đăng nhập "' + username + '" đã tồn tại. Vui lòng chọn tên khác.' };
        }

        var newAccount = {
            username: username,
            displayName: displayName,
            role: 'teacher',
            passwordHash: hashPassword(pass, username),
            createdAt: Date.now()
        };
        accounts.push(newAccount);
        saveAccounts(accounts);
        if (autoLogin !== false) {
            setCurrentTeacher(newAccount);
        }

        return { ok: true, teacher: { username: username, displayName: displayName, role: 'teacher' } };
    }

    function login(usernameRaw, password) {
        var username = normalizeUsername(usernameRaw);
        var pass = String(password || '');
        if (!username || !pass) {
            return { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
        }

        var accounts = loadAccounts();
        var found = null;
        for (var i = 0; i < accounts.length; i++) {
            if (accounts[i].username === username) {
                found = accounts[i];
                break;
            }
        }
        if (!found) {
            return { ok: false, error: 'Không tìm thấy tài khoản "' + username + '".' };
        }
        if (found.passwordHash !== hashPassword(pass, username)) {
            return { ok: false, error: 'Mật khẩu không chính xác.' };
        }

        setCurrentTeacher(found);
        return {
            ok: true,
            teacher: {
                username: found.username,
                displayName: found.displayName,
                role: found.role || 'teacher'
            }
        };
    }

    function logout() {
        setCurrentTeacher(null);
    }

    function isTeacherLoggedIn() {
        return !!getCurrentTeacher();
    }

    function isAdminLoggedIn() {
        var cur = getCurrentTeacher();
        return !!(cur && cur.role === 'admin');
    }

    // ---- Admin Storage & Account Management ----

    function getAccountUsage(username) {
        var qKey = STORAGE_QUESTIONS_KEY + '_' + username;
        var sKey = STORAGE_SETTINGS_KEY + '_' + username;
        var qRaw = '';
        var sRaw = '';
        var qCount = 0;
        try {
            qRaw = localStorage.getItem(qKey) || '';
            sRaw = localStorage.getItem(sKey) || '';
            if (qRaw) {
                var parsed = JSON.parse(qRaw);
                if (Array.isArray(parsed)) qCount = parsed.length;
            }
        } catch (e) {}

        var totalBytes = utf8ByteLength(qKey) + utf8ByteLength(qRaw) + utf8ByteLength(sKey) + utf8ByteLength(sRaw);
        var info = formatBytes(totalBytes);
        info.questionCount = qCount;
        return info;
    }

    function getAdminAccountsReport() {
        var accounts = loadAccounts();
        var totalAllBytes = 0;
        var items = accounts.map(function (acc) {
            var usage = getAccountUsage(acc.username);
            // Include account record size
            var accBytes = utf8ByteLength(JSON.stringify(acc));
            var combined = formatBytes(usage.bytes + accBytes);
            totalAllBytes += combined.bytes;
            return {
                username: acc.username,
                displayName: acc.displayName,
                role: acc.role || 'teacher',
                createdAt: acc.createdAt || Date.now(),
                questionCount: usage.questionCount,
                bytes: combined.bytes,
                kb: combined.kb,
                mb: combined.mb,
                labelMB: combined.labelMB,
                labelSmart: combined.labelSmart
            };
        });

        var totalFormatted = formatBytes(totalAllBytes);
        var quotaMB = 5.0; // Typical browser localStorage limit (~5 MB)
        var percentUsed = Math.min(100, (totalFormatted.mb / quotaMB) * 100);

        return {
            accounts: items,
            totalBytes: totalFormatted.bytes,
            totalMB: totalFormatted.mb,
            totalLabel: totalFormatted.labelSmart,
            quotaMB: quotaMB,
            percentUsed: percentUsed
        };
    }

    function adminResetPassword(username, newPassword) {
        if (!isAdminLoggedIn()) return { ok: false, error: 'Chỉ Admin mới có quyền đặt lại mật khẩu.' };
        var accounts = loadAccounts();
        var found = null;
        for (var i = 0; i < accounts.length; i++) {
            if (accounts[i].username === username) {
                found = accounts[i];
                break;
            }
        }
        if (!found) return { ok: false, error: 'Không tìm thấy tài khoản.' };
        found.passwordHash = hashPassword(newPassword || '123456', username);
        saveAccounts(accounts);
        return { ok: true };
    }

    function adminClearAccountData(username) {
        if (!isAdminLoggedIn()) return { ok: false, error: 'Chỉ Admin mới có quyền xóa dữ liệu.' };
        try {
            localStorage.removeItem(STORAGE_QUESTIONS_KEY + '_' + username);
            localStorage.removeItem(STORAGE_SETTINGS_KEY + '_' + username);
        } catch (e) {}
        dispatchAuthChanged();
        return { ok: true };
    }

    function adminDeleteAccount(username) {
        if (!isAdminLoggedIn()) return { ok: false, error: 'Chỉ Admin mới có quyền xóa tài khoản.' };
        if (username === 'admin') return { ok: false, error: 'Không thể xóa tài khoản Admin hệ thống.' };
        var accounts = loadAccounts().filter(function (a) { return a.username !== username; });
        saveAccounts(accounts);
        adminClearAccountData(username);
        return { ok: true };
    }

    // ---- Active Storage Namespace ----
    function getActiveNamespace() {
        var current = getCurrentTeacher();
        if (current) return current.username;
        var last = getLastActiveTeacher();
        if (last && last.username) return last.username;
        return 'giaovien';
    }

    function getActiveOwnerLabel() {
        if (sharedSession) {
            return sharedSession.teacherName || 'Giáo viên chia sẻ';
        }
        var current = getCurrentTeacher();
        if (current) return current.displayName;
        var last = getLastActiveTeacher();
        if (last && last.displayName) return last.displayName;
        return 'Mặc định';
    }

    // ---- Shareable Classroom Link (#share=...) ----

    function encodeUtf8Base64(str) {
        var bytes = new TextEncoder().encode(str);
        var binary = '';
        for (var i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function decodeUtf8Base64(b64) {
        var std = b64.replace(/-/g, '+').replace(/_/g, '/');
        while (std.length % 4) std += '=';
        var binary = atob(std);
        var bytes = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return new TextDecoder().decode(bytes);
    }

    function createShareLink(questions, levelMatrix) {
        var teacher = getCurrentTeacher();
        var matrixArr = [];
        for (var lvl = 1; lvl <= 5; lvl++) {
            var cfg = (levelMatrix && levelMatrix[lvl]) || { nb: 2, th: 2, vd: 1 };
            matrixArr.push([cfg.nb || 0, cfg.th || 0, cfg.vd || 0]);
        }
        var payload = {
            t: teacher ? teacher.displayName : 'Giáo viên',
            m: matrixArr,
            q: (questions || []).map(function (item) {
                return [
                    item.level || 0,
                    item.difficulty || 'nb',
                    item.question,
                    item.options[0] || '',
                    item.options[1] || '',
                    item.options[2] || '',
                    item.options[3] || '',
                    item.answer
                ];
            })
        };
        var encoded = encodeUtf8Base64(JSON.stringify(payload));
        var baseUrl = (global.location.origin && global.location.origin !== 'null'
            ? global.location.origin + global.location.pathname
            : global.location.href.split('#')[0]);
        return baseUrl + '#share=' + encoded;
    }

    function parseShareFromUrl() {
        try {
            var hash = (global.location && global.location.hash) || '';
            var match = hash.match(/share=([A-Za-z0-9\-_]+)/);
            if (!match) return null;
            var jsonStr = decodeUtf8Base64(match[1]);
            var data = JSON.parse(jsonStr);
            if (!data || !Array.isArray(data.q) || data.q.length === 0) return null;

            var levelMatrix = {};
            var levelCounts = {};
            for (var lvl = 1; lvl <= 5; lvl++) {
                if (data.m && Array.isArray(data.m[lvl - 1])) {
                    var rowM = data.m[lvl - 1];
                    var nb = parseInt(rowM[0], 10) || 0;
                    var th = parseInt(rowM[1], 10) || 0;
                    var vd = parseInt(rowM[2], 10) || 0;
                    var tot = Math.max(1, nb + th + vd);
                    levelMatrix[lvl] = { nb: nb, th: th, vd: vd };
                    levelCounts[lvl] = tot;
                } else {
                    var cnt = (data.c && data.c[lvl - 1]) || 5;
                    levelMatrix[lvl] = { nb: cnt, th: 0, vd: 0 };
                    levelCounts[lvl] = cnt;
                }
            }

            var questions = data.q.map(function (row, idx) {
                // Support both new 8-element format (with difficulty) and legacy 7-element format
                var hasDiff = row.length >= 8;
                return {
                    id: 'shared-' + idx,
                    level: parseInt(row[0], 10) || 0,
                    difficulty: hasDiff ? String(row[1] || 'nb') : 'nb',
                    question: String(row[hasDiff ? 2 : 1] || ''),
                    options: [
                        String(row[hasDiff ? 3 : 2] || ''),
                        String(row[hasDiff ? 4 : 3] || ''),
                        String(row[hasDiff ? 5 : 4] || ''),
                        String(row[hasDiff ? 6 : 5] || '')
                    ],
                    answer: String(row[hasDiff ? 7 : 6] || 'A').toUpperCase()
                };
            }).filter(function (q) { return q.question && q.options[0] && q.options[1]; });

            if (questions.length === 0) return null;
            sharedSession = {
                teacherName: String(data.t || 'Giáo viên'),
                levelCounts: levelCounts,
                levelMatrix: levelMatrix,
                questions: questions
            };
            try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
            return sharedSession;
        } catch (e) {
            console.warn('Không thể đọc bộ đề từ link chia sẻ:', e);
            return null;
        }
    }

    function getSharedSession() {
        return sharedSession;
    }

    function clearSharedSession() {
        sharedSession = null;
        if (global.history && global.history.replaceState && global.location) {
            global.history.replaceState(null, '', global.location.pathname + global.location.search);
        }
        dispatchAuthChanged();
    }

    loadAccounts();
    parseShareFromUrl();

    global.AuthManager = {
        register: register,
        login: login,
        logout: logout,
        isTeacherLoggedIn: isTeacherLoggedIn,
        isAdminLoggedIn: isAdminLoggedIn,
        getCurrentTeacher: getCurrentTeacher,
        getLastActiveTeacher: getLastActiveTeacher,
        getActiveNamespace: getActiveNamespace,
        getActiveOwnerLabel: getActiveOwnerLabel,
        listTeachers: function () {
            return loadAccounts().map(function (a) {
                return { username: a.username, displayName: a.displayName, role: a.role || 'teacher' };
            });
        },
        getAccountUsage: getAccountUsage,
        getAdminAccountsReport: getAdminAccountsReport,
        adminResetPassword: adminResetPassword,
        adminClearAccountData: adminClearAccountData,
        adminDeleteAccount: adminDeleteAccount,
        createShareLink: createShareLink,
        getSharedSession: getSharedSession,
        clearSharedSession: clearSharedSession,
        parseShareFromUrl: parseShareFromUrl
    };
})(window);
