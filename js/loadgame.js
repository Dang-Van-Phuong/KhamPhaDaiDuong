var LoadGame = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function LoadGame() {
        Phaser.Scene.call(this, { key: 'loadgame' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
        this.load.image('dangtai', 'assets/dangtai.png');
        this.load.image('taixong', 'assets/taixong.png');
    },

    create: function () {
        var cx = this.game.config.width / 2;
        var cy = this.game.config.height / 2;

        this.bg = this.add.tileSprite(0, 0, 1920, 1080, 'anhnen').setOrigin(0, 0);
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 30 });

        var dangtai = this.add.image(cx, cy, 'dangtai').setOrigin(0.5).setScale(2.2).setDepth(2);
        var taixong = this.add.image(cx, cy, 'taixong').setOrigin(0.5).setScale(2.2).setDepth(2);
        taixong.alpha = 0;

        this.tweens.add({
            targets: taixong,
            alpha: 1,
            duration: 900,
            delay: 800,
            ease: 'Linear',
            onComplete: function () {
                dangtai.setVisible(false);
                taixong.setVisible(false);

                // Tiêu đề Khám Phá Đại Dương nổi 3D phía trên nút vào chơi
                this.add.text(cx, cy - 150, 'KHÁM PHÁ ĐẠI DƯƠNG', {
                    fontSize: '96px',
                    fill: '#f7e3b5',
                    stroke: '#031224',
                    strokeThickness: 10,
                    fontFamily: '"Baloo 2", "Nunito", sans-serif',
                    fontStyle: 'bold',
                    shadow: { offsetX: 0, offsetY: 8, color: '#010812', blur: 16, fill: true }
                }).setOrigin(0.5).setDepth(2);

                // Vòng hào quang sonar nhịp nhàng sau nút
                var pulseRing = this.add.circle(cx, cy + 35, 110, 0xd9a84e, 0.08).setDepth(1);
                pulseRing.setStrokeStyle(3, 0xd9a84e, 0.45);
                this.tweens.add({
                    targets: pulseRing,
                    scaleX: 2.6,
                    scaleY: 1.35,
                    alpha: 0,
                    duration: 1800,
                    repeat: -1,
                    ease: 'Cubic.easeOut'
                });

                // Nút 3D thám hiểm đồng bộ concept (bấm vào bất kỳ đâu trên nút để vào Menu)
                var playBtn = VisualFX.create3DButton(this, cx, cy + 35, 480, 114, '▶   BẤM VÀO CHƠI', {
                    fontSize: '46px',
                    primary: true
                });

                this.tweens.add({
                    targets: playBtn,
                    y: cy + 43,
                    duration: 1400,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });

                playBtn.on('pointerup', function () {
                    if (window.enterGameFullscreen) window.enterGameFullscreen();
                    this.scene.start('MenuScene');
                }, this);
            },
            callbackScope: this
        });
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
