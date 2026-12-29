var MenuScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'MenuScene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');

    },

    create: function () {
        console.log('Đã vào MenuScene');
        var backgroundImage = this.add.tileSprite(0, 0, 1920, 1080, 'anhnen');
        backgroundImage.setOrigin(0, 0);
        

        var titleText = this.add.text(this.game.config.width / 2, 200, 'Khám phá đại dương', {
            fontSize: '110px',
            fill: '#ff0',
            fontFamily: '"Baloo 2", "Nunito", sans-serif'
        });

        titleText.setOrigin(0.5);

        // Nút menu
        var startButton = this.createMenuButton("Bắt đầu", this.game.config.width / 2, 400);
        startButton.setStyle({ fontFamily: '"Baloo 2", "Nunito", sans-serif' });
        
        var optionsButton = this.createMenuButton("Cấp độ", this.game.config.width / 2, 550);
        optionsButton.setStyle({ fontFamily: '"Baloo 2", "Nunito", sans-serif' });
        
        var quetionsButton = this.createMenuButton("Ngân hàng câu hỏi", this.game.config.width / 2, 700);
        quetionsButton.setStyle({ fontFamily: '"Baloo 2", "Nunito", sans-serif' });
        
        var guideButton = this.createMenuButton("Hướng dẫn", this.game.config.width / 2, 850);
        guideButton.setStyle({ fontFamily: '"Baloo 2", "Nunito", sans-serif' });

        var authButton = this.add.text(this.game.config.width - 50, 55, '', {
            fontSize: '34px',
            fill: '#ffe066',
            fontFamily: '"Nunito", sans-serif',
            fontStyle: 'bold',
            backgroundColor: '#003366',
            padding: { x: 22, y: 12 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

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

        // Thêm sự kiện click cho mỗi nút
        startButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel1');
        }, this);
        optionsButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('LeverScene');
        }, this);
        quetionsButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            AuthUI.requireTeacher(function () {
                refreshStatus();
                QuestionBankUI.open('settings', refreshStatus);
            });
        }, this);

        guideButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('GuideScene');
        }, this);
    },

    update: function () {
        this.children.list.forEach(function (child) {
            if (child instanceof Phaser.GameObjects.TileSprite) {
                child.tilePositionX -= 2; // Điều chỉnh tốc độ chạy của hình nền
            }
        }, this);
    },

    createMenuButton: function (text, x, y) {
        var button = this.add.text(x, y, text, {
            fontSize: '80px',
            fill: '#fff',
            fontFamily: '"Baloo 2", "Nunito", sans-serif'
        });
        button.setOrigin(0.5);
        return button;
    },

    createHiddenMenuButton: function (text, x, y) {
        var button = this.add.text(x, y, text, {
            fontSize: '80px',
            fill: '#fff',
            fontFamily: '"Baloo 2", "Nunito", sans-serif'
        });

        button.setOrigin(0.5);
        button.setVisible(false);

        // Đặt chiều rộng và chiều cao của nút
        var buttonWidth = 150;
        var buttonHeight = 80;
        button.setSize(buttonWidth, buttonHeight);

        // Đặt khoảng cách giữa các dòng
        var verticalSpacing = 500; // Đặt giá trị lớn hơn để có khoảng cách lớn giữa các dòng

        return button;
    }
});
