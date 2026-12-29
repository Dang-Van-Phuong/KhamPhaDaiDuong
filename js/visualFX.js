/**
 * VisualFX - Nâng cấp hiệu ứng 2.5D / 3D dưới đại dương cho Khám Phá Đại Dương:
 * - Tia nắng 3D xuyên mặt biển (volumetric god-rays)
 * - Bong bóng nổi 3 tầng chiều sâu (xa / trung / gần) tạo hiệu ứng parallax 3D
 * - Đèn pha tàu ngầm, vệt bọt chân vịt và nghiêng thân tàu 3D khi lên/xuống
 * - Thanh viền buồng lái tàu ngầm 3D (beveled metallic HUD)
 * - Hiệu ứng sóng xung kích nổ & chữ điểm bay lên (+100 / +500)
 * - Nút bấm 3D nổi khối phát sáng cho Menu & Chọn cấp độ
 */
(function (global) {
    'use strict';

    function ensureProceduralTextures(scene) {
        if (!scene || !scene.textures) return;

        // 1. Soft 3D glossy bubble texture
        if (!scene.textures.exists('fx_bubble')) {
            var c1 = scene.textures.createCanvas('fx_bubble', 48, 48);
            var ctx1 = c1.getContext();
            var grad = ctx1.createRadialGradient(17, 15, 2, 24, 24, 22);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
            grad.addColorStop(0.35, 'rgba(173, 232, 255, 0.45)');
            grad.addColorStop(0.75, 'rgba(72, 180, 240, 0.22)');
            grad.addColorStop(1, 'rgba(144, 224, 239, 0.0)');
            ctx1.fillStyle = grad;
            ctx1.beginPath();
            ctx1.arc(24, 24, 22, 0, Math.PI * 2);
            ctx1.fill();

            ctx1.strokeStyle = 'rgba(220, 248, 255, 0.65)';
            ctx1.lineWidth = 1.6;
            ctx1.beginPath();
            ctx1.arc(24, 24, 20, 0, Math.PI * 2);
            ctx1.stroke();

            // Specular highlight dot
            ctx1.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx1.beginPath();
            ctx1.ellipse(16, 15, 5, 3, -0.6, 0, Math.PI * 2);
            ctx1.fill();
            c1.refresh();
        }

        // 2. Volumetric underwater sun god-ray beam
        if (!scene.textures.exists('fx_ray')) {
            var c2 = scene.textures.createCanvas('fx_ray', 240, 900);
            var ctx2 = c2.getContext();
            var rGrad = ctx2.createLinearGradient(120, 0, 120, 900);
            rGrad.addColorStop(0, 'rgba(180, 242, 255, 0.28)');
            rGrad.addColorStop(0.45, 'rgba(100, 210, 255, 0.11)');
            rGrad.addColorStop(1, 'rgba(0, 120, 200, 0)');
            ctx2.fillStyle = rGrad;
            ctx2.beginPath();
            ctx2.moveTo(85, 0);
            ctx2.lineTo(155, 0);
            ctx2.lineTo(240, 900);
            ctx2.lineTo(0, 900);
            ctx2.closePath();
            ctx2.fill();
            c2.refresh();
        }

        // 3. Submarine 3D underwater headlight cone
        if (!scene.textures.exists('fx_headlight')) {
            var c3 = scene.textures.createCanvas('fx_headlight', 360, 180);
            var ctx3 = c3.getContext();
            var hGrad = ctx3.createLinearGradient(0, 90, 360, 90);
            hGrad.addColorStop(0, 'rgba(255, 248, 196, 0.42)');
            hGrad.addColorStop(0.5, 'rgba(165, 238, 255, 0.16)');
            hGrad.addColorStop(1, 'rgba(120, 220, 255, 0)');
            ctx3.fillStyle = hGrad;
            ctx3.beginPath();
            ctx3.moveTo(0, 78);
            ctx3.lineTo(360, 5);
            ctx3.lineTo(360, 175);
            ctx3.lineTo(0, 102);
            ctx3.closePath();
            ctx3.fill();
            c3.refresh();
        }

        // 4. Depth atmosphere vignette (bright top, deep abyssal bottom)
        if (!scene.textures.exists('fx_depth_overlay')) {
            var c4 = scene.textures.createCanvas('fx_depth_overlay', 64, 512);
            var ctx4 = c4.getContext();
            var dGrad = ctx4.createLinearGradient(0, 0, 0, 512);
            dGrad.addColorStop(0, 'rgba(130, 235, 255, 0.16)');
            dGrad.addColorStop(0.25, 'rgba(0, 150, 220, 0.0)');
            dGrad.addColorStop(0.75, 'rgba(2, 24, 62, 0.12)');
            dGrad.addColorStop(1, 'rgba(1, 12, 36, 0.42)');
            ctx4.fillStyle = dGrad;
            ctx4.fillRect(0, 0, 64, 512);
            c4.refresh();
        }
    }

    /**
     * Adds 3D underwater lighting (god-rays + depth gradient + 3-layer parallax bubbles).
     * Returns an atmosphere controller with .update(paused) method.
     */
    function addOceanAtmosphere(scene, options) {
        options = options || {};
        ensureProceduralTextures(scene);

        var width = scene.game.config.width;
        var height = scene.game.config.height;
        var topY = options.topY !== undefined ? options.topY : 0;
        var bottomY = options.bottomY !== undefined ? options.bottomY : height;
        var depthOverlayDepth = options.overlayDepth !== undefined ? options.overlayDepth : 0.4;
        var rayDepth = options.rayDepth !== undefined ? options.rayDepth : 0.45;
        var fgBubbleDepth = options.fgBubbleDepth !== undefined ? options.fgBubbleDepth : 0.85;

        // Depth lighting gradient
        var depthImg = scene.add.image(width / 2, (topY + bottomY) / 2, 'fx_depth_overlay');
        depthImg.setDisplaySize(width, bottomY - topY);
        depthImg.setDepth(depthOverlayDepth);

        // Volumetric swaying sun god-rays
        var rays = [];
        var rayPositions = [260, 640, 1080, 1480, 1780];
        for (var r = 0; r < rayPositions.length; r++) {
            var ray = scene.add.image(rayPositions[r], topY - 30, 'fx_ray');
            ray.setOrigin(0.5, 0);
            ray.setScale(1.1 + (r % 2) * 0.45, (bottomY - topY + 120) / 900);
            ray.setAngle(-14 + (r % 3) * 4);
            ray.setBlendMode(Phaser.BlendModes.ADD);
            ray.setAlpha(0.32 + (r % 2) * 0.14);
            ray.setDepth(rayDepth);
            ray._baseAngle = ray.angle;
            ray._phase = r * 1.4;
            rays.push(ray);
        }

        // 3-depth parallax bubbles (far / mid / near)
        var bubbles = [];
        var count = options.bubbleCount || 34;
        for (var i = 0; i < count; i++) {
            var layer = i % 3; // 0: far, 1: mid, 2: near
            var scale = layer === 0 ? Phaser.Math.FloatBetween(0.22, 0.36)
                : (layer === 1 ? Phaser.Math.FloatBetween(0.42, 0.65)
                : Phaser.Math.FloatBetween(0.75, 1.15));
            var alpha = layer === 0 ? 0.25 : (layer === 1 ? 0.42 : 0.55);
            var speedY = layer === 0 ? Phaser.Math.FloatBetween(0.45, 0.85)
                : (layer === 1 ? Phaser.Math.FloatBetween(1.0, 1.6)
                : Phaser.Math.FloatBetween(1.8, 2.8));

            var b = scene.add.image(
                Phaser.Math.Between(20, width - 20),
                Phaser.Math.Between(topY + 20, bottomY - 20),
                'fx_bubble'
            );
            b.setScale(scale);
            b.setAlpha(alpha);
            b.setDepth(layer === 2 ? fgBubbleDepth : rayDepth);
            b._speedY = speedY;
            b._wobblePhase = Math.random() * Math.PI * 2;
            b._wobbleAmp = layer === 0 ? 0.25 : (layer === 1 ? 0.45 : 0.75);
            bubbles.push(b);
        }

        var tick = 0;

        return {
            update: function (paused) {
                if (paused) return;
                tick += 0.015;
                for (var r = 0; r < rays.length; r++) {
                    var ray = rays[r];
                    if (ray && ray.active) {
                        ray.angle = ray._baseAngle + Math.sin(tick + ray._phase) * 2.8;
                        ray.alpha = 0.26 + (Math.sin(tick * 1.3 + ray._phase) * 0.5 + 0.5) * 0.22;
                    }
                }
                for (var i = 0; i < bubbles.length; i++) {
                    var b = bubbles[i];
                    if (b && b.active) {
                        b.y -= b._speedY;
                        b.x += Math.sin(tick * 2 + b._wobblePhase) * b._wobbleAmp;
                        if (b.y < topY - 25) {
                            b.y = bottomY + 20;
                            b.x = Phaser.Math.Between(20, width - 20);
                        }
                    }
                }
            }
        };
    }

    /**
     * Adds sleek 3D metallic beveled cockpit framing on top & bottom 100px HUD bars.
     */
    function addCockpitHudTrim(scene) {
        var width = scene.game.config.width;
        var height = scene.game.config.height;
        var g = scene.add.graphics().setDepth(0);

        // Top bar subtle 3D glossy top highlight + glowing cyan bottom rim
        g.fillStyle(0x04152b, 0.48);
        g.fillRect(0, 0, width, 100);
        g.fillStyle(0x74c0fc, 0.2);
        g.fillRect(0, 0, width, 4);
        g.fillStyle(0x38bdf8, 0.85);
        g.fillRect(0, 97, width, 3);
        g.fillStyle(0x000000, 0.35);
        g.fillRect(0, 100, width, 10);

        // Bottom bar glowing cyan top rim + deep metallic bevel
        g.fillStyle(0x04152b, 0.48);
        g.fillRect(0, height - 100, width, 100);
        g.fillStyle(0x000000, 0.35);
        g.fillRect(0, height - 110, width, 10);
        g.fillStyle(0x38bdf8, 0.85);
        g.fillRect(0, height - 100, width, 3);
        g.fillStyle(0x74c0fc, 0.16);
        g.fillRect(0, height - 4, width, 4);
    }

    /**
     * Attaches 3D submarine effects: headlight cone, propeller bubble stream, and pitch tilt.
     */
    function attachSubmarineFX(scene, player, options) {
        options = options || {};
        ensureProceduralTextures(scene);

        var facingLeft = !!options.facingLeft; // Level 1, 3, 4, 5 flipX=true (face left); Level 2 flipX=false (face right)
        var headlight = scene.add.image(player.x, player.y, 'fx_headlight');
        headlight.setBlendMode(Phaser.BlendModes.ADD);
        headlight.setAlpha(0.7);
        headlight.setDepth(0.6);
        headlight.setOrigin(0, 0.5);
        if (facingLeft) {
            headlight.setFlipX(true);
            headlight.setOrigin(1, 0.5);
        }

        var lastBubbleTime = 0;

        return {
            update: function (paused) {
                if (!player || !player.active) {
                    if (headlight && headlight.active) headlight.setVisible(false);
                    return;
                }
                if (paused) return;

                var isFacingLeft = player.flipX;
                headlight.setFlipX(isFacingLeft);
                headlight.setOrigin(isFacingLeft ? 1 : 0, 0.5);

                // Smooth 3D nose tilt based on vertical velocity
                var vy = player.body ? player.body.velocity.y : 0;
                var targetAngle = Phaser.Math.Clamp(vy * 0.02, -11, 11);
                if (isFacingLeft) targetAngle = -targetAngle;
                player.angle = Phaser.Math.Linear(player.angle || 0, targetAngle, 0.16);

                var noseOffset = isFacingLeft ? -62 : 62;
                headlight.setPosition(player.x + noseOffset, player.y + 4);
                headlight.angle = player.angle;

                // Propeller bubble trail
                var now = scene.time.now;
                if (now - lastBubbleTime > 120) {
                    lastBubbleTime = now;
                    var tailX = player.x + (isFacingLeft ? 78 : -78);
                    var tailY = player.y + Phaser.Math.Between(-8, 12);
                    var b = scene.add.image(tailX, tailY, 'fx_bubble')
                        .setScale(Phaser.Math.FloatBetween(0.22, 0.42))
                        .setAlpha(0.75)
                        .setDepth(0.65);
                    scene.tweens.add({
                        targets: b,
                        x: tailX + (isFacingLeft ? Phaser.Math.Between(40, 85) : -Phaser.Math.Between(40, 85)),
                        y: tailY - Phaser.Math.Between(25, 65),
                        alpha: 0,
                        scale: b.scale * 1.6,
                        duration: 750,
                        ease: 'Sine.easeOut',
                        onComplete: function () { b.destroy(); }
                    });
                }
            }
        };
    }

    /**
     * Glowing 3D shockwave ring + floating score text on hits or rescues.
     */
    function spawnImpactFX(scene, x, y, label, colorHex) {
        if (!scene || !scene.add) return;
        var ringColor = colorHex || 0x38bdf8;
        var ring = scene.add.circle(x, y, 18, ringColor, 0.25).setDepth(3);
        ring.setStrokeStyle(5, ringColor, 0.95);
        scene.tweens.add({
            targets: ring,
            scale: 3.4,
            alpha: 0,
            duration: 420,
            ease: 'Cubic.easeOut',
            onComplete: function () { ring.destroy(); }
        });

        if (label) {
            var txt = scene.add.text(x, y - 12, label, {
                fontSize: '42px',
                fill: '#ffe066',
                stroke: '#041e42',
                strokeThickness: 6,
                fontFamily: '"Baloo 2", "Nunito", sans-serif',
                fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(4);
            scene.tweens.add({
                targets: txt,
                y: y - 95,
                alpha: 0,
                scale: 1.15,
                duration: 850,
                ease: 'Cubic.easeOut',
                onComplete: function () { txt.destroy(); }
            });
        }
    }

    /**
     * Creates a glossy 3D beveled ocean button for MenuScene / LeverScene.
     */
    function create3DButton(scene, x, y, width, height, label, options) {
        options = options || {};
        var fontSize = options.fontSize || '50px';
        var baseColor = options.baseColor !== undefined ? options.baseColor : 0x0b4f8c;
        var hoverColor = options.hoverColor !== undefined ? options.hoverColor : 0x1677c8;
        var borderColor = options.borderColor !== undefined ? options.borderColor : 0x67d5ff;
        var textColor = options.textColor || '#ffffff';

        var container = scene.add.container(x, y).setDepth(2);
        var g = scene.add.graphics();

        function draw(isHover) {
            g.clear();
            var w = width;
            var h = height;
            var r = 22;
            // Deep 3D drop shadow
            g.fillStyle(0x021226, 0.65);
            g.fillRoundedRect(-w / 2, -h / 2 + 10, w, h, r);
            // 3D bottom extrusion ledge
            g.fillStyle(0x062c54, 1);
            g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r);
            // Main body
            g.fillStyle(isHover ? hoverColor : baseColor, 0.96);
            g.fillRoundedRect(-w / 2, -h / 2, w, h, r);
            // Glossy top glass reflection
            g.fillStyle(0xffffff, isHover ? 0.24 : 0.16);
            g.fillRoundedRect(-w / 2 + 8, -h / 2 + 6, w - 16, h * 0.42, r - 6);
            // Neon rim border
            g.lineStyle(4, isHover ? 0xffe066 : borderColor, 1);
            g.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
        }
        draw(false);

        var txt = scene.add.text(0, -1, label, {
            fontSize: fontSize,
            fill: textColor,
            stroke: '#031c38',
            strokeThickness: 6,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        container.add([g, txt]);
        container.setSize(width, height);
        container.setInteractive({ useHandCursor: true });

        container.on('pointerover', function () {
            draw(true);
            txt.setStyle({ fill: '#ffe066' });
            scene.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 120, ease: 'Back.easeOut' });
        });
        container.on('pointerout', function () {
            draw(false);
            txt.setStyle({ fill: textColor });
            scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 120, ease: 'Sine.easeOut' });
        });
        container.on('pointerdown', function () {
            container.setScale(0.97);
        });
        container.on('pointerup', function () {
            container.setScale(1.04);
        });

        return container;
    }

    global.VisualFX = {
        addOceanAtmosphere: addOceanAtmosphere,
        addCockpitHudTrim: addCockpitHudTrim,
        attachSubmarineFX: attachSubmarineFX,
        spawnImpactFX: spawnImpactFX,
        create3DButton: create3DButton
    };
})(window);
