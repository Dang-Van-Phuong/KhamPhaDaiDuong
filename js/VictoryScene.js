var Victoryscene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function Victoryscene() {
        Phaser.Scene.call(this, { key: 'Victoryscene' });
    },

    init: function (data) {
        this.nextScene = (data && data.nextScene) ? data.nextScene : 'MenuScene';
    },

    preload: function () {
        this.load.image('victory', 'assets/victory.png');
    },

    create: function () {
        var cx = this.game.config.width / 2;
        var cy = this.game.config.height / 2;

        this.cameras.main.fadeIn(500, 0, 0, 0);

        // Hình nền Victory 3D sắc nét
        var image = this.add.image(cx, cy, 'victory');
        var scaleX = this.game.config.width / image.width;
        var scaleY = this.game.config.height / image.height;
        image.setScale(Math.max(scaleX, scaleY)).setScrollFactor(0);

        // Bong bóng nổi nhẹ tăng chiều sâu 3D
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 24, rayDepth: -1 });

        var isFinalWin = !this.nextScene || this.nextScene === 'MenuScene';

        if (isFinalWin) {
            this.add.text(cx, 665, 'Chúc mừng! Bạn đã chinh phục toàn bộ đại dương!', {
                fontSize: '42px',
                fill: '#f7e3b5',
                fontFamily: '"Baloo 2", "Nunito", sans-serif',
                fontStyle: 'bold',
                shadow: { offsetX: 0, offsetY: 4, color: '#010812', blur: 10, fill: true }
            }).setOrigin(0.5).setDepth(2);

            var homeBtnOnly = VisualFX.create3DButton(this, cx, 790, 480, 96, 'Trở về trang chính', {
                fontSize: '44px',
                primary: true
            });
            homeBtnOnly.on('pointerup', this.doMainMenu, this);
        } else {
            var nextBtn = VisualFX.create3DButton(this, cx, 715, 480, 94, 'Cấp độ tiếp theo →', {
                fontSize: '44px',
                primary: true
            });
            nextBtn.on('pointerup', this.doNextLevel, this);

            var homeBtn = VisualFX.create3DButton(this, cx, 845, 480, 88, 'Trở về trang chính', {
                fontSize: '42px'
            });
            homeBtn.on('pointerup', this.doMainMenu, this);
        }
    },

    doNextLevel: function () {
        this.cameras.main.fadeOut(450, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start(this.nextScene);
        });
    },

    doMainMenu: function () {
        this.cameras.main.fadeOut(450, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('MenuScene');
        });
    },

    update: function () {
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});
