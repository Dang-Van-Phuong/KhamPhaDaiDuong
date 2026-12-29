var GuideScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function LoadGame() {
        Phaser.Scene.call(this, { key: 'GuideScene' });
    },

    preload: function () {
        this.load.image('huongdan', 'assets/HuongDan.png');
        this.load.image('backButton', 'assets/TroLai.png');

    },

    create: function () {
        console.log('Đã vào guideScene');
    
        // Tạo hình ảnh với kích thước màn hình
        var backgroundImage = this.add.image(0, 0, 'huongdan');
        backgroundImage.setDisplaySize(1920, 1080);
        backgroundImage.setOrigin(0, 0);
        var backButton = this.add.image(400, this.game.config.height / 2 , 'backButton');
        backButton.setDisplaySize(150, 150);
        backButton.setInteractive().on('pointerdown', function () {
            console.log("Quay lại đã được nhấp!");
            // Thêm logic khi nút "Quay lại" được nhấp
            // Ví dụ: chuyển về MenuScene
            this.scene.start('MenuScene');
        }, this);

    }
});
