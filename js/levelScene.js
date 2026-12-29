var LeverScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function LeverScene() {
        Phaser.Scene.call(this, { key: 'LeverScene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
        this.load.image('backButton', 'assets/TroLai.png');

    },

    create: function () {
        console.log('Đã vào LeverScene');

        this.bgParallax1 = this.add.tileSprite(1920 / 2, 1080 / 2, this.game.config.width, this.game.config.height , 'anhnen');

        var backButton = this.add.image(400, this.game.config.height / 2 , 'backButton');
        backButton.setDisplaySize(150, 150);

        backButton.setInteractive().on('pointerdown', function () {
            console.log("Quay lại đã được nhấp!");
            // Thêm logic khi nút "Quay lại" được nhấp
            // Ví dụ: chuyển về MenuScene
            this.scene.start('MenuScene');
        }, this);
        
        var counts = QuestionManager.getLevelCounts();

        var button1 = this.createHiddenMenuButton("Mức 1 (" + counts[1] + " câu)", this.game.config.width / 2, 260);
        button1.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel1');
        }, this);
        var button2 = this.createHiddenMenuButton("Mức 2 (" + counts[2] + " câu)", this.game.config.width / 2, 380);
        button2.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel2');
        }, this);
        var button3 = this.createHiddenMenuButton("Mức 3 (" + counts[3] + " câu)", this.game.config.width / 2, 500);
        button3.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel3');
        }, this);
        var button4 = this.createHiddenMenuButton("Mức 4 (" + counts[4] + " câu)", this.game.config.width / 2, 620);
        button4.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel4');
        }, this);
        var button5 = this.createHiddenMenuButton("Mức 5 (" + counts[5] + " câu)", this.game.config.width / 2, 740);
        button5.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel5');
        }, this);

        var configButton = this.add.text(this.game.config.width / 2, 900, "Cài đặt số câu hỏi & Nhập file", {
            fontSize: '48px',
            fill: '#ffe066',
            fontFamily: 'Arial, sans-serif',
            fontStyle: 'bold',
            backgroundColor: '#003366',
            padding: { x: 28, y: 14 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        configButton.on('pointerdown', function () {
            AuthUI.requireTeacher(() => {
                QuestionBankUI.open('settings', () => {
                    var c = QuestionManager.getLevelCounts();
                    button1.setText("Mức 1 (" + c[1] + " câu)");
                    button2.setText("Mức 2 (" + c[2] + " câu)");
                    button3.setText("Mức 3 (" + c[3] + " câu)");
                    button4.setText("Mức 4 (" + c[4] + " câu)");
                    button5.setText("Mức 5 (" + c[5] + " câu)");
                });
            });
        }, this);

        button1.setVisible(true);
        button2.setVisible(true);
        button3.setVisible(true);
        button4.setVisible(true);
        button5.setVisible(true);
    },

    createHiddenMenuButton: function (text, x, y) {
        var button = this.add.text(x, y, text, {
            fontSize: '80px',
            fill: '#fff',
            fontFamily: 'pixel_font'
        });

        button.setOrigin(0.5);
        button.setVisible(false);

        var buttonWidth = 150;
        var buttonHeight = 80;
        button.setSize(buttonWidth, buttonHeight);

        var verticalSpacing = 500;

        return button;
    },
    update: function () {
        this.bgParallax1.tilePositionX -= 2;

    },
    
});
