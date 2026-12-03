/* ==========================================================================
   HELPERS.JS - Utilitários Compartilhados (Move-on)
   ========================================================================== */

/**
 * Mostra um toast notification
 * @param {string} message - Mensagem
 * @param {'success'|'error'|'warning'|'info'} type - Tipo
 */
export function showToast(message, type = 'info') {
    const container = getOrCreateToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" aria-label="Fechar">×</button>
    `;
    toast.querySelector('.toast-close').addEventListener('click', () => removeToast(toast));
    container.appendChild(toast);
    setTimeout(() => removeToast(toast), 4000);
}

function getOrCreateToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    return container;
}

function removeToast(toast) {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
}

/**
 * Parse de comandos OpenGL para CSS transform
 * @param {string} input - Ex: "translate(100%, 50%) rotate(45deg) scale(1.5) shear(0.5, 0.2)"
 * @returns {string} CSS transform string
 */
export function parseOpenGL(input) {
    if (!input || typeof input !== 'string') return '';

    const cleaned = input.trim().toLowerCase().replace(/\s+/g, ' ');
    const transforms = [];

    // Regex para capturar funções
    const fnRegex = /(translate|rotate|scale|shear)\(([^)]+)\)/g;
    let match;

    while ((match = fnRegex.exec(cleaned)) !== null) {
        const [, fn, args] = match;
        const params = args.split(',').map(s => s.trim());

        switch (fn) {
            case 'translate':
                if (params.length >= 2) {
                    transforms.push(`translate(${params[0]}, ${params[1]})`);
                }
                break;
            case 'rotate':
                if (params.length >= 1) {
                    transforms.push(`rotate(${params[0]})`);
                }
                break;
            case 'scale':
                if (params.length >= 2) {
                    transforms.push(`scale(${params[0]}, ${params[1]})`);
                } else if (params.length === 1) {
                    transforms.push(`scale(${params[0]})`);
                }
                break;
            case 'shear':
                if (params.length >= 2) {
                    // shear não é nativo CSS, converter para matrix
                    const shx = parseFloat(params[0]);
                    const shy = parseFloat(params[1]);
                    transforms.push(`matrix(1, ${shy}, ${shx}, 1, 0, 0)`);
                }
                break;
        }
    }

    // Se não encontrou funções, tentar parse direto como CSS
    if (transforms.length === 0 && cleaned.includes('(')) {
        return cleaned;
    }

    return transforms.join(' ');
}

/**
 * Converte matriz 3x3 para CSS transform (aproximado)
 * @param {number[][]} matrix - Matriz 3x3
 * @returns {string}
 */
export function matrixToCSS(matrix) {
    if (!matrix || matrix.length < 3) return '';

    const a = matrix[0][0], c = matrix[0][1], tx = matrix[0][2];
    const b = matrix[1][0], d = matrix[1][1], ty = matrix[1][2];

    // Decompor em scale, rotate, translate (simplificado)
    const sx = Math.sqrt(a * a + c * c);
    const sy = Math.sqrt(b * b + d * d);
    // CSS rotate é clockwise, mas matriz usa counter-clockwise (padrão matemático)
    // Negar o ângulo para converter
    const rotate = -Math.atan2(c, a) * 180 / Math.PI;

    // Detectar se translação parece ser em % (valores pequenos < 10)
    // No Move-on, translações 2D usam % relativo ao objeto
    const usePercent = Math.abs(tx) < 10 && Math.abs(ty) < 10;
    const txStr = usePercent ? (tx * 100).toFixed(0) + '%' : tx.toFixed(2);
    const tyStr = usePercent ? (ty * 100).toFixed(0) + '%' : ty.toFixed(2);

    // Construir transform string com funções separadas (mais legível)
    const parts = [];
    if (tx !== 0 || ty !== 0) parts.push(`translate(${txStr}, ${tyStr})`);
    if (rotate !== 0) parts.push(`rotate(${rotate.toFixed(1)}deg)`);
    if (sx !== 1 || sy !== 1) parts.push(`scale(${sx.toFixed(2)}, ${sy.toFixed(2)})`);
    // Shear não é nativo CSS, seria matrix()

    return parts.length > 0 ? parts.join(' ') : `matrix(${a.toFixed(4)}, ${b.toFixed(4)}, ${c.toFixed(4)}, ${d.toFixed(4)}, ${tx.toFixed(2)}, ${ty.toFixed(2)})`;
}

/**
 * Compara duas transformações CSS com tolerância
 * @param {string} user - Transform do usuário
 * @param {string} target - Transform alvo
 * @param {number} tolerance - Tolerância (0-1)
 * @returns {boolean}
 */
export function compareTransforms(user, target, tolerance = 0.02) {
    if (!user || !target) return false;

    // Normalizar: remover espaços, lowercase
    const norm = s => s.toLowerCase().replace(/\s+/g, '').replace(/([(),])/g, '$1').replace(/,\s*/g, ',');
    const u = norm(user);
    const t = norm(target);

    if (u === t) return true;

    // Se ambos são matrix(), comparar numericamente (suporta matrix e matrix3d)
    if ((u.startsWith('matrix(') || u.startsWith('matrix3d(')) &&
        (t.startsWith('matrix(') || t.startsWith('matrix3d('))) {
        const parseMatrix = s => s.match(/[-+]?\d*\.?\d+/g).map(Number);
        const um = parseMatrix(u);
        const tm = parseMatrix(t);
        if (um.length === tm.length && (um.length === 6 || um.length === 16)) {
            return um.every((v, i) => Math.abs(v - tm[i]) < tolerance);
        }
    }

    // Se um é matrix e outro é funções, converter matrix para funções e comparar
    if ((u.startsWith('matrix(') && !t.startsWith('matrix(')) ||
        (!u.startsWith('matrix(') && t.startsWith('matrix('))) {
        return compareMatrixToFunctions(u, t, tolerance);
    }

    // Comparar funções individuais
    return compareTransformFunctions(u, t, tolerance);
}

function compareMatrixToFunctions(matrixStr, funcStr, tolerance) {
    // Parse matrix para componentes
    const parseMatrix = s => s.match(/[-+]?\d*\.?\d+/g).map(Number);
    const m = parseMatrix(matrixStr);

    if (m.length === 6) {
        // 2D matrix: [a, b, c, d, tx, ty]
        const [a, b, c, d, tx, ty] = m;

        // Extrair scale, rotate, translate da matriz
        const sx = Math.sqrt(a * a + c * c);
        const sy = Math.sqrt(b * b + d * d);
        const rotate = Math.atan2(c, a) * 180 / Math.PI;

        // Extrair funções do funcStr
        const extract = (str) => {
            const result = { translate: null, rotate: null, scale: null };
            const fnRegex = /(translate|rotate|scale)\(([^)]+)\)/g;
            let match;
            while ((match = fnRegex.exec(str)) !== null) {
                const [, fn, args] = match;
                result[fn] = args.split(',').map(parseFloat);
            }
            return result;
        };

        const fns = extract(funcStr);

        // Comparar
        if (fns.translate) {
            const [utx, uty] = fns.translate;
            if (Math.abs(utx - tx) > tolerance * Math.max(1, Math.abs(tx))) return false;
            if (Math.abs(uty - ty) > tolerance * Math.max(1, Math.abs(ty))) return false;
        }
        if (fns.rotate) {
            const [urot] = fns.rotate;
            // Normalizar ângulos
            const normAngle = (a) => ((a + 180) % 360) - 180;
            if (Math.abs(normAngle(urot) - normAngle(rotate)) > tolerance * 180) return false;
        }
        if (fns.scale) {
            const [usx, usy] = fns.scale;
            if (Math.abs(usx - sx) > tolerance * Math.max(1, Math.abs(sx))) return false;
            if (Math.abs(usy - sy) > tolerance * Math.max(1, Math.abs(sy))) return false;
        }
        return true;
    }

    return false;
}

function compareTransformFunctions(u, t, tolerance) {
    // Extrair translate, rotate, scale, shear de cada
    const extract = (str) => {
        const result = { translate: null, rotate: null, scale: null, shear: null };
        const fnRegex = /(translate|rotate|scale|shear|matrix)\(([^)]+)\)/g;
        let match;
        while ((match = fnRegex.exec(str)) !== null) {
            const [, fn, args] = match;
            if (fn === 'matrix') {
                // matrix(a, b, c, d, tx, ty) - converter para componentes
                const vals = args.split(',').map(parseFloat);
                if (vals.length === 6) {
                    const [a, b, c, d, tx, ty] = vals;
                    result.translate = [tx, ty];
                    const sx = Math.sqrt(a * a + c * c);
                    const sy = Math.sqrt(b * b + d * d);
                    result.scale = [sx, sy];
                    result.rotate = [Math.atan2(c, a) * 180 / Math.PI];
                    // Shear approximation
                    result.shear = [b / sy, c / sx];
                }
            } else {
                result[fn] = args.split(',').map(parseFloat);
            }
        }
        return result;
    };

    const uFns = extract(u);
    const tFns = extract(t);

    // Verificar cada tipo
    for (const key of ['translate', 'rotate', 'scale', 'shear']) {
        const uv = uFns[key];
        const tv = tFns[key];

        if (!uv && !tv) continue;
        if (!uv || !tv) return false;

        if (uv.length !== tv.length) return false;

        for (let i = 0; i < uv.length; i++) {
            // Normalização especial para ângulos
            if (key === 'rotate') {
                const normAngle = (a) => {
                    // Normalizar para [-180, 180]
                    let n = a % 360;
                    if (n <= -180) n += 360;
                    if (n > 180) n -= 360;
                    return n;
                };
                if (Math.abs(normAngle(uv[i]) - normAngle(tv[i])) > tolerance * 180) {
                    return false;
                }
            } else {
                if (Math.abs(uv[i] - tv[i]) > tolerance * Math.max(1, Math.abs(tv[i]))) {
                    return false;
                }
            }
        }
    }

    return true;
}

/**
 * Gera ID único simples
 */
export function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

/**
 * Debounce
 */
export function debounce(fn, delay) {
    let timeoutId;
    return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), delay);
    };
}

/**
 * Formata tempo em ms para string legível
 */
export function formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}h ${m % 60}m`;
    if (m > 0) return `${m}m ${s % 60}s`;
    return `${s}s`;
}

/**
 * Clamp value between min and max
 */
export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation
 */
export function lerp(a, b, t) {
    return a + (b - a) * t;
}

/**
 * Deep clone
 */
export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Shuffle array in place (Fisher-Yates)
 */
export function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

/**
 * Escapa HTML para prevenir XSS
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}