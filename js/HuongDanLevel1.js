var HuongDanLevel1 = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'HuongDanLevel1' });
    },

    preload: function () {
        this.load.image('taungamhuongdan', 'assets/TauNgamHuongDan.png');
        this.load.image('nutbam', 'assets/NutBam.png');

        this.load.image('anhnen1.1', 'assets/level1_1.png');
        this.load.image('anhnen1.2', 'assets/level1_2.png');
        this.load.image('anhnen1.3', 'assets/level1_3.png');
        this.load.image('anhnen1.4', 'assets/level1_4.png');
        this.load.image('vien', 'assets/vien.png');
        this.load.image('nguloi', 'assets/NguLoi.png');
        this.load.image('oxi', 'assets/oxi.png');
        this.load.image('thoat', 'assets/Thoat.png');
        this.load.image('bomnguloi', 'assets/bomnguloi.png');
        this.load.atlas('Nguoinhienlieu', 'assets/NguoiNhienLieu.png', 'assets/NguoiNhienLieu.json');
        this.load.atlas('CoHoi', 'assets/CoHoi.png', 'assets/CoHoi.json');

        this.load.spritesheet('TauNgamChet', 'assets/TauNgam_die.png', { frameWidth: 52, frameHeight: 53 });
		this.load.spritesheet('QuaiVatChet', 'assets/QuaiVat_die.png', { frameWidth: 78, frameHeight: 87 });
        this.load.spritesheet('tiepnhienlieu', 'assets/TiepNhienLieu.png', { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet('taungam', 'assets/TauNgam.png', { frameWidth: 200, frameHeight: 70 });
        this.load.spritesheet('QuaiVat_Lever1', 'assets/QuaiVat_Lever1.png', { frameWidth: 54, frameHeight: 49 });
    },
    create: function () {
            bgParallax1 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen1.1');
            bgParallax2 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen1.2');
            bgParallax3 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen1.3');
            bgParallax4 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen1.4');
                    // vien anh
            var vienHeight = 170;
            var vienWidth = config.width;

            var vienTop = this.add.image(config.width / 2, vienHeight / 2, 'vien');
            vienTop.setDisplaySize(vienWidth, vienHeight);
            var vienBottom = this.add.image(config.width / 2, config.height - vienHeight / 2, 'vien');
            vienBottom.setDisplaySize(vienWidth, vienHeight);
              // hien hinh anh len man hinh
         this.add.image(700, config.height - 120, 'oxi').setScale(1.4);
         this.add.image(config.width / 2 + 175, config.height - 125, 'nguloi').setScale(1.4);
         this.add.image(175, config.height - 125, 'CoHoi', 'threeLives').setScale(1.1);
         this.add.image(config.width - 250, config.height - 125, 'Nguoinhienlieu', 'zeroDivers').setScale(1.4);
         
         this.anims.create({
            key: 'taungam',
            frames: this.anims.generateFrameNumbers('taungam'),
            frameRate: 8,
            repeat: -1
        });
          // tao tau ngam
        this.player = this.physics.add.sprite(200, 350, 'taungam').setCollideWorldBounds(true);
        this.player.setFlipX(true);
        this.player.anims.play('taungam');
        this.player.setScale(1);  // Thay đổi giá trị scale tùy vào kích thước mong muốn
       
        this.anims.create({
			key: 'tiepnhienlieu',
			frames: this.anims.generateFrameNumbers('tiepnhienlieu'),
			frameRate: 12,
			repeat: -1
		});
        this.swimmers = this.physics.add.sprite(1600, 350, 'tiepnhienlieu').setCollideWorldBounds(true);
        this.swimmers.setFlipX(true);
        this.swimmers.anims.play('tiepnhienlieu');
        this.swimmers.setScale(2);  // Thay đổi giá trị scale tùy vào kích thước mong muốn

        this.anims.create({
            key: 'QuaiVat_Lever1',
            frames: this.anims.generateFrameNumbers('QuaiVat_Lever1'),
            frameRate: 8,
            repeat: -1
        });
        this.monsters = this.physics.add.sprite(200, 700, 'QuaiVat_Lever1').setCollideWorldBounds(true);
        this.monsters.setFlipX(true);
        this.monsters.anims.play('QuaiVat_Lever1');
        this.monsters.setScale(2.3);  // Thay đổi giá trị scale tùy vào kích thước mong muốn
        
        
        // bien oxi
        this.oxi = 3000;
        this.oxiText = this.add.text(670, config.height - 155, this.oxi, {
            fontSize: '55px',
            fill: '#ffffff',
            fontFamily: 'pixel_font',
        }).setDepth(1);
         // bien cap do
         var levelText = this.add.text(50, 95, 'Cấp độ:1', { fontSize: '55px', fill: '#ffffff', fontFamily: 'pixel_font' });
         levelText.setDepth(1);
         this.nguloi = 20; // ngu loi ban dau
         this.nguloiText = this.add.text(1150, config.height - 155, this.nguloi, {
             fontSize: '55px',
             fill: '#ffffff',
             fontFamily: 'pixel_font',
         }).setDepth(1);
         // bien diem
         this.ScoreCount = 0,
         this.ScoreText = this.add.text(1320, 100, 'Điểm: ' + this.ScoreCount, {
             fontSize: '55px',
             fill: '#ffffff',
             fontFamily: 'Arial, sans-serif'
         });
         this.ScoreText.setDepth(1);

         var self = this; // Đảm bảo self trỏ đến đúng đối tượng
         var tauNgamHuongDan = this.add.image(0, config.height / 2 + 200, 'taungamhuongdan').setScale(2.8);
         tauNgamHuongDan.setOrigin(0, 0.5);
         var container = this.add.container(config.width / 2, config.height / 2);
         this.add.existing(tauNgamHuongDan);
         
         // Tween để di chuyển tauNgamHuongDan từ phía trái đến giữa màn hình
         this.tweens.add({
             targets: tauNgamHuongDan,
             x: config.width - 600,
             duration: 2000,
             ease: 'Power2',
             onComplete: function () {
                 // Thêm hình chữ nhật vào giữa màn hình
                 var centerX = config.width / 2;
                 var centerY = config.height / 2;
         
                 var rectangle = self.add.rectangle(centerX, centerY, 850, 650, 0xFFFFFF);
                 rectangle.setOrigin(0.5);
                 rectangle.setStrokeStyle(7, 0x000000); // Độ rộng của đường nét và màu sắc (0x000000 là màu đen)

                // Tăng giá trị textY để xuống dòng mới
                var textY = centerY - 650 / 2 + 70;

            // Tạo văn bản cho dòng đầu tiên
                var message1 = "Xin thông báo!";
                var style1 = {
                    fontSize: '80px',
                    fill: '#FF0000',
                    fontFamily: 'Arial',
                    align: 'center',
                    baselineY: 0,
                };

                var text1 = self.add.text(centerX, textY, message1, style1);
                text1.setOrigin(0.5);
                textY += 250; // Thay đổi giá trị này tùy vào khoảng cách bạn muốn giữa hai dòng

            // Tạo văn bản cho dòng thứ hai
                var message2 = "Tàu ngầm đã đến đáy đại dương.\n Hãy bắt đầu khám phá \n và cần lưu ý các đều sau!"
                //Hãy thám hiểm và tránh né các con quái vật\nĐón người tiếp nhiên liệu bằng \n cách rước và trả lời câu hỏi\nSử dụng bom ngư lôi khi cần thiết!";
                var style2 = {
                    fontSize: '55px', 
                    fill: 0xFFFFFF, // Màu trắng
                    fontFamily: 'Arial',
                    align: 'center',
                    lineSpacing: 40,  // Điều chỉnh khoảng cách giữa các dòng
                };
                var text2 = self.add.text(centerX, textY, message2, style2);
                text2.setOrigin(0.5);                
    
               //
               var message3 = "-Sử dụng các phím mũi tên \nđể di chuyển và tránh cá dữ\n -Phím space để phóng ngư lôi \ntiêu diệt quái vật khi cần";
               var style3 = {
                   fontSize: '55px',
                   fill: 0xFFFFFF, // Màu trắng
                   fontFamily: 'Arial',
                   align: 'center',
                   lineSpacing: 40,  // Điều chỉnh khoảng cách giữa các dòng
               };
               var text3 = self.add.text(centerX, textY, message3, style3);
               text3.setOrigin(0.5);
               text3.visible = false; // Ẩn ngay từ đầu


               var message4 = "-Bạn sẽ có 3 cơ hội và khi oxi hết \nbạn sẽ thua\n-Di chuyển để rước người tiếp\nnhiên liệu và phải trả lời câu hỏi";
               var style4 = {
                   fontSize: '55px',
                   fill: 0xFFFFFF, // Màu trắng
                   fontFamily: 'Arial',
                   align: 'center',
                   lineSpacing: 40,  // Điều chỉnh khoảng cách giữa các dòng
               };
               
               var text4 = self.add.text(centerX, textY, message4, style4);
               text4.setOrigin(0.5);
               text4.visible = false; // Ẩn ngay từ đầu
               textY += 250; // Tăng giá trị textY để xuống dòng mới
               
               
                var button = self.add.sprite(1250, 800, 'nutbam');
                button.setScale(0.3, 0.28);

                // Thêm văn bản lên trên nút bấm
                var buttonText = self.add.text(button.x, button.y, 'Tiếp tục', {
                    fontSize: '35px',
                    fill: '0xFFFFFF',
                    fontFamily: 'Arial, sans-serif',
                    align: 'center',
                });
                buttonText.setOrigin(0.5);
                  // Tạo sự kiện click cho nút
                  
            var instructionState = 1; // Trạng thái mặc định là 1
            this.tron1 = null;
            this.tron2 = null;
            this.tron3 = null;
            this.tron4 = null;
            // Tạo sự kiện click cho nút
            // Tạo sự kiện click cho nút
            button.setInteractive().on('pointerdown', function () {
                // Đặt giá trị mặc định cho các trạng thái mới
            
                switch (instructionState) {
                    case 1:
                        text2.visible = false;
                        text3.visible = true;
                        this.tron1 = self.add.circle(config.width / 2 + 155, config.height - 125, 100, 0xFF0000);
                        this.tron1.setAlpha(0.5);
                        this.tron1.setDepth(100);
                        this.tron1.setStrokeStyle(5, 0x000000 ); // Đặt độ rộng và màu cho đường viền

                        break;
                    case 2:
                        text3.visible = false;
                        text4.visible = true;

                        if (this.tron1) {
                            this.tron1.destroy();
                        }
                            this.tron2 = self.add.circle(175, config.height - 125, 120, 0x00FF00);
                            this.tron2.setAlpha(0.5);
                            this.tron2.setDepth(100);
                            this.tron2.setStrokeStyle(5, 0x000000); // Đặt độ rộng và màu cho đường viền

                            this.tron3 = self.add.circle(680, config.height - 125, 120, 0xFFFF00);
                            this.tron3.setAlpha(0.5);
                            this.tron3.setDepth(100);
                            this.tron3.setStrokeStyle(5, 0x000000); // Đặt độ rộng và màu cho đường viền
                
                            this.tron4 = self.add.circle(config.width - 250, config.height - 105, 200, 0x800080);
                            this.tron4.setAlpha(0.5);
                            this.tron4.setDepth(100);
                            this.tron4.setStrokeStyle(5, 0x000000); // Đặt độ rộng và màu cho đường viền
                        break;
                    case 3:
                        // Xóa vòng tròn thứ hai nếu nó tồn tại
                        if (this.tron2) {
                            this.tron2.destroy();
                        }
                        if (this.tron3) {
                            this.tron3.destroy();
                        }
                        if (this.tron4) {
                            this.tron4.destroy();
                        }
                        
                        buttonText.setText('Bắt đầu');
                        self.scene.start('Level1Scene');
                        break;
                }
            
                // Tăng trạng thái
                instructionState++;
            }, this);
            
            }
        });
 
    },
    update: function () {
        bgParallax1.tilePositionX -= 1;
        bgParallax2.tilePositionX -= 2;
        bgParallax3.tilePositionX -= 3;
        bgParallax4.tilePositionX -= 4;
    }

})
