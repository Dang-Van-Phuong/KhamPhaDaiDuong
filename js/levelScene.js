var LeverScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function LeverScene() {
        Phaser.Scene.call(this, { key: 'LeverScene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
    },

    create: function () {
        this.bgParallax1 = this.add.tileSprite(1920 / 2, 1080 / 2, this.game.config.width, this.game.config.height, 'anhnen');
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 36 });

        // Nút quay lại 3D theo concept đại dương (góc trên trái)
        var backBtn = VisualFX.create3DButton(this, 190, 82, 270, 80, '← Quay lại', {
            fontSize: '38px',
            baseColor: 0x003366,
            hoverColor: 0x00509d,
            borderColor: 0x4dabf7,
            textColor: '#ffe066'
        });
        backBtn.on('pointerup', function () {
            this.scene.start('MenuScene');
        }, this);

        // Tiêu đề chọn cấp độ nổi 3D
        this.add.text(this.game.config.width / 2, 145, 'Chọn Cấp Độ', {
            fontSize: '84px',
            fill: '#ffe066',
            stroke: '#003566',
            strokeThickness: 12,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(2);

        var levels = [
            { label: 'Mức 1', scene: 'HuongDanLevel1', y: 310 },
            { label: 'Mức 2', scene: 'HuongDanLevel2', y: 445 },
            { label: 'Mức 3', scene: 'HuongDanLevel3', y: 580 },
            { label: 'Mức 4', scene: 'HuongDanLevel4', y: 715 },
            { label: 'Mức 5', scene: 'HuongDanLevel5', y: 850 }
        ];

        levels.forEach(function (lvl) {
            var btn = VisualFX.create3DButton(this, this.game.config.width / 2, lvl.y, 460, 96, lvl.label, {
                fontSize: '54px'
            });
            btn.on('pointerup', function () {
                this.scene.start(lvl.scene);
            }, this);
        }, this);
    },

    update: function () {
        this.bgParallax1.tilePositionX -= 2;
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});
