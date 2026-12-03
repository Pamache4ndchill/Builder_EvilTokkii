import React, { useState, useEffect } from 'react';
import { 
    Key, ShieldCheck, CheckCircle2, AlertCircle, ExternalLink, 
    Save, RefreshCw, Send, Terminal, Eye, EyeOff, Bot, Radio, Wifi, WifiOff, Palette, Sparkles
} from 'lucide-react';

const TWITCH_COLORS = [
    { name: 'HotPink', label: '🌸 Rosa Intenso (HotPink)', hex: '#FF69B4' },
    { name: 'BlueViolet', label: '💜 Azul Violeta (BlueViolet)', hex: '#8A2BE2' },
    { name: 'SpringGreen', label: '🌿 Verde Primavera (SpringGreen)', hex: '#00FF7F' },
    { name: 'DodgerBlue', label: '🌊 Azul Celeste (DodgerBlue)', hex: '#1E90FF' },
    { name: 'OrangeRed', label: '🍊 Rojo Naranja (OrangeRed)', hex: '#FF4500' },
    { name: 'Coral', label: '🪸 Coral (Coral)', hex: '#FF7F50' },
    { name: 'SeaGreen', label: '🌲 Verde Mar (SeaGreen)', hex: '#2E8B57' },
    { name: 'Goldenrod', label: '🔱 Dorado (Goldenrod)', hex: '#DAA520' },
    { name: 'Firebrick', label: '🧱 Rojo Ladrillo (Firebrick)', hex: '#B22222' },
    { name: 'CadetBlue', label: '🪖 Azul Cadete (CadetBlue)', hex: '#5F9EA0' },
    { name: 'Red', label: '🔴 Rojo (Red)', hex: '#FF0000' },
    { name: 'Blue', label: '🔵 Azul (Blue)', hex: '#0000FF' },
    { name: 'Green', label: '🟢 Verde (Green)', hex: '#008000' },
    { name: 'YellowGreen', label: '🍋 Verde Amarillo (YellowGreen)', hex: '#9ACD32' },
    { name: 'Chocolate', label: '🍫 Chocolate (Chocolate)', hex: '#D2691E' }
];

const DEFAULT_CHANNEL = 'eviltokkii';
const DEFAULT_USERNAME = 'EmiliaMaria_exe';
const DEFAULT_BOT_OAUTH = 'oauth:eqwqvqkwf6onasha2qzupnzxlardxd';
const STREAMER_ONLY_TOKENS = [
    '8gfaz3ijec9mi6gpqvocthhr30gmp2',
    'szvw0cs042vhhkl3payr6upao6rvsx',
    'x26zleknqyzh2vkbk1slzok3eq2fid',
    'mktgmpojizkoqyzcvaz90m287hjlui'
];

export default function BotCredentialsManager({ 
    supabase, 
    triggerToast, 
    isBotConnected, 
    connectTwitchBot, 
    disconnectTwitchBot, 
    enviarMensajeTwitch,
    botLogs,
    setBotLogs,
    eventSubStatus,
    connectTwitchEventSub
}) {
    const [botChannel, setBotChannel] = useState(() => localStorage.getItem('twitch_bot_channel') || DEFAULT_CHANNEL);
    const [botUsername, setBotUsername] = useState(() => {
        return localStorage.getItem('twitch_bot_username') || DEFAULT_USERNAME;
    });
    const [botOauth, setBotOauth] = useState(() => {
        const saved = localStorage.getItem('twitch_bot_oauth') || '';
        const clean = saved.replace(/^oauth:/i, '').trim();
        if (!clean || STREAMER_ONLY_TOKENS.includes(clean)) {
            localStorage.setItem('twitch_bot_oauth', DEFAULT_BOT_OAUTH);
            return DEFAULT_BOT_OAUTH;
        }
        return saved;
    });
    const [showPassword, setShowPassword] = useState(false);
    const [testMessage, setTestMessage] = useState('¡Hola chat! Soy EmiliaMaria_exe y estoy lista para acompañar el stream 🤖💜');
    const [isSaving, setIsSaving] = useState(false);
    const [selectedColor, setSelectedColor] = useState(() => localStorage.getItem('twitch_bot_color') || 'HotPink');
    const [tokenValidation, setTokenValidation] = useState(null); // { valid: bool, scopes: [], login: '' }

    // Validar token y scopes en tiempo real
    useEffect(() => {
        const validateToken = async () => {
            const raw = (botOauth || '').replace(/^oauth:/i, '').trim();
            if (!raw) {
                setTokenValidation(null);
                return;
            }
            try {
                const res = await fetch('https://id.twitch.tv/oauth2/validate', {
                    headers: { 'Authorization': `OAuth ${raw}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    const cleanChannel = (botChannel || 'eviltokkii').trim().toLowerCase().replace(/^#/, '');
                    const isBroadcaster = (data.login || '').toLowerCase() === cleanChannel;
                    setTokenValidation({
                        valid: true,
                        scopes: data.scopes || [],
                        login: data.login,
                        isBroadcaster,
                        hasChat: (data.scopes || []).includes('chat:read') && (data.scopes || []).includes('chat:edit'),
                        hasAnnounce: (data.scopes || []).includes('moderator:manage:announcements'),
                        hasRedemptions: (data.scopes || []).includes('channel:read:redemptions') || (data.scopes || []).includes('channel:manage:redemptions')
                    });
                } else {
                    setTokenValidation({ valid: false, scopes: [] });
                }
            } catch (e) {
                setTokenValidation({ valid: false, scopes: [] });
            }
        };
        validateToken();
    }, [botOauth]);

    const handleApplyColor = (colorName) => {
        const col = colorName || selectedColor;
        if (!isBotConnected) {
            triggerToast('⚠️ Conecta el bot primero para cambiar el color');
            return;
        }
        if (enviarMensajeTwitch) {
            enviarMensajeTwitch(`/color ${col}`);
            localStorage.setItem('twitch_bot_color', col);
            triggerToast(`🎨 ¡Comando enviado! Color de nick cambiado a "${col}"`);
        }
    };

    // Load from Supabase app_settings if available
    useEffect(() => {
        const loadRemoteCredentials = async () => {
            if (!supabase) return;
            try {
                const { data, error } = await supabase
                    .from('app_settings')
                    .select('*')
                    .eq('key', 'twitch_bot_credentials')
                    .maybeSingle();

                if (!error && data && data.value) {
                    if (data.value.botChannel) setBotChannel(data.value.botChannel);
                    if (data.value.botUsername) setBotUsername(data.value.botUsername);
                    if (data.value.botOauth) {
                        const cleanRemote = data.value.botOauth.replace(/^oauth:/i, '').trim();
                        // Evitar que un token de la streamer guardado previamente sobrescriba la cuenta bot EmiliaMaria_exe
                        if (!STREAMER_ONLY_TOKENS.includes(cleanRemote)) {
                            setBotOauth(data.value.botOauth);
                        }
                    }
                }
            } catch (e) {
                // Table might not exist yet
            }
        };
        loadRemoteCredentials();
    }, [supabase]);

    const handleSave = async (e) => {
        if (e) e.preventDefault();
        const cleanChannel = botChannel.trim().toLowerCase().replace(/^#/, '');
        const cleanUser = botUsername.trim().replace(/^@/, '');
        let cleanOauth = botOauth.trim();
        if (cleanOauth && !cleanOauth.startsWith('oauth:')) {
          cleanOauth = 'oauth:' + cleanOauth;
        }

        if (!cleanChannel || !cleanUser || !cleanOauth) {
            triggerToast('⚠️ Por favor completa todos los campos (Canal, Usuario y Token)');
            return;
        }

        // Blindaje: impedir guardar un token de la streamer (@eviltokkii) como token del bot de chat
        const rawTok = cleanOauth.replace(/^oauth:/i, '').trim();
        if (STREAMER_ONLY_TOKENS.includes(rawTok) || (tokenValidation && tokenValidation.valid && tokenValidation.isBroadcaster)) {
            triggerToast('🛡️ Bloqueado: ese token pertenece a @eviltokkii (la streamer). Ponlo en Inscripciones por Canje → Credenciales de EvilTokkii, aquí solo va el token del Bot (@EmiliaMaria_exe).');
            return;
        }

        setIsSaving(true);
        localStorage.setItem('twitch_bot_channel', cleanChannel);
        localStorage.setItem('twitch_bot_username', cleanUser);
        localStorage.setItem('twitch_bot_oauth', cleanOauth);

        if (supabase) {
            try {
                await supabase.from('app_settings').upsert({
                    key: 'twitch_bot_credentials',
                    value: {
                        botChannel: cleanChannel,
                        botUsername: cleanUser,
                        botOauth: cleanOauth,
                        updated_at: new Date().toISOString()
                    }
                });
            } catch (err) {
                console.warn('Supabase app_settings save note:', err);
            }
        }

        setIsSaving(false);
        triggerToast('✅ ¡Credenciales del Bot guardadas con éxito!');

        // Guardar estado activo si guardan credenciales y forzar reconexión con la cuenta del bot
        localStorage.setItem('twitch_bot_enabled', 'true');
        if (connectTwitchBot) {
            setTimeout(() => {
                connectTwitchBot(true);
            }, 250);
        }
        if (connectTwitchEventSub) {
            setTimeout(() => {
                connectTwitchEventSub();
            }, 500);
        }
    };

    const handleSendTest = () => {
        if (!testMessage.trim()) return;
        if (!isBotConnected) {
            triggerToast('⚠️ Conecta el bot primero antes de enviar una prueba');
            return;
        }
        if (enviarMensajeTwitch) {
            enviarMensajeTwitch(testMessage.trim());
            triggerToast('🚀 Mensaje de prueba enviado al chat de Twitch');
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
            
            {/* Header Card */}
            <div className="card animate-slide-down" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #9146FF, #772CE8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 8px 20px rgba(145, 70, 255, 0.35)' }}>
                        <Key size={26} />
                    </div>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.6rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            Credenciales de la Cuenta del Bot (Twitch)
                        </h2>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Configuración centralizada para que EmiliaMaria_exe se conecte permanentemente a tu chat
                        </span>
                    </div>
                </div>

                {/* Connection Status Pill */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 18px',
                        borderRadius: '30px',
                        background: isBotConnected ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        border: isBotConnected ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)',
                        color: isBotConnected ? '#22c55e' : '#ef4444',
                        fontWeight: 700,
                        fontSize: '0.85rem'
                    }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: isBotConnected ? '#22c55e' : '#ef4444', boxShadow: isBotConnected ? '0 0 10px #22c55e' : 'none' }}></span>
                        {isBotConnected ? ('BOT CONECTADO: @' + botUsername.toUpperCase()) : 'BOT DESCONECTADO'}
                    </div>

                    {isBotConnected ? (
                        <button
                            type="button"
                            className="btn-submit"
                            style={{ 
                                width: 'auto', 
                                padding: '8px 20px', 
                                background: 'rgba(239, 68, 68, 0.15)', 
                                border: '1px solid rgba(239, 68, 68, 0.4)', 
                                color: '#EF4444', 
                                fontSize: '0.85rem',
                                fontWeight: 800,
                                borderRadius: '10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                            onClick={() => {
                                localStorage.setItem('twitch_bot_enabled', 'false');
                                disconnectTwitchBot();
                                triggerToast('🔴 Bot DESACTIVADO. No se conectará al refrescar.');
                            }}
                        >
                            <WifiOff size={15} /> Desactivar Bot
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="btn-submit"
                            style={{ 
                                width: 'auto', 
                                padding: '8px 22px', 
                                background: 'linear-gradient(135deg, #10B981, #059669)', 
                                color: '#fff', 
                                fontSize: '0.85rem', 
                                fontWeight: 800,
                                borderRadius: '10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)'
                            }}
                            onClick={() => {
                                localStorage.setItem('twitch_bot_enabled', 'true');
                                connectTwitchBot();
                                triggerToast('🟢 Bot ACTIVADO y Conectado.');
                            }}
                        >
                            <Wifi size={15} /> Activar y Conectar Bot
                        </button>
                    )}
                </div>
            </div>

            {/* Main Columns: Left Settings Form, Right Help & Console */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px', alignItems: 'start' }}>
                
                {/* Form Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="card animate-slide-down" style={{ padding: '24px' }}>
                        <h3 style={{ margin: '0 0 18px 0', fontSize: '1.15rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Bot size={18} color="#9146FF" /> Datos de Acceso de la Cuenta Bot
                        </h3>

                        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            
                            {/* Canal de Twitch */}
                            <div className="form-group" style={{ margin: 0 }}>
                                <label className="form-label" style={{ fontSize: '0.85rem' }}>
                                    Canal de Twitch (Tu canal de Stream):
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontWeight: 700 }}>
                                        #
                                    </span>
                                    <input 
                                        type="text"
                                        className="form-control"
                                        value={botChannel}
                                        onChange={(e) => setBotChannel(e.target.value.toLowerCase().trim())}
                                        placeholder="eviltokkii"
                                        style={{ paddingLeft: '28px' }}
                                        required
                                    />
                                </div>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '3px', display: 'block' }}>
                                    El canal de Twitch donde el bot entrará a enviar los mensajes.
                                </span>
                            </div>

                            {/* Usuario del Bot */}
                            <div className="form-group" style={{ margin: 0 }}>
                                <label className="form-label" style={{ fontSize: '0.85rem' }}>
                                    Nombre de Usuario de la Cuenta Bot:
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontWeight: 700 }}>
                                        @
                                    </span>
                                    <input 
                                        type="text"
                                        className="form-control"
                                        value={botUsername}
                                        onChange={(e) => setBotUsername(e.target.value.trim())}
                                        placeholder="EmiliaMaria_exe"
                                        style={{ paddingLeft: '30px' }}
                                        required
                                    />
                                </div>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '3px', display: 'block' }}>
                                    El usuario exacto de la cuenta secundaria creada para el bot.
                                </span>
                            </div>

                            {/* Token OAuth */}
                            <div className="form-group" style={{ margin: 0 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <label className="form-label" style={{ fontSize: '0.85rem', margin: 0 }}>
                                        Token OAuth de Twitch Chat:
                                    </label>
                                    <a
                                        href="https://twitchtokengenerator.com/?scope=chat:read+chat:edit+moderator:manage:announcements+channel:read:redemptions"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: '#9146FF', fontSize: '0.75rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
                                    >
                                        <ExternalLink size={12} /> Generar Token (con Permisos de Canjes y Chat)
                                    </a>
                                </div>
                                <div style={{ position: 'relative' }}>
                                    <input 
                                        type={showPassword ? 'text' : 'password'}
                                        className="form-control"
                                        value={botOauth}
                                        onChange={(e) => setBotOauth(e.target.value.trim())}
                                        placeholder="oauth:xxxxxxxxxxxxxxxxxxxxxx"
                                        style={{ paddingRight: '40px', fontFamily: 'monospace' }}
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                                        title={showPassword ? 'Ocultar' : 'Mostrar'}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>

                                {/* Scopes validation badges */}
                                {tokenValidation && tokenValidation.valid && (
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', background: !tokenValidation.isBroadcaster ? 'rgba(145, 70, 255, 0.18)' : 'rgba(245, 158, 11, 0.18)', color: !tokenValidation.isBroadcaster ? '#c084fc' : '#f59e0b', border: !tokenValidation.isBroadcaster ? '1px solid rgba(145, 70, 255, 0.4)' : '1px solid rgba(245, 158, 11, 0.4)', fontWeight: 700 }}>
                                            🤖 Cuenta del Token: @{tokenValidation.login}
                                        </span>
                                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', background: tokenValidation.hasChat ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: tokenValidation.hasChat ? '#22c55e' : '#ef4444', border: tokenValidation.hasChat ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)' }}>
                                            {tokenValidation.hasChat ? '💬 Chat: OK' : '💬 Falta chat:read/edit'}
                                        </span>
                                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', background: tokenValidation.hasAnnounce ? 'rgba(34, 197, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: tokenValidation.hasAnnounce ? '#22c55e' : '#f59e0b', border: tokenValidation.hasAnnounce ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)' }}>
                                            {tokenValidation.hasAnnounce ? '📢 Anuncios /announce: OK' : '📢 Sin permisos /announce'}
                                        </span>
                                    </div>
                                )}

                                {tokenValidation && tokenValidation.valid && tokenValidation.isBroadcaster && (
                                    <div style={{ marginTop: '6px', fontSize: '0.72rem', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.08)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                                        ⚠️ Este token pertenece a la streamer (<strong>@{tokenValidation.login}</strong>), por lo que los mensajes en el chat saldrán como ella y no como <strong>@{botUsername || 'EmiliaMaria_exe'}</strong>. Genera el token iniciando sesión en Twitch con la cuenta del Bot.
                                    </div>
                                )}

                                {tokenValidation && tokenValidation.valid && !tokenValidation.isBroadcaster && (
                                    <div style={{ marginTop: '6px', fontSize: '0.72rem', color: '#34d399', background: 'rgba(16, 185, 129, 0.08)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                                        ✅ Los mensajes y anuncios del chat saldrán correctamente como <strong>@{tokenValidation.login}</strong>. Los canjes de puntos de canal de <strong>@{botChannel || 'eviltokkii'}</strong> se gestionan de forma independiente con el token de la streamer.
                                    </div>
                                )}

                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                                    Inicia sesión en twitchtokengenerator.com con la cuenta del bot <strong>{botUsername || 'EmiliaMaria_exe'}</strong> para obtener este código.
                                </span>
                            </div>

                            {/* Submit Button */}
                            <div style={{ marginTop: '8px' }}>
                                <button
                                    type="submit"
                                    className="btn-submit"
                                    style={{
                                        background: 'linear-gradient(135deg, #9146FF, #772CE8)',
                                        color: '#fff',
                                        fontWeight: 800,
                                        borderRadius: '10px',
                                        padding: '12px 20px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        boxShadow: '0 4px 15px rgba(145, 70, 255, 0.3)'
                                    }}
                                    disabled={isSaving}
                                >
                                    <Save size={18} />
                                    {isSaving ? 'Guardando...' : 'Guardar y Conectar Bot'}
                                </button>
                            </div>

                        </form>
                    </div>

                    {/* Color Picker Card */}
                    <div className="card animate-slide-down" style={{ padding: '20px', border: '1px solid rgba(236, 72, 153, 0.35)', background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.08) 0%, rgba(15, 23, 42, 0.8) 100%)' }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Palette size={18} color="#EC4899" /> Color del Nombre en el Chat de Twitch
                        </h4>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 14px 0' }}>
                            Elige el color con el que <strong>@{botUsername || 'EmiliaMaria_exe'}</strong> aparecerá en todos los chats:
                        </p>

                        {/* Live Color Preview Box */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '12px 16px',
                            background: '#090d16',
                            borderRadius: '10px',
                            border: '1px solid rgba(255,255,255,0.08)',
                            marginBottom: '14px'
                        }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Vista Previa:</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.95rem' }}>
                                <span style={{ padding: '2px 5px', borderRadius: '4px', background: '#00AD03', color: '#fff', fontSize: '0.75rem' }}>⚔️</span>
                                <span style={{ color: TWITCH_COLORS.find(c => c.name === selectedColor)?.hex || '#FF69B4', textShadow: '0 0 10px rgba(255,255,255,0.1)' }}>
                                    {botUsername || 'EmiliaMaria_exe'}
                                </span>
                                <span style={{ color: '#fff', fontWeight: 400, fontSize: '0.9rem' }}>: ¡Hola a todos en el chat! 👋</span>
                            </div>
                        </div>

                        {/* Color Selector Circle Palette */}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '14px' }}>
                            {TWITCH_COLORS.map(c => {
                                const isSelected = selectedColor === c.name;
                                return (
                                    <button
                                        key={c.name}
                                        type="button"
                                        title={c.label}
                                        onClick={() => {
                                            setSelectedColor(c.name);
                                            handleApplyColor(c.name);
                                        }}
                                        style={{
                                            width: '30px',
                                            height: '30px',
                                            borderRadius: '50%',
                                            background: c.hex,
                                            border: isSelected ? '3px solid #fff' : '2px solid rgba(0,0,0,0.6)',
                                            boxShadow: isSelected ? `0 0 14px ${c.hex}` : 'none',
                                            cursor: 'pointer',
                                            transform: isSelected ? 'scale(1.2)' : 'scale(1)',
                                            transition: 'all 0.2s ease'
                                        }}
                                    />
                                );
                            })}
                        </div>

                        {/* Select Dropdown & Apply Button */}
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <select
                                className="form-control"
                                value={selectedColor}
                                onChange={(e) => {
                                    setSelectedColor(e.target.value);
                                    handleApplyColor(e.target.value);
                                }}
                                style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700 }}
                            >
                                {TWITCH_COLORS.map(c => (
                                    <option key={c.name} value={c.name}>{c.label}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                className="btn-submit"
                                style={{
                                    width: 'auto',
                                    padding: '0 20px',
                                    background: 'linear-gradient(135deg, #EC4899, #F43F5E)',
                                    color: '#fff',
                                    borderRadius: '8px',
                                    fontSize: '0.82rem',
                                    fontWeight: 800,
                                    whiteSpace: 'nowrap',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                                onClick={() => handleApplyColor(selectedColor)}
                                disabled={!isBotConnected}
                            >
                                <Sparkles size={14} /> Aplicar Color
                            </button>
                        </div>
                    </div>

                    {/* Test Chat Message Card */}
                    <div className="card animate-slide-down" style={{ padding: '20px' }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Send size={15} color="#9146FF" /> Enviar Mensaje de Prueba al Chat
                        </h4>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input 
                                type="text"
                                className="form-control"
                                placeholder="Escribe un mensaje de prueba..."
                                value={testMessage}
                                onChange={(e) => setTestMessage(e.target.value)}
                            />
                            <button
                                type="button"
                                className="btn-submit"
                                style={{ width: 'auto', padding: '0 18px', background: '#9146FF', color: '#fff', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700 }}
                                onClick={handleSendTest}
                                disabled={!isBotConnected || !testMessage.trim()}
                            >
                                Probar
                            </button>
                        </div>
                    </div>
                </div>

                {/* Info & Live Console Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* Instructions Card */}
                    <div className="card animate-slide-down" style={{ padding: '20px', background: 'rgba(145, 70, 255, 0.05)', border: '1px solid rgba(145, 70, 255, 0.25)' }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#9146FF', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <ShieldCheck size={16} /> ¿Cómo funciona la conexión permanente?
                        </h4>
                        <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                            <li>Al guardar tus credenciales aquí, el bot se conectará <strong>automáticamente</strong> al abrir el Builder.</li>
                            <li>Tanto los <strong>Mensajes Programados</strong> como los <strong>Cumpleaños de Viewers</strong> utilizarán esta cuenta para enviar mensajes.</li>
<li>Para que los mensajes con <strong>/announce</strong> salgan con el banner destacado de Twitch, la cuenta del bot debe ser <strong>Moderador</strong> (<code>/mod EmiliaMaria_exe</code>) y su token debe tener el permiso <code>moderator:manage:announcements</code>.</li>
                            <li>Cuenta con <strong>auto-reconexión continua</strong> y <strong>Heartbeat Keep-Alive</strong> para que nunca se caiga durante tus transmisiones.</li>
                        </ul>
                    </div>

                    {/* Live Bot Console */}
                    <div className="card animate-slide-down" style={{ padding: '20px', display: 'flex', flexDirection: 'column', height: '360px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Terminal size={15} color="#38bdf8" /> Registro de Conexión en Vivo
                            </h4>
                            {setBotLogs && (
                                <button
                                    type="button"
                                    onClick={() => setBotLogs([])}
                                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.72rem', cursor: 'pointer' }}
                                >
                                    Limpiar
                                </button>
                            )}
                        </div>

                        <div style={{
                            flex: 1,
                            background: '#090d16',
                            border: '1px solid rgba(255,255,255,0.06)',
                            borderRadius: '10px',
                            padding: '12px',
                            fontFamily: 'Consolas, monospace',
                            fontSize: '0.78rem',
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column-reverse',
                            gap: '4px'
                        }}>
                            {(botLogs || []).map((log, idx) => (
                                <div key={idx} style={{ lineHeight: 1.4, color: log.includes('Error') ? '#ef4444' : log.includes('¡Conectado') ? '#22c55e' : log.includes('Cumpleaños') ? '#ec4899' : '#94a3b8' }}>
                                    {log}
                                </div>
                            ))}
                            {(!botLogs || botLogs.length === 0) && (
                                <div style={{ color: '#475569', fontStyle: 'italic', textAlign: 'center', marginTop: '2.5rem' }}>
                                    Sin eventos recientes...
                                </div>
                            )}
                        </div>
                    </div>

                </div>

            </div>

        </div>
    );
}
