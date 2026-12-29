var LoadGame = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function LoadGame() {
        Phaser.Scene.call(this, { key: 'loadgame' });
    },

    preload: function () {
        // tai hinh len
        this.load.image('anhnen', 'assets/anhnen.png');
        this.load.image('dangtai', 'assets/dangtai.png');
        this.load.image('taixong', 'assets/taixong.png');
        this.load.image('playicon', 'assets/playicon.png')
        
    },

    create: function () {
        console.log('Đã vào loadgame');

        var image = this.add.image(0, 0, 'anhnen');
        image.setDisplaySize(1920, 1080);
        image.setOrigin(0, 0);
        this.oceanFX = VisualFX.addOceanAtmosphere(this, { bubbleCount: 32 });
    
        // dat toa do giua man hinh
        var dangtai = this.add.image(this.game.config.width / 2, this.game.config.height / 2, 'dangtai');
        dangtai.setOrigin(0.5); // Đat goc o giua hinh
        dangtai.setScale(2.2); // tang ti le gap 2.2 lan

        var taixong = this.add.image(this.game.config.width / 2, this.game.config.height / 2, 'taixong');
        taixong.setOrigin(0.5);
        taixong.setScale(2.2);
        taixong.alpha = 0; // 

        // tao tween animation thay doi anh tai xong tu 0 -> 100%
        this.tweens.add({
            targets: taixong,
            alpha: 1,
            duration: 1000, // Thời gian hiển thị 1 giây (1000 ms)
            delay: 1000, // Chờ 1 giây sau khi hiển thị 'dangtai'
            ease: 'Linear',
            onComplete: function () {
                // Ẩn hình dangtai và taixong
                dangtai.setVisible(false);
                taixong.setVisible(false);
                
                // Tạo một hình ảnh với hình ảnh playicon
                var playIconImage = this.add.image(this.game.config.width / 2, this.game.config.height / 2, 'playicon');
                playIconImage.setOrigin(0.5);
                playIconImage.setScale(0.5);
        
                // Tạo một dòng chữ
                var text = this.add.text(this.game.config.width / 2 + 10, this.game.config.height / 2 + 180, 'Bấm vào chơi!', {
                    fontSize: '80px',
                    fill: '#ff0',// Màu chữ
                    fontFamily: '"Baloo 2", "Nunito", sans-serif'

                });
                text.setOrigin(0.5);
                // Tạo một tween để thay đổi tỷ lệ kích thước của dòng chữ
                this.tweens.add({
                    targets: text,
                    scaleX: 1.1, // Phóng to 10%
                    scaleY: 1.1, // Phóng to 10%
                    duration: 1000, // Thời gian hoàn thành tween trong 1 giây
                    yoyo: true, // Lặp lại hiệu ứng
                    repeat: -1 // Lặp vô hạn
                });
                // Thêm sự kiện nhấp vào hình ảnh playicon
                playIconImage.setInteractive({ useHandCursor: true });
                playIconImage.on('pointerdown', function () {
                    if (window.enterGameFullscreen) window.enterGameFullscreen();
                    this.scene.start('MenuScene');
                }, this);
            },
            callbackScope: this
        });
    },

    update: function () {
        if (this.oceanFX) {
            this.oceanFX.update(false);
        }
    }
});


