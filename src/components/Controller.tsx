import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';

interface ControllerProps {
    socket: Socket | null;
}

export const Controller: React.FC<ControllerProps> = ({ socket }) => {
    const [text, setText] = useState('');
    const [settings, setSettings] = useState({
        fontSize: 50,
        speed: 2,
        alignment: 'left',
        textColor: '#ffffff',
        bgColor: '#000000',
        mirror: false
    });
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        if (!socket) return;

        socket.on('sync-state', (state: any) => {
            setText(state.text);
            setSettings(state.settings);
            setIsPlaying(state.scroll.isPlaying);
        });

        return () => {
            socket.off('sync-state');
        };
    }, [socket]);

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newText = e.target.value;
        setText(newText);
        socket?.emit('update-text', newText);
    };

    const handleSettingChange = (key: string, value: any) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        socket?.emit('update-settings', newSettings);
    };

    const togglePlay = () => {
        const newIsPlaying = !isPlaying;
        setIsPlaying(newIsPlaying);
        socket?.emit('control-scroll', { isPlaying: newIsPlaying, speed: settings.speed });
    };

    const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const speed = Number(e.target.value);
        handleSettingChange('speed', speed);
        if (isPlaying) {
            socket?.emit('control-scroll', { isPlaying: true, speed });
        }
    };

    const saveScript = () => {
        localStorage.setItem('teleprompter_script', text);
        alert('Roteiro salvo com sucesso!');
    };

    const loadScript = () => {
        const saved = localStorage.getItem('teleprompter_script');
        if (saved) {
            setText(saved);
            socket?.emit('update-text', saved);
        } else {
            alert('Nenhum roteiro salvo encontrado.');
        }
    };

    const forceSync = () => {
        socket?.emit('update-text', text);
        socket?.emit('update-settings', settings);
        socket?.emit('control-scroll', { isPlaying, speed: settings.speed });
    };

    const resetScroll = () => {
        socket?.emit('control-scroll', { isPlaying: false, position: 0 });
        setIsPlaying(false);
    };

    return (
        <div className="min-h-screen bg-[#1a1a1a] text-[#e0e0e0] font-serif selection:bg-[#d4af37]/30 relative overflow-hidden">
            {/* Background Ambient Light - Subtle Gold */}
            <div className="fixed top-[-20%] left-[-10%] w-[60vw] h-[60vw] bg-[#d4af37] opacity-[0.02] rounded-full blur-[120px] pointer-events-none" />
            <div className="fixed bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] bg-[#8a702a] opacity-[0.02] rounded-full blur-[120px] pointer-events-none" />

            <div className="relative z-10 p-6 h-screen flex flex-col">
                <header className="mb-6 flex justify-between items-center scribe-panel p-4 rounded-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-sm border border-[#d4af37]/30 flex items-center justify-center bg-[#151515]">
                            <span className="text-2xl text-[#d4af37]">✒️</span>
                        </div>
                        <div>
                            <h1 className="text-2xl font-display font-bold text-[#d4af37] tracking-tight">
                                Teleprompter Pro
                            </h1>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold bg-[#d4af37]/10 text-[#d4af37] px-2 py-0.5 rounded-sm uppercase tracking-widest border border-[#d4af37]/20">Controlador</span>
                                <span className="text-xs text-gray-500 font-sans">v2.0 Scribe</span>
                            </div>
                        </div>
                    </div>

                    <div className={`flex items-center gap-3 px-5 py-2.5 rounded-sm text-sm font-semibold transition-all border ${socket?.connected
                        ? 'text-[#d4af37] border-[#d4af37]/30 bg-[#d4af37]/5'
                        : 'text-red-400 border-red-500/30 bg-red-500/5'
                        }`}>
                        <div className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-[#d4af37]' : 'bg-red-400'}`} />
                        <span className="font-sans tracking-widest text-xs">{socket?.connected ? 'ONLINE' : 'OFFLINE'}</span>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                    {/* Text Editor */}
                    <div className="lg:col-span-8 flex flex-col h-full">
                        <div className="scribe-panel rounded-sm p-1 flex-1 flex flex-col overflow-hidden">
                            <div className="px-6 py-4 border-b border-[#404040] flex justify-between items-center bg-[#202020]">
                                <label className="text-sm font-bold text-[#d4af37] flex items-center gap-2 uppercase tracking-widest font-sans">
                                    <span>📝</span> Editor de Roteiro
                                </label>
                                <span className="text-xs font-mono text-gray-500 bg-[#151515] border border-[#333] px-3 py-1 rounded-sm">
                                    {text.length} CARACTERES
                                </span>
                            </div>
                            <textarea
                                className="w-full flex-1 bg-[#151515] text-[#e0e0e0] p-8 focus:outline-none resize-none font-serif text-xl leading-relaxed placeholder-gray-600 scrollbar-thin scrollbar-thumb-[#404040] scrollbar-track-transparent"
                                value={text}
                                onChange={handleTextChange}
                                placeholder="Escreva sua obra prima aqui..."
                                spellCheck={false}
                            />
                        </div>
                    </div>

                    {/* Controls Sidebar */}
                    <div className="lg:col-span-4 flex flex-col gap-6 h-full overflow-y-auto pr-2">

                        {/* Main Control Grid */}
                        <div className="scribe-panel rounded-sm p-6">
                            <h2 className="text-xs font-bold text-[#8a702a] uppercase tracking-widest mb-6 flex items-center gap-2 font-sans border-b border-[#333] pb-2">
                                🎮 Comandos
                            </h2>

                            <div className="grid grid-cols-2 gap-4">
                                {/* Playback Toggle */}
                                <button
                                    onClick={togglePlay}
                                    className={`col-span-1 py-4 rounded-sm font-bold text-sm transition-all border flex flex-col items-center justify-center gap-2 ${isPlaying
                                        ? 'bg-[#1a1a1a] border-red-900 text-red-500 hover:bg-red-900/10'
                                        : 'bg-[#d4af37] border-[#d4af37] text-[#1a1a1a] hover:bg-[#b5952f] hover:border-[#b5952f]'
                                        }`}
                                >
                                    <span className="text-2xl font-serif">{isPlaying ? '⏸' : '▶'}</span>
                                    <span className="font-sans tracking-widest">{isPlaying ? 'PAUSAR' : 'REPRODUZIR'}</span>
                                </button>

                                {/* Mirror Mode */}
                                <button
                                    onClick={() => handleSettingChange('mirror', !settings.mirror)}
                                    className={`col-span-1 py-4 rounded-sm font-bold text-sm transition-all border flex flex-col items-center justify-center gap-2 ${settings.mirror
                                        ? 'bg-[#d4af37]/20 border-[#d4af37] text-[#d4af37]'
                                        : 'bg-transparent border-[#404040] text-gray-400 hover:border-[#d4af37] hover:text-[#d4af37]'
                                        }`}
                                >
                                    <span className="text-2xl">↔️</span>
                                    <span className="font-sans tracking-widest">ESPELHAR</span>
                                </button>

                                {/* Alignment Controls */}
                                <div className="col-span-2 bg-[#151515] p-2 rounded-sm border border-[#404040] flex gap-2">
                                    {['left', 'center', 'right'].map((align) => (
                                        <button
                                            key={align}
                                            onClick={() => handleSettingChange('alignment', align)}
                                            className={`flex-1 py-2 rounded-sm text-xl transition-all border ${settings.alignment === align
                                                ? 'bg-[#d4af37]/10 border-[#d4af37] text-[#d4af37]'
                                                : 'bg-transparent border-transparent text-gray-500 hover:text-[#d4af37]'
                                                }`}
                                            title={`Alinhar à ${align === 'left' ? 'Esquerda' : align === 'right' ? 'Direita' : 'Centro'}`}
                                        >
                                            {align === 'left' && '⇤'}
                                            {align === 'center' && '⇹'}
                                            {align === 'right' && '⇥'}
                                        </button>
                                    ))}
                                </div>

                                {/* Persistence Buttons */}
                                <button
                                    onClick={saveScript}
                                    className="col-span-1 py-3 scribe-button rounded-sm font-medium text-sm font-sans tracking-wide"
                                >
                                    💾 Salvar
                                </button>

                                <button
                                    onClick={loadScript}
                                    className="col-span-1 py-3 scribe-button rounded-sm font-medium text-sm font-sans tracking-wide"
                                >
                                    📂 Abrir
                                </button>

                                {/* Update/Sync Button */}
                                <button
                                    onClick={forceSync}
                                    className="col-span-2 py-3 border border-[#d4af37]/30 text-[#d4af37] hover:bg-[#d4af37]/10 rounded-sm transition-all font-bold text-sm tracking-widest uppercase font-sans"
                                >
                                    🔄 Sincronizar
                                </button>
                            </div>
                        </div>

                        {/* Sliders Section */}
                        <div className="scribe-panel rounded-sm p-6 flex-1">
                            <h2 className="text-xs font-bold text-[#8a702a] uppercase tracking-widest mb-6 flex items-center gap-2 font-sans border-b border-[#333] pb-2">
                                🎚️ Ajustes
                            </h2>

                            <div className="space-y-8">
                                {/* Speed */}
                                <div className="space-y-3">
                                    <div className="flex justify-between items-end">
                                        <label className="text-sm font-medium text-gray-400 font-sans">Velocidade</label>
                                        <span className="text-xl font-display font-bold text-[#d4af37]">{settings.speed}x</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="10"
                                        step="0.5"
                                        value={settings.speed}
                                        onChange={handleSpeedChange}
                                        className="w-full"
                                    />
                                </div>

                                {/* Font Size */}
                                <div className="space-y-3">
                                    <div className="flex justify-between items-end">
                                        <label className="text-sm font-medium text-gray-400 font-sans">Tamanho da Fonte</label>
                                        <span className="text-sm font-mono text-[#d4af37]">{settings.fontSize}px</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="20"
                                        max="150"
                                        value={settings.fontSize}
                                        onChange={(e) => handleSettingChange('fontSize', Number(e.target.value))}
                                        className="w-full"
                                    />
                                </div>

                                {/* Reset Button */}
                                <button
                                    onClick={resetScroll}
                                    className="w-full py-3 scribe-button rounded-sm text-gray-400 hover:text-[#d4af37] flex items-center justify-center gap-2 text-sm font-sans tracking-wide mt-8"
                                >
                                    <span>↺</span> Voltar ao Início
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
