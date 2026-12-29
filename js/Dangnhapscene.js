var Dangnhapscene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function Dangnhapscene() {
        Phaser.Scene.call(this, { key: 'Dangnhapscene' });
    },

    preload: function () {
        this.load.image('anhnen', 'assets/anhnen.png');
    },

    create: function () {
        var backgroundImage = this.add.tileSprite(0, 0, 1920, 1080, 'anhnen');
        backgroundImage.setOrigin(0, 0);

        AuthUI.open({
            mode: 'login',
            onSuccess: () => {
                this.scene.start('MenuScene');
            },
            onCancel: () => {
                this.scene.start('MenuScene');
            }
        });
    },

    update: function () {
        this.children.list.forEach(function (child) {
            if (child instanceof Phaser.GameObjects.TileSprite) {
                child.tilePositionX -= 2;
            }
        }, this);
    }
});
