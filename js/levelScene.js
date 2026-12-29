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

        // Nút quay lại theo concept đại dương (góc trên trái)
        var backBtnBg = this.add.graphics();
        var drawBackBtn = function (hover) {
            backBtnBg.clear();
            backBtnBg.fillStyle(hover ? 0x00509d : 0x003366, 0.92);
            backBtnBg.lineStyle(4, hover ? 0xffe066 : 0x4dabf7, 1);
            backBtnBg.fillRoundedRect(50, 40, 270, 82, 18);
            backBtnBg.strokeRoundedRect(50, 40, 270, 82, 18);
        };
        drawBackBtn(false);

        var backText = this.add.text(185, 81, '← Quay lại', {
            fontSize: '40px',
            fill: '#ffe066',
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        var backHit = this.add.zone(185, 81, 270, 82).setInteractive({ useHandCursor: true });
        backHit.on('pointerover', function () {
            drawBackBtn(true);
            backText.setStyle({ fill: '#ffffff' });
        });
        backHit.on('pointerout', function () {
            drawBackBtn(false);
            backText.setStyle({ fill: '#ffe066' });
        });
        backHit.on('pointerdown', function () {
            this.scene.start('MenuScene');
        }, this);

        var button1 = this.createHiddenMenuButton("Mức 1", this.game.config.width / 2, 280);
        button1.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel1');
        }, this);
        var button2 = this.createHiddenMenuButton("Mức 2", this.game.config.width / 2, 410);
        button2.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel2');
        }, this);
        var button3 = this.createHiddenMenuButton("Mức 3", this.game.config.width / 2, 540);
        button3.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel3');
        }, this);
        var button4 = this.createHiddenMenuButton("Mức 4", this.game.config.width / 2, 670);
        button4.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel4');
        }, this);
        var button5 = this.createHiddenMenuButton("Mức 5", this.game.config.width / 2, 800);
        button5.setInteractive({ useHandCursor: true }).on('pointerdown', function () {
            this.scene.start('HuongDanLevel5');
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
            fontFamily: '"Baloo 2", "Nunito", sans-serif'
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
