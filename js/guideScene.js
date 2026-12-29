/**
 * GuideScene - Trang Hướng Dẫn được thiết kế lại hiện đại, trực quan,
 * sử dụng chính các biểu tượng của game và font Baloo 2 + Nunito.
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
            '    <div>',
            '      <h2>Hướng Dẫn Chơi — Khám Phá Đại Dương</h2>',
            '      <p class="tholan-bank-sub">Điều khiển tàu ngầm, giải cứu thợ lặn và trả lời câu hỏi để chinh phục 5 màn đại dương!</p>',
            '    </div>',
            '    <button type="button" class="tholan-btn tholan-btn-primary" id="tholan-guide-back">← Quay lại trang chính</button>',
            '  </div>',
            '  <div class="tholan-tabs">',
            '    <button type="button" class="tholan-tab is-active" data-guide-tab="play">Cách chơi &amp; Biểu tượng</button>',
            '    <button type="button" class="tholan-tab" data-guide-tab="teacher">Dành cho Giáo viên</button>',
            '  </div>',
            '  <div class="tholan-guide-body">',
            '    <div id="tholan-guide-pane-play">',
            '      <div class="tholan-guide-grid">',
            '        <div class="tholan-guide-card">',
            '          <h3>Điều khiển tàu ngầm</h3>',
            '          <div class="tholan-control-row">',
            '            <div class="tholan-keys-cluster">',
            '              <div class="tholan-key-row"><kbd class="tholan-key">↑</kbd></div>',
            '              <div class="tholan-key-row"><kbd class="tholan-key">←</kbd><kbd class="tholan-key">↓</kbd><kbd class="tholan-key">→</kbd></div>',
            '            </div>',
            '            <div class="tholan-control-desc">',
            '              <strong>Phím mũi tên</strong><br/>',
            '              Di chuyển tàu ngầm lên, xuống, trái, phải để né quái vật và tiếp cận thợ lặn.',
            '            </div>',
            '          </div>',
            '          <div class="tholan-control-row">',
            '            <kbd class="tholan-key tholan-key-wide">SPACE</kbd>',
            '            <div class="tholan-control-desc">',
            '              <strong>Phím Cách (Space)</strong><br/>',
            '              Bắn ngư lôi (Màn 1, 3, 5) hoặc thả bom tầm sâu (Màn 4) để tiêu diệt quái vật.',
            '            </div>',
            '          </div>',
            '        </div>',
            '        <div class="tholan-guide-card">',
            '          <h3>Nhiệm vụ qua màn</h3>',
            '          <ul class="tholan-mission-list">',
            '            <li><strong>Màn 1, 2, 3 &amp; 5:</strong> Lái tàu ngầm đến <strong>rước các thợ lặn tiếp nhiên liệu</strong>. Mỗi lần rước sẽ xuất hiện 1 câu hỏi — trả lời <strong>đúng</strong> thì thợ lặn sáng màu và bạn được cộng điểm + thêm O₂ / thời gian!</li>',
            '            <li><strong>Màn 4:</strong> Di chuyển ở mặt biển và nhấn <strong>Space</strong> thả bom trúng quái vật đáy biển để mở câu hỏi. Quái vật màu vàng thưởng thêm 3 quả bom!</li>',
            '            <li><strong>Chiến thắng:</strong> Rước đủ số thợ lặn (hoặc hạ đủ mục tiêu) đã cài đặt cho từng màn trước khi hết tim, hết O₂ hoặc hết giờ.</li>',
            '          </ul>',
            '        </div>',
            '      </div>',
            '      <div class="tholan-guide-card" style="margin-top:16px;">',
            '        <h3>Ý nghĩa các biểu tượng trong game</h3>',
            '        <div class="tholan-icon-grid">',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview tholan-sprite-heart"></div>',
            '            <div><strong>Lượt chơi (Tim)</strong><span>3 cơ hội sống; chạm quái vật sẽ mất 1 tim.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/oxi.png" alt="Oxi" /></div>',
            '            <div><strong>Lượng Oxi (O₂)</strong><span>Giảm dần theo thời gian; trả lời đúng được +200 O₂.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/NguLoi.png" alt="Ngư lôi" /></div>',
            '            <div><strong>Ngư lôi</strong><span>Số ngư lôi còn lại để bắn hạ quái vật biển.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview tholan-sprite-diver"></div>',
            '            <div><strong>Thợ lặn cần rước</strong><span>Mỗi thợ lặn tương ứng 1 câu hỏi trả lời đúng.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/Thoigian.png" alt="Thời gian" /></div>',
            '            <div><strong>Thời gian (Màn 2)</strong><span>Đếm ngược thời gian; trả lời đúng được cộng thêm giây.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/bomicon.png" alt="Bom" /></div>',
            '            <div><strong>Bom tầm sâu (Màn 4)</strong><span>Số lượng bom còn lại để thả xuống đáy biển.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/icon_lever4.png" alt="Mục tiêu" /></div>',
            '            <div><strong>Mục tiêu còn lại (Màn 4)</strong><span>Số quái vật / câu hỏi cần hoàn thành ở Màn 4.</span></div>',
            '          </div>',
            '          <div class="tholan-icon-item">',
            '            <div class="tholan-icon-preview"><img src="assets/Thoat.png" alt="Thoát" /></div>',
            '            <div><strong>Nút Thoát</strong><span>Quay trở về màn hình chính bất cứ lúc nào.</span></div>',
            '          </div>',
            '        </div>',
            '      </div>',
            '    </div>',
            '    <div id="tholan-guide-pane-teacher" style="display:none;">',
            '      <div class="tholan-steps-grid">',
            '        <div class="tholan-step-card">',
            '          <div class="tholan-step-num">1</div>',
            '          <h3>Đăng nhập Giáo viên</h3>',
            '          <p>Bấm nút <strong>"Đăng nhập Giáo viên"</strong> ở góc trên phải màn hình chính để đăng nhập (mẫu: <code>giaovien</code> / <code>123456</code>) hoặc đăng ký tài khoản riêng. Mỗi giáo viên có bộ đề và cài đặt tách biệt hoàn toàn.</p>',
            '        </div>',
            '        <div class="tholan-step-card">',
            '          <div class="tholan-step-num">2</div>',
            '          <h3>Nhập câu hỏi &amp; Chỉnh số thợ lặn</h3>',
            '          <p>Mở mục <strong>"Ngân hàng câu hỏi"</strong> để tải file mẫu, kéo thả file câu hỏi (<strong>Excel .xlsx, .csv, .txt, .json</strong>) và tùy chỉnh số thợ lặn cần rước riêng cho từng màn từ Màn 1 đến Màn 5.</p>',
            '        </div>',
            '        <div class="tholan-step-card">',
            '          <div class="tholan-step-num">3</div>',
            '          <h3>Gửi link cho học sinh</h3>',
            '          <p>Trong bảng Ngân hàng câu hỏi, bấm <strong>"Tạo link cho học sinh"</strong> rồi sao chép gửi qua Zalo / Classroom. Học sinh mở link trên mọi máy tính hay điện thoại sẽ chơi ngay đúng bộ đề của bạn mà không xem được đáp án!</p>',
            '        </div>',
            '      </div>',
            '    </div>',
            '  </div>',
            '</div>'
        ].join('');

        document.body.appendChild(overlay);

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
    },

    update: function () {
        if (this.bg) {
            this.bg.tilePositionX -= 2;
        }
    }
});
