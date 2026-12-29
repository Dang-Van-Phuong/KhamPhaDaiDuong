
var Level1Scene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MenuScene() {
        Phaser.Scene.call(this, { key: 'Level1Scene' });
    },

    preload: function () {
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

        this.cameras.main.fadeIn(500, 0, 0, 0);

        // cac bien
        this.ScoreCount = 0;
        this.DiversSavedCount = 0;
        this.CoHoi = 3;
        this.CollisionTimer = 0;
        this.isMoving = true;
        this.isQuestionOpen = false;
        this.isSwimmerSpawningEnabled = true; // Ban đầu cho phép tạo mới swimmers
        this.isMonsterSpawningEnabled = true; // Ban đầu cho phép tạo mới quai vat
        this.questionSession = QuestionManager.createLevelSession(1);
        this.targetQuestions = this.questionSession.targetCount;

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
            key: 'QuaiVat_Lever1',
            frames: this.anims.generateFrameNumbers('QuaiVat_Lever1'),
            frameRate: 4,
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
        console.log('Đã vào lever1.scene');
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
            delay: Phaser.Math.Between(5000, 8000),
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
        var levelText = this.add.text(50, 95, 'Cấp độ:1', { fontSize: '55px', fill: '#ffffff', fontFamily: 'pixel_font' });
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
  
    // ham xu li
        // ngu loi cham vao quai vat
    bomQuaivatCollision: function(bomnguloi, quaivat){
        quaivat.destroy();
        bomnguloi.destroy();
        this.ScoreCount += 100; // diem tang len
        this.ScoreText.setText('Điểm: ' + this.ScoreCount); 
        const animation = this.add.sprite(quaivat.x, quaivat.y, 'QuaiVatChet').setScale(2.5);
            animation.anims.play('QuaiVatChet');
            animation.on('animationcomplete', function () {
                animation.destroy();
        })

    },
    handleCollision: function () {
        this.isQuestionOpen = true;
        this.physics.pause();
        this.countdownEvent.paused = true;
        this.isMoving = false;
        this.isSwimmerSpawningEnabled = false;
        this.isMonsterSpawningEnabled = false;
    },
    resumeGame: function () {
        this.isQuestionOpen = false;
        this.physics.resume();
        this.countdownEvent.paused = false;
        this.isMoving = true;
        this.isSwimmerSpawningEnabled = true;
        this.isMonsterSpawningEnabled = true;
    },

    congDiem: function () {
        this.ScoreCount += 500;
        this.ScoreText.setText('Điểm: ' + this.ScoreCount);

        this.oxi += 200;
        this.oxiText.setText(this.oxi);
        this.oxiText.setTint(0xffff00);

        this.time.delayedCall(500, function () {
            if (this.oxiText && this.oxiText.active) {
                this.oxiText.clearTint();
                this.oxiText.setText(this.oxi);
            }
        }, [], this);
    },

    // tau ngam cham vao nguoi tiep nhien lieu
    taungamNguoiTiepNhienLieuCollision: function (taungam, nguoitiepnhienlieu) {
        if (this.isQuestionOpen) return;
        this.handleCollision();
        nguoitiepnhienlieu.destroy();

        var q = this.questionSession.nextQuestion();
        var currentNum = Math.min(this.questionSession.getAnsweredCount() + 1, this.targetQuestions);

        QuestionManager.showQuestionModal(q, {
            level: 1,
            current: currentNum,
            total: this.targetQuestions
        }).then((isCorrect) => {
            if (!this.scene || !this.scene.isActive('Level1Scene')) return;
            var status = this.questionSession.markResult(q, isCorrect);
            this.DiversSavedCount = status.answeredCorrect;

            if (isCorrect) {
                this.congDiem();
                this.questionProgressText.setText('Câu hỏi: ' + status.answeredCorrect + ' / ' + status.targetCount);
                this.diverIcon.setFrame(QuestionManager.getDiverFrame(status.answeredCorrect, status.targetCount));
            }

            if (status.completed) {
                this.isQuestionOpen = false;
                this.YouWon();
            } else {
                this.resumeGame();
            }
        });
    },
        // tau ngam cham vao qu-ai vat
    taungamQuaivatCollision: function (taungam, quaivat) {
        if (this.CollisionTimer === 0) {
            quaivat.destroy();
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
            else     this.player.setPosition(1920 / 2 + 800, 1080 / 2 - 400);   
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
        if (this.isSwimmerSpawningEnabled) {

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
    }
    },
    
    // thoi gian quai vat xuat hien moi con quai vat
    createMonsters: function () {
        
        this.time.addEvent({
            delay: 1000,
            callback: this.spawnMonstersBatch,
            callbackScope: this,
            loop: true, 
        });
    },

    // quai vat xuat hien theo truc x
    spawnMonster: function () {
        if (this.isMonsterSpawningEnabled) {

        const monster = this.physics.add.sprite(
            Phaser.Math.Between(0, 20), // xuat hien ngau nhien ơ truc x
            Phaser.Math.Between(200, 880), 
            'QuaiVat_Lever1'
        ).setCollideWorldBounds(true);
        monster.setFlipX(false);
        monster.setScale(2.2);
        this.monsters.add(monster);
    
        // chay animation cua quai vat
        monster.anims.play('QuaiVat_Lever1');
    
        // set toc do
        const speed = 500;
        monster.setVelocityX(speed);
    
        monster.on('outOfBounds', function () {
            monster.destroy();
            this.spawnMonster();
        }, this);
    }
    },
    spawnMonstersBatch: function () {
        // so lan tao quai vat moi lan
        const numberOfMonsters = 2;
        for (let i = 0; i < numberOfMonsters; i++) {
            this.spawnMonster();
        }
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
                this.scene.start('Victoryscene', { nextScene: 'Level2Scene' });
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
            this.scene.start('GameOverScene', { currentScene: 'HuongDanLevel1'});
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
            this.player.setVelocityX(-350);
        }
        else if (cursors.right.isDown) {
            this.player.setVelocityX(450);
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
        if (this.oxi <= 500) {
            this.oxiText.setColor('#ff0000'); // Màu đỏ
        } else {
            // Nếu oxi lớn hơn 500, thì đặt màu về trắng (mặc định)
            this.oxiText.setColor('#ffffff'); // Màu trắng
        }
        if (this.nguloi <= 5) {
            this.nguloiText.setColor('#ff0000'); // Màu đỏ
        } else {
            // Nếu nguloi lớn hơn 5, thì đặt màu về trắng (mặc định)
            this.nguloiText.setColor('#ffffff'); // Màu trắng
        }  
        if (this.isMoving) {
            // Di chuyển background chỉ khi biến isMoving là true
            bgParallax1.tilePositionX -= 2;
            bgParallax2.tilePositionX -= 4;
            bgParallax3.tilePositionX -= 5;
            bgParallax4.tilePositionX -= 6;
        }              
    }
});

