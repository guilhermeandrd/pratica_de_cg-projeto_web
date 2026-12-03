/* ==========================================================================
   MATRIX-GENERATOR.JS - Utilitários de Matriz (2D 3x3 + 3D 4x4)
   Operações: identidade, translate, rotate, scale, shear, multiply, decompose
   Novas: 4x4 matrix ops, projection (ortho/perspective), lookAt, vetores 3D
   ========================================================================== */

/* ===== FUNÇÕES AUXILIARES 3D ===== */

function degToRad(deg) {
    return deg * Math.PI / 180;
}

function vec3Normalize(v) {
    const len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);
    if (len < 1e-10) return [0, 0, 0];
    return [v[0]/len, v[1]/len, v[2]/len];
}

function vec3Cross(a, b) {
    return [
        a[1]*b[2] - a[2]*b[1],
        a[2]*b[0] - a[0]*b[2],
        a[0]*b[1] - a[1]*b[0]
    ];
}

function vec3Dot(a, b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
}

function vec3Sub(a, b) {
    return [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
}

function mat4Identity() {
    return [
        [1, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1]
    ];
}

function mat4Multiply(a, b) {
    const result = mat4Identity();
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            let sum = 0;
            for (let k = 0; k < 4; k++) {
                sum += a[i][k] * b[k][j];
            }
            result[i][j] = sum;
        }
    }
    return result;
}

function mat4Format(m, precision = 4) {
    return m.map(row =>
        row.map(v => Number(v.toFixed(precision))).join('  ')
    ).join('\n');
}

function mat4Equals(a, b, eps = 1e-3) {
    if (!a || !b) return false;
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            if (Math.abs((a[i][j] || 0) - (b[i][j] || 0)) > eps) return false;
        }
    }
    return true;
}

/* ===== MATRIZES 2D (3x3) ===== */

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
    const rad = degToRad(degrees);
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
 * Transpõe matriz 3x3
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
 * Verifica se duas matrizes 3x3 são iguais dentro de tolerância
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
    const tx = m[0][2];
    const ty = m[1][2];

    const a = m[0][0], b = m[0][1];
    const c = m[1][0], d = m[1][1];

    const sx = Math.sqrt(a * a + c * c);
    const sy = Math.sqrt(b * b + d * d);

    const scaleX = sx > 1e-10 ? sx : 1;
    const scaleY = sy > 1e-10 ? sy : 1;

    const r11 = a / scaleX;
    const r21 = c / scaleX;
    const r12 = b / scaleY;
    const r22 = d / scaleY;

    const rotate = Math.atan2(r21, r11) * 180 / Math.PI;

    const cosR = Math.cos(rotate * Math.PI / 180);
    const sinR = Math.sin(rotate * Math.PI / 180);

    const m11 = cosR * a + sinR * c;
    const m12 = cosR * b + sinR * d;
    const m21 = -sinR * a + cosR * c;
    const m22 = -sinR * b + cosR * d;

    const shearX = m21 / scaleY;
    const shearY = m12 / scaleX;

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
 * Formata matriz 3x3 para display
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
 * Gera matriz 3x3 aleatória válida (determinante ≠ 0)
 * @param {Object} ranges
 * @returns {number[][]}
 */
export function generateRandomMatrix(ranges) {
    let matrix;
    do {
        matrix = identity();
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

/* ===== MATRIZES 3D (4x4) ===== */

/**
 * Cria matriz identidade 4x4
 * @returns {number[][]}
 */
export function identity4() {
    return mat4Identity();
}

/**
 * Matriz de translação 3D
 * @param {number} tx - Translação X
 * @param {number} ty - Translação Y
 * @param {number} tz - Translação Z
 * @returns {number[][]}
 */
export function translate3D(tx, ty, tz) {
    return [
        [1, 0, 0, tx],
        [0, 1, 0, ty],
        [0, 0, 1, tz],
        [0, 0, 0, 1]
    ];
}

/**
 * Matriz de rotação 3D em torno do eixo X
 * @param {number} degrees - Ângulo em graus
 * @returns {number[][]}
 */
export function rotateX3D(degrees) {
    const rad = degToRad(degrees);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        [1, 0,  0, 0],
        [0, c, -s, 0],
        [0, s,  c, 0],
        [0, 0,  0, 1]
    ];
}

/**
 * Matriz de rotação 3D em torno do eixo Y
 * @param {number} degrees - Ângulo em graus
 * @returns {number[][]}
 */
export function rotateY3D(degrees) {
    const rad = degToRad(degrees);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        [c,  0, s, 0],
        [0,  1, 0, 0],
        [-s, 0, c, 0],
        [0,  0, 0, 1]
    ];
}

/**
 * Matriz de rotação 3D em torno do eixo Z
 * @param {number} degrees - Ângulo em graus
 * @returns {number[][]}
 */
export function rotateZ3D(degrees) {
    const rad = degToRad(degrees);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        [c, -s, 0, 0],
        [s,  c, 0, 0],
        [0,  0, 1, 0],
        [0,  0, 0, 1]
    ];
}

/**
 * Matriz de escala 3D
 * @param {number} sx - Escala X
 * @param {number} sy - Escala Y
 * @param {number} sz - Escala Z
 * @returns {number[][]}
 */
export function scale3D(sx, sy, sz) {
    return [
        [sx, 0,  0,  0],
        [0,  sy, 0,  0],
        [0,  0,  sz, 0],
        [0,  0,  0,  1]
    ];
}

/**
 * Multiplica duas matrizes 4x4 (A × B)
 * @param {number[][]} a
 * @param {number[][]} b
 * @returns {number[][]}
 */
export function multiply4(a, b) {
    return mat4Multiply(a, b);
}

/**
 * Matriz de projeção ortográfica
 * @param {number} left
 * @param {number} right
 * @param {number} bottom
 * @param {number} top
 * @param {number} near
 * @param {number} far
 * @returns {number[][]}
 */
export function orthographic(left, right, bottom, top, near, far) {
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);

    return [
        [-2 * lr, 0, 0, (left + right) * lr],
        [0, -2 * bt, 0, (bottom + top) * bt],
        [0, 0, 2 * nf, (near + far) * nf],
        [0, 0, 0, 1]
    ];
}

/**
 * Matriz de projeção perspectiva
 * @param {number} fovy - Campo de visão vertical em graus
 * @param {number} aspect - Aspect ratio (width/height)
 * @param {number} near - Plano near
 * @param {number} far - Plano far
 * @returns {number[][]}
 */
export function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(degToRad(fovy) / 2);
    const nf = 1 / (near - far);

    return [
        [f / aspect, 0, 0, 0],
        [0, f, 0, 0],
        [0, 0, (far + near) * nf, 2 * far * near * nf],
        [0, 0, -1, 0]
    ];
}

/**
 * Matriz LookAt (View Matrix)
 * @param {number[]} eye - Posição da câmera [x, y, z]
 * @param {number[]} center - Ponto para onde a câmera olha [x, y, z]
 * @param {number[]} up - Vetor up [x, y, z]
 * @returns {number[][]}
 */
export function lookAt(eye, center, up) {
    const f = vec3Normalize(vec3Sub(center, eye));
    const s = vec3Normalize(vec3Cross(f, up));
    const u = vec3Cross(s, f);

    return [
        [s[0], s[1], s[2], -vec3Dot(s, eye)],
        [u[0], u[1], u[2], -vec3Dot(u, eye)],
        [-f[0], -f[1], -f[2], vec3Dot(f, eye)],
        [0, 0, 0, 1]
    ];
}

/**
 * Formata matriz 4x4 para display
 * @param {number[][]} m
 * @param {number} precision
 * @returns {string}
 */
export function formatMatrix4(m, precision = 4) {
    return mat4Format(m, precision);
}

/**
 * Verifica se duas matrizes 4x4 são iguais
 * @param {number[][]} a
 * @param {number[][]} b
 * @param {number} eps
 * @returns {boolean}
 */
export function equals4(a, b, eps = 1e-3) {
    return mat4Equals(a, b, eps);
}

/**
 * Normaliza vetor 3D
 * @param {number[]} v
 * @returns {number[]}
 */
export function normalize(v) {
    return vec3Normalize(v);
}

/**
 * Produto escalar 3D
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number}
 */
export function dot(a, b) {
    return vec3Dot(a, b);
}

/**
 * Produto vetorial 3D
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number[]}
 */
export function cross(a, b) {
    return vec3Cross(a, b);
}

/* ===== DECOMPOSIÇÃO 4x4 (3D) ===== */

/**
 * Decomposição de matriz 4x4: M = T × R × S
 * Retorna { translate, rotate (euler ZYX), scale, shear }
 * Assume matriz no formato coluna-major (OpenGL): T * R * S
 * @param {number[][]} m - Matriz 4x4
 * @returns {Object}
 */
export function decompose4(m) {
    // Extração de translação (última coluna)
    const tx = m[0][3];
    const ty = m[1][3];
    const tz = m[2][3];

    // Parte linear 3x3 (superior esquerda) - coluna-major
    const linear = [
        [m[0][0], m[0][1], m[0][2]],
        [m[1][0], m[1][1], m[1][2]],
        [m[2][0], m[2][1], m[2][2]]
    ];

    // Decomposição: M = R * S onde R é ortogonal, S é escala+shear
    // Para matrizes T*R*S, as colunas da parte linear são: R * scale
    // Escala = comprimento de cada coluna
    const scaleX = Math.sqrt(linear[0][0]**2 + linear[1][0]**2 + linear[2][0]**2);
    const scaleY = Math.sqrt(linear[0][1]**2 + linear[1][1]**2 + linear[2][1]**2);
    const scaleZ = Math.sqrt(linear[0][2]**2 + linear[1][2]**2 + linear[2][2]**2);

    const scale = [
        Math.max(1e-6, scaleX),
        Math.max(1e-6, scaleY),
        Math.max(1e-6, scaleZ)
    ];

    // Normalizar colunas para obter matriz de rotação (usar scale clamped para evitar div/0)
    const rotation = [
        [linear[0][0] / scale[0], linear[0][1] / scale[1], linear[0][2] / scale[2]],
        [linear[1][0] / scale[0], linear[1][1] / scale[1], linear[1][2] / scale[2]],
        [linear[2][0] / scale[0], linear[2][1] / scale[1], linear[2][2] / scale[2]]
    ];

    // Shear: componentes fora da diagonal da matriz S = R^T * M
    // Para T*R*S sem shear, S seria diagonal. Shear vem de desvios.
    const RT = transpose3x3(rotation);
    const S = multiply3x3(RT, linear);

    const shear = [
        S[0][1] / scale[1],  // xy shear
        S[0][2] / scale[2],  // xz shear
        S[1][2] / scale[2]   // yz shear
    ];

    // Converter rotação 3x3 para ângulos de Euler (ordem ZYX = yaw, pitch, roll)
    const euler = rotationMatrixToEulerZYX(rotation);

    return {
        translate: [tx, ty, tz],
        rotate: [Math.round(euler[0] * 10) / 10, Math.round(euler[1] * 10) / 10, Math.round(euler[2] * 10) / 10],
        scale: [Math.round(scale[0] * 100) / 100, Math.round(scale[1] * 100) / 100, Math.round(scale[2] * 100) / 100],
        shear: [Math.round(shear[0] * 100) / 100, Math.round(shear[1] * 100) / 100, Math.round(shear[2] * 100) / 100]
    };
}

function transpose3x3(m) {
    return [
        [m[0][0], m[1][0], m[2][0]],
        [m[0][1], m[1][1], m[2][1]],
        [m[0][2], m[1][2], m[2][2]]
    ];
}

function multiply3x3(a, b) {
    const result = [[0,0,0],[0,0,0],[0,0,0]];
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
 * Converte matriz de rotação 3x3 para ângulos de Euler ZYX (yaw, pitch, roll em graus)
 * @param {number[][]} R - Matriz 3x3 ortogonal (coluna-major)
 * @returns {[number, number, number]} [yaw, pitch, roll] em graus
 */
function rotationMatrixToEulerZYX(R) {
    // R = Rz(yaw) * Ry(pitch) * Rx(roll) em coluna-major
    // Em coluna-major: R[2][0] = -sin(pitch)
    const pitch = Math.asin(Math.max(-1, Math.min(1, -R[2][0])));

    let yaw, roll;
    const cosPitch = Math.cos(pitch);

    if (cosPitch > 1e-6) {
        // Caso normal
        yaw = Math.atan2(R[1][0], R[0][0]);
        roll = Math.atan2(R[2][1], R[2][2]);
    } else {
        // Gimbal lock (pitch = ±90°)
        yaw = Math.atan2(-R[0][1], R[1][1]);
        roll = 0;
    }

    return [
        yaw * 180 / Math.PI,   // yaw (Z)
        pitch * 180 / Math.PI,  // pitch (Y)
        roll * 180 / Math.PI    // roll (X)
    ];
}

/**
 * Compor matriz 4x4 a partir de decomposição T × R × S
 * Ordem: M = T * Rz(yaw) * Ry(pitch) * Rx(roll) * S * Shear
 * @param {Object} decomp - { translate, rotate [yaw,pitch,roll], scale, shear }
 * @returns {number[][]}
 */
export function compose4(decomp) {
    // Começar com identidade e aplicar na ordem: Shear, S, Rx, Ry, Rz, T
    let M = identity4();

    if (decomp.shear) {
        // Shear aplicado primeiro (mais à direita)
        const sh = shear3D(...decomp.shear);
        M = multiply4(sh, M);
    }

    if (decomp.scale) {
        M = multiply4(scale3D(...decomp.scale), M);
    }

    if (decomp.rotate) {
        const [yaw, pitch, roll] = decomp.rotate;
        // Ordem: Rx, depois Ry, depois Rz (aplicação right-to-left)
        M = multiply4(rotateX3D(roll), M);
        M = multiply4(rotateY3D(pitch), M);
        M = multiply4(rotateZ3D(yaw), M);
    }

    if (decomp.translate) {
        M = multiply4(translate3D(...decomp.translate), M);
    }

    return M;
}

/**
 * Matriz de shear 3D
 */
export function shear3D(shxy, shxz, shyz) {
    return [
        [1, shxy, shxz, 0],
        [0, 1, shyz, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1]
    ];
}

/**
 * Export namespace
 */
export const MatrixUtils = {
    // 2D (3x3)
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
    generateRandomMatrix,

    // 3D (4x4)
    identity4,
    translate3D,
    rotateX3D,
    rotateY3D,
    rotateZ3D,
    scale3D,
    multiply4,
    orthographic,
    perspective,
    lookAt,
    normalize,
    dot,
    cross,
    formatMatrix4,
    equals4,

    // Decomposição 4x4
    decompose4,
    compose4,
    shear3D
};