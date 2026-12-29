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
            fontFamily: 'pixel_font'
        });

        titleText.setOrigin(0.5);

        // Nút menu
        var startButton = this.createMenuButton("Bắt đầu", this.game.config.width / 2, 400);
        startButton.setStyle({ fontFamily: 'pixel_font' });
        
        var optionsButton = this.createMenuButton("Cấp độ", this.game.config.width / 2, 550);
        optionsButton.setStyle({ fontFamily: 'pixel_font' });
        
        var quetionsButton = this.createMenuButton("Ngân hàng câu hỏi", this.game.config.width / 2, 700);
        quetionsButton.setStyle({ fontFamily: 'pixel_font' });
        
        var guideButton = this.createMenuButton("Hướng dẫn", this.game.config.width / 2, 850);
        guideButton.setStyle({ fontFamily: 'pixel_font' });

        var statusText = this.add.text(this.game.config.width / 2, 975, '', {
            fontSize: '36px',
            fill: '#aef6ff',
            fontFamily: 'Arial, sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        var refreshStatus = function () {
            if (!statusText || !statusText.active) return;
            var totalQ = QuestionManager.getQuestions().length;
            var c = QuestionManager.getLevelCounts();
            statusText.setText('Kho câu hỏi: ' + totalQ + ' câu   |   Màn 1–5: ' + c[1] + ' / ' + c[2] + ' / ' + c[3] + ' / ' + c[4] + ' / ' + c[5] + ' câu');
        };
        refreshStatus();

        // Thêm sự kiện click cho mỗi nút
        startButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel1');
        }, this);
        optionsButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('LeverScene');
        }, this);
        quetionsButton.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            QuestionBankUI.open('settings', refreshStatus);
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
            fontFamily: 'pixel_font'
        });
        button.setOrigin(0.5);
        return button;
    },

    createHiddenMenuButton: function (text, x, y) {
        var button = this.add.text(x, y, text, {
            fontSize: '80px',
            fill: '#fff',
            fontFamily: 'pixel_font'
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
