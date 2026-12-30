var MenuScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'MenuScene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
    },

    create: function () {
        var cx = this.game.config.width / 2;

        // Giữ nguyên hình nền đại dương cuộn gốc của game
        this.bg = this.add.tileSprite(0, 0, 1920, 1080, 'anhnen').setOrigin(0, 0);

        // Hiệu ứng chiều sâu nhẹ (bong bóng nổi 3 tầng + lớp tối chiều sâu)
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 28 });

        // Tiêu đề phong cách 3D thám hiểm (kim loại vàng đồng, không hoạt hình)
        var titleText = this.add.text(cx, 200, 'KHÁM PHÁ ĐẠI DƯƠNG', {
            fontSize: '104px',
            fill: '#f7e3b5',
            stroke: '#031224',
            strokeThickness: 10,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold',
            shadow: { offsetX: 0, offsetY: 8, color: '#010812', blur: 16, fill: true }
        }).setOrigin(0.5).setDepth(2);

        this.tweens.add({
            targets: titleText,
            y: 206,
            duration: 2400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // 4 nút bấm bảng kim loại vát góc 3D thám hiểm
        var startButton = VisualFX.create3DButton(this, cx, 425, 520, 94, 'Bắt đầu', {
            fontSize: '48px',
            primary: true
        });

        var optionsButton = VisualFX.create3DButton(this, cx, 555, 520, 88, 'Cấp độ', {
            fontSize: '46px'
        });

        var quetionsButton = VisualFX.create3DButton(this, cx, 680, 520, 88, 'Ngân hàng câu hỏi', {
            fontSize: '44px'
        });

        var guideButton = VisualFX.create3DButton(this, cx, 805, 520, 88, 'Hướng dẫn', {
            fontSize: '46px'
        });

        // Nút Đăng nhập / Đăng xuất Giáo viên góc trên phải
        var authButton = this.add.text(this.game.config.width - 48, 52, '', {
            fontSize: '28px',
            fill: '#f2c96b',
            fontFamily: '"Nunito", sans-serif',
            fontStyle: 'bold',
            backgroundColor: '#071d33',
            padding: { x: 20, y: 11 }
        }).setOrigin(1, 0.5).setDepth(3).setInteractive({ useHandCursor: true });

        var refreshStatus = function () {
            if (!authButton || !authButton.active) return;
            var teacher = AuthManager.getCurrentTeacher();
            if (teacher) {
                if (teacher.role === 'admin') {
                    authButton.setText('Admin  |  Đăng xuất');
                    authButton.setStyle({ backgroundColor: '#7c2d12', fill: '#ffdf8e' });
                } else {
                    authButton.setText('GV: ' + teacher.displayName + '  |  Đăng xuất');
                    authButton.setStyle({ backgroundColor: '#134e32', fill: '#ffffff' });
                }
            } else {
                authButton.setText('Đăng nhập GV / Admin');
                authButton.setStyle({ backgroundColor: '#071d33', fill: '#f2c96b' });
            }
        };
        refreshStatus();

        authButton.on('pointerdown', function () {
            if (AuthManager.isTeacherLoggedIn()) {
                AuthManager.logout();
                refreshStatus();
            } else {
                AuthUI.open({
                    mode: 'login',
                    onSuccess: function () {
                        refreshStatus();
                        if (AuthManager.isAdminLoggedIn()) {
                            QuestionBankUI.open('admin', refreshStatus);
                        }
                    }
                });
            }
        }, this);

        startButton.on('pointerup', function () {
            this.scene.start('HuongDanLevel1');
        }, this);
        optionsButton.on('pointerup', function () {
            this.scene.start('LeverScene');
        }, this);
        quetionsButton.on('pointerup', function () {
            AuthUI.requireTeacher(function () {
                refreshStatus();
                QuestionBankUI.open(AuthManager.isAdminLoggedIn() ? 'admin' : 'settings', refreshStatus);
            });
        }, this);
        guideButton.on('pointerup', function () {
            this.scene.start('GuideScene');
        }, this);
    },

    update: function () {
        if (this.bg) {
            this.bg.tilePositionX -= 2;
        }
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});
