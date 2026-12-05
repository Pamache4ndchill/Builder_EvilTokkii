import { createClient } from '@supabase/supabase-js';

export const ANALYTICS_SUPABASE_URL = 'https://uawyiubcubczmujetczo.supabase.co';
export const ANALYTICS_SUPABASE_ANON_KEY = 'sb_publishable_mpnDW2dhMQv5706gNlxvQw_S4HmrPQD';

export const DEFAULT_ANALYTICS_DISCORD_WEBHOOK =
    'https://discord.com/api/webhooks/1578323891871285360/M4F7U5EfIYl2JCOq9q5ITZ5gNRq1dN3t8-ZgpfxfS2N7l-L1EyAHysU1iHcLJ1vnC_QO';

export const supabaseAnalytics = createClient(ANALYTICS_SUPABASE_URL, ANALYTICS_SUPABASE_ANON_KEY, {
    auth: {
        persistSession: false,
        autoRefreshToken: false
    }
});

// Cuentas excluidas del ranking (streamer y bots conocidos)
export const IGNORED_ANALYTICS_ACCOUNTS = new Set([
    'eviltokkii',
    'emiliamaria_exe',
    'nightbot',
    'streamelements',
    'streamlabs',
    'moobot',
    'fossabot',
    'wizebot',
    'botrixoficial',
    'soundalerts',
    'sery_bot',
    'commanderroot',
    'anotherttvviewer',
    'creatisbot',
    'pokemoncommunitygame'
]);

/**
 * Parsea UNA línea cruda de Twitch IRC PRIVMSG (con tags) para extraer usuario y rol exacto.
 * Separa primero los @tags del cuerpo IRC para evitar que los ':' en emotes/respuestas corrompan el username.
 */
export function parseTwitchIrcMessageForAnalytics(rawLine) {
    if (!rawLine || !rawLine.includes('PRIVMSG')) return null;

    const line = String(rawLine).trim();
    let ircBody = line;
    let displayNameFromTag = '';
    let badgesRaw = '';
    let isModTag = false;
    let isSubTag = false;

    if (line.startsWith('@')) {
        const tagEnd = line.indexOf(' ');
        if (tagEnd > 1) {
            const tagStr = line.slice(1, tagEnd);
            ircBody = line.slice(tagEnd + 1).trim();
            const parts = tagStr.split(';');
            for (const p of parts) {
                const eqIdx = p.indexOf('=');
                if (eqIdx === -1) continue;
                const k = p.slice(0, eqIdx);
                const v = p.slice(eqIdx + 1);
                if (k === 'display-name' && v) displayNameFromTag = v;
                else if (k === 'badges') badgesRaw = v || '';
                else if (k === 'mod') isModTag = v === '1';
                else if (k === 'subscriber') isSubTag = v === '1';
            }
        }
    }

    const privMatch = ircBody.match(/^:([^!\s]+)![^@\s]+@[^\s]+\s+PRIVMSG\s+#[^\s]+\s+:(.*)/);
    if (!privMatch) return null;

    const username = (privMatch[1] || '').trim().toLowerCase();
    if (!username || IGNORED_ANALYTICS_ACCOUNTS.has(username)) return null;

    const displayName = (displayNameFromTag || privMatch[1]).trim();
    const badgesList = badgesRaw ? badgesRaw.split(',') : [];
    const hasBadge = (prefix) => badgesList.some(b => b.startsWith(prefix + '/'));

    if (hasBadge('broadcaster')) return null; // Excluir siempre al broadcaster

    const isMod = isModTag || hasBadge('moderator');
    const isVip = hasBadge('vip');
    const isSub = isSubTag || hasBadge('subscriber') || hasBadge('founder');

    // Prioridad de clasificación: Mod > VIP > Viewer (con flag isSub)
    let role = 'viewer';
    if (isMod) role = 'mod';
    else if (isVip) role = 'vip';

    return {
        username,
        displayName,
        role,
        isSub
    };
}

/**
 * Procesa un paquete completo de Twitch IRC WebSocket (puede traer múltiples líneas separadas por \r\n).
 */
export function parseTwitchIrcPacketForAnalytics(rawPacket) {
    if (!rawPacket) return [];
    const lines = String(rawPacket).split(/\r?\n/);
    const results = [];
    for (const line of lines) {
        if (!line || !line.includes('PRIVMSG')) continue;
        const parsed = parseTwitchIrcMessageForAnalytics(line);
        if (parsed) results.push(parsed);
    }
    return results;
}

/**
 * Carga los conteos previos de un stream en curso desde Supabase (para continuar sumando tras recargar la página).
 */
export async function fetchStreamActivityMap(streamId) {
    const map = new Map();
    if (!streamId) return { map, totalMessages: 0 };
    try {
        const { data, error } = await supabaseAnalytics
            .from('stream_weekly_activity')
            .select('*')
            .eq('stream_id', String(streamId));

        if (!error && Array.isArray(data)) {
            let total = 0;
            for (const row of data) {
                const rawUser = (row.username || '').trim().toLowerCase();
                const uname = (rawUser.includes(';') || rawUser.includes(' ') || rawUser.includes(':'))
                    ? (row.display_name || rawUser).trim().toLowerCase()
                    : rawUser;
                if (!uname || IGNORED_ANALYTICS_ACCOUNTS.has(uname)) continue;
                const count = Number(row.message_count) || 0;
                total += count;
                const prev = map.get(uname);
                if (!prev) {
                    map.set(uname, {
                        username: uname,
                        displayName: row.display_name || uname,
                        role: row.role || 'viewer',
                        isSub: !!row.is_sub,
                        messageCount: count
                    });
                } else {
                    prev.messageCount += count;
                    if (row.is_sub) prev.isSub = true;
                    if (row.role === 'mod' || (row.role === 'vip' && prev.role !== 'mod')) prev.role = row.role;
                }
            }
            return { map, totalMessages: total };
        }
    } catch (e) {
        console.warn('Error hydrating stream activity map:', e);
    }
    return { map, totalMessages: 0 };
}

/**
 * Consulta en Twitch Helix API si el canal está actualmente en vivo.
 */
export async function checkTwitchStreamLive(channelLogin, rawToken, clientId) {
    const cleanChannel = (channelLogin || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();
    const cleanToken = (rawToken || '').replace(/^oauth:/i, '').trim();
    if (!cleanToken) return null;

    let activeClientId = clientId;
    if (!activeClientId) {
        try {
            const valRes = await fetch('https://id.twitch.tv/oauth2/validate', {
                headers: { Authorization: `OAuth ${cleanToken}` }
            });
            if (valRes.ok) {
                const valData = await valRes.json();
                activeClientId = valData.client_id;
            }
        } catch (e) {}
    }
    if (!activeClientId) return null;

    try {
        const res = await fetch(`https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(cleanChannel)}`, {
            headers: {
                Authorization: `Bearer ${cleanToken}`,
                'Client-Id': activeClientId
            }
        });
        if (!res.ok) return null;
        const data = await res.json();
        const stream = data?.data?.[0];

        if (!stream || stream.type !== 'live') {
            return { isLive: false };
        }

        return {
            isLive: true,
            streamId: String(stream.id),
            title: stream.title || 'Sin título',
            gameName: stream.game_name || 'Just Chatting',
            startedAt: stream.started_at,
            viewerCount: Number(stream.viewer_count) || 0
        };
    } catch (e) {
        console.warn('Error checking Helix live stream:', e);
        return null;
    }
}

/**
 * Sincroniza la sesión activa y el lote de usuarios con actividad pendiente a Supabase Analytics.
 */
export async function syncStreamAnalyticsBatch(sessionInfo, dirtyUsersArray) {
    if (!sessionInfo?.streamId) return { ok: false, error: 'No streamId' };

    try {
        const nowIso = new Date().toISOString();
        const startedMs = sessionInfo.startedAt ? new Date(sessionInfo.startedAt).getTime() : Date.now();
        const durationMinutes = Math.max(1, Math.round((Date.now() - startedMs) / 60000));

        // 1. Upsert de la sesión de stream (1 sola fila por stream)
        const { error: sessErr } = await supabaseAnalytics
            .from('stream_weekly_sessions')
            .upsert({
                stream_id: sessionInfo.streamId,
                title: sessionInfo.title || 'Sin título',
                game_name: sessionInfo.gameName || 'Just Chatting',
                started_at: sessionInfo.startedAt || nowIso,
                ended_at: sessionInfo.endedAt || null,
                duration_minutes: durationMinutes,
                peak_viewers: sessionInfo.peakViewers || 0,
                viewer_samples: sessionInfo.viewerSamples || 0,
                viewer_sum: sessionInfo.viewerSum || 0,
                total_messages: sessionInfo.totalMessages || 0,
                updated_at: nowIso
            }, { onConflict: 'stream_id' });

        if (sessErr) {
            return { ok: false, error: sessErr.message, missingTable: sessErr.code === '42P01' || sessErr.message?.includes('does not exist') };
        }

        // 2. Upsert por lotes de los usuarios con nuevos mensajes (evita duplicación usando Math.max con lo que ya exista)
        if (dirtyUsersArray && dirtyUsersArray.length > 0) {
            const usernames = dirtyUsersArray.map(u => u.username);
            const { data: existingRows } = await supabaseAnalytics
                .from('stream_weekly_activity')
                .select('username, message_count')
                .eq('stream_id', sessionInfo.streamId)
                .in('username', usernames);

            const existingMap = new Map();
            (existingRows || []).forEach(r => existingMap.set(r.username, Number(r.message_count) || 0));

            const rowsToUpsert = dirtyUsersArray.map(u => ({
                stream_id: sessionInfo.streamId,
                username: u.username,
                display_name: u.displayName || u.username,
                role: u.role || 'viewer',
                is_sub: !!u.isSub,
                message_count: Math.max(existingMap.get(u.username) || 0, Number(u.messageCount) || 0),
                last_seen_at: nowIso
            }));

            const { error: actErr } = await supabaseAnalytics
                .from('stream_weekly_activity')
                .upsert(rowsToUpsert, { onConflict: 'stream_id,username' });

            if (actErr) {
                return { ok: false, error: actErr.message, missingTable: actErr.code === '42P01' || actErr.message?.includes('does not exist') };
            }
        }

        return { ok: true };
    } catch (e) {
        return { ok: false, error: e.message };
    }
}

/**
 * Obtiene y agrega todo el analytics semanal acumulado desde Supabase.
 */
export async function fetchWeeklyAnalyticsSummary() {
    try {
        const [{ data: sessions, error: sessErr }, { data: activities, error: actErr }] = await Promise.all([
            supabaseAnalytics
                .from('stream_weekly_sessions')
                .select('*')
                .order('started_at', { ascending: false }),
            supabaseAnalytics
                .from('stream_weekly_activity')
                .select('*')
        ]);

        if (sessErr || actErr) {
            const err = sessErr || actErr;
            const missingTable = err.code === '42P01' || (err.message && (err.message.includes('does not exist') || err.message.includes('Could not find the table')));
            return { ok: false, error: err.message, missingTable };
        }

        const safeSessions = sessions || [];
        const safeActivities = activities || [];

        // Agregar por usuario a lo largo de todos los streams de la semana
        const userMap = new Map();
        let totalMessagesFromUsers = 0;

        for (const row of safeActivities) {
            const rawUser = (row.username || '').trim().toLowerCase();
            // Normalizar si hubiera alguna fila legacy corrupta con tags dentro de username
            const uname = (rawUser.includes(';') || rawUser.includes(' ') || rawUser.includes(':'))
                ? (row.display_name || rawUser).trim().toLowerCase()
                : rawUser;
            if (!uname || IGNORED_ANALYTICS_ACCOUNTS.has(uname)) continue;

            const count = Number(row.message_count) || 0;
            totalMessagesFromUsers += count;

            const prev = userMap.get(uname);
            if (!prev) {
                userMap.set(uname, {
                    username: uname,
                    displayName: row.display_name || uname,
                    role: row.role || 'viewer',
                    isSub: !!row.is_sub,
                    messages: count,
                    streamsSet: new Set([row.stream_id])
                });
            } else {
                prev.messages += count;
                prev.streamsSet.add(row.stream_id);
                if (row.display_name) prev.displayName = row.display_name;
                if (row.is_sub) prev.isSub = true;
                // Prioridad de rol más alto visto en la semana: mod > vip > viewer
                if (row.role === 'mod' || (row.role === 'vip' && prev.role !== 'mod')) {
                    prev.role = row.role;
                }
            }
        }

        const allUsers = Array.from(userMap.values()).map(u => ({
            username: u.username,
            displayName: u.displayName,
            role: u.role,
            isSub: u.isSub,
            messages: u.messages,
            streamsAttended: u.streamsSet.size
        }));

        const sortByMessages = (a, b) => b.messages - a.messages;

        const topMods = allUsers.filter(u => u.role === 'mod').sort(sortByMessages);
        const topVips = allUsers.filter(u => u.role === 'vip').sort(sortByMessages);
        const topViewers = allUsers.filter(u => u.role === 'viewer').sort(sortByMessages);
        const topOverall = [...allUsers].sort(sortByMessages);

        // Métricas globales de sesiones
        const totalStreams = safeSessions.length;
        const totalDurationMinutes = safeSessions.reduce((acc, s) => acc + (Number(s.duration_minutes) || 0), 0);
        const peakViewers = safeSessions.reduce((max, s) => Math.max(max, Number(s.peak_viewers) || 0), 0);
        const totalViewerSum = safeSessions.reduce((acc, s) => acc + (Number(s.viewer_sum) || 0), 0);
        const totalViewerSamples = safeSessions.reduce((acc, s) => acc + (Number(s.viewer_samples) || 0), 0);
        const avgViewers = totalViewerSamples > 0 ? Math.round(totalViewerSum / totalViewerSamples) : 0;

        const gamesSet = new Set(safeSessions.map(s => s.game_name).filter(Boolean));
        const totalMessages = Math.max(
            totalMessagesFromUsers,
            safeSessions.reduce((acc, s) => acc + (Number(s.total_messages) || 0), 0)
        );

        return {
            ok: true,
            summary: {
                totalStreams,
                totalDurationMinutes,
                peakViewers,
                avgViewers,
                totalMessages,
                uniqueUsers: allUsers.length,
                gamesPlayed: Array.from(gamesSet),
                sessions: safeSessions,
                topMods,
                topVips,
                topViewers,
                topOverall
            }
        };
    } catch (e) {
        return { ok: false, error: e.message };
    }
}

export function formatMinutesToHours(mins) {
    const m = Math.max(0, Number(mins) || 0);
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h === 0) return `${rem}m`;
    return `${h}h ${rem}m`;
}

/**
 * Envía el reporte semanal en formato Embed profesional al Webhook de Discord.
 */
export async function sendWeeklyRankingToDiscord(summary, customWebhookUrl) {
    const webhookUrl = (customWebhookUrl || localStorage.getItem('analytics_discord_webhook') || DEFAULT_ANALYTICS_DISCORD_WEBHOOK).trim();
    if (!webhookUrl) {
        return { ok: false, error: 'No hay Webhook de Discord configurado.' };
    }

    const formatList = (list, limit = 5, showSubStar = false) => {
        if (!list || list.length === 0) return '_Sin actividad registrada esta semana._';
        const medals = ['🥇', '🥈', '🥉'];
        return list.slice(0, limit).map((u, idx) => {
            const prefix = medals[idx] || `**${idx + 1}.**`;
            const star = showSubStar && u.isSub ? ' ⭐' : '';
            const streamLabel = u.streamsAttended > 1 ? ` · ${u.streamsAttended} streams` : '';
            return `${prefix} **@${u.displayName}**${star} — \`${u.messages.toLocaleString()} msgs\`${streamLabel}`;
        }).join('\n');
    };

    const todayStr = new Date().toLocaleDateString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    const mvp = summary.topOverall?.[0];
    const gamesStr = summary.gamesPlayed?.length > 0 ? summary.gamesPlayed.slice(0, 5).join(', ') : 'Variado';

    const fields = [
        {
            name: '📈 Resumen de la Semana',
            value: [
                `• **Directos registrados:** \`${summary.totalStreams}\``,
                `• **Tiempo total en vivo:** \`${formatMinutesToHours(summary.totalDurationMinutes)}\``,
                `• **Viewers:** Pico \`${summary.peakViewers}\` · Promedio \`${summary.avgViewers}\``,
                `• **Actividad del chat:** \`${summary.totalMessages.toLocaleString()} mensajes\` · \`${summary.uniqueUsers} usuarios únicos\``,
                `• **Categorías:** ${gamesStr}`
            ].join('\n'),
            inline: false
        },
        {
            name: '🛡️ Top Mods más activos',
            value: formatList(summary.topMods, 5, false),
            inline: false
        },
        {
            name: '💎 Top VIPs más activos',
            value: formatList(summary.topVips, 5, false),
            inline: false
        },
        {
            name: '💬 Top Viewers más activos',
            value: formatList(summary.topViewers, 8, true),
            inline: false
        }
    ];

    if (mvp) {
        const roleTag = mvp.role === 'mod' ? '🛡️ Mod' : mvp.role === 'vip' ? '💎 VIP' : (mvp.isSub ? '⭐ Sub' : '💬 Viewer');
        fields.push({
            name: '🏆 MVP Absoluto del Chat',
            value: `👑 **@${mvp.displayName}** (${roleTag}) con **${mvp.messages.toLocaleString()} mensajes** en la semana.`,
            inline: false
        });
    }

    const payload = {
        username: 'Analytics Semanal · EvilTokkii 📊',
        embeds: [
            {
                title: `📊 Ranking Semanal de Actividad — EvilTokkii (${todayStr})`,
                description: 'Resumen de los Mods, VIPs y Viewers más activos durante los streams de esta semana.',
                color: 0x9146ff,
                fields,
                footer: {
                    text: 'Builder EvilTokkii · Analytics Semanal (Excluye bots y streamer)'
                },
                timestamp: new Date().toISOString()
            }
        ]
    };

    try {
        const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            return { ok: false, error: `Discord respondió HTTP ${res.status}` };
        }
        return { ok: true };
    } catch (e) {
        return { ok: false, error: e.message };
    }
}

/**
 * Borra todos los registros de la semana en Supabase para dejar la base en 0 filas.
 */
export async function clearWeeklyAnalyticsInSupabase() {
    try {
        const { error: actErr } = await supabaseAnalytics
            .from('stream_weekly_activity')
            .delete()
            .neq('stream_id', '__never_match__');

        if (actErr) return { ok: false, error: actErr.message };

        const { error: sessErr } = await supabaseAnalytics
            .from('stream_weekly_sessions')
            .delete()
            .neq('stream_id', '__never_match__');

        if (sessErr) return { ok: false, error: sessErr.message };

        return { ok: true };
    } catch (e) {
        return { ok: false, error: e.message };
    }
}

export const ANALYTICS_SUPABASE_SQL = `-- Ejecutar una sola vez en SQL Editor de https://uawyiubcubczmujetczo.supabase.co
CREATE TABLE IF NOT EXISTS public.stream_weekly_sessions (
    stream_id TEXT PRIMARY KEY,
    title TEXT,
    game_name TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    duration_minutes INTEGER DEFAULT 0,
    peak_viewers INTEGER DEFAULT 0,
    viewer_samples INTEGER DEFAULT 0,
    viewer_sum INTEGER DEFAULT 0,
    total_messages INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.stream_weekly_activity (
    stream_id TEXT NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT,
    role TEXT NOT NULL DEFAULT 'viewer',
    is_sub BOOLEAN DEFAULT FALSE,
    message_count INTEGER DEFAULT 0,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (stream_id, username)
);

-- Habilitar acceso público controlado para el Builder (RLS deshabilitado o políticas abiertas)
ALTER TABLE public.stream_weekly_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stream_weekly_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_sessions" ON public.stream_weekly_sessions;
CREATE POLICY "allow_all_sessions" ON public.stream_weekly_sessions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "allow_all_activity" ON public.stream_weekly_activity;
CREATE POLICY "allow_all_activity" ON public.stream_weekly_activity FOR ALL USING (true) WITH CHECK (true);
`;
