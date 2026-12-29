var quaivatCollisions = {};
var Level5Scene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'Level5Scene' });
    },

    preload: function () {
        this.load.image('anhnen5.1', 'assets/level5_1.png');
        this.load.image('anhnen5.2', 'assets/level5_2.png');
        this.load.image('anhnen5.3', 'assets/level5_3.png');
        this.load.image('anhnen5.4', 'assets/level5_4.png');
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
		this.load.spritesheet('quaivat_lever5', 'assets/QuaiVat_lever5.png', { frameWidth: 84, frameHeight: 56 });


    },

    create: function () {  
        this.cameras.main.fadeIn(500, 0, 0, 0);

        // cac bien
        this.ScoreCount = 0;
        this.DiversSavedCount = 0;
        this.CoHoi = 3;
        this.CollisionTimer = 0;
        this.isQuestionOpen = false;
        this.questionSession = QuestionManager.createLevelSession(5);
        this.targetQuestions = this.questionSession.targetCount;


        bgParallax1 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen5.1');
        bgParallax2 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen5.2');
        bgParallax3 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen5.3');
        bgParallax4 = this.add.tileSprite(1920 / 2, 1080 / 2, config.width, config.height - 200, 'anhnen5.4');

        // vien anh
        var vienHeight = 170;
        var vienWidth = config.width;

        var vienTop = this.add.image(config.width / 2, vienHeight / 2, 'vien');
        vienTop.setDisplaySize(vienWidth, vienHeight);
        var vienBottom = this.add.image(config.width / 2, config.height - vienHeight / 2, 'vien');
        vienBottom.setDisplaySize(vienWidth, vienHeight);

        cursors = this.input.keyboard.createCursorKeys();
        // gioi han the gioi
        this.physics.world.setBounds(0, 70, this.game.config.width, this.game.config.height - 200);
        // hien hinh anh len man hinh
        this.add.image(700, config.height - 120, 'oxi').setScale(1.4);
        this.add.image(config.width / 2 + 175, config.height - 125, 'nguloi').setScale(1.4);
        this.add.image(175, config.height - 125, 'CoHoi', 'threeLives').setScale(1.1);
        this.diverIcon = this.add.image(config.width - 250, config.height - 125, 'Nguoinhienlieu', 'zeroDivers').setScale(1.4);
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
			key: 'quaivat_lever5',
			frames: this.anims.generateFrameNumbers('quaivat_lever5'),
			frameRate: 5,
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
        console.log('Đã vào lever5.scene');
        // nut thoat
        var thoatButton = this.add.image(config.width - 30, 100, 'thoat').setOrigin(1, 0).setScale(0.1);
        thoatButton.setInteractive();
        thoatButton.on('pointerup', function () {
            QuestionManager.forceCloseQuestionModal();
            this.scene.start('MenuScene');

        }, this);

        // tao tau ngam
        this.player = this.physics.add.sprite(1920 / 2 + 800, 1080 / 2 - 200, 'taungam').setCollideWorldBounds(true);
        this.player.setFlipX(true);
        this.player.anims.play('taungam');
        this.player.setScale(0.8);  // Thay đổi giá trị scale tùy vào kích thước mong muốn

        // Tao quai vat va nguoi tiep nhien lieu
        this.monsters = this.physics.add.group();
        this.createMonsters();
        this.swimmers = this.physics.add.group();
        this.time.addEvent({
            delay: Phaser.Math.Between(5000, 8000), // thoi gian giua cac nguoi boi
            callback: this.spawnSwimmer,
            callbackScope: this,
            loop: true
        });

        // bien oxi
        this.oxi = 3000;
        this.oxiText = this.add.text(670, config.height - 155, this.oxi, {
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
        // bien cap do
        var levelText = this.add.text(50, 95, 'Cấp độ: 5', { fontSize: '55px', fill: '#ffffff', fontFamily: 'pixel_font' });
        levelText.setDepth(1);
        // bien diem
        this.ScoreText = this.add.text(1320, 100, 'Điểm: ' + this.ScoreCount, {
            fontSize: '55px',
            fill: '#ffffff',
            fontFamily: 'Arial, sans-serif'
        });
        this.ScoreText.setDepth(1);

         // nhan phim space thì diem duoc cong
         this.nguloi = 20; // ngu loi ban dau
        this.nguloiText = this.add.text(1150, config.height - 155, this.nguloi, {
            fontSize: '55px',
            fill: '#ffffff',
            fontFamily: 'pixel_font',
        }).setDepth(1);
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
        }, this);
        
        // xử lí
            // tau ngam cham vao nguoi tiep nhien lieu
        this.physics.add.collider(this.player, this.swimmers, this.taungamNguoiTiepNhienLieuCollision, null, this);
            // tau ngam cham vao quai vat  
        this.physics.add.collider(this.player, this.monsters, this.taungamQuaivatCollision, null, this);
            // ngu loi cham vao quai vat
        this.physics.add.collider(this.bombs, this.monsters, this.bomQuaivatCollision, null, this);
      
    },  



// Hàm xử lý khi bomnguloi chạm vào quái vật
bomQuaivatCollision: function(bomnguloi, quaivat){
    var currentCollisions = 0;

    if (!quaivatCollisions.hasOwnProperty(quaivat.id)) {
        quaivatCollisions[quaivat.id] = 0;
    }
    
    currentCollisions = ++quaivatCollisions[quaivat.id];
    
    if (currentCollisions <= 9) {
        if (currentCollisions >= 1 && currentCollisions <= 3) {
            // Màu cam
            quaivat.setTint(Phaser.Display.Color.GetColor(255,165,0));
            bomnguloi.destroy();
            this.ScoreCount += 100;
            this.ScoreText.setText('Điểm: ' + this.ScoreCount);
        } else if (currentCollisions >= 4 && currentCollisions <= 6) {
            // Màu đỏ
            quaivat.setTint(Phaser.Display.Color.GetColor(255,50,50));
            bomnguloi.destroy();
            this.ScoreCount += 100;
            this.ScoreText.setText('Điểm: ' + this.ScoreCount);
        } else if (currentCollisions >= 7 && currentCollisions <= 9) {
            // Màu xanh lá đậm
            quaivat.setTint(Phaser.Display.Color.GetColor(0,128,0));
            bomnguloi.destroy();
            this.ScoreCount += 100;
            this.ScoreText.setText('Điểm: ' + this.ScoreCount);
        }
    } else if (currentCollisions === 10) {
        // Biến mất khi chạm 10 lầns
        quaivatCollisions[quaivat.id] = 0;
        quaivat.destroy();
        bomnguloi.destroy();
        this.ScoreCount += 500;
        this.ScoreText.setText('Điểm: ' + this.ScoreCount);
        const animation = this.add.sprite(quaivat.x, quaivat.y, 'QuaiVatChet').setScale(2.5);
        animation.anims.play('QuaiVatChet');
        animation.on('animationcomplete', function () {
            animation.destroy();
        });
    }
},

        // tau ngam cham vao nguoi tiep nhien lieu
    taungamNguoiTiepNhienLieuCollision: function (taungam, nguoitiepnhienlieu) {
        if (this.isQuestionOpen) return;
        this.isQuestionOpen = true;
        this.physics.pause();
        if (this.countdownEvent) this.countdownEvent.paused = true;
        nguoitiepnhienlieu.destroy();

        var q = this.questionSession.nextQuestion();
        var currentNum = Math.min(this.questionSession.getAnsweredCount() + 1, this.targetQuestions);

        QuestionManager.showQuestionModal(q, {
            level: 5,
            current: currentNum,
            total: this.targetQuestions
        }).then((isCorrect) => {
            if (!this.scene || !this.scene.isActive('Level5Scene')) return;
            var status = this.questionSession.markResult(q, isCorrect);
            this.DiversSavedCount = status.answeredCorrect;

            if (isCorrect) {
                this.ScoreCount += 1000;
                this.ScoreText.setText('Điểm: ' + this.ScoreCount);
                this.oxi += 200;
                this.oxiText.setText(this.oxi);
                this.oxiText.setTint(0xffff00);
                this.time.delayedCall(1000, function () {
                    if (this.oxiText && this.oxiText.active) {
                        this.oxiText.clearTint();
                        this.oxiText.setText(this.oxi);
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
                this.physics.resume();
                if (this.countdownEvent) this.countdownEvent.paused = false;
            }
        });
    },
       
    
    taungamQuaivatCollision: function (taungam, quaivat) {
         // tau ngam cham vao quai vat

        if (this.CollisionTimer === 0) {
           // quaivat.destroy();
            const animation = this.add.sprite(quaivat.x, quaivat.y, 'QuaiVatChet').setScale(2.5);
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
            }
            else if (this.CoHoi === 1) {
              this.add.image(175, config.height - 125, 'CoHoi', 'oneLife').setScale(1.1);
            }
            else {
              this.add.image(175, config.height - 125, 'CoHoi', 'zeroLives').setScale(1.1);
            }
            this.LostLife = true;
        if (this.CoHoi === 0)   {
            this.YouLost();
        }
            else 
              
                this.player.setPosition(300,  300, );   
        }
    },
    // hien so ngu loi
    updateNguloiText: function () {
        this.nguloiText.setText(this.nguloi);
    },

    // tao bom ngu loi va toc do di chuyen cua no
    dropBomb: function () {
        // tao bom ngu loi xuat hien ơ vi tri cua tam ngam
        const bomb = this.bombs.create(this.player.x, this.player.y, 'bomnguloi').setScale(1.5);
        // set toc do
        const bombSpeed = -700;
        bomb.setVelocityX(bombSpeed);
    },
    // tao nguoi tiep nhien lieu
    spawnSwimmer: function () {
        if (this.isQuestionOpen) return;
        const swimmer = this.physics.add.sprite(
            Phaser.Math.Between(0, 20),
            Phaser.Math.Between(200, 880),
            'tiepnhienlieu'
        ).setCollideWorldBounds(true);

        swimmer.setScale(1.8);
        this.swimmers.add(swimmer);
        // Đặt tốc độ di chuyển theo trục x cho người bơi
        const swimmerSpeed = 500; 
        swimmer.setVelocityX(swimmerSpeed);
        swimmer.on('outOfBounds', function () {
            swimmer.destroy();
            this.spawnSwimmer();
    }, this);
        // chay animation
    swimmer.anims.play('tiepnhienlieu');
    },
    
    createMonsters: function () {
        // Tạo một con quái vật
        this.spawnMonster();
    },
    
    spawnMonster: function () {
        const monster = this.physics.add.sprite(
            Phaser.Math.Between(0, 20),
            Phaser.Math.Between(200, 880),
            'quaivat_lever5'
        ).setCollideWorldBounds(true);
    
        monster.setFlipX(false);
        monster.setScale(7);
        this.monsters.add(monster);
    
        monster.anims.play('quaivat_lever5');
    
        const speed = 10000;
        monster.directionX = 2; // Hướng di chuyển theo trục x, 1 là sang phải, -1 là sang trái
        monster.directionY = 2; // Hướng di chuyển theo trục y, 1 là lên, -1 là xuống
    
        monster.on('outOfBounds', function () {
            monster.destroy();
            this.spawnMonster();
        }, this);
    
        this.moveMonsterFromLeftToRight(monster, speed);
    },
    
    moveMonsterFromLeftToRight: function (monster, speed) {
        this.time.addEvent({
            delay: 10,
            callback: function () {
                if (!monster || !monster.active || !this.scene || !this.scene.isActive('Level5Scene')) return;
                if (!this.isQuestionOpen) {
                    const delta = 5;
        
                    // Di chuyển theo hình ziczac cả theo trục x và trục y
                    const newX = monster.x + monster.directionX * delta;
                    const newY = monster.y + monster.directionY * delta;
        
                    // Nếu quái vật đạt đến đỉnh hoặc đáy, đảo ngược hướng di chuyển theo trục y
                    if (newY <= 200) {
                        monster.directionY = 1;
                    } else if (newY >= 880) {
                        monster.directionY = -1;
                    }
                    // Nếu quái vật đạt đến bên trái hoặc bên phải, đảo ngược hướng di chuyển theo trục x
                    if (newX <= 0 || newX >= this.game.config.width) {
                        monster.directionX *= -1;
                    }
                    monster.x = newX;
                    monster.y = newY;
                }
    
                this.moveMonsterFromLeftToRight(monster, speed);
            },
            callbackScope: this,
            loop: false
        });
    },
    
    
    // cap nhat oxi
    updateOxiText: function () {
        this.oxiText.setText(this.oxi);
    },
    // thua tro choi
    gameOver: function () {
        this.countdownEvent.remove();

        console.log('Game Over');
    },
    
    // thang tro choi
    YouWon: function () {
            this.physics.pause();
            this.cameras.main.fadeOut(500, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, (cam, effect) => {
                this.scene.start('Victoryscene', { nextScene: 'MenuScene' });
            });
    },

    // thua tro choi
    YouLost: function () {
          this.physics.pause();
          this.cameras.main.fadeOut(500, 0, 0, 0);
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, (cam, effect) => {
            this.scene.start('GameOverScene', { currentScene: 'Level5Scene'});
          });
        
        },

    update: function () {
        if (this.isQuestionOpen) {
            this.player.setVelocity(0);
            return;
        }
        // Di chuyển
        if (cursors.up.isDown) {
            this.player.setVelocityY(-550);
        }
        else if (cursors.down.isDown) {
            this.player.setVelocityY(550);
        }
        else if (cursors.left.isDown) {
            this.player.setVelocityX(-550);
        }
        else if (cursors.right.isDown) {
            this.player.setVelocityX(650);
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
        // Di chuyển background từ trái qua phải
        bgParallax1.tilePositionX -= 2;
        bgParallax2.tilePositionX -= 4;
        bgParallax3.tilePositionX -= 6;
        bgParallax4.tilePositionX -= 8;
    }
});

