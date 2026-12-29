var LeverScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function LeverScene() {
        Phaser.Scene.call(this, { key: 'LeverScene' });
    },

    preload: function () {
        this.load.image('menu_3d_bg', 'assets/menu_3d_bg.jpg');
    },

    create: function () {
        var cx = this.game.config.width / 2;
        var cy = this.game.config.height / 2;

        var bg = this.add.image(cx, cy, 'menu_3d_bg').setOrigin(0.5);
        var baseScale = Math.max(this.game.config.width / bg.width, this.game.config.height / bg.height) * 1.03;
        bg.setScale(baseScale);

        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 22, rayDepth: -1 });

        // Nút quay lại 3D theo concept thám hiểm (góc trên trái)
        var backBtn = VisualFX.create3DButton(this, 185, 78, 250, 74, '← Quay lại', {
            fontSize: '34px',
            borderColor: 0xd9a84e,
            textColor: '#f2c96b'
        });
        backBtn.on('pointerup', function () {
            this.scene.start('MenuScene');
        }, this);

        // Tiêu đề chọn cấp độ phong cách thám hiểm 3D
        this.add.text(cx, 150, 'CHỌN CẤP ĐỘ THÁM HIỂM', {
            fontSize: '74px',
            fill: '#f7e3b5',
            stroke: '#031224',
            strokeThickness: 8,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold',
            shadow: { offsetX: 0, offsetY: 6, color: '#010812', blur: 12, fill: true }
        }).setOrigin(0.5).setDepth(2);

        var levels = [
            { label: 'Mức 1', scene: 'HuongDanLevel1', y: 315 },
            { label: 'Mức 2', scene: 'HuongDanLevel2', y: 445 },
            { label: 'Mức 3', scene: 'HuongDanLevel3', y: 575 },
            { label: 'Mức 4', scene: 'HuongDanLevel4', y: 705 },
            { label: 'Mức 5', scene: 'HuongDanLevel5', y: 835 }
        ];

        levels.forEach(function (lvl, idx) {
            var btn = VisualFX.create3DButton(this, cx, lvl.y, 440, 88, lvl.label, {
                fontSize: '46px',
                primary: idx === 0
            });
            btn.on('pointerup', function () {
                this.scene.start(lvl.scene);
            }, this);
        }, this);
    },

    update: function () {
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});
