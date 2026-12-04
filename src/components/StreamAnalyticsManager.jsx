import React, { useState, useEffect, useCallback } from 'react';
import {
    BarChart3, Radio, RefreshCw, Send, Trash2, Shield, Crown, Users,
    Clock, MessageSquare, Eye, CheckCircle2, AlertCircle, Copy, Check, Database
} from 'lucide-react';
import {
    fetchWeeklyAnalyticsSummary,
    sendWeeklyRankingToDiscord,
    clearWeeklyAnalyticsInSupabase,
    formatMinutesToHours,
    DEFAULT_ANALYTICS_DISCORD_WEBHOOK,
    ANALYTICS_SUPABASE_SQL
} from '../services/streamAnalyticsService';

export default function StreamAnalyticsManager({
    triggerToast,
    liveStreamStatus,
    liveSessionStats,
    onForceSyncAnalytics,
    onResetLocalAnalytics
}) {
    const [summary, setSummary] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [missingTables, setMissingTables] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [showConfirmResetModal, setShowConfirmResetModal] = useState(false);
    const [showSqlPanel, setShowSqlPanel] = useState(false);
    const [copiedSql, setCopiedSql] = useState(false);
    const [webhookUrl, setWebhookUrl] = useState(
        () => localStorage.getItem('analytics_discord_webhook') || DEFAULT_ANALYTICS_DISCORD_WEBHOOK
    );

    const loadSummary = useCallback(async () => {
        setIsLoading(true);
        setErrorMsg('');
        const res = await fetchWeeklyAnalyticsSummary();
        if (res.ok) {
            setSummary(res.summary);
            setMissingTables(false);
        } else {
            if (res.missingTable) {
                setMissingTables(true);
                setShowSqlPanel(true);
            }
            setErrorMsg(res.error || 'Error al cargar los datos de Supabase.');
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        loadSummary();
        const interval = setInterval(loadSummary, 45000);
        return () => clearInterval(interval);
    }, [loadSummary]);

    const handleRefreshAndSync = async () => {
        if (onForceSyncAnalytics) {
            await onForceSyncAnalytics();
        }
        await loadSummary();
        if (triggerToast) triggerToast('🔄 Ranking semanal actualizado');
    };

    const handleSendPreviewOnly = async () => {
        if (!summary || (summary.totalMessages === 0 && summary.totalStreams === 0)) {
            if (triggerToast) triggerToast('⚠️ Aún no hay actividad registrada esta semana para enviar.');
            return;
        }
        setIsSending(true);
        try {
            if (onForceSyncAnalytics) await onForceSyncAnalytics();
            const fresh = await fetchWeeklyAnalyticsSummary();
            const targetSummary = fresh.ok ? fresh.summary : summary;

            const sendRes = await sendWeeklyRankingToDiscord(targetSummary, webhookUrl);
            if (!sendRes.ok) {
                if (triggerToast) triggerToast(`❌ Error al enviar a Discord: ${sendRes.error}`);
            } else {
                if (triggerToast) triggerToast('✅ Vista previa del Ranking Semanal enviada a Discord (datos conservados).');
            }
        } finally {
            setIsSending(false);
        }
    };

    const handleSendAndClearWeek = async () => {
        setShowConfirmResetModal(false);
        setIsSending(true);
        try {
            if (onForceSyncAnalytics) await onForceSyncAnalytics();
            const fresh = await fetchWeeklyAnalyticsSummary();
            const targetSummary = fresh.ok ? fresh.summary : summary;

            if (!targetSummary || (targetSummary.totalMessages === 0 && targetSummary.totalStreams === 0)) {
                if (triggerToast) triggerToast('⚠️ No hay datos acumulados esta semana.');
                setIsSending(false);
                return;
            }

            // 1. Enviar a Discord primero
            const sendRes = await sendWeeklyRankingToDiscord(targetSummary, webhookUrl);
            if (!sendRes.ok) {
                if (triggerToast) triggerToast(`❌ No se borró Supabase porque falló el envío a Discord: ${sendRes.error}`);
                setIsSending(false);
                return;
            }

            // 2. Solo si Discord confirmó recepción, limpiar Supabase y estado local
            const clearRes = await clearWeeklyAnalyticsInSupabase();
            if (!clearRes.ok) {
                if (triggerToast) triggerToast(`⚠️ Enviado a Discord, pero falló al limpiar Supabase: ${clearRes.error}`);
            } else {
                if (onResetLocalAnalytics) onResetLocalAnalytics();
                if (triggerToast) triggerToast('🎉 ¡Ranking Semanal enviado a Discord y Supabase limpiado a 0 filas para la nueva semana!');
                await loadSummary();
            }
        } finally {
            setIsSending(false);
        }
    };

    const handleCopySql = () => {
        navigator.clipboard.writeText(ANALYTICS_SUPABASE_SQL);
        setCopiedSql(true);
        if (triggerToast) triggerToast('📋 Script SQL copiado al portapapeles');
        setTimeout(() => setCopiedSql(false), 2500);
    };

    const renderRankingColumn = (title, icon, accentColor, list, showSubStar = false) => {
        const medals = ['🥇', '🥈', '🥉'];
        return (
            <div style={{
                background: 'rgba(15, 23, 42, 0.78)',
                border: `1px solid ${accentColor}44`,
                borderRadius: '16px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '1rem', color: '#F8FAFC' }}>
                        {icon} {title}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: accentColor, fontWeight: 700, background: `${accentColor}18`, padding: '2px 8px', borderRadius: '10px' }}>
                        {list?.length || 0} activos
                    </span>
                </div>

                {!list || list.length === 0 ? (
                    <div style={{ padding: '24px 10px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                        Sin actividad registrada esta semana.
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
                        {list.slice(0, 15).map((u, idx) => (
                            <div
                                key={u.username}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '8px 12px',
                                    borderRadius: '10px',
                                    background: idx === 0 ? `${accentColor}1f` : 'rgba(255, 255, 255, 0.03)',
                                    border: idx === 0 ? `1px solid ${accentColor}55` : '1px solid rgba(255,255,255,0.05)'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                    <span style={{ fontSize: idx < 3 ? '1rem' : '0.8rem', fontWeight: 800, color: '#94A3B8', width: '24px', textAlign: 'center' }}>
                                        {medals[idx] || `${idx + 1}.`}
                                    </span>
                                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        <span style={{ fontWeight: 700, color: '#F8FAFC', fontSize: '0.88rem' }}>
                                            @{u.displayName}
                                        </span>
                                        {showSubStar && u.isSub && (
                                            <span title="Suscriptor" style={{ marginLeft: '5px', fontSize: '0.78rem' }}>⭐</span>
                                        )}
                                        <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                                            {u.streamsAttended} {u.streamsAttended === 1 ? 'stream' : 'streams'}
                                        </div>
                                    </div>
                                </div>
                                <span style={{
                                    fontWeight: 800,
                                    fontSize: '0.82rem',
                                    color: accentColor,
                                    background: `${accentColor}15`,
                                    padding: '3px 9px',
                                    borderRadius: '8px',
                                    whiteSpace: 'nowrap'
                                }}>
                                    {u.messages.toLocaleString()} msgs
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const isLive = !!liveStreamStatus?.isLive;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', paddingBottom: '2rem' }}>
            {/* Header con estado EN VIVO / OFFLINE */}
            <div className="card animate-slide-down" style={{
                padding: '22px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
                border: isLive ? '1.5px solid rgba(239, 68, 68, 0.5)' : '1px solid rgba(145, 70, 255, 0.3)',
                background: isLive
                    ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(15, 23, 42, 0.95) 100%)'
                    : 'rgba(15, 23, 42, 0.88)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '14px',
                        background: isLive ? 'rgba(239, 68, 68, 0.2)' : 'linear-gradient(135deg, #9146FF, #38BDF8)',
                        color: isLive ? '#EF4444' : '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <BarChart3 size={25} />
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#F8FAFC', fontWeight: 800 }}>
                                Analytics Semanal del Stream
                            </h2>
                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                padding: '4px 11px',
                                borderRadius: '20px',
                                background: isLive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                                color: isLive ? '#F87171' : '#94A3B8',
                                border: isLive ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid rgba(148, 163, 184, 0.25)'
                            }}>
                                <Radio size={12} />
                                {isLive ? `EN VIVO · ${liveStreamStatus.viewerCount || 0} viewers` : 'OFFLINE · Esperando stream'}
                            </span>
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                            {isLive
                                ? `Capturando chat en vivo: "${liveStreamStatus.title}" (${liveStreamStatus.gameName}) · ${liveSessionStats?.messagesThisStream || 0} msgs en esta sesión.`
                                : 'Detecta automáticamente cuando prende @eviltokkii y acumula la actividad semanal en Supabase dedicado (uawyiubcubczmujetczo).'}
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        onClick={handleRefreshAndSync}
                        disabled={isLoading}
                        className="btn-add"
                        style={{ padding: '9px 14px', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                        <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} /> Actualizar
                    </button>

                    <button
                        type="button"
                        onClick={handleSendPreviewOnly}
                        disabled={isSending || missingTables}
                        className="btn-add"
                        style={{
                            padding: '9px 14px',
                            fontSize: '0.84rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            border: '1px solid rgba(56, 189, 248, 0.4)',
                            color: '#38BDF8',
                            background: 'rgba(56, 189, 248, 0.1)'
                        }}
                        title="Envía el ranking actual a Discord sin borrar los datos de Supabase"
                    >
                        <Send size={14} /> Vista Previa a Discord
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowConfirmResetModal(true)}
                        disabled={isSending || missingTables}
                        className="btn-submit"
                        style={{
                            width: 'auto',
                            padding: '10px 18px',
                            borderRadius: '10px',
                            fontSize: '0.86rem',
                            fontWeight: 800,
                            background: 'linear-gradient(135deg, #9146FF, #EC4899)',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            cursor: 'pointer'
                        }}
                    >
                        <Send size={15} /> {isSending ? 'Enviando...' : 'Obtener Ranking Semanal y Reiniciar'}
                    </button>
                </div>
            </div>

            {/* Aviso si las tablas aún no se han creado en Supabase */}
            {missingTables && (
                <div className="card" style={{ padding: '18px 22px', background: 'rgba(245, 158, 11, 0.1)', border: '1.5px solid rgba(245, 158, 11, 0.45)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#FDE68A', fontWeight: 700, fontSize: '0.92rem' }}>
                            <AlertCircle size={20} color="#F59E0B" />
                            Falta crear las 2 tablas en Supabase (uawyiubcubczmujetczo.supabase.co). Copia y ejecuta el SQL de abajo una sola vez.
                        </div>
                        <button
                            type="button"
                            onClick={handleCopySql}
                            style={{ background: '#F59E0B', color: '#000', border: 'none', borderRadius: '8px', padding: '7px 14px', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                            {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                            {copiedSql ? '¡SQL Copiado!' : 'Copiar SQL'}
                        </button>
                    </div>
                </div>
            )}

            {/* Tarjetas de métricas globales de la semana */}
            {summary && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
                    <div className="card" style={{ padding: '16px 18px', background: 'rgba(15, 23, 42, 0.8)' }}>
                        <div style={{ fontSize: '0.76rem', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Radio size={14} color="#A855F7" /> Directos en la semana
                        </div>
                        <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#F8FAFC', marginTop: '4px' }}>
                            {summary.totalStreams}
                        </div>
                    </div>
                    <div className="card" style={{ padding: '16px 18px', background: 'rgba(15, 23, 42, 0.8)' }}>
                        <div style={{ fontSize: '0.76rem', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Clock size={14} color="#38BDF8" /> Tiempo total en vivo
                        </div>
                        <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#38BDF8', marginTop: '4px' }}>
                            {formatMinutesToHours(summary.totalDurationMinutes)}
                        </div>
                    </div>
                    <div className="card" style={{ padding: '16px 18px', background: 'rgba(15, 23, 42, 0.8)' }}>
                        <div style={{ fontSize: '0.76rem', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Eye size={14} color="#EC4899" /> Viewers (Pico / Prom.)
                        </div>
                        <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#F472B6', marginTop: '4px' }}>
                            {summary.peakViewers} <span style={{ fontSize: '0.9rem', color: '#94A3B8', fontWeight: 600 }}>/ {summary.avgViewers}</span>
                        </div>
                    </div>
                    <div className="card" style={{ padding: '16px 18px', background: 'rgba(15, 23, 42, 0.8)' }}>
                        <div style={{ fontSize: '0.76rem', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <MessageSquare size={14} color="#10B981" /> Mensajes / Usuarios
                        </div>
                        <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#34D399', marginTop: '4px' }}>
                            {summary.totalMessages.toLocaleString()} <span style={{ fontSize: '0.88rem', color: '#94A3B8', fontWeight: 600 }}>({summary.uniqueUsers} u.)</span>
                        </div>
                    </div>
                </div>
            )}

            {/* 3 Columnas de Ranking: Mods, VIPs y Viewers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '18px' }}>
                {renderRankingColumn('Top Mods más activos', <Shield size={18} color="#10B981" />, '#10B981', summary?.topMods, false)}
                {renderRankingColumn('Top VIPs más activos', <Crown size={18} color="#EC4899" />, '#EC4899', summary?.topVips, false)}
                {renderRankingColumn('Top Viewers más activos', <Users size={18} color="#38BDF8" />, '#38BDF8', summary?.topViewers, true)}
            </div>

            {/* Historial de streams capturados en la semana actual */}
            {summary?.sessions && summary.sessions.length > 0 && (
                <div className="card" style={{ padding: '20px', background: 'rgba(15, 23, 42, 0.78)' }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#F8FAFC', fontWeight: 800 }}>
                        📅 Directos acumulados esta semana ({summary.sessions.length})
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {summary.sessions.map(s => (
                            <div key={s.stream_id} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '10px',
                                padding: '10px 14px',
                                borderRadius: '10px',
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.06)',
                                fontSize: '0.84rem'
                            }}>
                                <div>
                                    <strong style={{ color: '#F8FAFC' }}>{s.title || 'Stream de EvilTokkii'}</strong>
                                    <span style={{ marginLeft: '8px', color: '#C084FC', fontSize: '0.78rem' }}>({s.game_name || 'Variado'})</span>
                                    <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginTop: '2px' }}>
                                        {new Date(s.started_at).toLocaleString('es-CL')} · Duración: {formatMinutesToHours(s.duration_minutes)}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '12px', color: '#CBD5E1', fontWeight: 700, fontSize: '0.8rem' }}>
                                    <span>👀 Pico {s.peak_viewers || 0}</span>
                                    <span>💬 {(s.total_messages || 0).toLocaleString()} msgs</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Configuración del Webhook + SQL colapsable */}
            <div className="card" style={{ padding: '18px 20px', background: 'rgba(15, 23, 42, 0.72)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Database size={16} color="#9146FF" /> Configuración de Destino (Discord + Supabase Analytics)
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowSqlPanel(!showSqlPanel)}
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#CBD5E1', borderRadius: '8px', padding: '5px 10px', fontSize: '0.76rem', cursor: 'pointer' }}
                    >
                        {showSqlPanel ? 'Ocultar SQL de Supabase' : 'Ver SQL de Supabase'}
                    </button>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                        type="text"
                        className="form-control"
                        value={webhookUrl}
                        onChange={(e) => {
                            setWebhookUrl(e.target.value);
                            localStorage.setItem('analytics_discord_webhook', e.target.value);
                        }}
                        placeholder="https://discord.com/api/webhooks/..."
                        style={{ flex: 1, minWidth: '280px', fontFamily: 'monospace', fontSize: '0.8rem' }}
                    />
                    <span style={{ fontSize: '0.76rem', color: '#34D399', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={14} /> Webhook vinculado
                    </span>
                </div>

                {showSqlPanel && (
                    <div style={{ marginTop: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                                Ejecutar en SQL Editor de <code>uawyiubcubczmujetczo.supabase.co</code>:
                            </span>
                            <button
                                type="button"
                                onClick={handleCopySql}
                                style={{ background: '#9146FF', color: '#fff', border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                                {copiedSql ? <Check size={12} /> : <Copy size={12} />}
                                {copiedSql ? 'Copiado' : 'Copiar SQL'}
                            </button>
                        </div>
                        <pre style={{
                            background: '#050814',
                            border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '10px',
                            padding: '12px',
                            fontSize: '0.74rem',
                            color: '#A5F3FC',
                            overflowX: 'auto',
                            margin: 0
                        }}>
                            {ANALYTICS_SUPABASE_SQL}
                        </pre>
                    </div>
                )}

                {errorMsg && !missingTables && (
                    <div style={{ marginTop: '10px', color: '#FCA5A5', fontSize: '0.8rem' }}>
                        ⚠️ {errorMsg}
                    </div>
                )}
            </div>

            {/* Modal de confirmación para Enviar a Discord y Reiniciar Semana */}
            {showConfirmResetModal && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px'
                }}>
                    <div className="card animate-slide-down" style={{ maxWidth: '460px', width: '100%', padding: '26px', border: '1.5px solid rgba(145, 70, 255, 0.5)', textAlign: 'center' }}>
                        <h3 style={{ margin: '0 0 10px', color: '#F8FAFC', fontSize: '1.2rem', fontWeight: 800 }}>
                            📊 ¿Enviar Ranking Semanal y Reiniciar?
                        </h3>
                        <p style={{ margin: '0 0 20px', color: '#CBD5E1', fontSize: '0.88rem', lineHeight: 1.55 }}>
                            Se enviará el reporte completo de la semana a tu canal de <strong>Discord</strong> y, una vez confirmado el envío, se <strong>borrarán los datos acumulados en Supabase</strong> para comenzar la nueva semana desde cero.
                        </p>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                type="button"
                                onClick={() => setShowConfirmResetModal(false)}
                                className="btn-add"
                                style={{ flex: 1, padding: '10px' }}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleSendAndClearWeek}
                                className="btn-submit"
                                style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg, #9146FF, #EC4899)', color: '#fff', fontWeight: 800, borderRadius: '10px' }}
                            >
                                Sí, Enviar y Reiniciar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
