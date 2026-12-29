var MenuScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'MenuScene' });
    },

    preload: function () {
        this.load.image('menu_3d_bg', 'assets/menu_3d_bg.jpg');
    },

    create: function () {
        var cx = this.game.config.width / 2;
        var cy = this.game.config.height / 2;

        // Cinematic 3D Deep-Sea Expedition Background with subtle breathing camera motion
        this.bg = this.add.image(cx, cy, 'menu_3d_bg').setOrigin(0.5);
        var scaleX = this.game.config.width / this.bg.width;
        var scaleY = this.game.config.height / this.bg.height;
        var baseScale = Math.max(scaleX, scaleY) * 1.03;
        this.bg.setScale(baseScale);

        this.tweens.add({
            targets: this.bg,
            scaleX: baseScale * 1.025,
            scaleY: baseScale * 1.025,
            duration: 9000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Subtle rising underwater micro-bubbles (no harsh rays since the 3D background already has realistic volumetric light)
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 24, rayDepth: -1 });

        // Metallic Expedition Emblem Title
        var titleText = this.add.text(cx, 175, 'KHÁM PHÁ ĐẠI DƯƠNG', {
            fontSize: '96px',
            fill: '#f7e3b5',
            stroke: '#031224',
            strokeThickness: 10,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold',
            shadow: { offsetX: 0, offsetY: 8, color: '#010812', blur: 16, fill: true }
        }).setOrigin(0.5).setDepth(2);

        // Sleek brass expedition divider & subtitle
        var divider = this.add.graphics().setDepth(2);
        divider.lineStyle(2, 0xd9a84e, 0.75);
        divider.lineBetween(cx - 260, 244, cx - 32, 244);
        divider.lineBetween(cx + 32, 244, cx + 260, 244);
        divider.fillStyle(0xf2c96b, 0.95);
        divider.fillPoints([
            { x: cx, y: 235 },
            { x: cx + 10, y: 244 },
            { x: cx, y: 253 },
            { x: cx - 10, y: 244 }
        ], true);

        this.add.text(cx, 282, 'HÀNH TRÌNH THÁM HIỂM ĐÁY BIỂN SÂU', {
            fontSize: '26px',
            fill: '#8cd9ff',
            fontFamily: '"Nunito", sans-serif',
            fontStyle: 'bold',
            letterSpacing: 4,
            shadow: { offsetX: 0, offsetY: 2, color: '#010a14', blur: 6, fill: true }
        }).setOrigin(0.5).setDepth(2);

        this.tweens.add({
            targets: titleText,
            y: 181,
            duration: 2400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // 3D Expedition Console Menu Buttons
        var startButton = VisualFX.create3DButton(this, cx, 425, 520, 94, 'Bắt đầu thám hiểm', {
            fontSize: '46px',
            primary: true
        });

        var optionsButton = VisualFX.create3DButton(this, cx, 555, 520, 88, 'Cấp độ', {
            fontSize: '44px'
        });

        var quetionsButton = VisualFX.create3DButton(this, cx, 680, 520, 88, 'Ngân hàng câu hỏi', {
            fontSize: '42px'
        });

        var guideButton = VisualFX.create3DButton(this, cx, 805, 520, 88, 'Hướng dẫn', {
            fontSize: '44px'
        });

        // Teacher Login / Logout badge at top-right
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
                authButton.setText('GV: ' + teacher.displayName + '  |  Đăng xuất');
                authButton.setStyle({ backgroundColor: '#134e32', fill: '#ffffff' });
            } else {
                authButton.setText('Đăng nhập Giáo viên');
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
                QuestionBankUI.open('settings', refreshStatus);
            });
        }, this);
        guideButton.on('pointerup', function () {
            this.scene.start('GuideScene');
        }, this);
    },

    update: function () {
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});
