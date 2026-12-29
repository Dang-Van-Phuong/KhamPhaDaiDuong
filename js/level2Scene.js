var Level2Scene = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize:
  
      function Level2Scene() { Phaser.Scene.call(this, { key: 'Level2Scene' }); },
  
    preload: function () { 
        
        this.load.image('anhnen2.1', 'assets/level2_1.png');
        this.load.image('anhnen2.2', 'assets/level2_2.png');
        this.load.image('vien', 'assets/vien.png');
        this.load.image('thoat', 'assets/Thoat.png');
        this.load.image('quaivat', 'assets/QuaiVat_lever2.png');
        this.load.image('thoigian', 'assets/Thoigian.png');


        this.load.atlas('CoHoi', 'assets/CoHoi.png', 'assets/CoHoi.json');
        this.load.atlas('Nguoinhienlieu', 'assets/NguoiNhienLieu.png', 'assets/NguoiNhienLieu.json');

        this.load.spritesheet('tiepnhienlieu', 'assets/TiepNhienLieu.png', { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet('taungam', 'assets/TauNgam.png', { frameWidth: 200, frameHeight: 70 });
        this.load.spritesheet('TauNgamChet', 'assets/TauNgam_die.png', { frameWidth: 52, frameHeight: 53 });
        this.load.spritesheet('QuaiVatChet', 'assets/QuaiVat_die.png', { frameWidth: 78, frameHeight: 87 });


    },
    create: function () {
        bgParallax1 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen2.1');
        bgParallax2 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen2.2');
        // vien anh
        var vienHeight = 170;
        var vienWidth = config.width;

        var vienTop = this.add.image(config.width / 2, vienHeight / 2, 'vien');
        vienTop.setDisplaySize(vienWidth, vienHeight);
        var vienBottom = this.add.image(config.width / 2, config.height - vienHeight / 2, 'vien');
        vienBottom.setDisplaySize(vienWidth, vienHeight);
        cursors = this.input.keyboard.createCursorKeys();

       this.cameras.main.fadeIn(500, 0, 0, 0);

       this.add.image(175, config.height - 125, 'CoHoi', 'threeLives').setScale(1.1);
       this.diverIcon = this.add.image(config.width - 250, config.height - 125, 'Nguoinhienlieu', 'zeroDivers').setScale(1.4);

         // cac bien
         this.ScoreCount = 0;
         this.DiversSavedCount = 0;
         this.CoHoi = 3;
         this.CollisionTimer = 0;
         this.isQuestionOpen = false;
         this.isMoving = true;
         this.questionSession = QuestionManager.createLevelSession(2);
         this.targetQuestions = this.questionSession.targetCount;
         this.questionProgressText = this.add.text(560, 100, 'Câu hỏi: 0 / ' + this.targetQuestions, {
             fontSize: '50px',
             fill: '#ffe066',
             fontFamily: 'Arial, sans-serif',
             fontStyle: 'bold'
         }).setDepth(1);

        // animation
        this.anims.create({
            key: 'taungam',
            frames: this.anims.generateFrameNumbers('taungam'),
            frameRate: 5,
            repeat: -1
        });
        
        this.anims.create({
			key: 'tiepnhienlieu',
			frames: this.anims.generateFrameNumbers('tiepnhienlieu'),
			frameRate: 7,
			repeat: -1
		});
        this.anims.create({
			key: 'TauNgamChet',
			frames: this.anims.generateFrameNumbers('TauNgamChet'),
			frameRate: 10,
			repeat: 0,
			hideOnComplete: true
		});
        this.anims.create({
			key: 'QuaiVatChet',
			frames: this.anims.generateFrameNumbers('QuaiVatChet'),
			frameRate: 20,
			repeat: 0,
			hideOnComplete: true
		});
        // thoi gian
       // Thay đổi trong hàm create
        this.timer = Math.max(30, this.targetQuestions * 8);
        this.timerText = this.add.text(config.width / 2 + 70, config.height - 120, this.timer, {
        fontSize: '40px',
        fill: '#ffffff',
        fontFamily: 'Arial, sans-serif'
        }).setOrigin(0.5, 0.5).setScale(1.5);
        // Thay đổi trong hàm create
        this.timeImage = this.add.image(config.width / 2, config.height - 170, 'thoigian').setOrigin(0.5, 0).setScale(1.5);
        this.countdownEvent = this.time.addEvent({
            delay: 1000,
            callback: function () {
                if (this.isQuestionOpen) return;
                this.timer--;
                this.updateTimeText();

                if (this.timer <= 0) {
                    this.YouLost();
                }
            },
            callbackScope: this,
            loop: true,
        });
       console.log('Đã vào lever2.scene');
        // nut thoat
        var thoatButton = this.add.image(config.width -20, 100, 'thoat').setOrigin(1, 0).setScale(0.1);
        thoatButton.setInteractive();
        thoatButton.on('pointerup', function () {
            QuestionManager.forceCloseQuestionModal();
            this.scene.start('MenuScene');
        }, this);
        // tao tau ngam
        this.player = this.physics.add.sprite(200, 400, 'taungam').setCollideWorldBounds(true);
        this.player.setFlipX(false);
        this.player.anims.play('taungam');
        this.player.setScale(0.8);  // Thay đổi giá trị scale tùy vào kích thước mong muốn
        
        this.swimmers = this.physics.add.group();
        this.time.addEvent({
            delay: Phaser.Math.Between(4000, 6000), // thoi gian giua cac nguoi boi
            callback: this.spawnSwimmer,
            callbackScope: this,
            loop: true
        });
         // bien cap do
         var levelText = this.add.text(50, 95, 'Cấp độ: 2', { fontSize: '55px', fill: '#ffffff', fontFamily: 'pixel_font' });
         levelText.setDepth(1);
         // bien diem
         this.ScoreText = this.add.text(1320, 100, 'Điểm: ' + this.ScoreCount, {
             fontSize: '55px',
             fill: '#ffffff',
             fontFamily: 'Arial, sans-serif'
         });
         this.ScoreText.setDepth(1);

         // quai vat lever2
         this.monsters = this.physics.add.group();
         this.spawnMonster();

         // xử lí
            // tau ngam cham vao nguoi tiep nhien lieu
        this.physics.add.collider(this.player, this.swimmers, this.taungamNguoiTiepNhienLieuCollision, null, this);

        this.physics.add.collider(this.player, this.monsters, this.taungamQuaivatCollision, null, this);

    },
    
        // tau ngam cham vao nguoi tiep nhien lieu
        taungamNguoiTiepNhienLieuCollision: function (taungam, nguoitiepnhienlieu) {
            if (this.isQuestionOpen) return;
            this.isQuestionOpen = true;
            this.isMoving = false;
            this.physics.pause();
            if (this.countdownEvent) this.countdownEvent.paused = true;
            nguoitiepnhienlieu.destroy();

            var q = this.questionSession.nextQuestion();
            var currentNum = Math.min(this.questionSession.getAnsweredCount() + 1, this.targetQuestions);

            QuestionManager.showQuestionModal(q, {
                level: 2,
                current: currentNum,
                total: this.targetQuestions
            }).then((isCorrect) => {
                if (!this.scene || !this.scene.isActive('Level2Scene')) return;
                var status = this.questionSession.markResult(q, isCorrect);
                this.DiversSavedCount = status.answeredCorrect;

                if (isCorrect) {
                    this.ScoreCount += 500;
                    this.ScoreText.setText('Điểm: ' + this.ScoreCount);
                    this.timer += 8;
                    this.timerText.setText(this.timer);
                    this.timerText.setTint(0xffff00);
                    this.time.delayedCall(1000, function () {
                        if (this.timerText && this.timerText.active) {
                            this.timerText.clearTint();
                            this.timerText.setText(this.timer);
                        }
                    }, [], this);
                    this.questionProgressText.setText('Câu hỏi: ' + status.answeredCorrect + ' / ' + status.targetCount);
                    this.diverIcon.setFrame(QuestionManager.getDiverFrame(status.answeredCorrect, status.targetCount));
                }

                if (status.completed) {
                    this.isQuestionOpen = false;
                    this.YouWon();
                } else {
                    this.isQuestionOpen = false;
                    this.isMoving = true;
                    this.physics.resume();
                    if (this.countdownEvent) this.countdownEvent.paused = false;
                }
            });
        },
        // tao nguoi tiep nhien lieu
        spawnSwimmer: function () {
            if (this.isQuestionOpen) return;
            const swimmer = this.physics.add.sprite(
                Phaser.Math.Between(config.width -50, config.width - 100),
                Phaser.Math.Between(config.height - 200, config.height - 700),
                'tiepnhienlieu'
            ).setCollideWorldBounds(true);
        
            swimmer.setScale(1.8);
            this.swimmers.add(swimmer);
            swimmer.setFlipX(true);
        
            // Đặt tốc độ di chuyển theo trục x cho người bơi
            const swimmerSpeed = 800; 
            swimmer.setVelocityX(-swimmerSpeed); // Đổi dấu ở đây
            swimmer.on('outOfBounds', function () {
                swimmer.destroy();
                this.spawnSwimmer();
            }, this);
            // chạy animation
            swimmer.anims.play('tiepnhienlieu');
        },
        
        spawnMonster: function () {
            if (!this.scene || !this.scene.isActive('Level2Scene')) return;
            if (!this.isQuestionOpen) {
                const monster = this.physics.add.sprite(
                    config.width + Phaser.Math.Between(100, 500),
                    Phaser.Math.Between(230, 860),
                    'quaivat'
                ).setCollideWorldBounds(true);
                this.monsters.add(monster);
            
                monster.setScale(2.5);
            
                const monsterSpeed = 380;
                monster.setVelocityX(-monsterSpeed);
            
                monster.on('outOfBounds', function () {
                    monster.destroy();
                    this.spawnMonster();
                }, this);
            }
        
            const spawnTime = Phaser.Math.Between(700, 1000);
            this.time.delayedCall(spawnTime, function () {
                this.spawnMonster();
            }, [], this);
        },

        taungamQuaivatCollision: function (taungam, quaivat) {
            if (this.CollisionTimer === 0) {
                quaivat.destroy();
                const animation = this.add.sprite(quaivat.x, quaivat.y, 'QuaiVatChet').setScale(2.1);
                animation.anims.play('QuaiVatChet');
                animation.on('animationcomplete', function () {
                    animation.destroy();
                });
        
                this.CoHoi--;
                taungam.setTint(0xff0000);
                this.time.delayedCall(1000, function () {
                    taungam.clearTint();
                }, [], this);
        
                if (this.CoHoi === 2) {
                    this.add.image(175, config.height - 125, 'CoHoi', 'twoLives').setScale(1.1);
                } else if (this.CoHoi === 1) {
                    this.add.image(175, config.height - 125, 'CoHoi', 'oneLife').setScale(1.1);
                } else {
                    this.add.image(175, config.height - 125, 'CoHoi', 'zeroLives').setScale(1.1);
                }
        
                this.LostLife = true;
        
                if (this.CoHoi === 0) {
                    this.YouLost();
                } else {
                    this.player.setPosition(300, 300);
                }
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
           // this.StopCounter = true;
            // Đánh dấu rằng fade đang được thực hiện
           // this.FadeActive = true;
            // Tạm dừng vật lý
            this.physics.pause();
            // Dừng nhạc nền
            //this.level1_music.stop();

            // Thực hiện fade out
            this.cameras.main.fadeOut(500, 0, 0, 0);
            // Đợi cho đến khi fade out hoàn tất
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, (cam, effect) => {
                // Chuyển sang victoryscene với tham số nextScene là 'level2scene'
                this.scene.start('Victoryscene', { nextScene: 'Level3Scene' });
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
            this.scene.start('GameOverScene', { currentScene: 'HuongDanLevel2'});
          });
        
    },
    update: function () {
        if (this.isQuestionOpen) {
            this.player.setVelocity(0);
            return;
        }
        this.children.list.forEach(function (child) {
            if (child instanceof Phaser.GameObjects.TileSprite) {
                child.tilePositionX += 6; // Điều chỉnh tốc độ chạy của hình nền
            }
        }, this); 
            // Kiểm tra liên tục và cập nhật màu đỏ
        if (this.timer <= 5) {
            this.timerText.setStyle({
                fill: '#ff0000'
            });
        } else {
            // Nếu timer lớn hơn 5, đặt lại màu về trạng thái ban đầu
            this.timerText.setStyle({
                fill: '#ffffff'
            });
        }
            // Di chuyển
            if (cursors.up.isDown) {
                this.player.setVelocityY(-550);
            }
            else if (cursors.down.isDown) {
                this.player.setVelocityY(550);
            }
            else if (cursors.left.isDown) {
                this.player.setVelocityX(-650);
            }
            else if (cursors.right.isDown) {
                this.player.setVelocityX(550);
            }
            // khong nhan phim nao dung di chuyen
            else {
                this.player.setVelocity(0);
            }
             // gioi han di chuyen cua tau ngam
            if (this.player.y < 200) {
                this.player.y = 200;
            } else if (this.player.y > 880) {
                this.player.y = 880;
            }
       
    },
   // cap nhat oxi
   updateTimeText: function () {
    this.timerText.setText(this.timer);

}

})