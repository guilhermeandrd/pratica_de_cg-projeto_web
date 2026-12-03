/* ==========================================================================
   SESSION-MANAGER.JS - Gerenciamento de Estado da Sessão (Move-on)
   Persistência, validação de critérios de parada, histórico
   ========================================================================== */

import { generateId } from '../utils/helpers.js';

const STORAGE_KEYS = {
    CONFIG: 'moveon_config',
    SESSION: 'moveon_session_state',
    HISTORY: 'moveon_history',
    SETTINGS: 'moveon_settings'
};

/**
 * Configuração padrão
 */
export const DEFAULT_CONFIG = {
    topics: ['translate', 'rotate', 'scale', 'compose'],
    mode: 'animated',           // 'animated' | 'static'
    stopCriteria: 'manual',     // 'manual' | 'errors' | 'time' | 'questions'
    difficulty: 'medium',       // 'easy' | 'medium' | 'hard' | 'mixed'
    maxErrors: 3,
    maxTime: 10 * 60 * 1000,    // ms
    maxQuestions: 10
};

/**
 * Estado padrão da sessão
 */
export const DEFAULT_SESSION_STATE = {
    id: null,
    startedAt: null,
    endedAt: null,
    endReason: null,            // 'manual' | 'errors' | 'time' | 'questions'
    questionsAnswered: 0,
    correctAnswers: 0,
    errors: 0,
    skipped: 0,
    history: [],                // Array de { question, answer, correct, tries, time, skipped }
    configSnapshot: null
};

export class SessionManager {
    constructor(config = {}, sessionState = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
        this.state = { ...DEFAULT_SESSION_STATE, ...sessionState };

        // Garantir ID único
        if (!this.state.id) {
            this.state.id = generateId();
        }
        if (!this.state.startedAt) {
            this.state.startedAt = Date.now();
        }
        this.state.configSnapshot = { ...this.config };

        this.listeners = new Map();
    }

    // ===== CONFIG =====
    getConfig() {
        return { ...this.config };
    }

    updateConfig(partialConfig) {
        this.config = { ...this.config, ...partialConfig };
        this.saveConfig();
        this.emit('configChange', this.config);
    }

    saveConfig() {
        try {
            sessionStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(this.config));
        } catch (e) {
            console.warn('Failed to save config:', e);
        }
    }

    // ===== STATE =====
    getState() {
        return { ...this.state };
    }

    getHistory() {
        return [...this.state.history];
    }

    // ===== AÇÕES DE SESSÃO =====
    /**
     * Registra uma resposta
     * @param {Object} question - Questão atual
     * @param {*} answer - Resposta do usuário
     * @param {boolean} correct - Se acertou
     * @param {number} tries - Tentativas nesta questão
     * @param {boolean} skipped - Se pulou
     */
    recordAnswer(question, answer, correct, tries = 1, skipped = false) {
        const entry = {
            id: generateId(),
            question: this.sanitizeQuestion(question),
            answer: this.sanitizeAnswer(answer),
            correct,
            tries,
            skipped,
            time: Date.now()
        };

        this.state.history.push(entry);
        this.state.questionsAnswered++;

        if (correct) {
            this.state.correctAnswers++;
        } else if (!skipped) {
            this.state.errors++;
        } else {
            this.state.skipped++;
        }

        this.saveState();
        this.emit('answerRecorded', entry);
        this.checkStopConditions();

        return entry;
    }

    sanitizeQuestion(q) {
        if (!q) return null;
        return {
            id: q.id,
            topic: q.topic,
            topicLabel: q.topicLabel,
            difficulty: q.difficulty,
            targetCSS: q.targetCSS,
            targetMatrix: q.targetMatrix,
            expectedOpenGL: q.expectedOpenGL
        };
    }

    sanitizeAnswer(a) {
        if (a === null || a === undefined) return null;
        if (typeof a === 'object') return JSON.parse(JSON.stringify(a));
        return String(a);
    }

    /**
     * Verifica critérios de parada
     */
    checkStopConditions() {
        const { stopCriteria } = this.config;
        const { errors, questionsAnswered } = this.state;
        const now = Date.now();
        const elapsed = now - this.state.startedAt;

        let shouldStop = false;
        let reason = null;

        switch (stopCriteria) {
            case 'errors':
                if (errors >= this.config.maxErrors) {
                    shouldStop = true;
                    reason = 'errors';
                }
                break;
            case 'questions':
                if (questionsAnswered >= this.config.maxQuestions) {
                    shouldStop = true;
                    reason = 'questions';
                }
                break;
            case 'time':
                if (elapsed >= this.config.maxTime) {
                    shouldStop = true;
                    reason = 'time';
                }
                break;
            case 'manual':
            default:
                // Não para automaticamente
                break;
        }

        if (shouldStop) {
            this.endSession(reason);
        }

        return { shouldStop, reason, elapsed };
    }

    /**
     * Encerra sessão
     */
    endSession(reason = 'manual') {
        if (this.state.endedAt) return this.state; // Já encerrada

        this.state.endedAt = Date.now();
        this.state.endReason = reason;
        this.saveState();
        this.emit('sessionEnd', { ...this.state });
        this.saveToHistory();

        return this.state;
    }

    /**
     * Salva no histórico local (localStorage)
     */
    saveToHistory() {
        try {
            const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
            const record = {
                ...this.state,
                config: this.config,
                duration: this.state.endedAt - this.state.startedAt,
                accuracy: this.state.questionsAnswered > 0
                    ? (this.state.correctAnswers / this.state.questionsAnswered * 100).toFixed(1)
                    : 0
            };
            history.unshift(record);
            // Manter últimas 50
            if (history.length > 50) history.length = 50;
            localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
        } catch (e) {
            console.warn('Failed to save history:', e);
        }
    }

    saveState() {
        try {
            sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(this.state));
        } catch (e) {
            console.warn('Failed to save session state:', e);
        }
    }

    // ===== ESTATÍSTICAS =====
    getStats() {
        const { history, questionsAnswered, correctAnswers, errors, skipped, startedAt, endedAt } = this.state;
        const duration = (endedAt || Date.now()) - startedAt;

        // Por tópico
        const byTopic = {};
        history.forEach(h => {
            const topic = h.question?.topic || 'unknown';
            if (!byTopic[topic]) byTopic[topic] = { total: 0, correct: 0, errors: 0, time: 0 };
            byTopic[topic].total++;
            if (h.correct) byTopic[topic].correct++;
            else if (!h.skipped) byTopic[topic].errors++;
        });

        // Streak atual (acertos consecutivos no final)
        let streak = 0;
        for (let i = history.length - 1; i >= 0; i--) {
            if (history[i].correct) streak++;
            else break;
        }

        // Melhor streak
        let bestStreak = 0;
        let current = 0;
        history.forEach(h => {
            if (h.correct) {
                current++;
                bestStreak = Math.max(bestStreak, current);
            } else {
                current = 0;
            }
        });

        // Tempo médio por questão
        const avgTime = questionsAnswered > 0 ? duration / questionsAnswered : 0;

        return {
            total: questionsAnswered,
            correct: correctAnswers,
            errors,
            skipped,
            accuracy: questionsAnswered > 0 ? (correctAnswers / questionsAnswered * 100).toFixed(1) : 0,
            duration,
            avgTime,
            streak,
            bestStreak,
            byTopic,
            endReason: this.state.endReason
        };
    }

    getTopicStats(topic) {
        const topicHistory = this.state.history.filter(h => h.question?.topic === topic);
        const total = topicHistory.length;
        const correct = topicHistory.filter(h => h.correct).length;
        return {
            topic,
            total,
            correct,
            errors: total - correct,
            accuracy: total > 0 ? (correct / total * 100).toFixed(1) : 0
        };
    }

    // ===== EVENTOS =====
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(callback);
        return () => this.off(event, callback);
    }

    off(event, callback) {
        this.listeners.get(event)?.delete(callback);
    }

    emit(event, data) {
        this.listeners.get(event)?.forEach(cb => {
            try { cb(data); } catch (e) { console.error(`Listener error (${event}):`, e); }
        });
    }

    // ===== UTILITÁRIOS =====
    reset() {
        this.state = { ...DEFAULT_SESSION_STATE, id: generateId(), startedAt: Date.now() };
        this.state.configSnapshot = { ...this.config };
        this.saveState();
        this.emit('reset', this.state);
    }

    // Exportar sessão para JSON
    exportSession() {
        return JSON.stringify({
            config: this.config,
            state: this.state,
            exportedAt: new Date().toISOString()
        }, null, 2);
    }

    // Importar sessão
    importSession(jsonStr) {
        try {
            const data = JSON.parse(jsonStr);
            if (data.config) this.config = { ...DEFAULT_CONFIG, ...data.config };
            if (data.state) this.state = { ...DEFAULT_SESSION_STATE, ...data.state };
            this.saveConfig();
            this.saveState();
            this.emit('imported', this.state);
            return true;
        } catch (e) {
            console.error('Import failed:', e);
            return false;
        }
    }
}

// Instância singleton para uso global (opcional)
let globalSession = null;

export function getGlobalSession() {
    if (!globalSession) {
        const config = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.CONFIG) || '{}');
        const state = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SESSION) || '{}');
        globalSession = new SessionManager(config, state);
    }
    return globalSession;
}

export function createSession(config) {
    return new SessionManager(config);
}