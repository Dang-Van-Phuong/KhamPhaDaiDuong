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

        // 2. Softly feathered volumetric underwater sun god-ray beam (no hard edges)
        if (!scene.textures.exists('fx_ray')) {
            var c2 = scene.textures.createCanvas('fx_ray', 260, 880);
            var ctx2 = c2.getContext();
            // Horizontal soft feather mask via multi-stop gradient
            var hGrad = ctx2.createLinearGradient(0, 0, 260, 0);
            hGrad.addColorStop(0.0, 'rgba(130, 225, 255, 0.0)');
            hGrad.addColorStop(0.28, 'rgba(130, 225, 255, 0.08)');
            hGrad.addColorStop(0.5, 'rgba(175, 240, 255, 0.22)');
            hGrad.addColorStop(0.72, 'rgba(130, 225, 255, 0.08)');
            hGrad.addColorStop(1.0, 'rgba(130, 225, 255, 0.0)');
            ctx2.fillStyle = hGrad;
            ctx2.fillRect(0, 0, 260, 880);

            // Vertical fade-out from surface to deep water
            ctx2.globalCompositeOperation = 'destination-in';
            var vGrad = ctx2.createLinearGradient(0, 0, 0, 880);
            vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
            vGrad.addColorStop(0.08, 'rgba(255, 255, 255, 0.85)');
            vGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.35)');
            vGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
            ctx2.fillStyle = vGrad;
            ctx2.fillRect(0, 0, 260, 880);
            ctx2.globalCompositeOperation = 'source-over';
            c2.refresh();
        }

        // 3. Submarine 3D underwater headlight cone
        if (!scene.textures.exists('fx_headlight')) {
            var c3 = scene.textures.createCanvas('fx_headlight', 360, 180);
            var ctx3 = c3.getContext();
            var lGrad = ctx3.createLinearGradient(0, 90, 360, 90);
            lGrad.addColorStop(0, 'rgba(255, 248, 196, 0.36)');
            lGrad.addColorStop(0.5, 'rgba(165, 238, 255, 0.14)');
            lGrad.addColorStop(1, 'rgba(120, 220, 255, 0)');
            ctx3.fillStyle = lGrad;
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
            dGrad.addColorStop(0, 'rgba(130, 235, 255, 0.10)');
            dGrad.addColorStop(0.25, 'rgba(0, 150, 220, 0.0)');
            dGrad.addColorStop(0.75, 'rgba(2, 24, 62, 0.14)');
            dGrad.addColorStop(1, 'rgba(1, 12, 36, 0.45)');
            ctx4.fillStyle = dGrad;
            ctx4.fillRect(0, 0, 64, 512);
            c4.refresh();
        }
    }

    /**
     * Adds 3D underwater lighting (soft feathered god-rays + depth gradient + 3-layer parallax bubbles).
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

        // Soft volumetric swaying sun god-rays (strictly starting at topY so they never bleed into HUD)
        var rays = [];
        var rayPositions = [320, 760, 1220, 1620];
        for (var r = 0; r < rayPositions.length; r++) {
            var ray = scene.add.image(rayPositions[r], topY, 'fx_ray');
            ray.setOrigin(0.5, 0);
            ray.setScale(1.25 + (r % 2) * 0.4, (bottomY - topY) / 880);
            ray.setAngle(-10 + (r % 3) * 3);
            ray.setBlendMode(Phaser.BlendModes.ADD);
            ray.setAlpha(0.16 + (r % 2) * 0.08);
            ray.setDepth(rayDepth);
            ray._baseAngle = ray.angle;
            ray._phase = r * 1.6;
            rays.push(ray);
        }

        // 3-depth parallax bubbles (far / mid / near)
        var bubbles = [];
        var count = options.bubbleCount || 30;
        for (var i = 0; i < count; i++) {
            var layer = i % 3; // 0: far, 1: mid, 2: near
            var scale = layer === 0 ? Phaser.Math.FloatBetween(0.18, 0.30)
                : (layer === 1 ? Phaser.Math.FloatBetween(0.35, 0.55)
                : Phaser.Math.FloatBetween(0.62, 0.92));
            var alpha = layer === 0 ? 0.22 : (layer === 1 ? 0.36 : 0.48);
            var speedY = layer === 0 ? Phaser.Math.FloatBetween(0.45, 0.85)
                : (layer === 1 ? Phaser.Math.FloatBetween(1.0, 1.55)
                : Phaser.Math.FloatBetween(1.7, 2.5));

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
            b._wobbleAmp = layer === 0 ? 0.22 : (layer === 1 ? 0.4 : 0.65);
            bubbles.push(b);
        }

        var tick = 0;

        return {
            update: function (paused) {
                if (paused) return;
                tick += 0.014;
                for (var r = 0; r < rays.length; r++) {
                    var ray = rays[r];
                    if (ray && ray.active) {
                        ray.angle = ray._baseAngle + Math.sin(tick + ray._phase) * 2.0;
                        ray.alpha = 0.12 + (Math.sin(tick * 1.1 + ray._phase) * 0.5 + 0.5) * 0.13;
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

        // Top bar subtle 3D metallic sheen + brushed brass bottom rim
        g.fillStyle(0x04152b, 0.52);
        g.fillRect(0, 0, width, 100);
        g.fillStyle(0xf7e3b5, 0.16);
        g.fillRect(0, 0, width, 4);
        g.fillStyle(0xd9a84e, 0.9);
        g.fillRect(0, 97, width, 3);
        g.fillStyle(0x000000, 0.38);
        g.fillRect(0, 100, width, 10);

        // Bottom bar brushed brass top rim + deep metallic bevel
        g.fillStyle(0x04152b, 0.52);
        g.fillRect(0, height - 100, width, 100);
        g.fillStyle(0x000000, 0.38);
        g.fillRect(0, height - 110, width, 10);
        g.fillStyle(0xd9a84e, 0.9);
        g.fillRect(0, height - 100, width, 3);
        g.fillStyle(0xf7e3b5, 0.14);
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
     * Creates a 3D Deep-Sea Expedition beveled metallic console button (non-cartoon).
     */
    function create3DButton(scene, x, y, width, height, label, options) {
        options = options || {};
        var fontSize = options.fontSize || '44px';
        var isPrimary = !!options.primary;
        var baseColor = options.baseColor !== undefined ? options.baseColor : (isPrimary ? 0x103c5c : 0x071d33);
        var hoverColor = options.hoverColor !== undefined ? options.hoverColor : (isPrimary ? 0x17567f : 0x0e3354);
        var borderColor = options.borderColor !== undefined ? options.borderColor : (isPrimary ? 0xe5b95c : 0x4aa3c8);
        var textColor = options.textColor || (isPrimary ? '#ffdf8e' : '#e6f4ff');

        var container = scene.add.container(x, y).setDepth(2);
        var g = scene.add.graphics();

        function makeChamferPoints(w, h, cut, dy) {
            var hw = w / 2;
            var hh = h / 2;
            return [
                { x: -hw + cut, y: -hh + dy },
                { x: hw - cut,  y: -hh + dy },
                { x: hw,        y: -hh + cut + dy },
                { x: hw,        y: hh - cut + dy },
                { x: hw - cut,  y: hh + dy },
                { x: -hw + cut, y: hh + dy },
                { x: -hw,       y: hh - cut + dy },
                { x: -hw,       y: -hh + cut + dy }
            ];
        }

        function draw(isHover) {
            g.clear();
            var w = width;
            var h = height;
            var cut = 18;

            // Deep ambient 3D shadow
            g.fillStyle(0x010913, 0.72);
            g.fillPoints(makeChamferPoints(w, h, cut, 9), true);

            // 3D beveled steel base ledge
            g.fillStyle(0x031120, 0.96);
            g.fillPoints(makeChamferPoints(w, h, cut, 4), true);

            // Main brushed titanium plate
            g.fillStyle(isHover ? hoverColor : baseColor, isHover ? 0.93 : 0.84);
            g.fillPoints(makeChamferPoints(w, h, cut, 0), true);

            // Subtle upper metallic sheen (thin, realistic, not cartoon)
            g.fillStyle(0x8cd9ff, isHover ? 0.14 : 0.07);
            g.fillRect(-w / 2 + cut, -h / 2 + 3, w - cut * 2, h * 0.28);

            // Inner recessed frame line
            g.lineStyle(1.5, 0x7dd3fc, isHover ? 0.4 : 0.18);
            g.strokePoints(makeChamferPoints(w - 14, h - 12, cut - 4, 0), true);

            // Outer brushed brass / sonar-teal metallic rim
            var rim = isHover ? 0xf2c96b : borderColor;
            g.lineStyle(isHover ? 3.5 : 2.5, rim, isHover ? 1 : 0.88);
            g.strokePoints(makeChamferPoints(w, h, cut, 0), true);

            // Subtle side expedition brackets & rivets
            var rivetColor = isHover ? 0xffdf8e : borderColor;
            g.fillStyle(rivetColor, isHover ? 0.95 : 0.65);
            g.fillCircle(-w / 2 + 24, 0, 4);
            g.fillCircle(w / 2 - 24, 0, 4);
            if (isHover || isPrimary) {
                g.fillStyle(0xf2c96b, isHover ? 0.95 : 0.6);
                g.fillRect(-w / 2 + 6, -h * 0.22, 4, h * 0.44);
                g.fillRect(w / 2 - 10, -h * 0.22, 4, h * 0.44);
            }
        }
        draw(false);

        var txt = scene.add.text(0, 0, label, {
            fontSize: fontSize,
            fill: textColor,
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold',
            shadow: { offsetX: 0, offsetY: 3, color: '#010a14', blur: 6, fill: true }
        }).setOrigin(0.5);

        container.add([g, txt]);
        container.setSize(width, height);
        container.setInteractive({ useHandCursor: true });

        container.on('pointerover', function () {
            draw(true);
            txt.setStyle({ fill: '#ffdf8e' });
            scene.tweens.add({ targets: container, scaleX: 1.035, scaleY: 1.035, duration: 120, ease: 'Sine.easeOut' });
        });
        container.on('pointerout', function () {
            draw(false);
            txt.setStyle({ fill: textColor });
            scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 120, ease: 'Sine.easeOut' });
        });
        container.on('pointerdown', function () {
            container.setScale(0.98);
        });
        container.on('pointerup', function () {
            container.setScale(1.03);
        });

        return container;
    }

    /**
     * Creates a 3D Deep-Sea Expedition chamfered metallic briefing panel (for HuongDanLevel1..5).
     */
    function createExpeditionDialog(scene, x, y, width, height) {
        var g = scene.add.graphics().setDepth(1);
        var hw = width / 2;
        var hh = height / 2;
        var cut = 28;

        function pts(w, h, c, dy) {
            var a = w / 2;
            var b = h / 2;
            return [
                { x: x - a + c, y: y - b + dy },
                { x: x + a - c, y: y - b + dy },
                { x: x + a,     y: y - b + c + dy },
                { x: x + a,     y: y + b - c + dy },
                { x: x + a - c, y: y + b + dy },
                { x: x - a + c, y: y + b + dy },
                { x: x - a,     y: y + b - c + dy },
                { x: x - a,     y: y - b + c + dy }
            ];
        }

        // Deep ambient 3D shadow
        g.fillStyle(0x010913, 0.78);
        g.fillPoints(pts(width, height, cut, 14), true);

        // 3D steel extrusion ledge
        g.fillStyle(0x031120, 0.98);
        g.fillPoints(pts(width, height, cut, 6), true);

        // Main dark titanium console body
        g.fillStyle(0x071d33, 0.94);
        g.fillPoints(pts(width, height, cut, 0), true);

        // Subtle metallic header strip
        g.fillStyle(0x0c2e4d, 0.85);
        g.fillRect(x - hw + cut, y - hh + 4, width - cut * 2, 118);

        // Inner sonar-blue technical frame
        g.lineStyle(1.5, 0x4aa3c8, 0.35);
        g.strokePoints(pts(width - 20, height - 20, cut - 5, 0), true);

        // Outer brushed brass-gold rim
        g.lineStyle(4, 0xd9a84e, 0.95);
        g.strokePoints(pts(width, height, cut, 0), true);

        // Brass divider line under title
        var divY = y - hh + 122;
        g.lineStyle(2, 0xd9a84e, 0.75);
        g.lineBetween(x - hw + 60, divY, x - 24, divY);
        g.lineBetween(x + 24, divY, x + hw - 60, divY);
        g.fillStyle(0xf2c96b, 0.95);
        g.fillPoints([
            { x: x,      y: divY - 8 },
            { x: x + 9,  y: divY },
            { x: x,      y: divY + 8 },
            { x: x - 9,  y: divY }
        ], true);

        // Corner brass rivets
        g.fillStyle(0xe5b95c, 0.85);
        g.fillCircle(x - hw + 34, y - hh + 34, 5);
        g.fillCircle(x + hw - 34, y - hh + 34, 5);
        g.fillCircle(x - hw + 34, y + hh - 34, 5);
        g.fillCircle(x + hw - 34, y + hh - 34, 5);

        return g;
    }

    /**
     * Creates a 3D Deep-Sea Expedition chamfered metallic exit ('✕') button for the top-right HUD bar.
     */
    function createExitButton(scene, x, y, onClick) {
        var size = 64;
        var cut = 12;
        var container = scene.add.container(x, y).setDepth(3);
        var g = scene.add.graphics();

        function pts(s, c, dy) {
            var h = s / 2;
            return [
                { x: -h + c, y: -h + dy },
                { x: h - c,  y: -h + dy },
                { x: h,      y: -h + c + dy },
                { x: h,      y: h - c + dy },
                { x: h - c,  y: h + dy },
                { x: -h + c, y: h + dy },
                { x: -h,     y: h - c + dy },
                { x: -h,     y: -h + c + dy }
            ];
        }

        function draw(hover) {
            g.clear();
            // Drop shadow
            g.fillStyle(0x010913, 0.72);
            g.fillPoints(pts(size, cut, 5), true);
            // Main plate
            g.fillStyle(hover ? 0x8a1c1c : 0x0b2642, 0.96);
            g.fillPoints(pts(size, cut, 0), true);
            // Subtle top sheen
            g.fillStyle(0xffffff, hover ? 0.14 : 0.08);
            g.fillRect(-size / 2 + cut, -size / 2 + 3, size - cut * 2, size * 0.28);
            // Metallic brass / red-glow rim
            g.lineStyle(3, hover ? 0xff8787 : 0xd9a84e, 1);
            g.strokePoints(pts(size, cut, 0), true);
        }
        draw(false);

        var icon = scene.add.text(0, -1, '✕', {
            fontSize: '36px',
            fill: '#f7e3b5',
            fontFamily: '"Baloo 2", "Nunito", sans-serif',
            fontStyle: 'bold',
            shadow: { offsetX: 0, offsetY: 2, color: '#010812', blur: 4, fill: true }
        }).setOrigin(0.5);

        container.add([g, icon]);
        container.setSize(size, size);
        container.setInteractive({ useHandCursor: true });

        container.on('pointerover', function () {
            draw(true);
            icon.setStyle({ fill: '#ffffff' });
            scene.tweens.add({ targets: container, scaleX: 1.08, scaleY: 1.08, duration: 100, ease: 'Sine.easeOut' });
        });
        container.on('pointerout', function () {
            draw(false);
            icon.setStyle({ fill: '#f7e3b5' });
            scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100, ease: 'Sine.easeOut' });
        });
        container.on('pointerup', function () {
            if (typeof onClick === 'function') onClick();
        });

        return container;
    }

    /**
     * Creates a sleek hollow glowing sonar spotlight frame + floating label badge for tutorial highlights.
     * Keeps the underlying HUD icon 100% clear while making each callout visually distinct.
     */
    function createSpotlightCallout(scene, x, y, boxWidth, colorHex, label) {
        var w = boxWidth || 220;
        var h = 86;
        var color = colorHex || 0x38bdf8;
        var cssColor = '#' + color.toString(16).padStart(6, '0');

        // Clamp X so badge never clips off screen edges
        var clampedX = Phaser.Math.Clamp(x, w / 2 + 16, scene.game.config.width - w / 2 - 16);
        var centerY = scene.game.config.height - 50;

        var group = scene.add.container(0, 0).setDepth(100);

        // Outer pulsing radar glow frame
        var pulseG = scene.add.graphics();
        pulseG.lineStyle(5, color, 0.75);
        pulseG.strokeRoundedRect(-w / 2, -h / 2, w, h, 24);
        pulseG.setPosition(clampedX, centerY);

        // Main hollow glowing spotlight frame
        var frameG = scene.add.graphics();
        frameG.fillStyle(color, 0.12);
        frameG.fillRoundedRect(clampedX - w / 2, centerY - h / 2, w, h, 22);
        frameG.lineStyle(4, color, 1);
        frameG.strokeRoundedRect(clampedX - w / 2, centerY - h / 2, w, h, 22);
        frameG.lineStyle(2, 0xffffff, 0.6);
        frameG.strokeRoundedRect(clampedX - w / 2 + 4, centerY - h / 2 + 4, w - 8, h - 8, 18);

        group.add([pulseG, frameG]);

        var tweens = [];
        tweens.push(scene.tweens.add({
            targets: pulseG,
            scaleX: 1.14,
            scaleY: 1.32,
            alpha: 0,
            duration: 1200,
            repeat: -1,
            ease: 'Cubic.easeOut'
        }));

        if (label) {
            var badgeY = centerY - 94;
            var badgeCont = scene.add.container(clampedX, badgeY);

            var lblText = scene.add.text(0, 0, label, {
                fontSize: '28px',
                fill: '#ffffff',
                fontFamily: '"Baloo 2", "Nunito", sans-serif',
                fontStyle: 'bold',
                shadow: { offsetX: 0, offsetY: 2, color: '#010812', blur: 4, fill: true }
            }).setOrigin(0.5);

            var bw = Math.max(170, lblText.width + 36);
            var bh = 48;
            var bg = scene.add.graphics();
            bg.fillStyle(0x06182c, 0.94);
            bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
            bg.lineStyle(3, color, 1);
            bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
            // Small downward pointer triangle
            bg.fillStyle(color, 1);
            bg.fillTriangle(-9, bh / 2, 9, bh / 2, 0, bh / 2 + 11);

            // Colored dot accent on left of badge
            lblText.setStyle({ fill: cssColor === '#ff5a5f' ? '#ffd0d2' : '#ffffff' });

            badgeCont.add([bg, lblText]);
            group.add(badgeCont);

            tweens.push(scene.tweens.add({
                targets: badgeCont,
                y: badgeY - 8,
                duration: 750,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            }));
        }

        return {
            destroy: function () {
                tweens.forEach(function (tw) { if (tw && tw.stop) tw.stop(); });
                if (group && group.active) group.destroy(true);
            }
        };
    }

    global.VisualFX = {
        addOceanAtmosphere: addOceanAtmosphere,
        addCockpitHudTrim: addCockpitHudTrim,
        attachSubmarineFX: attachSubmarineFX,
        spawnImpactFX: spawnImpactFX,
        create3DButton: create3DButton,
        createExpeditionDialog: createExpeditionDialog,
        createExitButton: createExitButton,
        createSpotlightCallout: createSpotlightCallout
    };
})(window);
