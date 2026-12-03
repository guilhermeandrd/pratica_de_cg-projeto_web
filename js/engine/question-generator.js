/* ==========================================================================
   QUESTION-GENERATOR.JS - Gerador de Questões Infinitas (Move-on)
   Gera questões de CG proceduralmente baseadas em configuração
   Tópicos: Transformações 2D/3D, Matrizes, Projeção, Câmera, Iluminação, Sombras
   ========================================================================== */

import { MatrixUtils } from './matrix-generator.js';
import { shuffleArray, generateId } from '../utils/helpers.js';

/**
 * Configuração de ranges por dificuldade
 */
const DIFFICULTY_RANGES = {
    easy: {
        // Transformações 2D
        translate: { min: -100, max: 100, step: 25 },
        rotate: { min: -180, max: 180, step: 45 },
        scale: { min: 0.5, max: 2, step: 0.25 },
        shear: { min: -0.5, max: 0.5, step: 0.25 },

        // Matrizes
        matrix2dValues: { min: -2, max: 2, step: 0.5 },
        matrix3dValues: { min: -1, max: 1, step: 0.5 },

        // Projeção
        ortho: { left: -10, right: 10, bottom: -10, top: 10, near: 0.1, far: 100 },
        perspective: { fov: 45, aspect: 16/9, near: 0.1, far: 100 },

        // Câmera
        lookat: { eye: 5, center: 0, up: 1 },

        // Iluminação
        phong: { ka: 0.2, kd: 0.7, ks: 0.5, shininess: 32 },
        lightPos: { min: -10, max: 10, step: 2 },

        maxTransforms: 1,
        maxLights: 1
    },
    medium: {
        translate: { min: -200, max: 200, step: 50 },
        rotate: { min: -360, max: 360, step: 30 },
        scale: { min: 0.25, max: 3, step: 0.25 },
        shear: { min: -1, max: 1, step: 0.5 },

        matrix2dValues: { min: -3, max: 3, step: 0.5 },
        matrix3dValues: { min: -2, max: 2, step: 0.5 },

        ortho: { left: -20, right: 20, bottom: -20, top: 20, near: 0.01, far: 200 },
        perspective: { fov: 60, aspect: 16/9, near: 0.01, far: 200 },

        lookat: { eye: 10, center: 0, up: 1 },

        phong: { ka: 0.1, kd: 0.8, ks: 0.6, shininess: 64 },
        lightPos: { min: -20, max: 20, step: 5 },

        maxTransforms: 2,
        maxLights: 2
    },
    hard: {
        translate: { min: -300, max: 300, step: 25 },
        rotate: { min: -540, max: 540, step: 15 },
        scale: { min: 0.1, max: 4, step: 0.1 },
        shear: { min: -2, max: 2, step: 0.25 },

        matrix2dValues: { min: -5, max: 5, step: 0.25 },
        matrix3dValues: { min: -3, max: 3, step: 0.25 },

        ortho: { left: -50, right: 50, bottom: -50, top: 50, near: 0.001, far: 1000 },
        perspective: { fov: 90, aspect: 16/9, near: 0.001, far: 1000 },

        lookat: { eye: 20, center: 0, up: 1 },

        phong: { ka: 0.05, kd: 0.9, ks: 0.8, shininess: 128 },
        lightPos: { min: -50, max: 50, step: 10 },

        maxTransforms: 3,
        maxLights: 3
    },
    mixed: null
};

/**
 * Templates de questão por tópico
 * Cada template retorna: { type, params, css/glsl/formula, matrix/values, label, hint, decomposition }
 */
const TOPIC_TEMPLATES = {

    // ===== TRANSFORMAÇÕES 2D (TELA ANIMADA) =====
    translate: {
        weight: 1.2,
        screenType: 'animated',
        category: 'transform2d',
        generate: (ranges) => {
            const tx = randomInRange(ranges.translate);
            const ty = randomInRange(ranges.translate);
            return {
                type: 'translate',
                params: [tx, ty],
                css: `translate(${tx}%, ${ty}%)`,
                glsl: `translate(${tx}%, ${ty}%)`,
                matrix: MatrixUtils.translate(tx / 100, ty / 100),
                label: 'Translação 2D',
                topicLabel: 'Translação 2D',
                hint: '💡 Translação move o objeto: translate(X%, Y%). X move horizontal, Y move vertical. Valores em % são relativos ao tamanho do objeto.',
                decomposition: `T(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`
            };
        }
    },

    rotate: {
        weight: 1.2,
        screenType: 'animated',
        category: 'transform2d',
        generate: (ranges) => {
            const deg = randomInRange(ranges.rotate);
            return {
                type: 'rotate',
                params: [deg],
                css: `rotate(${deg}deg)`,
                glsl: `rotate(${deg}deg)`,
                matrix: MatrixUtils.rotate(deg),
                label: 'Rotação 2D',
                topicLabel: 'Rotação 2D',
                hint: '💡 Rotação gira em torno do centro: rotate(45deg). Positivo = horário, Negativo = anti-horário.',
                decomposition: `R(${deg.toFixed(1)}°)`
            };
        }
    },

    scale: {
        weight: 1.2,
        screenType: 'animated',
        category: 'transform2d',
        generate: (ranges) => {
            const sx = randomInRange(ranges.scale);
            const sy = randomInRange(ranges.scale);
            return {
                type: 'scale',
                params: [sx, sy],
                css: `scale(${sx}, ${sy})`,
                glsl: `scale(${sx}, ${sy})`,
                matrix: MatrixUtils.scale(sx, sy),
                label: 'Escala 2D',
                topicLabel: 'Escala 2D',
                hint: '💡 Escala redimensiona: scale(sx, sy). sx=largura, sy=altura. 1 = original, 2 = dobro, 0.5 = metade.',
                decomposition: `S(${sx.toFixed(2)}, ${sy.toFixed(2)})`
            };
        }
    },

    shear: {
        weight: 0.8,
        screenType: 'animated',
        category: 'transform2d',
        generate: (ranges) => {
            const shx = randomInRange(ranges.shear);
            const shy = randomInRange(ranges.shear);
            return {
                type: 'shear',
                params: [shx, shy],
                css: `matrix(1, ${shy}, ${shx}, 1, 0, 0)`,
                glsl: `/* shear não é nativo OpenGL - use matrix */`,
                matrix: MatrixUtils.shear(shx, shy),
                label: 'Cisalhamento 2D',
                topicLabel: 'Cisalhamento (Shear)',
                hint: '💡 Cisalhamento distorce: matrix(1, shy, shx, 1, 0, 0). shx inclina X, shy inclina Y.',
                decomposition: `Sh(${shx.toFixed(2)}, ${shy.toFixed(2)})`
            };
        }
    },

    compose: {
        weight: 1.5,
        screenType: 'animated',
        category: 'transform2d',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const numTransforms = Math.min(
                difficulty.maxTransforms,
                1 + Math.floor(Math.random() * difficulty.maxTransforms)
            );

            const transforms = [];
            const cssParts = [];
            const glslParts = [];
            let combinedMatrix = MatrixUtils.identity();

            const availableTypes = ['translate', 'rotate', 'scale'];
            if (difficultyName === 'hard' || difficultyName === 'mixed') availableTypes.push('shear');

            for (let i = 0; i < numTransforms; i++) {
                const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                const t = TOPIC_TEMPLATES[type].generate(ranges);
                transforms.push(t);
                cssParts.push(t.css);
                if (t.glsl && !t.glsl.includes('não é nativo')) glslParts.push(t.glsl);

                if (t.matrix) {
                    combinedMatrix = MatrixUtils.multiply(t.matrix, combinedMatrix);
                }
            }

            const decomp = MatrixUtils.decompose(combinedMatrix);
            const parts = [];
            if (decomp.translate) parts.push(`T(${decomp.translate[0].toFixed(2)}%, ${decomp.translate[1].toFixed(2)}%)`);
            if (decomp.rotate !== 0) parts.push(`R(${decomp.rotate.toFixed(1)}°)`);
            if (decomp.scale) parts.push(`S(${decomp.scale[0].toFixed(2)}, ${decomp.scale[1].toFixed(2)})`);
            if (decomp.shear) parts.push(`Sh(${decomp.shear[0].toFixed(2)}, ${decomp.shear[1].toFixed(2)})`);

            return {
                type: 'compose',
                transforms,
                css: cssParts.join(' '),
                glsl: glslParts.join(' '),
                matrix: combinedMatrix,
                label: `Composição 2D (${numTransforms})`,
                topicLabel: 'Composição (ordem importa)',
                hint: `💡 Transformações compostas aplicam-se da direita para a esquerda (última escrita = primeira aplicada).<br><strong>Ordem:</strong> ${transforms.map(t => `${t.type}(${t.params.join(', ')})`).join(' → ')}`,
                decomposition: parts.length > 0 ? `Decomposição: ${parts.join(' × ')}` : null
            };
        }
    },

    // ===== MATRIZES (TELA ESTÁTICA) =====
    matrix2d: {
        weight: 1.3,
        screenType: 'static',
        category: 'matrix',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            // Gerar matriz composta aleatória 3x3
            const composeTemplate = TOPIC_TEMPLATES.compose.generate(ranges, difficultyName);
            const matrix = composeTemplate.matrix;

            // Adicionar algum ruído para variar
            const m = [
                [matrix[0][0], matrix[0][1], matrix[0][2]],
                [matrix[1][0], matrix[1][1], matrix[1][2]],
                [0, 0, 1]
            ];

            const decomp = MatrixUtils.decompose(m);
            const parts = [];
            if (decomp.translate) parts.push(`T(${decomp.translate[0].toFixed(2)}, ${decomp.translate[1].toFixed(2)})`);
            if (decomp.rotate !== 0) parts.push(`R(${decomp.rotate.toFixed(1)}°)`);
            if (decomp.scale) parts.push(`S(${decomp.scale[0].toFixed(2)}, ${decomp.scale[1].toFixed(2)})`);
            if (decomp.shear) parts.push(`Sh(${decomp.shear[0].toFixed(2)}, ${decomp.shear[1].toFixed(2)})`);

            return {
                type: 'matrix2d',
                matrix: m,
                targetMatrix: m,
                label: 'Matriz 3×3 (2D)',
                topicLabel: 'Matrizes Homogêneas 3×3',
                hint: '💡 Matriz homogênea 2D: [a c tx; b d ty; 0 0 1]. a,d=escalas; b,c=shear/rotação; tx,ty=translação.',
                decomposition: parts.length > 0 ? `Decomposição: ${parts.join(' × ')}` : null,
                expectedOpenGL: MatrixUtils.formatMatrix(m)
            };
        }
    },

    matrix3d: {
        weight: 0.8,
        screenType: 'static',
        category: 'matrix',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const valRange = difficulty.matrix3dValues;

            // Gerar matriz 4x4 composta: T × R × S
            const tx = randomInRange(valRange) * 5;
            const ty = randomInRange(valRange) * 5;
            const tz = randomInRange(valRange) * 5;

            const rx = randomInRange({ min: -180, max: 180, step: 15 });
            const ry = randomInRange({ min: -180, max: 180, step: 15 });
            const rz = randomInRange({ min: -180, max: 180, step: 15 });

            const sx = 1 + randomInRange(valRange);
            const sy = 1 + randomInRange(valRange);
            const sz = 1 + randomInRange(valRange);

            // Construir matrizes individuais
            const T = MatrixUtils.translate3D(tx, ty, tz);
            const Rx = MatrixUtils.rotateX3D(rx);
            const Ry = MatrixUtils.rotateY3D(ry);
            const Rz = MatrixUtils.rotateZ3D(rz);
            const S = MatrixUtils.scale3D(sx, sy, sz);

            // Compor: T × Rz × Ry × Rx × S (ordem típica OpenGL)
            let M = MatrixUtils.identity4();
            M = MatrixUtils.multiply4(M, T);
            M = MatrixUtils.multiply4(M, Rz);
            M = MatrixUtils.multiply4(M, Ry);
            M = MatrixUtils.multiply4(M, Rx);
            M = MatrixUtils.multiply4(M, S);

            // Usar nova decomposição 4x4
            const decomp4 = MatrixUtils.decompose4(M);

            return {
                type: 'matrix3d',
                matrix: M,
                targetMatrix: M,
                label: 'Matriz 4×4 (3D)',
                topicLabel: 'Matrizes 4×4 (3D)',
                hint: '💡 Matriz 4×4 coluna-major: T × R × S. Última linha sempre [0 0 0 1]. Rotação: Z → Y → X (Euler). Decomposição via polar decomposition.',
                decomposition: `T(${decomp4.translate.map(v => v.toFixed(2)).join(', ')}) × R(${decomp4.rotate.map(v => v.toFixed(1)).join(', ')}°) × S(${decomp4.scale.map(v => v.toFixed(2)).join(', ')})${decomp4.shear.some(v => v !== 0) ? ' × Sh(' + decomp4.shear.map(v => v.toFixed(2)).join(', ') + ')' : ''}`,
                expectedOpenGL: MatrixUtils.formatMatrix4(M)
            };
        }
    },

    'coordinate-systems': {
        weight: 0.7,
        screenType: 'static',
        category: 'matrix',
        generate: (ranges, difficultyName) => {
            // Questão sobre transformação entre espaços de coordenadas
            const spaces = ['Local→Mundo', 'Mundo→Câmera', 'Câmera→Clip', 'Clip→NDC', 'NDC→Tela'];
            const space = spaces[Math.floor(Math.random() * spaces.length)];

            const matrices = {
                'Local→Mundo': { name: 'Model Matrix', desc: 'Transforma vértices do espaço local para mundo' },
                'Mundo→Câmera': { name: 'View Matrix', desc: 'Transforma mundo para espaço da câmera (LookAt)' },
                'Câmera→Clip': { name: 'Projection Matrix', desc: 'Perspectiva ou Ortográfica para Clip Space' },
                'Clip→NDC': { name: 'Perspective Divide', desc: 'Divide xyz por w: (x/w, y/w, z/w)' },
                'NDC→Tela': { name: 'Viewport Transform', desc: 'NDC [-1,1] → pixels [0,width]×[0,height]' }
            };

            const info = matrices[space];

            return {
                type: 'coordinate-systems',
                space,
                label: `Espaços: ${space}`,
                topicLabel: 'Sistemas de Coordenadas',
                hint: `💡 ${info.desc}. Pipeline: Local → Mundo → Câmera → Clip → NDC → Tela. MVP = Projection × View × Model.`,
                decomposition: info.name,
                expectedAnswer: info.name,
                isTheory: true
            };
        }
    },

    // ===== PROJEÇÃO (TELA ESTÁTICA) =====
    'projection-ortho': {
        weight: 1,
        screenType: 'static',
        category: 'projection',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const o = difficulty.ortho;

            // Variação
            const left = o.left + randomInRange({ min: -5, max: 5, step: 1 });
            const right = o.right + randomInRange({ min: -5, max: 5, step: 1 });
            const bottom = o.bottom + randomInRange({ min: -5, max: 5, step: 1 });
            const top = o.top + randomInRange({ min: -5, max: 5, step: 1 });
            const near = Math.max(0.01, o.near + randomInRange({ min: -0.5, max: 0.5, step: 0.1 }));
            const far = o.far + randomInRange({ min: -10, max: 50, step: 5 });

            // Matriz ortográfica
            const matrix = MatrixUtils.orthographic(left, right, bottom, top, near, far);
            const decomp4 = MatrixUtils.decompose4(matrix);

            return {
                type: 'projection-ortho',
                params: { left, right, bottom, top, near, far },
                matrix,
                targetMatrix: matrix,
                label: 'Projeção Ortográfica',
                topicLabel: 'Projeção Ortográfica',
                hint: `💡 Ortográfica: preserva paralelas. Matriz 4×4: diagonais 2/(r-l), 2/(t-b), -2/(f-n). Translação: -(r+l)/(r-l), -(t+b)/(t-b), -(f+n)/(f-n).`,
                decomposition: `T(${decomp4.translate.map(v => v.toFixed(2)).join(', ')}) × S(${decomp4.scale.map(v => v.toFixed(2)).join(', ')})  // Ortográfica = escala + translação`,
                expectedOpenGL: MatrixUtils.formatMatrix4(matrix)
            };
        }
    },

    'projection-perspective': {
        weight: 1.2,
        screenType: 'static',
        category: 'projection',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const p = difficulty.perspective;

            const fov = p.fov + randomInRange({ min: -15, max: 30, step: 5 });
            const aspect = p.aspect;
            const near = Math.max(0.01, p.near + randomInRange({ min: -0.5, max: 0.5, step: 0.1 }));
            const far = p.far + randomInRange({ min: -10, max: 100, step: 10 });

            const matrix = MatrixUtils.perspective(fov, aspect, near, far);
            const decomp4 = MatrixUtils.decompose4(matrix);

            return {
                type: 'projection-perspective',
                params: { fov, aspect, near, far },
                matrix,
                targetMatrix: matrix,
                label: 'Projeção Perspectiva',
                topicLabel: 'Projeção Perspectiva',
                hint: `💡 Perspectiva: objetos distantes menores. fovy em graus, aspect = width/height. Matriz: cot(fov/2)/aspect, cot(fov/2), 0, 0; 0, 0, -(f+n)/(f-n), -2fn/(f-n); 0, 0, -1, 0.`,
                decomposition: `T(${decomp4.translate.map(v => v.toFixed(2)).join(', ')}) × S(${decomp4.scale.map(v => v.toFixed(2)).join(', ')}) × R(${decomp4.rotate.map(v => v.toFixed(1)).join(', ')}°)  // Perspectiva tem componente de rotação implícita`,
                expectedOpenGL: MatrixUtils.formatMatrix4(matrix)
            };
        }
    },

    'view-frustum': {
        weight: 0.7,
        screenType: 'static',
        category: 'projection',
        generate: (ranges, difficultyName) => {
            // Questão teórica sobre frustum culling
            const topics = [
                { q: 'Planos do frustum', a: '6 planos: left, right, bottom, top, near, far. Equação: ax + by + cz + d = 0', hint: '💡 Frustum = 6 planos. Em clip space: x=±w, y=±w, z=±w (ou 0≤z≤w). Extrair da MVP: Left = col4 + col1, Right = col4 - col1, Bottom = col4 + col2, Top = col4 - col2, Near = col3, Far = col4 - col3. Normalizar planos!' },
                { q: 'Teste AABB vs Frustum', a: 'Testar 8 vértices da AABB contra os 6 planos. Se todos fora de um plano → cull. Se intersecta → render.', hint: '💡 AABB test: para cada plano, classificar 8 cantos (dot(plane, corner) + d). Se todos < 0 → fora (cull). Se algum > 0 e algum < 0 → intersecta. Otimização: testar só vértice "mais positivo" e "mais negativo" por plano.' },
                { q: 'Extração de planos da MVP', a: 'Planos = linhas da MVP combinadas: Left = col4 + col1, Right = col4 - col1, etc.', hint: '💡 Extração: MVP = Proj × View. Planos em world space = linhas da MVP (col-major: colunas!). Left = C4 + C1, Right = C4 - C1, Bottom = C4 + C2, Top = C4 - C2, Near = C3, Far = C4 - C3. Normalizar: div por sqrt(a²+b²+c²).' }
            ];
            const topic = topics[Math.floor(Math.random() * topics.length)];

            return {
                type: 'view-frustum',
                question: topic.q,
                answer: topic.a,
                label: `Frustum: ${topic.q}`,
                topicLabel: 'View Frustum / Culling',
                hint: topic.hint,
                isTheory: true,
                expectedAnswer: topic.a
            };
        }
    },

    'camera-lookat': {
        weight: 1,
        screenType: 'static',
        category: 'camera',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const l = difficulty.lookat;

            const eye = [
                randomInRange({ min: -l.eye, max: l.eye, step: 1 }),
                randomInRange({ min: -l.eye, max: l.eye, step: 1 }),
                randomInRange({ min: 1, max: l.eye * 2, step: 1 })
            ];
            const center = [0, 0, 0];
            const up = [0, 1, 0];

            const matrix = MatrixUtils.lookAt(eye, center, up);
            const decomp4 = MatrixUtils.decompose4(matrix);

            return {
                type: 'camera-lookat',
                params: { eye, center, up },
                matrix,
                targetMatrix: matrix,
                label: 'Camera LookAt',
                topicLabel: 'Camera LookAt',
                hint: `💡 LookAt(eye, center, up): f = normalize(center - eye), s = normalize(cross(f, up)), u = cross(s, f). View = [s.x u.x -f.x 0; s.y u.y -f.y 0; s.z u.z -f.z 0; -dot(s,eye) -dot(u,eye) dot(f,eye) 1].`,
                decomposition: `T(${decomp4.translate.map(v => v.toFixed(2)).join(', ')}) × R(${decomp4.rotate.map(v => v.toFixed(1)).join(', ')}°) × S(${decomp4.scale.map(v => v.toFixed(2)).join(', ')})`,
                expectedOpenGL: MatrixUtils.formatMatrix4(matrix)
            };
        }
    },

    // ===== ILUMINAÇÃO (TELA ESTÁTICA) =====
    'lighting-phong': {
        weight: 1.2,
        screenType: 'static',
        category: 'lighting',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const p = difficulty.phong;
            const lp = difficulty.lightPos;

            const ka = p.ka + randomInRange({ min: -0.1, max: 0.2, step: 0.05 });
            const kd = Math.max(0, Math.min(1, p.kd + randomInRange({ min: -0.2, max: 0.2, step: 0.05 })));
            const ks = Math.max(0, Math.min(1, p.ks + randomInRange({ min: -0.2, max: 0.2, step: 0.05 })));
            const shininess = Math.max(1, p.shininess * (1 + randomInRange({ min: -0.5, max: 1, step: 0.25 })));

            const lightPos = [
                randomInRange(lp),
                randomInRange(lp),
                randomInRange({ min: 1, max: lp.max, step: 2 })
            ];

            const viewPos = [0, 0, 5];
            const normal = [0, 0, 1];
            const lightDir = MatrixUtils.normalize([
                lightPos[0] - 0,
                lightPos[1] - 0,
                lightPos[2] - 0
            ]);
            const viewDir = MatrixUtils.normalize([0, 0, -1]);
            const halfDir = MatrixUtils.normalize([
                lightDir[0] + viewDir[0],
                lightDir[1] + viewDir[1],
                lightDir[2] + viewDir[2]
            ]);

            // Cálculo Phong
            const NdotL = Math.max(0, MatrixUtils.dot(normal, lightDir));
            const NdotH = Math.max(0, MatrixUtils.dot(normal, halfDir));
            const ambient = ka;
            const diffuse = kd * NdotL;
            const specular = ks * Math.pow(NdotH, shininess);
            const intensity = ambient + diffuse + specular;

            return {
                type: 'lighting-phong',
                params: { ka, kd, ks, shininess, lightPos, normal },
                calculated: { ambient, diffuse, specular, intensity, NdotL, NdotH },
                label: 'Modelo de Phong',
                topicLabel: 'Modelo de Phong',
                hint: `💡 Phong: I = ka*Ia + kd*Id*max(0,N·L) + ks*Is*max(0,R·V)^shininess. R = reflect(-L, N) = 2(N·L)N - L. Blinn-Phong usa H = normalize(L+V) no lugar de R. Mais eficiente, evita reflect(). Especular: shininess alto = highlight pequeno/brilhante.`,
                decomposition: `ka=${ka.toFixed(2)} kd=${kd.toFixed(2)} ks=${ks.toFixed(2)} sh=${shininess.toFixed(0)} L=(${lightPos.map(v=>v.toFixed(1)).join(',')}) N·L=${NdotL.toFixed(3)} N·H=${NdotH.toFixed(3)}`,
                isCalculation: true,
                expectedAnswer: intensity.toFixed(4)
            };
        }
    },

    'lighting-blinn-phong': {
        weight: 1,
        screenType: 'static',
        category: 'lighting',
        generate: (ranges, difficultyName) => {
            const difficulty = DIFFICULTY_RANGES[difficultyName] || DIFFICULTY_RANGES.medium;
            const p = difficulty.phong;
            const lp = difficulty.lightPos;

            const ka = Math.max(0, p.ka + randomInRange({ min: -0.1, max: 0.2, step: 0.05 }));
            const kd = Math.max(0, Math.min(1, p.kd + randomInRange({ min: -0.2, max: 0.2, step: 0.05 })));
            const ks = Math.max(0, Math.min(1, p.ks + randomInRange({ min: -0.2, max: 0.2, step: 0.05 })));
            const shininess = Math.max(1, p.shininess * (1 + randomInRange({ min: -0.5, max: 1, step: 0.25 })));

            const lightPos = [
                randomInRange(lp),
                randomInRange(lp),
                randomInRange({ min: 1, max: lp.max, step: 2 })
            ];

            const normal = [0, 0, 1];
            const viewPos = [0, 0, 5];
            const fragPos = [0, 0, 0];

            const lightDir = MatrixUtils.normalize([
                lightPos[0] - fragPos[0],
                lightPos[1] - fragPos[1],
                lightPos[2] - fragPos[2]
            ]);
            const viewDir = MatrixUtils.normalize([
                viewPos[0] - fragPos[0],
                viewPos[1] - fragPos[1],
                viewPos[2] - fragPos[2]
            ]);
            const halfDir = MatrixUtils.normalize([
                lightDir[0] + viewDir[0],
                lightDir[1] + viewDir[1],
                lightDir[2] + viewDir[2]
            ]);

            const NdotL = Math.max(0, MatrixUtils.dot(normal, lightDir));
            const NdotH = Math.max(0, MatrixUtils.dot(normal, halfDir));
            const ambient = ka;
            const diffuse = kd * NdotL;
            const specular = ks * Math.pow(NdotH, shininess);
            const intensity = ambient + diffuse + specular;

            return {
                type: 'lighting-blinn-phong',
                params: { ka, kd, ks, shininess, lightPos, normal, viewPos },
                calculated: { ambient, diffuse, specular, intensity, NdotL, NdotH },
                label: 'Blinn-Phong',
                topicLabel: 'Blinn-Phong',
                hint: `💡 Blinn-Phong: H = normalize(L+V) substitui R = reflect(-L,N). Vantagens: 1) Sem reflect() = mais rápido. 2) H mais estável em grazing angles (Phong tem artefato "shape" em ângulos rasos). 3) Mesma fórmula: ks*(N·H)^shininess. N·H ≈ N·R para shininess alto.`,
                decomposition: `Blinn-Phong: ka=${ka.toFixed(2)} kd=${kd.toFixed(2)} ks=${ks.toFixed(2)} sh=${shininess.toFixed(0)} N·L=${NdotL.toFixed(3)} N·H=${NdotH.toFixed(3)}`,
                isCalculation: true,
                expectedAnswer: intensity.toFixed(4)
            };
        }
    },

    'lighting-pbr': {
        weight: 0.6,
        screenType: 'static',
        category: 'lighting',
        generate: (ranges, difficultyName) => {
            // Questão teórica/semi-cálculo sobre PBR
            const topics = [
                { q: 'BRDF de Cook-Torrance', a: 'f(l,v) = (D*F*G) / (4*(n·l)*(n·v)). D=Distribution (GGX), F=Fresnel (Schlick), G=Geometry (Smith).', hint: '💡 Cook-Torrance: D (Normal Distribution - GGX/Trowbridge-Reitz), F (Fresnel - Schlick approx), G (Geometry - Smith). GGX D = α²/(π((n·h)²(α²-1)+1)²).' },
                { q: 'Metallic workflow', a: 'Metallic=0 → dielectric (F0=0.04). Metallic=1 → metal (F0=albedo). BaseColor = albedo*(1-metallic) para dieletricos.', hint: '💡 Metallic workflow: dielectric F0=0.04 (4% reflectância), metal F0=baseColor. Non-metals têm Fresnel fraco em normal, forte em grazing. Metals têm cor no specular.' },
                { q: 'Roughness', a: 'Controla microfacet distribution. Roughness=0 → espelho perfeito. Roughness=1 → totalmente difuso. GGX α = roughness².', hint: '💡 Roughness mapeia para α (alpha) no GGX: α = roughness². Baixo roughness = highlights nítidos. Alto = espalhamento amplo. Remap perceptual: roughness² ajuda distribuição visual uniforme.' },
                { q: 'Fresnel (Schlick)', a: 'F = F0 + (1-F0)(1 - n·h)⁵. Aproximação barata de Fresnel exato. F0 = 0.04 para dieletricos, albedo para metals.', hint: '💡 Schlick: F = F0 + (1-F0)(1-cosθ)⁵. Em normal incidence (θ=0): F=F0. Em grazing (θ→90°): F→1. Metals usam F0 colorido. Dieletricos usam F0=0.04 escalar.' }
            ];
            const topic = topics[Math.floor(Math.random() * topics.length)];

            return {
                type: 'lighting-pbr',
                question: topic.q,
                answer: topic.a,
                label: `PBR: ${topic.q}`,
                topicLabel: 'PBR Básico',
                hint: topic.hint,
                isTheory: true,
                expectedAnswer: topic.a
            };
        }
    },

    // ===== SOMBRAS (TELA ESTÁTICA) =====
    'shadows-basic': {
        weight: 0.8,
        screenType: 'static',
        category: 'shadows',
        generate: (ranges, difficultyName) => {
            const topics = [
                { q: 'Shadow Mapping - Passo 1', a: 'Render da luz: depth buffer (shadow map). Guardar apenas profundidade (z) no texture.', hint: '💡 Pass 1: render scene da perspectiva da luz. Vertex shader: MVP_light. Fragment: escrever depth (gl_FragDepth). Texture: depth component (GL_DEPTH_COMPONENT24/32). Sem color output!' },
                { q: 'Shadow Mapping - Passo 2', a: 'Render da câmera: projetar fragment na luz (light space), comparar depth com shadow map.', hint: '💡 Pass 2: vertex shader = MVP_camera normal. Fragment: calcular lightSpacePos = MVP_light * worldPos. Project: uv = lightSpacePos.xy / lightSpacePos.w * 0.5 + 0.5. Sample shadowMap(uv). Compare: currentDepth > shadowDepth + bias → em sombra.' },
                { q: 'PCF (Percentage Closer Filtering)', a: 'Amostrar vizinhança no shadow map, média dos testes de profundidade. Suaviza bordas (acne/banding).', hint: '💡 PCF: para cada fragment, amostrar N×N vizinhos no shadow map (ex: 3×3, 5×5). shadow = média(comparisons). Poisson disk ou rotated grid para melhor qualidade. Hardware PCF (GL_COMPARE_R_TO_TEXTURE) mais rápido!' },
                { q: 'Shadow Acne', a: 'Auto-sombra por precisão finita. Solução: bias (constante ou slope-scaled: bias = max(0.005, slope * tan(θ))).', hint: '💡 Acne: z-fighting entre surface depth e shadow map depth. Constante bias = 0.005. Slope-scaled: bias = max(constant, slope * tan(θ)) onde slope = dZ/dx,dy. glPolygonOffset(factor, units) aplica automaticamente!' },
                { q: 'Peter Panning', a: 'Objetos flutuam devido a bias excessivo. Solução: glPolygonOffset ou front-face culling no pass da luz.', hint: '💡 Peter Panning: bias muito grande "empurra" sombra para longe da geometria. Front-face culling no pass da luz = render back faces no shadow map → evita acne sem bias grande! Mas: falha em geometria fina (single-faced).' }
            ];
            const topic = topics[Math.floor(Math.random() * topics.length)];

            return {
                type: 'shadows-basic',
                question: topic.q,
                answer: topic.a,
                label: `Sombras: ${topic.q}`,
                topicLabel: 'Sombras Básicas',
                hint: topic.hint,
                isTheory: true,
                expectedAnswer: topic.a
            };
        }
    },

    'shadows-advanced': {
        weight: 0.5,
        screenType: 'static',
        category: 'shadows',
        generate: (ranges, difficultyName) => {
            const topics = [
                { q: 'CSM (Cascaded Shadow Maps)', a: 'Dividir view frustum em cascatas (near→far). Cada cascata tem seu shadow map com resolução adaptada. Transição suave entre cascatas.', hint: '💡 CSM: frustum dividido em N cascatas (ex: 4). Cada cascata = shadow map próprio. Near cascata = alta resolução/área pequena. Far = baixa resolução/área grande. Split scheme: uniform, logarithmic, practical (blend). Transição: blend entre cascatas adjacentes.' },
                { q: 'VSM (Variance Shadow Maps)', a: 'Guardar depth e depth² no shadow map. Usar Chebyshev inequality para soft shadows sem PCF. Requer float texture, tem light bleeding.', hint: '💡 VSM: armazena moments (M1=depth, M2=depth²) em RG/float texture. P_max = (μ²)/(μ²+σ²) via Chebyshev. σ² = M2 - M1². Soft shadows sem PCF! Problema: light bleeding (p_max > 0 mesmo em shadow). Fix: clamping, light bleeding reduction.' },
                { q: 'ESM (Exponential Shadow Maps)', a: 'Shadow test: exp(-c * (receiver - occluder)). c controla suavidade. Mais barato que VSM, menos bleeding.', hint: '💡 ESM: shadow = exp(-c * (z_receiver - z_occluder)). c = constante positiva (~80-200). Single component texture (depth). Sem bleeding como VSM! Mas: precisa c tuning, pode ter "light leaking" em grazing angles. c maior = sombras mais duras.' },
                { q: 'PCSS (Percentage Closer Soft Shadows)', a: 'Penumbra cresce com distância do occluder. PCSS: blocker search → penumbra size → PCF adaptativo.', hint: '💡 PCSS: 1) Blocker search: amostrar vizinhança no shadow map, achar blockers médios. 2) Penumbra size = (z_receiver - z_blocker_avg) * light_size / z_blocker_avg. 3) PCF com kernel size = penumbra. Resultado: contact hardening shadows fisicamente plausíveis!' }
            ];
            const topic = topics[Math.floor(Math.random() * topics.length)];

            return {
                type: 'shadows-advanced',
                question: topic.q,
                answer: topic.a,
                label: `Sombras Avançadas: ${topic.q}`,
                topicLabel: 'Sombras Avançadas',
                hint: topic.hint,
                isTheory: true,
                expectedAnswer: topic.a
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
    value = Math.round(value * 100) / 100;
    return value;
}

/**
 * Seleciona tópico baseado nos pesos e tópicos habilitados
 * Retorna { template, topicKey }
 */
function selectTopic(enabledTopics, difficulty) {
    const available = enabledTopics
        .map(t => ({ key: t, template: TOPIC_TEMPLATES[t] }))
        .filter(t => t.template && t.template.weight > 0);

    if (available.length === 0) return { key: 'translate', template: TOPIC_TEMPLATES.translate };

    const totalWeight = available.reduce((sum, t) => sum + t.template.weight, 0);
    let random = Math.random() * totalWeight;

    for (const t of available) {
        random -= t.template.weight;
        if (random <= 0) return t;
    }
    return available[0];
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
        const { key: topicKey, template } = selectTopic(enabledTopics, actualDifficulty);
        const question = template.generate(actualDifficulty, difficultyName);

        // Adicionar metadados
        question.id = generateId();
        question.topic = topicKey;
        question.topicLabel = question.topicLabel || question.label;
        question.difficulty = difficultyName;
        question.screenType = template.screenType || 'animated';
        question.category = template.category || 'transform2d';

        // Garantir hint e decomposition
        if (!question.hint) {
            question.hint = '💡 Analise o enunciado e aplique os conceitos estudados.';
        }
        if (!question.decomposition && question.matrix) {
            const decomp = MatrixUtils.decompose(question.matrix);
            const parts = [];
            if (decomp.translate) parts.push(`T(${decomp.translate[0].toFixed(2)}, ${decomp.translate[1].toFixed(2)})`);
            if (decomp.rotate !== 0) parts.push(`R(${decomp.rotate.toFixed(1)}°)`);
            if (decomp.scale) parts.push(`S(${decomp.scale[0].toFixed(2)}, ${decomp.scale[1].toFixed(2)})`);
            question.decomposition = parts.length > 0 ? `Decomposição: ${parts.join(' × ')}` : null;
        }

        // Para questões animadas, garantir targetCSS (alias para css)
        if (question.screenType === 'animated' && !question.targetCSS && question.css) {
            question.targetCSS = question.css;
            question.expectedOpenGL = question.glsl || question.css;
        }

        // Para questões de matriz estática, garantir targetMatrix
        if (question.screenType === 'static' && !question.targetMatrix && question.matrix) {
            question.targetMatrix = question.matrix;
        }
        if (question.screenType === 'static' && !question.expectedOpenGL) {
            question.expectedOpenGL = question.matrix
                ? (question.matrix.length === 4 ? MatrixUtils.formatMatrix4(question.matrix) : MatrixUtils.formatMatrix(question.matrix))
                : question.glsl;
        }

        return question;
    }

    static generateBatch(config, count = 10) {
        return Array.from({ length: count }, () => this.generate(config));
    }
}

export function generateQuestion(config) {
    return QuestionGenerator.generate(config);
}