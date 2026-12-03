/* ==========================================================================
   QUESTION-GENERATOR.JS - Gerador de Questões Infinitas (Move-on)
   Gera transformações 2D proceduralmente baseadas em configuração
   ========================================================================== */

import { MatrixUtils } from './matrix-generator.js';
import { shuffleArray, generateId } from '../utils/helpers.js';

/**
 * Configuração de ranges por dificuldade
 */
const DIFFICULTY_RANGES = {
    easy: {
        translate: { min: -100, max: 100, step: 25 },      // %
        rotate: { min: -180, max: 180, step: 45 },         // graus
        scale: { min: 0.5, max: 2, step: 0.25 },           // fator
        shear: { min: -0.5, max: 0.5, step: 0.25 },
        maxTransforms: 1
    },
    medium: {
        translate: { min: -200, max: 200, step: 50 },
        rotate: { min: -360, max: 360, step: 30 },
        scale: { min: 0.25, max: 3, step: 0.25 },
        shear: { min: -1, max: 1, step: 0.5 },
        maxTransforms: 2
    },
    hard: {
        translate: { min: -300, max: 300, step: 25 },
        rotate: { min: -540, max: 540, step: 15 },
        scale: { min: 0.1, max: 4, step: 0.1 },
        shear: { min: -2, max: 2, step: 0.25 },
        maxTransforms: 3
    },
    mixed: null // Usa aleatório entre easy/medium/hard
};

/**
 * Templates de transformação por tópico
 */
const TOPIC_TEMPLATES = {
    translate: {
        weight: 1,
        generate: (ranges) => ({
            type: 'translate',
            params: [randomInRange(ranges.translate), randomInRange(ranges.translate)],
            css: `translate(${randomInRange(ranges.translate)}%, ${randomInRange(ranges.translate)}%)`,
            glsl: `translate(${randomInRange(ranges.translate)}%, ${randomInRange(ranges.translate)}%)`,
            label: 'Translação'
        })
    },
    rotate: {
        weight: 1,
        generate: (ranges) => {
            const deg = randomInRange(ranges.rotate);
            return {
                type: 'rotate',
                params: [deg],
                css: `rotate(${deg}deg)`,
                glsl: `rotate(${deg}deg)`,
                label: 'Rotação'
            };
        }
    },
    scale: {
        weight: 1,
        generate: (ranges) => {
            const sx = randomInRange(ranges.scale);
            const sy = randomInRange(ranges.scale);
            return {
                type: 'scale',
                params: [sx, sy],
                css: `scale(${sx}, ${sy})`,
                glsl: `scale(${sx}, ${sy})`,
                label: 'Escala'
            };
        }
    },
    shear: {
        weight: 0.5,
        generate: (ranges) => {
            const shx = randomInRange(ranges.shear);
            const shy = randomInRange(ranges.shear);
            return {
                type: 'shear',
                params: [shx, shy],
                css: `matrix(1, ${shy}, ${shx}, 1, 0, 0)`,
                glsl: `/* shear não é nativo OpenGL - use matrix */`,
                matrix: MatrixUtils.shear(shx, shy),
                label: 'Cisalhamento'
            };
        }
    },
    compose: {
        weight: 1.5,
        generate: (ranges, difficulty) => {
            const numTransforms = Math.min(
                difficulty.maxTransforms,
                1 + Math.floor(Math.random() * difficulty.maxTransforms)
            );

            const transforms = [];
            const cssParts = [];
            const glslParts = [];
            let combinedMatrix = MatrixUtils.identity();

            const availableTypes = ['translate', 'rotate', 'scale'];
            // Adicionar shear se dificuldade alta
            if (difficulty === DIFFICULTY_RANGES.hard) availableTypes.push('shear');

            for (let i = 0; i < numTransforms; i++) {
                const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                const t = TOPIC_TEMPLATES[type].generate(ranges);
                transforms.push(t);
                cssParts.push(t.css);
                if (t.glsl && !t.glsl.includes('não é nativo')) glslParts.push(t.glsl);

                // Compor matriz (ordem: última aplica primeiro em CSS)
                if (t.matrix) {
                    combinedMatrix = MatrixUtils.multiply(t.matrix, combinedMatrix);
                } else if (t.type === 'translate') {
                    combinedMatrix = MatrixUtils.multiply(MatrixUtils.translate(t.params[0], t.params[1]), combinedMatrix);
                } else if (t.type === 'rotate') {
                    combinedMatrix = MatrixUtils.multiply(MatrixUtils.rotate(t.params[0]), combinedMatrix);
                } else if (t.type === 'scale') {
                    combinedMatrix = MatrixUtils.multiply(MatrixUtils.scale(t.params[0], t.params[1]), combinedMatrix);
                }
            }

            return {
                type: 'compose',
                transforms,
                css: cssParts.join(' '),
                glsl: glslParts.join(' '),
                matrix: combinedMatrix,
                label: `Composição (${numTransforms})`
            };
        }
    },
    matrix: {
        weight: 0.8,
        generate: (ranges, difficulty) => {
            // Gerar uma matriz composta aleatória
            const t = TOPIC_TEMPLATES.compose.generate(ranges, difficulty);
            return {
                type: 'matrix',
                transforms: t.transforms,
                css: t.css,
                glsl: t.glsl,
                matrix: t.matrix,
                label: 'Matriz 3×3'
            };
        }
    }
};

/**
 * Gera número aleatório dentro do range com step
 */
function randomInRange(range) {
    const steps = Math.floor((range.max - range.min) / range.step) + 1;
    const stepIndex = Math.floor(Math.random() * steps);
    let value = range.min + stepIndex * range.step;
    // Arredondar para evitar floats feios
    value = Math.round(value * 100) / 100;
    return value;
}

/**
 * Seleciona tópico baseado nos pesos
 */
function selectTopic(enabledTopics, difficulty) {
    const available = enabledTopics
        .map(t => TOPIC_TEMPLATES[t])
        .filter(t => t && t.weight > 0);

    if (available.length === 0) return TOPIC_TEMPLATES.translate;

    const totalWeight = available.reduce((sum, t) => sum + t.weight, 0);
    let random = Math.random() * totalWeight;

    for (const t of available) {
        random -= t.weight;
        if (random <= 0) return t;
    }
    return available[0];
}

/**
 * Gera dica baseada na transformação
 */
function generateHint(question) {
    const { type, transforms, params } = question;

    if (type === 'translate') {
        return `💡 Translação move o objeto: translate(X%, Y%). X move horizontal, Y move vertical. Valores em % são relativos ao tamanho do objeto.`;
    }
    if (type === 'rotate') {
        return `💡 Rotação gira em torno do centro: rotate(45deg). Positivo = horário, Negativo = anti-horário.`;
    }
    if (type === 'scale') {
        return `💡 Escala redimensiona: scale(sx, sy). sx=largura, sy=altura. 1 = original, 2 = dobro, 0.5 = metade.`;
    }
    if (type === 'shear') {
        return `💡 Cisalhamento distorce: matrix(1, shy, shx, 1, 0, 0). shx inclina X, shy inclina Y.`;
    }
    if (type === 'compose' || type === 'matrix') {
        const hints = transforms.map(t => {
            if (t.type === 'translate') return `translate(${t.params[0]}%, ${t.params[1]}%)`;
            if (t.type === 'rotate') return `rotate(${t.params[0]}deg)`;
            if (t.type === 'scale') return `scale(${t.params[0]}, ${t.params[1]})`;
            return '';
        }).filter(Boolean);
        return `💡 Transformações compostas aplicam-se da direita para a esquerda (última escrita = primeira aplicada).<br><strong>Ordem:</strong> ${hints.join(' → ')}`;
    }
    return `💡 Analise o objeto alvo e compare com o original.`;
}

/**
 * Gera explicação da decomposição T×R×S
 */
function generateDecomposition(question) {
    if (!question.matrix) return null;

    const { translate, rotate, scale, shear } = MatrixUtils.decompose(question.matrix);
    const parts = [];

    if (translate) parts.push(`T(${translate[0].toFixed(2)}%, ${translate[1].toFixed(2)}%)`);
    if (rotate !== 0) parts.push(`R(${rotate.toFixed(1)}°)`);
    if (scale) parts.push(`S(${scale[0].toFixed(2)}, ${scale[1].toFixed(2)})`);
    if (shear) parts.push(`Sh(${shear[0].toFixed(2)}, ${shear[1].toFixed(2)})`);

    return parts.length > 0 ? `Decomposição: ${parts.join(' × ')}` : null;
}

/**
 * Classe principal do gerador
 */
export class QuestionGenerator {
    static generate(config) {
        const difficultyName = config.difficulty || 'medium';
        const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
        const enabledTopics = config.topics || ['translate', 'rotate', 'scale'];

        // Se mixed, escolher dificuldade aleatória
        const actualDifficulty = difficultyName === 'mixed'
            ? DIFFICULTY_RANGES[['easy', 'medium', 'hard'][Math.floor(Math.random() * 3)]]
            : difficulty;

        // Selecionar tópico
        const template = selectTopic(enabledTopics, actualDifficulty);
        const question = template.generate(actualDifficulty, difficultyName);

        // Adicionar metadados
        question.id = generateId();
        question.topic = template.type || 'translate';
        question.topicLabel = question.label;
        question.difficulty = difficultyName;
        question.hint = generateHint(question);
        question.decomposition = generateDecomposition(question);
        question.expectedOpenGL = question.glsl || question.css;

        // Para modo estático, garantir matriz
        if (!question.matrix) {
            question.matrix = this.cssToMatrix(question.css);
        }
        question.targetMatrix = question.matrix;
        question.targetCSS = question.css;

        return question;
    }

    /**
     * Converte CSS transform string para matriz 3x3
     */
    static cssToMatrix(css) {
        if (!css) return MatrixUtils.identity();

        const matrix = MatrixUtils.identity();
        const fnRegex = /(translate|rotate|scale|matrix)\(([^)]+)\)/g;
        let match;

        // CSS aplica da direita para esquerda, então coletamos e invertemos
        const transforms = [];
        while ((match = fnRegex.exec(css)) !== null) {
            const [, fn, args] = match;
            const params = args.split(',').map(s => parseFloat(s.trim()));
            transforms.unshift({ fn, params }); // unshift = inverter ordem
        }

        for (const t of transforms) {
            let m;
            switch (t.fn) {
                case 'translate':
                    // Assumir % -> converter para px relativo (100% = 1 unidade)
                    m = MatrixUtils.translate(t.params[0] / 100, t.params[1] / 100);
                    break;
                case 'rotate':
                    m = MatrixUtils.rotate(t.params[0]);
                    break;
                case 'scale':
                    m = MatrixUtils.scale(t.params[0], t.params[1]);
                    break;
                case 'matrix':
                    if (t.params.length >= 6) {
                        m = [
                            [t.params[0], t.params[2], t.params[4]],
                            [t.params[1], t.params[3], t.params[5]],
                            [0, 0, 1]
                        ];
                    }
                    break;
            }
            if (m) matrix = MatrixUtils.multiply(m, matrix);
        }

        return matrix;
    }

    /**
     * Gera lote de questões para pré-carregar
     */
    static generateBatch(config, count = 10) {
        return Array.from({ length: count }, () => this.generate(config));
    }
}

/**
 * Função de conveniência para import direto
 */
export function generateQuestion(config) {
    return QuestionGenerator.generate(config);
}