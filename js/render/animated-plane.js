/* ==========================================================================
   ANIMATED-PLANE.JS - Renderizador Canvas Plano Animado (Move-on)
   Desenha objeto original + alvo + resposta do usuário com animação suave
   ========================================================================== */

const COLORS = {
    gridLight: 'rgba(0, 0, 0, 0.06)',
    gridDark: 'rgba(0, 0, 0, 0.15)',
    axis: 'rgba(0, 0, 0, 0.4)',
    axisLabel: 'rgba(0, 0, 0, 0.6)',
    originalFill: 'rgba(173, 235, 179, 1)',      // --objColor
    originalStroke: 'rgba(0, 0, 0, 0.8)',
    targetFill: 'rgba(173, 235, 179, 0.3)',      // --objTransColor
    targetStroke: 'rgba(0, 0, 0, 0.5)',
    userFill: 'rgba(46, 204, 113, 0.5)',         // success green
    userStroke: 'rgba(46, 204, 113, 1)',
    userErrorFill: 'rgba(219, 26, 26, 0.3)',     // error red
    userErrorStroke: 'rgba(219, 26, 26, 1)'
};

const OBJECT_SIZE = 0.4; // Fração do canvas (40%)

export class AnimatedPlane {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();

        // Estado
        this.showTarget = true;
        this.showGrid = true;
        this.showAxes = true;

        // Objetos
        this.originalTransform = [1, 0, 0, 1, 0, 0]; // matrix a,b,c,d,e,f
        this.targetTransform = [1, 0, 0, 1, 0, 0];
        this.userTransform = null;

        // Animação
        this.isAnimating = false;
        this.animationProgress = 0;
        this.animationSpeed = 1;
        this.animationStart = null;
        this.animationDuration = 1000; // ms

        // Flash feedback
        this.flashState = null; // 'success' | 'error'
        this.flashStart = 0;
        this.flashDuration = 600;

        // Bind resize
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        this.ctx.scale(dpr, dpr);
        this.width = rect.width;
        this.height = rect.height;
        this.centerX = this.width / 2;
        this.centerY = this.height / 2;
        this.scale = Math.min(this.width, this.height) * 0.4; // Unidades por pixel
    }

    // ===== SETTERS =====
    setOriginalTransform(cssOrMatrix) {
        this.originalTransform = this.parseTransform(cssOrMatrix) || [1, 0, 0, 1, 0, 0];
    }

    setTargetTransform(cssOrMatrix) {
        this.targetTransform = this.parseTransform(cssOrMatrix) || [1, 0, 0, 1, 0, 0];
    }

    setUserTransform(cssOrMatrix) {
        this.userTransform = this.parseTransform(cssOrMatrix);
    }

    setShowTarget(show) {
        this.showTarget = show;
    }

    toggleShowTarget() {
        this.showTarget = !this.showTarget;
    }

    setShowGrid(show) {
        this.showGrid = show;
    }

    toggleGrid() {
        this.showGrid = !this.showGrid;
    }

    setAnimationSpeed(speed) {
        this.animationSpeed = speed;
    }

    // ===== ANIMAÇÃO =====
    animateToTarget(speed = 1) {
        this.animationProgress = 0;
        this.animationSpeed = speed;
        this.animationStart = performance.now();
        this.isAnimating = true;
        this.animate();
    }

    playAnimation() {
        if (this.animationProgress < 1) {
            this.isAnimating = true;
            this.animate();
        }
    }

    pauseAnimation() {
        this.isAnimating = false;
    }

    reset() {
        this.originalTransform = [1, 0, 0, 1, 0, 0];
        this.targetTransform = [1, 0, 0, 1, 0, 0];
        this.userTransform = null;
        this.isAnimating = false;
        this.animationProgress = 0;
        this.flashState = null;
        this.draw();
    }

    resetView() {
        this.resize();
        this.draw();
    }

    flashSuccess() {
        this.flashState = 'success';
        this.flashStart = performance.now();
    }

    flashError() {
        this.flashState = 'error';
        this.flashStart = performance.now();
    }

    // ===== LOOP DE ANIMAÇÃO =====
    animate() {
        if (!this.isAnimating) return;

        const now = performance.now();
        const elapsed = now - this.animationStart;
        this.animationProgress = Math.min(elapsed / (this.animationDuration / this.animationSpeed), 1);

        this.draw();

        if (this.animationProgress < 1) {
            requestAnimationFrame(() => this.animate());
        } else {
            this.isAnimating = false;
            this.animationProgress = 1;
        }
    }

    // ===== PARSE TRANSFORM =====
    /**
     * Converte CSS transform string ou matriz 3x3 para array [a,b,c,d,e,f] (2D matrix)
     */
    parseTransform(input) {
        if (!input) return null;

        // Se já é array de 6 (matrix 2D)
        if (Array.isArray(input) && input.length === 6) {
            return input;
        }

        // Se é matriz 3x3
        if (Array.isArray(input) && input.length === 3 && input[0].length === 3) {
            return [
                input[0][0], input[0][1],
                input[1][0], input[1][1],
                input[0][2], input[1][2]
            ];
        }

        // String CSS
        if (typeof input === 'string') {
            return this.parseCSSTransform(input);
        }

        return null;
    }

    parseCSSTransform(str) {
        // matrix(a, b, c, d, e, f)
        const matrixMatch = str.match(/matrix\(([^)]+)\)/);
        if (matrixMatch) {
            const vals = matrixMatch[1].split(',').map(s => parseFloat(s.trim()));
            if (vals.length >= 6) return vals.slice(0, 6);
        }

        // Compor múltiplas transformações
        let matrix = [1, 0, 0, 1, 0, 0];
        const fnRegex = /(translate|rotate|scale)\(([^)]+)\)/g;
        let match;

        // CSS: ordem da esquerda para direita, mas matriz compõe inversa
        // Coletamos e aplicamos em ordem reversa
        const transforms = [];
        while ((match = fnRegex.exec(str)) !== null) {
            const [, fn, args] = match;
            const params = args.split(',').map(s => parseFloat(s.trim()));
            transforms.unshift({ fn, params }); // inverter
        }

        for (const t of transforms) {
            let m;
            switch (t.fn) {
                case 'translate':
                    // Assumir % do tamanho do objeto
                    const tx = (t.params[0] || 0) / 100;
                    const ty = (t.params[1] || 0) / 100;
                    m = [1, 0, 0, 1, tx, ty];
                    break;
                case 'rotate':
                    const rad = (t.params[0] || 0) * Math.PI / 180;
                    const c = Math.cos(rad);
                    const s = Math.sin(rad);
                    m = [c, -s, s, c, 0, 0];
                    break;
                case 'scale':
                    m = [t.params[0] || 1, 0, 0, t.params[1] || 1, 0, 0];
                    break;
            }
            if (m) matrix = this.multiplyMatrix(m, matrix);
        }

        return matrix;
    }

    multiplyMatrix(a, b) {
        return [
            a[0] * b[0] + a[1] * b[2],
            a[0] * b[1] + a[1] * b[3],
            a[2] * b[0] + a[3] * b[2],
            a[2] * b[1] + a[3] * b[3],
            a[4] * b[0] + a[5] * b[2] + b[4],
            a[4] * b[1] + a[5] * b[3] + b[5]
        ];
    }

    // ===== DESENHO =====
    draw() {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;
        const cx = this.centerX;
        const cy = this.centerY;
        const s = this.scale;

        // Clear
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);

        // Grid
        if (this.showGrid) this.drawGrid(ctx, w, h, cx, cy, s);

        // Eixos
        if (this.showAxes) this.drawAxes(ctx, w, h, cx, cy, s);

        // Objeto original (sempre visível)
        this.drawObject(ctx, this.originalTransform, {
            fill: COLORS.originalFill,
            stroke: COLORS.originalStroke,
            lineWidth: 3,
            label: 'Original'
        }, cx, cy, s);

        // Objeto alvo (tracejado)
        if (this.showTarget) {
            this.drawObject(ctx, this.targetTransform, {
                fill: COLORS.targetFill,
                stroke: COLORS.targetStroke,
                lineWidth: 3,
                lineDash: [8, 6],
                label: 'Alvo'
            }, cx, cy, s);
        }

        // Objeto do usuário (animando ou estático)
        if (this.userTransform) {
            let drawTransform = this.userTransform;

            // Se animando, interpolar
            if (this.isAnimating && this.animationProgress < 1) {
                drawTransform = this.interpolateTransform(
                    this.originalTransform,
                    this.userTransform,
                    this.easeInOutCubic(this.animationProgress)
                );
            }

            const isError = this.flashState === 'error';
            this.drawObject(ctx, drawTransform, {
                fill: isError ? COLORS.userErrorFill : COLORS.userFill,
                stroke: isError ? COLORS.userErrorStroke : COLORS.userStroke,
                lineWidth: 3,
                label: 'Sua Resposta'
            }, cx, cy, s);
        }

        // Flash overlay
        if (this.flashState) {
            this.drawFlash(ctx, w, h);
        }
    }

    drawGrid(ctx, w, h, cx, cy, s) {
        const gridSize = 50; // pixels entre linhas
        const maxLines = Math.max(w, h) / gridSize + 2;

        ctx.strokeStyle = COLORS.gridLight;
        ctx.lineWidth = 1;

        // Linhas verticais
        for (let i = -maxLines; i <= maxLines; i++) {
            const x = cx + i * gridSize;
            if (x < 0 || x > w) continue;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
        }

        // Linhas horizontais
        for (let i = -maxLines; i <= maxLines; i++) {
            const y = cy + i * gridSize;
            if (y < 0 || y > h) continue;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        // Linhas centrais mais escuras
        ctx.strokeStyle = COLORS.gridDark;
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, h);
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.stroke();
    }

    drawAxes(ctx, w, h, cx, cy, s) {
        ctx.strokeStyle = COLORS.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        // X axis
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        // Y axis
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, h);
        ctx.stroke();

        // Setas
        const arrowSize = 10;
        ctx.fillStyle = COLORS.axis;
        // Seta X (direita)
        ctx.beginPath();
        ctx.moveTo(w - arrowSize, cy - arrowSize);
        ctx.lineTo(w, cy);
        ctx.lineTo(w - arrowSize, cy + arrowSize);
        ctx.fill();
        // Seta Y (cima)
        ctx.beginPath();
        ctx.moveTo(cx - arrowSize, arrowSize);
        ctx.lineTo(cx, 0);
        ctx.lineTo(cx + arrowSize, arrowSize);
        ctx.fill();

        // Labels
        ctx.fillStyle = COLORS.axisLabel;
        ctx.font = '12px dogica';
        ctx.textAlign = 'center';
        ctx.fillText('x', w - 15, cy - 15);
        ctx.fillText('y', cx + 15, 15);

        // Marcas de unidade
        ctx.strokeStyle = COLORS.axis;
        ctx.lineWidth = 1;
        for (let i = -5; i <= 5; i++) {
            if (i === 0) continue;
            const x = cx + i * s;
            const y = cy + i * s;
            if (x > 0 && x < w) {
                ctx.beginPath();
                ctx.moveTo(x, cy - 5);
                ctx.lineTo(x, cy + 5);
                ctx.stroke();
                ctx.fillText(i > 0 ? '+' + i : i, x, cy + 20);
            }
            if (y > 0 && y < h) {
                ctx.beginPath();
                ctx.moveTo(cx - 5, y);
                ctx.lineTo(cx + 5, y);
                ctx.stroke();
                ctx.textAlign = 'right';
                ctx.fillText(i > 0 ? '+' + i : i, cx - 10, y + 4);
            }
        }
    }

    drawObject(ctx, transform, style, cx, cy, s) {
        const [a, b, c, d, e, f] = transform;
        const size = s * OBJECT_SIZE;
        const half = size / 2;

        ctx.save();
        // Transladar para centro + transformação
        ctx.translate(cx + e * s, cy - f * s); // Y invertido no canvas
        ctx.transform(a, b, c, d, 0, 0);

        // Desenhar quadrado centrado na origem
        ctx.beginPath();
        ctx.rect(-half, -half, size, size);

        // Fill
        ctx.fillStyle = style.fill;
        ctx.fill();

        // Stroke
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = style.lineWidth;
        if (style.lineDash) {
            ctx.setLineDash(style.lineDash);
        } else {
            ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Label
        if (style.label) {
            ctx.fillStyle = style.stroke;
            ctx.font = '10px dogica';
            ctx.textAlign = 'center';
            ctx.fillText(style.label, 0, half + 15);
        }

        // Indicador de orientação (triângulo no topo)
        ctx.fillStyle = style.stroke;
        ctx.beginPath();
        ctx.moveTo(0, -half - 5);
        ctx.lineTo(-5, -half - 15);
        ctx.lineTo(5, -half - 15);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    drawFlash(ctx, w, h) {
        const elapsed = performance.now() - this.flashStart;
        const progress = Math.min(elapsed / this.flashDuration, 1);
        const alpha = (1 - progress) * 0.5;

        if (progress >= 1) {
            this.flashState = null;
            return;
        }

        ctx.fillStyle = this.flashState === 'success'
            ? `rgba(46, 204, 113, ${alpha})`
            : `rgba(219, 26, 26, ${alpha})`;
        ctx.fillRect(0, 0, w, h);

        requestAnimationFrame(() => this.draw());
    }

    // ===== INTERPOLAÇÃO =====
    interpolateTransform(start, end, t) {
        // Decompor em componentes para interpolar suavemente
        const s = this.decomposeMatrix(start);
        const e = this.decomposeMatrix(end);

        // Interpolar translação
        const tx = this.lerp(s.tx, e.tx, t);
        const ty = this.lerp(s.ty, e.ty, t);

        // Interpolar rotação (caminho mais curto)
        let rotDiff = e.rotate - s.rotate;
        if (rotDiff > Math.PI) rotDiff -= 2 * Math.PI;
        if (rotDiff < -Math.PI) rotDiff += 2 * Math.PI;
        const rotate = s.rotate + rotDiff * t;

        // Interpolar escala
        const sx = this.lerp(s.scaleX, e.scaleX, t);
        const sy = this.lerp(s.scaleY, e.scaleY, t);

        // Interpolar shear
        const shx = this.lerp(s.shearX, e.shearX, t);
        const shy = this.lerp(s.shearY, e.shearY, t);

        // Recompor
        return this.composeMatrix({ tx, ty, rotate, scaleX: sx, scaleY: sy, shearX: shx, shearY: shy });
    }

    decomposeMatrix(m) {
        const [a, b, c, d, e, f] = m;
        const tx = e;
        const ty = f;

        // Escala + rotação + shear (polar decomposition simplificada)
        const scaleX = Math.sqrt(a * a + c * c);
        const scaleY = Math.sqrt(b * b + d * d);

        // Rotação
        const rotate = Math.atan2(c, a);

        // Shear (aproximado)
        const shearX = (a * b + c * d) / (scaleX * scaleX) || 0;
        const shearY = shearX; // Simplificado

        return { tx, ty, rotate, scaleX, scaleY, shearX, shearY };
    }

    composeMatrix({ tx, ty, rotate, scaleX, scaleY, shearX, shearY }) {
        const c = Math.cos(rotate);
        const s = Math.sin(rotate);

        // R × S
        const a = c * scaleX;
        const b = -s * scaleY + shearY * scaleX; // aproximado
        const c_ = s * scaleX;
        const d = c * scaleY + shearX * scaleY;  // aproximado

        return [a, b, c_, d, tx, ty];
    }

    lerp(a, b, t) {
        return a + (b - a) * t;
    }

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
}