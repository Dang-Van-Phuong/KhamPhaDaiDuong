/**
 * GuideScene - Trang Hướng Dẫn to rõ, ngắn gọn, dễ hiểu cho cả Học sinh và Giáo viên.
 */
var GuideScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function GuideScene() {
        Phaser.Scene.call(this, { key: 'GuideScene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
    },

    create: function () {
        this.bg = this.add.tileSprite(0, 0, 1920, 1080, 'anhnen').setOrigin(0, 0);
        this.showGuideOverlay();

        this.events.once('shutdown', this.hideGuideOverlay, this);
        this.events.once('destroy', this.hideGuideOverlay, this);
    },

    showGuideOverlay: function () {
        this.hideGuideOverlay();

        var self = this;
        var overlay = document.createElement('div');
        overlay.id = 'tholan-guide-overlay';
        overlay.className = 'tholan-modal-backdrop';
        overlay.innerHTML = [
            '<div class="tholan-guide-panel" role="dialog" aria-modal="true">',
            '  <div class="tholan-guide-header">',
            '    <h2>Hướng Dẫn Chơi — Khám Phá Đại Dương</h2>',
            '    <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-guide-back">← Quay lại</button>',
            '  </div>',
            '  <div class="tholan-tabs">',
            '    <button type="button" class="tholan-tab is-active" data-guide-tab="play">Cách chơi &amp; Biểu tượng</button>',
            '    <button type="button" class="tholan-tab" data-guide-tab="teacher">Dành cho Giáo viên</button>',
            '  </div>',
            '  <div class="tholan-guide-body">',
            '    <div id="tholan-guide-pane-play">',
            '      <div class="tholan-guide-grid">',
            '        <div class="tholan-guide-card">',
            '          <h3>Điều khiển</h3>',
            '          <div class="tholan-control-row">',
            '            <div class="tholan-keys-cluster">',
            '              <div class="tholan-key-row"><kbd class="tholan-key">↑</kbd></div>',
            '              <div class="tholan-key-row"><kbd class="tholan-key">←</kbd><kbd class="tholan-key">↓</kbd><kbd class="tholan-key">→</kbd></div>',
            '            </div>',
            '            <div class="tholan-control-desc">',
            '              <strong>Phím mũi tên</strong><br/>Di chuyển tàu ngầm né quái vật &amp; rước thợ lặn.',
            '            </div>',
            '          </div>',
            '          <div class="tholan-control-row">',
            '            <kbd class="tholan-key tholan-key-wide">SPACE</kbd>',
            '            <div class="tholan-control-desc">',
            '              <strong>Phím Cách (Space)</strong><br/>Bắn ngư lôi hoặc thả bom hạ quái vật.',
            '            </div>',
            '          </div>',
            '        </div>',
            '        <div class="tholan-guide-card">',
            '          <h3>Cách qua màn</h3>',
            '          <ul class="tholan-mission-list">',
            '            <li><strong>Màn 1, 2, 3, 5:</strong> Chạm <strong>thợ lặn</strong> để mở câu hỏi. Trả lời <strong>đúng</strong> sẽ cứu được thợ lặn và cộng thêm O₂ / thời gian.</li>',
            '            <li><strong>Màn 4:</strong> Nhấn <strong>Space</strong> thả bom trúng quái đáy biển để mở câu hỏi (quái vàng thưởng +3 bom).</li>',
            '            <li><strong>Thắng màn:</strong> Cứu đủ số thợ lặn trước khi hết tim, hết O₂ hoặc hết giờ.</li>',
            '          </ul>',
            '        </div>',
            '      </div>',
            '      <div class="tholan-guide-card" style="margin-top:20px;">',
            '        <h3>Biểu tượng trong game</h3>',
            '        <div class="tholan-icon-grid">',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/heart.png" alt="Tim" /></div>',
            '            <div><strong>Lượt chơi (Tim)</strong><span>3 mạng — chạm quái mất 1 tim.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/oxi.png" alt="Oxi" /></div>',
            '            <div><strong>Lượng Oxi (O₂)</strong><span>Trả lời đúng được +200 O₂.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/nguloi.png" alt="Ngư lôi" /></div>',
            '            <div><strong>Ngư lôi</strong><span>Đạn bắn hạ quái vật biển.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/diver.png" alt="Thợ lặn" /></div>',
            '            <div><strong>Thợ lặn</strong><span>1 thợ lặn = 1 câu trả lời đúng.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/thoigian.png" alt="Thời gian" /></div>',
            '            <div><strong>Thời gian (Màn 2)</strong><span>Đúng câu hỏi được cộng thêm giây.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/bom.png" alt="Bom" /></div>',
            '            <div><strong>Bom (Màn 4)</strong><span>Thả bom xuống đáy biển.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/guide_icons/muctieu.png" alt="Mục tiêu" /></div>',
            '            <div><strong>Mục tiêu (Màn 4)</strong><span>Số câu hỏi cần hoàn thành.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><span class="tholan-exit-preview">✕</span></div>',
            '            <div><strong>Nút Thoát</strong><span>Quay lại màn hình chính.</span></div>',
            '          </div>',
            '        </div>',
            '      </div>',
            '    </div>',
            '    <div id="tholan-guide-pane-teacher" style="display:none;">',
            '      <div class="tholan-steps-grid">',
            '        <div class="tholan-step-card">',
            '          <div class="tholan-step-num">1</div>',
            '          <h3>Đăng nhập Giáo viên</h3>',
            '          <p>Bấm <strong>"Đăng nhập Giáo viên"</strong> ở góc trên phải (mẫu: <code>giaovien</code> / <code>123456</code>) hoặc tự đăng ký tài khoản riêng.</p>',
            '        </div>',
            '        <div class="tholan-step-card">',
            '          <div class="tholan-step-num">2</div>',
            '          <h3>Nhập đề &amp; Số thợ lặn</h3>',
            '          <p>Vào <strong>"Ngân hàng câu hỏi"</strong> để nhập file (<strong>.xlsx, .csv, .txt, .json</strong>) và chỉnh số thợ lặn cần rước cho từng màn 1–5.</p>',
            '        </div>',
            '        <div class="tholan-step-card">',
            '          <div class="tholan-step-num">3</div>',
            '          <h3>Gửi link cho học sinh</h3>',
            '          <p>Bấm <strong>"Tạo link cho học sinh"</strong> rồi gửi qua Zalo / Classroom. Học sinh mở lên chơi ngay đúng bộ đề của bạn!</p>',
            '        </div>',
            '      </div>',
            '    </div>',
            '  </div>',
            '</div>'
        ].join('');

        document.body.appendChild(overlay);
        ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (evName) {
            overlay.addEventListener(evName, function (e) { e.stopPropagation(); });
        });
        if (window.syncGameModalLock) window.syncGameModalLock();

        overlay.querySelector('#tholan-guide-back').addEventListener('click', function () {
            self.hideGuideOverlay();
            self.scene.start('MenuScene');
        });

        overlay.querySelectorAll('[data-guide-tab]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var target = btn.dataset.guideTab;
                overlay.querySelectorAll('[data-guide-tab]').forEach(function (b) {
                    b.classList.toggle('is-active', b.dataset.guideTab === target);
                });
                document.getElementById('tholan-guide-pane-play').style.display = target === 'play' ? 'block' : 'none';
                document.getElementById('tholan-guide-pane-teacher').style.display = target === 'teacher' ? 'block' : 'none';
            });
        });
    },

    hideGuideOverlay: function () {
        var existing = document.getElementById('tholan-guide-overlay');
        if (existing && existing.parentNode) {
            existing.parentNode.removeChild(existing);
        }
        if (window.syncGameModalLock) window.syncGameModalLock();
    },

    update: function () {
        if (this.bg) {
            this.bg.tilePositionX -= 2;
        }
    }
});
