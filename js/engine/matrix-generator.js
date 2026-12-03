/* ==========================================================================
   MATRIX-GENERATOR.JS - Utilitários de Matriz 3x3 (Homogênea 2D)
   Operações: identidade, translate, rotate, scale, shear, multiply, decompose
   ========================================================================== */

/**
 * Cria matriz identidade 3x3
 * @returns {number[][]}
 */
export function identity() {
    return [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1]
    ];
}

/**
 * Matriz de translação 2D
 * @param {number} tx - Translação X
 * @param {number} ty - Translação Y
 * @returns {number[][]}
 */
export function translate(tx, ty) {
    return [
        [1, 0, tx],
        [0, 1, ty],
        [0, 0, 1]
    ];
}

/**
 * Matriz de rotação 2D (graus)
 * @param {number} degrees - Ângulo em graus
 * @returns {number[][]}
 */
export function rotate(degrees) {
    const rad = degrees * Math.PI / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        [c, -s, 0],
        [s,  c, 0],
        [0,  0, 1]
    ];
}

/**
 * Matriz de escala 2D
 * @param {number} sx - Escala X
 * @param {number} sy - Escala Y
 * @returns {number[][]}
 */
export function scale(sx, sy) {
    return [
        [sx, 0,  0],
        [0,  sy, 0],
        [0,  0,  1]
    ];
}

/**
 * Matriz de cisalhamento (shear) 2D
 * @param {number} shx - Shear X (inclinação no eixo X)
 * @param {number} shy - Shear Y (inclinação no eixo Y)
 * @returns {number[][]}
 */
export function shear(shx, shy) {
    return [
        [1,  shy, 0],
        [shx, 1,  0],
        [0,   0,  1]
    ];
}

/**
 * Multiplica duas matrizes 3x3 (A × B)
 * @param {number[][]} a
 * @param {number[][]} b
 * @returns {number[][]}
 */
export function multiply(a, b) {
    const result = identity();
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            let sum = 0;
            for (let k = 0; k < 3; k++) {
                sum += a[i][k] * b[k][j];
            }
            result[i][j] = sum;
        }
    }
    return result;
}

/**
 * Multiplica matriz por vetor [x, y, 1]
 * @param {number[][]} m
 * @param {number} x
 * @param {number} y
 * @returns {[number, number]}
 */
export function multiplyVector(m, x, y) {
    return [
        m[0][0] * x + m[0][1] * y + m[0][2],
        m[1][0] * x + m[1][1] * y + m[1][2]
    ];
}

/**
 * Inverte matriz 3x3 (apenas parte 2x2 + translação)
 * @param {number[][]} m
 * @returns {number[][]|null} Null se singular
 */
export function invert(m) {
    const a = m[0][0], b = m[0][1], c = m[0][2];
    const d = m[1][0], e = m[1][1], f = m[1][2];

    const det = a * e - b * d;
    if (Math.abs(det) < 1e-10) return null;

    const invDet = 1 / det;
    return [
        [ e * invDet, -b * invDet, (b * f - e * c) * invDet],
        [-d * invDet,  a * invDet, (d * c - a * f) * invDet],
        [ 0,           0,          1]
    ];
}

/**
 * Transpõe matriz
 * @param {number[][]} m
 * @returns {number[][]}
 */
export function transpose(m) {
    return [
        [m[0][0], m[1][0], m[2][0]],
        [m[0][1], m[1][1], m[2][1]],
        [m[0][2], m[1][2], m[2][2]]
    ];
}

/**
 * Determinante da parte 2x2 superior
 * @param {number[][]} m
 * @returns {number}
 */
export function determinant(m) {
    return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

/**
 * Verifica se duas matrizes são iguais dentro de tolerância
 * @param {number[][]} a
 * @param {number[][]} b
 * @param {number} eps
 * @returns {boolean}
 */
export function equals(a, b, eps = 1e-3) {
    if (!a || !b) return false;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            if (Math.abs((a[i][j] || 0) - (b[i][j] || 0)) > eps) return false;
        }
    }
    return true;
}

/**
 * Decomposição QR-like: M = T × R × S (aproximada)
 * Retorna { translate, rotate, scale, shear }
 * @param {number[][]} m
 * @returns {Object}
 */
export function decompose(m) {
    // Extrair translação
    const tx = m[0][2];
    const ty = m[1][2];

    // Parte linear 2x2
    const a = m[0][0], b = m[0][1];
    const c = m[1][0], d = m[1][1];

    // Decompor em R × S (polar decomposition simplificada)
    // Escala: comprimento das colunas
    const sx = Math.sqrt(a * a + c * c);
    const sy = Math.sqrt(b * b + d * d);

    // Evitar divisão por zero
    const scaleX = sx > 1e-10 ? sx : 1;
    const scaleY = sy > 1e-10 ? sy : 1;

    // Normalizar para obter rotação + shear
    const r11 = a / scaleX;
    const r21 = c / scaleX;
    const r12 = b / scaleY;
    const r22 = d / scaleY;

    // Ângulo de rotação (da primeira coluna normalizada)
    const rotate = Math.atan2(r21, r11) * 180 / Math.PI;

    // Shear: componente ortogonal restante
    // Após remover rotação, o que sobra é shear
    const cosR = Math.cos(rotate * Math.PI / 180);
    const sinR = Math.sin(rotate * Math.PI / 180);

    // R^-1 × M_linear = S + Shear
    const m11 = cosR * a + sinR * c;
    const m12 = cosR * b + sinR * d;
    const m21 = -sinR * a + cosR * c;
    const m22 = -sinR * b + cosR * d;

    const shearX = m21 / scaleY; // shear X (fora do diagonal)
    const shearY = m12 / scaleX; // shear Y

    return {
        translate: [tx, ty],
        rotate: Math.round(rotate * 10) / 10,
        scale: [Math.round(scaleX * 100) / 100, Math.round(scaleY * 100) / 100],
        shear: [Math.round(shearX * 100) / 100, Math.round(shearY * 100) / 100]
    };
}

/**
 * Cria matriz a partir de decomposição T × R × S
 * @param {Object} decomp
 * @returns {number[][]}
 */
export function compose(decomp) {
    let m = identity();
    if (decomp.translate) m = multiply(translate(...decomp.translate), m);
    if (decomp.rotate !== undefined) m = multiply(rotate(decomp.rotate), m);
    if (decomp.scale) m = multiply(scale(...decomp.scale), m);
    if (decomp.shear) m = multiply(shear(...decomp.shear), m);
    return m;
}

/**
 * Formata matriz para display
 * @param {number[][]} m
 * @param {number} precision
 * @returns {string}
 */
export function formatMatrix(m, precision = 3) {
    return m.map(row =>
        row.map(v => Number(v.toFixed(precision))).join('  ')
    ).join('\n');
}

/**
 * Parse string de matriz para array 3x3
 * @param {string} str
 * @returns {number[][]|null}
 */
export function parseMatrix(str) {
    try {
        const rows = str.trim().split('\n').map(r =>
            r.trim().split(/\s+/).map(Number)
        );
        if (rows.length === 3 && rows.every(r => r.length === 3)) {
            return rows;
        }
        if (rows.length === 4 && rows.every(r => r.length === 4)) {
            return rows.slice(0, 3).map(r => r.slice(0, 3));
        }
    } catch (e) {
        return null;
    }
    return null;
}

/**
 * Gera matriz aleatória válida (determinante ≠ 0)
 * @param {Object} ranges
 * @returns {number[][]}
 */
export function generateRandomMatrix(ranges) {
    let matrix;
    do {
        matrix = identity();
        // Aplicar transformações aleatórias
        const numOps = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numOps; i++) {
            const op = Math.random();
            if (op < 0.4) {
                matrix = multiply(translate(
                    randomInRange(ranges.translate),
                    randomInRange(ranges.translate)
                ), matrix);
            } else if (op < 0.7) {
                matrix = multiply(rotate(randomInRange(ranges.rotate)), matrix);
            } else if (op < 0.9) {
                matrix = multiply(scale(
                    randomInRange(ranges.scale),
                    randomInRange(ranges.scale)
                ), matrix);
            } else {
                matrix = multiply(shear(
                    randomInRange(ranges.shear),
                    randomInRange(ranges.shear)
                ), matrix);
            }
        }
    } while (Math.abs(determinant(matrix)) < 0.01);

    return matrix;
}

function randomInRange(range) {
    const steps = Math.floor((range.max - range.min) / range.step) + 1;
    const stepIndex = Math.floor(Math.random() * steps);
    return Math.round((range.min + stepIndex * range.step) * 100) / 100;
}

/**
 * Export namespace
 */
export const MatrixUtils = {
    identity,
    translate,
    rotate,
    scale,
    shear,
    multiply,
    multiplyVector,
    invert,
    transpose,
    determinant,
    equals,
    decompose,
    compose,
    formatMatrix,
    parseMatrix,
    generateRandomMatrix
};