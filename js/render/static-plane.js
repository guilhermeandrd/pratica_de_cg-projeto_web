/* ==========================================================================
   STATIC-PLANE.JS - Renderizador Canvas Plano Estático (Move-on)
   Desenha objeto original (sólido) + alvo (tracejado) + resposta do usuário
   Sem animação - apenas referência visual estática
   ========================================================================== */

import { MatrixUtils } from '../engine/matrix-generator.js';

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

const OBJECT_SIZE = 0.35; // Fração do canvas

export class StaticPlane {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();

        // Estado
        this.showTarget = true;
        this.showGrid = true;
        this.showAxes = true;

        // Matrizes (3x3 ou 4x4)
        this.targetMatrix = MatrixUtils.identity();
        this.userMatrix = null;
        this.is3DMatrix = false;

        // Flash feedback
        this.flashState = null;
        this.flashStart = 0;
        this.flashDuration = 600;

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
        this.scale = Math.min(this.width, this.height) * 0.4;
    }

    // ===== SETTERS =====
    setTargetMatrix(matrix) {
        this.targetMatrix = matrix || MatrixUtils.identity();
        this.is3DMatrix = matrix && matrix.length === 4 && matrix[0].length === 4;
    }

    setUserMatrix(matrix) {
        this.userMatrix = matrix;
        if (matrix && matrix.length === 4 && matrix[0].length === 4) {
            this.is3DMatrix = true;
        }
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

    reset() {
        this.targetMatrix = MatrixUtils.identity();
        this.userMatrix = null;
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
        this.draw();
    }

    flashError() {
        this.flashState = 'error';
        this.flashStart = performance.now();
        this.draw();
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

        // Objeto original
        this.drawMatrixObject(ctx, MatrixUtils.identity(), {
            fill: COLORS.originalFill,
            stroke: COLORS.originalStroke,
            lineWidth: 3,
            label: 'Original'
        }, cx, cy, s);

        // Objeto alvo
        if (this.showTarget) {
            this.drawMatrixObject(ctx, this.targetMatrix, {
                fill: COLORS.targetFill,
                stroke: COLORS.targetStroke,
                lineWidth: 3,
                lineDash: [8, 6],
                label: 'Alvo'
            }, cx, cy, s);
        }

        // Objeto do usuário
        if (this.userMatrix) {
            const isError = this.flashState === 'error';
            this.drawMatrixObject(ctx, this.userMatrix, {
                fill: isError ? COLORS.userErrorFill : COLORS.userFill,
                stroke: isError ? COLORS.userErrorStroke : COLORS.userStroke,
                lineWidth: 3,
                label: 'Sua Matriz'
            }, cx, cy, s);
        }

        // Flash
        if (this.flashState) {
            this.drawFlash(ctx, w, h);
        }
    }

    drawGrid(ctx, w, h, cx, cy, s) {
        const gridSize = 50;
        const maxLines = Math.max(w, h) / gridSize + 2;

        ctx.strokeStyle = COLORS.gridLight;
        ctx.lineWidth = 1;

        for (let i = -maxLines; i <= maxLines; i++) {
            const x = cx + i * gridSize;
            if (x > 0 && x < w) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
                ctx.stroke();
            }
            const y = cy + i * gridSize;
            if (y > 0 && y < h) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }
        }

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
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, h);
        ctx.stroke();

        // Setas
        const arrowSize = 10;
        ctx.fillStyle = COLORS.axis;
        ctx.beginPath();
        ctx.moveTo(w - arrowSize, cy - arrowSize);
        ctx.lineTo(w, cy);
        ctx.lineTo(w - arrowSize, cy + arrowSize);
        ctx.fill();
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

        // Marcas de unidade (baseado na escala)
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

    drawMatrixObject(ctx, matrix, style, cx, cy, s) {
        const size = s * OBJECT_SIZE;
        const half = size / 2;

        // Extrair componentes: suporta 3x3 e 4x4
        let a, b, c, d, tx, ty;
        if (matrix.length === 4 && matrix[0].length === 4) {
            // Matriz 4x4: usar parte superior esquerda 3x3 + translação x,y
            a = matrix[0][0];
            b = matrix[0][1];
            c = matrix[1][0];
            d = matrix[1][1];
            tx = matrix[0][3]; // coluna 4 (índice 3)
            ty = matrix[1][3];
        } else {
            // Matriz 3x3
            a = matrix[0][0];
            b = matrix[0][1];
            tx = matrix[0][2];
            c = matrix[1][0];
            d = matrix[1][1];
            ty = matrix[1][2];
        }

        ctx.save();
        // Centro + translação (Y invertido)
        ctx.translate(cx + tx * s, cy - ty * s);
        // Transformação linear
        ctx.transform(a, c, b, d, 0, 0); // Note: canvas usa transform(a, b, c, d, e, f) = [a c e; b d f; 0 0 1]

        // Quadrado
        ctx.beginPath();
        ctx.rect(-half, -half, size, size);

        ctx.fillStyle = style.fill;
        ctx.fill();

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

        // Indicador orientação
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
            this.draw();
            return;
        }

        ctx.fillStyle = this.flashState === 'success'
            ? `rgba(46, 204, 113, ${alpha})`
            : `rgba(219, 26, 26, ${alpha})`;
        ctx.fillRect(0, 0, w, h);

        requestAnimationFrame(() => this.draw());
    }
}