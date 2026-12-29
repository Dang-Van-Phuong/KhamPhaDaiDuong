/**
 * AuthManager - Quản lý tài khoản giáo viên (Đăng ký / Đăng nhập / Đăng xuất),
 * phân tách ngân hàng câu hỏi & cài đặt màn chơi theo từng giáo viên,
 * và tạo link chia sẻ bộ đề trực tiếp cho học sinh (#share=...).
 */
(function (global) {
    'use strict';

    var ACCOUNTS_KEY = 'tholan_teacher_accounts_v1';
    var SESSION_KEY = 'tholan_current_teacher_v1';
    var LAST_TEACHER_KEY = 'tholan_last_active_teacher_v1';

    var sharedSession = null; // { teacherName, questions, levelCounts }

    // Simple deterministic SHA-256-like fallback hash (sync, works on file:// & https://)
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

    function loadAccounts() {
        try {
            var raw = localStorage.getItem(ACCOUNTS_KEY);
            var list = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(list) || list.length === 0) {
                // Seed default demo teacher account
                list = [{
                    username: 'giaovien',
                    displayName: 'Giáo viên mẫu',
                    passwordHash: hashPassword('123456', 'giaovien'),
                    createdAt: Date.now()
                }];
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
            return sess;
        } catch (e) {
            return null;
        }
    }

    function setCurrentTeacher(teacherObj) {
        try {
            if (teacherObj) {
                var clean = {
                    username: teacherObj.username,
                    displayName: teacherObj.displayName
                };
                localStorage.setItem(SESSION_KEY, JSON.stringify(clean));
                localStorage.setItem(LAST_TEACHER_KEY, JSON.stringify(clean));
                // Exit shared student preview mode when a teacher logs in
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

    function register(usernameRaw, displayNameRaw, password) {
        var username = normalizeUsername(usernameRaw);
        var displayName = String(displayNameRaw || '').trim();
        var pass = String(password || '');

        if (!username || username.length < 3) {
            return { ok: false, error: 'Tên đăng nhập cần ít nhất 3 ký tự (chữ không dấu, số, _, -, .).' };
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
            passwordHash: hashPassword(pass, username),
            createdAt: Date.now()
        };
        accounts.push(newAccount);
        saveAccounts(accounts);
        setCurrentTeacher(newAccount);

        return { ok: true, teacher: { username: username, displayName: displayName } };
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
        return { ok: true, teacher: { username: found.username, displayName: found.displayName } };
    }

    function logout() {
        setCurrentTeacher(null);
    }

    function isTeacherLoggedIn() {
        return !!getCurrentTeacher();
    }

    // ---- Active Storage Namespace ----
    // Priority: logged-in teacher > last active teacher on this browser > 'default'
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

    function createShareLink(questions, levelCounts) {
        var teacher = getCurrentTeacher();
        var payload = {
            t: teacher ? teacher.displayName : 'Giáo viên',
            c: [
                levelCounts[1] || 5,
                levelCounts[2] || 5,
                levelCounts[3] || 5,
                levelCounts[4] || 5,
                levelCounts[5] || 5
            ],
            q: (questions || []).map(function (item) {
                return [
                    item.level || 0,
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

            var counts = {
                1: (data.c && data.c[0]) || 5,
                2: (data.c && data.c[1]) || 5,
                3: (data.c && data.c[2]) || 5,
                4: (data.c && data.c[3]) || 5,
                5: (data.c && data.c[4]) || 5
            };
            var questions = data.q.map(function (row, idx) {
                return {
                    id: 'shared-' + idx,
                    level: parseInt(row[0], 10) || 0,
                    question: String(row[1] || ''),
                    options: [String(row[2] || ''), String(row[3] || ''), String(row[4] || ''), String(row[5] || '')],
                    answer: String(row[6] || 'A').toUpperCase()
                };
            }).filter(function (q) { return q.question && q.options[0] && q.options[1]; });

            if (questions.length === 0) return null;
            sharedSession = {
                teacherName: String(data.t || 'Giáo viên'),
                levelCounts: counts,
                questions: questions
            };
            // When opening a shared student link, log out any teacher session on this tab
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

    // Initialize accounts & check share link on load
    loadAccounts();
    parseShareFromUrl();

    global.AuthManager = {
        register: register,
        login: login,
        logout: logout,
        isTeacherLoggedIn: isTeacherLoggedIn,
        getCurrentTeacher: getCurrentTeacher,
        getLastActiveTeacher: getLastActiveTeacher,
        getActiveNamespace: getActiveNamespace,
        getActiveOwnerLabel: getActiveOwnerLabel,
        listTeachers: function () {
            return loadAccounts().map(function (a) {
                return { username: a.username, displayName: a.displayName };
            });
        },
        createShareLink: createShareLink,
        getSharedSession: getSharedSession,
        clearSharedSession: clearSharedSession,
        parseShareFromUrl: parseShareFromUrl
    };
})(window);
