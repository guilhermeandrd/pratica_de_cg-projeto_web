# Plano de Desenvolvimento - Move-on (Prática de CG)

## Visão Geral
Transformar o projeto atual (jogo de fases CSS estático) em uma plataforma de estudos de Computação Gráfica com:
- Questões infinitas geradas proceduralmente
- Configuração de sessão (assuntos, critérios de parada)
- Dois modos: **Plano Animado** (OpenGL/matriz) e **Plano Sem Animação** (cálculo de matriz)
- Feedback visual de erros (partes sublinhadas)

---

## Estrutura de Pastas Atual
```
/home/guilhermeandrade/Área de trabalho/meus-projetos/pratica_de_cg-projeto_web/
├── index.html          # Home
├── html/
│   ├── ajuda.html      # Ajuda
│   └── fase.html       # Fase de jogo (atual)
├── css/
│   ├── index.css       # Estilos home/ajuda
│   └── fases.css       # Estilos fase
├── js/
│   ├── script.js       # Lógica fase atual
│   └── plano.js        # Canvas plano cartesiano (não usado)
└── font/               # Fontes
```

---

## ETAPA 1: PARTE VISUAL (Fundação)

### 1.1 Novas Páginas HTML
| Arquivo | Descrição |
|---------|-----------|
| `html/config.html` | Tela de configuração da sessão |
| `html/questao-animada.html` | Tela de questão com plano animado |
| `html/questao-estatica.html` | Tela de questão plano sem animação |
| `html/erro.html` | Tela de feedback de erro |
| `html/resultado.html` | Tela final de sessão |

### 1.2 CSS Compartilhado (`css/app.css`)
- Variáveis CSS expandidas (cores para acerto/erro, estados)
- Componentes reutilizáveis: cards, botões, inputs, modais, toast
- Layout responsivo para mobile/desktop
- Animações suaves (transições, keyframes)

### 1.3 Atualizações de Navegação
- Navbar unificada em todas as páginas
- Breadcrumbs na navegação profunda
- Estados ativos visuais

### 1.4 Assets
- Ícones SVG inline (check, X, reload, settings, timer, etc.)
- Favicon

---

## ETAPA 2: FUNCIONALIDADES - PLANO ANIMADO

### 2.1 Motor de Questões Infinitas (`js/engine/question-generator.js`)
```javascript
// Gera transformações OpenGL aleatórias
// Tipos: translate, rotate, scale, combos
// Parâmetros: ranges configuráveis
// Retorna: { alvoCSS, respostaCorreta, dica, metadados }
```

**Transformações suportadas:**
- `translate(tx, ty)` - % ou px
- `rotate(deg)` - graus
- `scale(sx, sy)` - fatores
- Combinações: `translate() rotate() scale()` (ordem importa!)

### 2.2 Renderizador Plano Animado (`js/render/animated-plane.js`)
- Canvas/WebGL para desenhar objeto original + transformado
- Animação suave da transformação (interpolação)
- Grid cartesiano animado
- Controles: play/pause, velocidade, reset

### 2.3 Interface Questão Animada (`js/ui/questao-animada.js`)
- Input: textarea para comandos OpenGL / matriz 4x4
- Validação em tempo real (syntax highlight básico)
- Botão "Verificar" + "Dica" + "Pular"
- Feedback visual: overlay verde/vermelho no objeto

### 2.4 Lógica de Sessão (`js/session/session-manager.js`)
- Estado: assunto(s), modo, critério parada, contador
- Persistência: sessionStorage + localStorage (histórico)
- Eventos: `onQuestionChange`, `onAnswer`, `onSessionEnd`

---

## ETAPA 3: FUNCIONALIDADES - PLANO SEM ANIMAÇÃO

### 3.1 Renderizador Plano Estático (`js/render/static-plane.js`)
- Canvas simples: grid + objeto original (sólido) + alvo (tracejado)
- Sem animação - apenas referência visual
- Zoom/pan opcional

### 3.2 Interface Questão Estática (`js/ui/questao-estatica.js`)
- Input: matriz 4x4 (16 inputs ou textarea formatada)
- Teclado numérico virtual para mobile
- Validação: matriz válida, determinante ≠ 0 (para inversíveis)
- "Mostrar passos" - decomposição da transformação

### 3.3 Gerador de Matrizes (`js/engine/matrix-generator.js`)
- Gera matrizes de transformação compostas
- Decomposição para dicas: T × R × S
- Níveis de dificuldade: simples, composta, com shear

---

## ETAPA 4: MOVE-ON COMPLETO (Integração)

### 4.1 Tela de Configuração (`js/ui/config.js`)
```
✓ Assuntos (checkboxes):
  - Translação 2D
  - Rotação 2D
  - Escala 2D
  - Composição (ordem importa)
  - Matrizes homogêneas
  - Shear (cisalhamento)

✓ Modo:
  - Plano Animado (OpenGL)
  - Plano Estático (Matriz)

✓ Critério de Parada:
  - Manual (botão "Parar")
  - Por erros (input number: 1-20)
  - Por tempo (input: 1-60 min)
  - Por questões (input: 5-100)

✓ Dificuldade: Fácil / Médio / Difícil / Misto
```

### 4.2 Loop Infinito de Questões (`js/session/infinite-loop.js`)
```javascript
class InfiniteSession {
  constructor(config) { ... }
  nextQuestion() { ... }     // Gera nova questão
  submitAnswer(answer) { ... } // Valida, atualiza estado
  checkStopCondition() { ... } // Erros, tempo, count
  endSession() { ... }       // Mostra resultado final
}
```

### 4.3 Tela de Erro (`js/ui/erro.js`)
- Diff visual: resposta do usuário vs correta
- Sublinhado/realce das partes erradas (string diff)
- Explicação: "Você usou translate(100%, 50%) mas era translate(150%, 100%)"
- Botões: "Tentar Novamente", "Ver Solução", "Pular"

### 4.4 Tela de Resultado Final (`js/ui/resultado.js`)
- Estatísticas: acertos, erros, tempo, precisão
- Gráfico simples (Canvas/Chart.js): evolução por questão
- "Revisar erros" - lista questões erradas
- "Salvar sessão" - localStorage
- Compartilhar: texto formatado

### 4.5 Persistência & Histórico (`js/data/storage.js`)
- `sessionHistory[]` - últimas 50 sessões
- `errorLog[]` - questões erradas para revisão espaçada (futuro)
- `settings` - preferências do usuário
- Export/Import JSON

---

## ARQUIVOS NOVOS POR ETAPA

### Etapa 1 - Visual
```
html/config.html
html/questao-animada.html
html/questao-estatica.html
html/erro.html
html/resultado.html
css/app.css
js/ui/navbar.js (componente compartilhado)
```

### Etapa 2 - Plano Animado
```
js/engine/question-generator.js
js/render/animated-plane.js
js/ui/questao-animada.js
js/session/session-manager.js
```

### Etapa 3 - Plano Estático
```
js/render/static-plane.js
js/ui/questao-estatica.js
js/engine/matrix-generator.js
```

### Etapa 4 - Integração
```
js/ui/config.js
js/session/infinite-loop.js
js/ui/erro.js
js/ui/resultado.js
js/data/storage.js
js/app.js (entry point / router simples)
```

---

## ROTEAMENTO SIMPLES (SPA-like)
```javascript
// js/app.js
const routes = {
  '/': 'index.html',
  '/config': 'html/config.html',
  '/animado': 'html/questao-animada.html',
  '/estatico': 'html/questao-estatica.html',
  '/erro': 'html/erro.html',
  '/resultado': 'html/resultado.html',
  '/ajuda': 'html/ajuda.html'
};

// Navegação via pushState + load HTML fragment
// Ou: múltiplos HTMLs reais (mais simples, mantém estrutura atual)
```

**Decisão**: Manter **HTMLs separados** (estrutura atual) + `js/app.js` apenas para estado compartilhado e utilitários. Navegação via `<a href>` nativo.

---

## CRONOGRAMA SUGERIDO

| Etapa | Tempo Estimado | Entregável |
|-------|----------------|------------|
| 1. Visual | 2-3 dias | 5 telas estilizadas, navegação funcional |
| 2. Animado | 3-4 dias | Questões infinitas OpenGL, animação, validação |
| 3. Estático | 2-3 dias | Questões matriz, input 4x4, decomposição |
| 4. Integração | 2-3 dias | Config, loop infinito, erro, resultado, persistência |
| **Total** | **9-13 dias** | **MVP Completo** |

---

## REGRAS DE ESTILO (Manter Consistência)

### Cores (CSS Variables)
```css
:root {
  --objColor: rgba(173,235,179);
  --objTransColor: rgba(173,235,179, 0.4);
  --backGround: rgba(242,242,216);
  --usualRed: rgba(219,26,26);
  --successGreen: rgba(46, 204, 113);
  --warningOrange: rgba(243, 156, 18);
  --textDark: #1a1a1a;
  --textLight: #f2f2d8;
  --borderColor: rgba(0,0,0,0.3);
  --shadowHard: 4px 4px 0px rgba(0,0,0,1);
  --shadowSoft: 2px 2px 8px rgba(0,0,0,0.15);
}
```

### Tipografia
- Títulos: `'Saturday Night'` (display)
- UI/Texto: `'dogica'` (pixel)
- Código/Matriz: `'Courier New', monospace`

### Componentes Base
- Botão primário: vermelho + sombra dura + hover translate(3px,3px)
- Botão secundário: outline vermelho
- Input: border vermelho 4px, radius 5px
- Card: fundo branco 90%, border vermelho 4px, radius 12px, sombra dura
- Modal: overlay preto 75%, card centralizado, animação scale

### Animações
- `flutuar` (logo): 3s ease-in-out infinite
- Botões: 0.1s transform
- Modais: 0.2s scale + opacity
- Objetos no plano: 0.5s ease-in-out transform

---

## CHECKLIST DE QUALIDADE

- [ ] Mobile first (breakpoint 768px)
- [ ] Acessibilidade: labels, aria, focus visible, contraste
- [ ] Performance: lazy load módulos, requestAnimationFrame para animações
- [ ] Erros: try/catch em geradores, fallback visual
- [ ] Testes manuais: cada tipo de transformação, combos, edge cases
- [ ] Código: ES6 modules, sem variáveis globais desnecessárias, JSDoc nas funções públicas

---

## PRÓXIMOS PASSOS IMEDIATOS

1. **Criar `css/app.css`** - base compartilhada
2. **Criar `html/config.html`** - tela mais complexa visualmente
3. **Criar `html/questao-animada.html`** - base para Etapa 2
4. **Criar `js/engine/question-generator.js`** - coração do infinito
5. **Integrar e testar Etapa 1 completa**

---

*Documento vivo - atualizar conforme decisões de implementação*