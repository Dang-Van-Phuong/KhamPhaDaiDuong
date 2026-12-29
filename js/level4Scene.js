var Level4Scene = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize:
  
      function Level3Scene() { Phaser.Scene.call(this, { key: 'level4scene' }); },
      preload: function () { 
        this.load.image('anhnen4.1', 'assets/level2_1.png');
        this.load.image('anhnen4.2', 'assets/level2_2.png');
        this.load.image('vien', 'assets/vien.png');

        this.load.image('nguloi', 'assets/NguLoi.png');
        this.load.image('oxi', 'assets/oxi.png');
        this.load.image('thoat', 'assets/Thoat.png');
        this.load.image('bom4', 'assets/bom_lever4.png');
        this.load.image('bomicon', 'assets/bomicon.png');
        this.load.image('icon_die', 'assets/icon_lever4.png');

        this.load.spritesheet('Quaivat', 'assets/QuaiVat_lever4.png', { frameWidth: 54, frameHeight: 22 });

        this.load.spritesheet('taungam', 'assets/TauNgam.png', { frameWidth: 200, frameHeight: 70 });
        this.load.spritesheet('QuaiVatChet', 'assets/QuaiVat_die.png', { frameWidth: 78, frameHeight: 87 });
      },
      create: function () {
        cursors = this.input.keyboard.createCursorKeys();

        bgParallax1 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen4.1');
        bgParallax2 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen4.2');
        // vien anh
        var vienHeight = 170;
        var vienWidth = config.width;

        var vienTop = this.add.image(config.width / 2, vienHeight / 2, 'vien');
        vienTop.setDisplaySize(vienWidth, vienHeight);
        var vienBottom = this.add.image(config.width / 2, config.height - vienHeight / 2, 'vien');
        vienBottom.setDisplaySize(vienWidth, vienHeight);

       this.cameras.main.fadeIn(500, 0, 0, 0);
       // bien cap do
       this.isQuestionOpen = false;
       this.questionSession = QuestionManager.createLevelSession(4);
       this.targetQuestions = this.questionSession.targetCount;
       var levelText = this.add.text(50, 95, 'Cấp độ: 4', { fontSize: '55px', fill: '#ffffff', fontFamily: 'pixel_font' });
       levelText.setDepth(1);
       this.questionProgressText = this.add.text(560, 100, 'Câu hỏi: 0 / ' + this.targetQuestions, {
           fontSize: '50px',
           fill: '#ffe066',
           fontFamily: 'Arial, sans-serif',
           fontStyle: 'bold'
       }).setDepth(1);
        // bien diem
        this.ScoreCount = 0;
        this.ScoreText = this.add.text(1320, 100, 'Điểm: ' + this.ScoreCount, {
          fontSize: '55px',
          fill: '#ffffff',
          fontFamily: 'Arial, sans-serif'
        });
        this.anims.create({
          key: 'taungam',
          frames: this.anims.generateFrameNumbers('taungam'),
          frameRate: 5,
          repeat: -1
        });
    
        // bien dem ngu loi
        this.add.image(config.width -200, config.height - 120,'bomicon').setScale(3);
        this.nguloi = Math.max(18, this.targetQuestions * 3);
        this.nguloiText = this.add.text(config.width -250, config.height -155, this.nguloi, {
          fontSize: '55px',
          fill: '#ffffff',
          fontFamily: 'pixel_font',
        }).setDepth(1);
         // nut thoat
         var thoatButton = this.add.image(config.width - 30, 100, 'thoat').setOrigin(1, 0).setScale(0.1);
         thoatButton.setInteractive();
         thoatButton.on('pointerup', function () {
             QuestionManager.forceCloseQuestionModal();
             this.scene.start('MenuScene');
 
         }, this);
        // bien dem luot quai vat die (so cau hoi con lai)
        this.add.image(900, config.height - 120,'icon_die').setScale(1.4);
        this.die = this.targetQuestions;
        this.dieText = this.add.text(920, config.height -155, this.die, {
          fontSize: '55px',
          fill: '#ffffff',
          fontFamily: 'pixel_font',
        }).setDepth(1);
       // bien oxi
        this.add.image(200, config.height - 120, 'oxi').setScale(1.4);

        this.oxi = Math.max(2000, this.targetQuestions * 350);
        this.oxiText = this.add.text(201, config.height - 155, this.oxi, {
            fontSize: '55px',
            fill: '#ffffff',
            fontFamily: 'pixel_font',
        }).setDepth(1);
           // dem nguoc oxi
        this.countdownEvent = this.time.addEvent({
          delay: 30,
          callback: function () {
            if (this.isQuestionOpen) return;
            this.oxi--;
            this.updateOxiText();
            if (this.oxi <= 0) {
                this.YouLost();
            }
         },
           callbackScope: this,
           loop: true,
        });
        // tao tau ngam
      
        this.player = this.physics.add.sprite(config.width /2, 230, 'taungam').setCollideWorldBounds(true);
        this.player.setFlipX(true);
        this.player.anims.play('taungam');
        this.player.setScale(1);
      
         // nhan phim space thì diem duoc cong
       
       this.bombs = this.physics.add.group();
       this.lastBombTime = 0; // thoi diem cuoi khi ban bom ngu loi
       this.bombDelay = 1000; // khoang thoi gian giua cac lan ban
       this.input.keyboard.on('keydown-SPACE', function (event) {
           if (this.isQuestionOpen) return;
           var currentTime = this.time.now;
           if (currentTime - this.lastBombTime > this.bombDelay && this.nguloi > 0) {
               this.dropBomb();
               this.lastBombTime = currentTime;
               this.nguloi--; // moi lan ban se giam ngu loi
               this.updateNguloiText();
           } else if (this.nguloi === 0) { // ngu loi bang 0 se thanh mau do
               this.nguloiText.setColor('#ff0000'); // Màu đỏ
           }
           if (this.nguloi == 0) {
            this.YouLost();
         }
       }, this);

       // tao quai vat
       const quaivats = this.physics.add.group();
       this.monsterCounter = 0;

       function createQuaivat() {
        if (this.isQuestionOpen) return;
        this.monsterCounter++;
    
        const spawnSide = Math.random() < 0.5 ? 'left' : 'right'; // Ngẫu nhiên chọn bên trái hoặc phải
        const spawnX = spawnSide === 'left' ? 50 : config.width - 50; // Xác định tọa độ X dựa trên bên xuất hiện
    
        const quaivat = quaivats.create(spawnX, config.height - 250, 'Quaivat').setScale(4);
        quaivat.isYellow = this.monsterCounter % 3 === 0; // Đánh dấu quái vật màu vàng
    
        if (quaivat.isYellow) {
          quaivat.setTintFill(0xffff00); // Tô màu vàng
          const quaivatSpeedYellow = 1100; // Tốc độ của quái vật màu vàng
          const velocityX = spawnSide === 'left' ? quaivatSpeedYellow : -quaivatSpeedYellow;
          quaivat.setVelocityX(velocityX);
      
          // Chỉ đảo ngược hình ảnh nếu quái vật màu vàng xuất hiện từ bên trái
          if (spawnSide === 'right') {
              quaivat.setFlipX(true);
          }
      } else {
          const quaivatSpeedNormal = 950; // Tốc độ của các quái vật khác
          const velocityX = spawnSide === 'left' ? quaivatSpeedNormal : -quaivatSpeedNormal;
          quaivat.setVelocityX(velocityX);
      
          // Chỉ đảo ngược hình ảnh nếu quái vật xuất hiện từ bên phải
          if (spawnSide === 'right') {
              quaivat.setFlipX(true);
          }
      }
    
        // Tạo animation cho quái vật
        this.anims.create({
            key: 'Quaivat',
            frames: this.anims.generateFrameNumbers('Quaivat'),
            frameRate: 6,
            repeat: -1
        });
        quaivat.anims.play('Quaivat');
    
        // khi ngu loi cham vao quai vat
        this.anims.create({
            key: 'QuaiVatChet',
            frames: this.anims.generateFrameNumbers('QuaiVatChet'),
            frameRate: 20,
            repeat: 0,
            hideOnComplete: true
        });
    
        if (this.monsterCounter === 3) {
            this.monsterCounter = 0;
        }
    }
    
    // Tạo một sự kiện lặp lại sử dụng time event để thêm quái vật mới mỗi giây
    const createQuaivatEvent = this.time.addEvent({
        delay: Phaser.Math.Between(1000, 2000), // thời gian giữa các quái vật mới (trong mili giây)
        callback: createQuaivat,
        callbackScope: this,
        loop: true
    });
    
    this.physics.add.collider(this.bombs, quaivats, this.bomQuaivatCollision, null, this);
    
      },
   

      bomQuaivatCollision: function(bomb, quaivat) {
        if (this.isQuestionOpen) return;
        var isYellow = !!quaivat.isYellow;
        quaivat.destroy();
        bomb.destroy();

        this.isQuestionOpen = true;
        this.physics.pause();
        if (this.countdownEvent) this.countdownEvent.paused = true;

        var q = this.questionSession.nextQuestion();
        var currentNum = Math.min(this.questionSession.getAnsweredCount() + 1, this.targetQuestions);

        QuestionManager.showQuestionModal(q, {
            level: 4,
            current: currentNum,
            total: this.targetQuestions
        }).then((isCorrect) => {
            if (!this.scene || !this.scene.isActive('level4scene')) return;
            var status = this.questionSession.markResult(q, isCorrect);

            if (isCorrect) {
                this.ScoreCount += 500;
                this.ScoreText.setText('Điểm: ' + this.ScoreCount);
                this.oxi += 200;
                this.updateOxiText();
                this.oxiText.setTint(0xffff00);
                this.time.delayedCall(1500, function () {
                    if (this.oxiText && this.oxiText.active) this.oxiText.clearTint();
                }, [], this);

                this.die = Math.max(0, status.targetCount - status.answeredCorrect);
                this.dieText.setText(this.die);
                this.questionProgressText.setText('Câu hỏi: ' + status.answeredCorrect + ' / ' + status.targetCount);

                this.dieText.setColor('#ff0000');
                this.time.delayedCall(1000, function () {
                    if (this.dieText && this.dieText.active) this.dieText.setColor('#ffffff');
                }, [], this);

                if (isYellow) {
                    this.nguloi += 3;
                    this.updateNguloiText();
                    this.nguloiText.setTint(0xffff00);
                    this.time.delayedCall(1500, function () {
                        if (this.nguloiText && this.nguloiText.active) this.nguloiText.clearTint();
                    }, [], this);
                }
            }

            if (status.completed) {
                this.isQuestionOpen = false;
                this.YouWon();
            } else {
                this.isQuestionOpen = false;
                this.physics.resume();
                if (this.countdownEvent) this.countdownEvent.paused = false;
            }
        });
    },
    
     // cap nhat oxi
        updateOxiText: function () {
          this.oxiText.setText(this.oxi);
      },
        // hien so ngu loi
        updateNguloiText: function () {
          this.nguloiText.setText(this.nguloi);
      },
    
  
    dropBomb: function () {
      // Tạo bom ngu loi xuất hiện ở vị trí của tàu ngầm
      const bomb = this.bombs.create(this.player.x-50, this.player.y, 'bom4').setScale(0.12);
      const bombSpeed = 800;
      bomb.setFlipX(true);
      // Đặt góc xoay cho bom
      bomb.setAngle(90);
      // Đặt tốc độ di chuyển trên cả hai trục x và y
      const angleInRadians = Phaser.Math.DegToRad(bomb.angle); // Chuyển đổi độ sang radian
      bomb.setVelocity(Math.cos(angleInRadians) * bombSpeed, Math.sin(angleInRadians) * bombSpeed);
  },
  
    update: function () {
        if (this.isQuestionOpen) {
            this.player.setVelocity(0);
            return;
        }
        // Di chuyển
         if (cursors.left.isDown) {
          this.player.setVelocityX(-550);
      }
      else if (cursors.right.isDown) {
          this.player.setVelocityX(550);
      }
      // khong nhan phim nao dung di chuyen
      else {
          this.player.setVelocity(0);
      }
      this.nguloiText.setText(this.nguloi);

      // Kiểm tra nếu nguloi dưới 5, thì đổi màu về đỏ
      if (this.nguloi <= 5) {
          this.nguloiText.setColor('#ff0000'); // Màu đỏ
      } else {
          // Nếu nguloi lớn hơn 5, thì đặt màu về trắng (mặc định)
          this.nguloiText.setColor('#ffffff'); // Màu trắng
      }
      if (this.oxi <= 500) {
        this.oxiText.setColor('#ff0000'); // Màu đỏ
    } else {
        // Nếu oxi lớn hơn 500, thì đặt màu về trắng (mặc định)
        this.oxiText.setColor('#ffffff'); // Màu trắng
    }
       
    },

    // thua tro choi
    gameOver: function () {
      this.countdownEvent.remove();

      console.log('Game Over');
  },
  
  // thang tro choi
  YouWon: function () {
      // Kiểm tra nếu chưa thực hiện fade và hàm này chưa được gọi trước đó
          // Dừng đếm thời gian
         this.StopCounter = true;
          // Đánh dấu rằng fade đang được thực hiện
          this.FadeActive = true;
          // Tạm dừng vật lý
          this.physics.pause();
          // Dừng nhạc nền
          //this.level1_music.stop();

          // Thực hiện fade out
          this.cameras.main.fadeOut(500, 0, 0, 0);
          // Đợi cho đến khi fade out hoàn tất
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, (cam, effect) => {
              // Chuyển sang victoryscene với tham số nextScene là 'level2scene'
              this.scene.start('Victoryscene', { nextScene: 'Level5Scene' });
          });
  },

    // thua tro choi
    YouLost: function () {
        // this.buttonQuit.disableInteractive();
        // this.StopCounter = true;
          //this.FadeActive = true;
          this.physics.pause();
          //this.level1_music.stop();
        // this.player.setTint(0xff0000);
          this.cameras.main.fadeOut(500, 0, 0, 0);
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, (cam, effect) => {
            this.scene.start('GameOverScene', { currentScene: 'level4scene'});
          });
        
        },
})