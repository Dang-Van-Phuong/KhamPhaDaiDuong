var MenuScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'MenuScene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
    },

    create: function () {
        this.bg = this.add.tileSprite(0, 0, 1920, 1080, 'anhnen').setOrigin(0, 0);

        // 3D Ocean Atmosphere (volumetric god-rays + 3-depth parallax bubbles)
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 40 });

        // 3D Extruded Title with gentle floating bob
        var titleShadow = this.add.text(this.game.config.width / 2, 186, 'Khám Phá Đại Dương', {
            fontSize: '112px',
            fill: '#031d3d',
            stroke: '#021226',
            strokeThickness: 18,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(2).setAlpha(0.8);

        var titleText = this.add.text(this.game.config.width / 2, 174, 'Khám Phá Đại Dương', {
            fontSize: '112px',
            fill: '#ffe066',
            stroke: '#004e89',
            strokeThickness: 14,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(2);

        this.tweens.add({
            targets: [titleText, titleShadow],
            y: '+=10',
            duration: 1800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // 3D Glossy Menu Buttons
        var startButton = VisualFX.create3DButton(this, this.game.config.width / 2, 395, 560, 102, 'Bắt đầu', {
            fontSize: '56px',
            baseColor: 0x0d6efd,
            hoverColor: 0x228be6,
            borderColor: 0xffe066
        });

        var optionsButton = VisualFX.create3DButton(this, this.game.config.width / 2, 535, 560, 96, 'Cấp độ', {
            fontSize: '52px'
        });

        var quetionsButton = VisualFX.create3DButton(this, this.game.config.width / 2, 670, 560, 96, 'Ngân hàng câu hỏi', {
            fontSize: '50px'
        });

        var guideButton = VisualFX.create3DButton(this, this.game.config.width / 2, 805, 560, 96, 'Hướng dẫn', {
            fontSize: '52px'
        });

        // Teacher Login / Logout pill at top-right
        var authButton = this.add.text(this.game.config.width - 50, 55, '', {
            fontSize: '34px',
            fill: '#ffe066',
            fontFamily: '"Nunito", sans-serif',
            fontStyle: 'bold',
            backgroundColor: '#003366',
            padding: { x: 22, y: 12 }
        }).setOrigin(1, 0.5).setDepth(3).setInteractive({ useHandCursor: true });

        var refreshStatus = function () {
            if (!authButton || !authButton.active) return;
            var teacher = AuthManager.getCurrentTeacher();
            if (teacher) {
                authButton.setText('GV: ' + teacher.displayName + '  |  Đăng xuất');
                authButton.setStyle({ backgroundColor: '#1b6e3c', fill: '#ffffff' });
            } else {
                authButton.setText('Đăng nhập Giáo viên');
                authButton.setStyle({ backgroundColor: '#003366', fill: '#ffe066' });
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
        if (this.bg) {
            this.bg.tilePositionX -= 2;
        }
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});
