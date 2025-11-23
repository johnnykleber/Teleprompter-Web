import React, { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';

interface PrompterProps {
    socket: Socket | null;
}

export const Prompter: React.FC<PrompterProps> = ({ socket }) => {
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

    const containerRef = useRef<HTMLDivElement>(null);
    const lastScrollTime = useRef<number>(0);

    useEffect(() => {
        if (!socket) return;

        socket.on('sync-state', (state: any) => {
            setText(state.text);
            setSettings(state.settings);
            setIsPlaying(state.scroll.isPlaying);
            if (state.scroll.position !== undefined && !state.scroll.isPlaying) {
                if (containerRef.current) {
                    containerRef.current.scrollTop = state.scroll.position;
                }
            }
        });

        socket.on('update-text', (newText: string) => {
            setText(newText);
        });

        socket.on('update-settings', (newSettings: any) => {
            setSettings(newSettings);
        });

        socket.on('control-scroll', (scrollData: any) => {
            if (scrollData.isPlaying !== undefined) setIsPlaying(scrollData.isPlaying);
            if (scrollData.speed !== undefined) setSettings(prev => ({ ...prev, speed: scrollData.speed }));
            if (scrollData.position !== undefined) {
                if (containerRef.current) {
                    containerRef.current.scrollTop = scrollData.position;
                }
            }
        });

        return () => {
            socket.off('sync-state');
            socket.off('update-text');
            socket.off('update-settings');
            socket.off('control-scroll');
        };
    }, [socket]);

    // Scroll Logic
    useEffect(() => {
        if (isPlaying) {
            let animationFrameId: number;

            const animate = (time: number) => {
                if (lastScrollTime.current === 0) lastScrollTime.current = time;
                const delta = time - lastScrollTime.current;

                if (containerRef.current) {
                    // Speed factor: pixels per frame roughly. 
                    // Adjust multiplier to feel right. 
                    // Speed 1 = slow, Speed 10 = fast.
                    const pixelsToScroll = (settings.speed * 0.5) * (delta / 16);
                    containerRef.current.scrollTop += pixelsToScroll;
                }

                lastScrollTime.current = time;
                animationFrameId = requestAnimationFrame(animate);
            };

            lastScrollTime.current = 0;
            animationFrameId = requestAnimationFrame(animate);

            return () => {
                cancelAnimationFrame(animationFrameId);
            };
        } else {
            // When pausing, sync current position to server
            if (containerRef.current && socket) {
                socket.emit('sync-position', containerRef.current.scrollTop);
            }
        }
    }, [isPlaying, settings.speed, socket]);

    return (
        <div
            className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#1a1a1a] select-none font-serif"
            style={{ backgroundColor: settings.bgColor }}
        >
            {/* Background Ambient (Only visible if bg is default) */}
            {settings.bgColor === '#000000' && (
                <>
                    <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] bg-[#d4af37] opacity-[0.02] rounded-full blur-[150px] pointer-events-none" />
                    <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] bg-[#8a702a] opacity-[0.02] rounded-full blur-[150px] pointer-events-none" />
                </>
            )}

            <div
                ref={containerRef}
                className="h-full w-full overflow-y-auto no-scrollbar scroll-smooth relative z-10"
                style={{
                    transform: settings.mirror ? 'scaleX(-1)' : 'none',
                    scrollBehavior: 'auto'
                }}
            >
                {/* Padding to allow text to start in middle and end in middle */}
                <div style={{ height: '45vh' }} />

                <div
                    className="px-8 lg:px-24 max-w-6xl mx-auto transition-all duration-300 ease-out"
                    style={{
                        fontSize: `${settings.fontSize}px`,
                        textAlign: settings.alignment as any,
                        color: settings.textColor,
                        lineHeight: 1.6,
                        whiteSpace: 'pre-wrap',
                        fontFamily: '"Source Serif 4", serif',
                        textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                        fontWeight: 400,
                        letterSpacing: '0.01em'
                    }}
                >
                    {text || (
                        <div className="text-gray-600 text-center text-4xl mt-20 font-display italic tracking-widest opacity-40">
                            Aguardando Roteiro...
                        </div>
                    )}
                </div>

                <div style={{ height: '55vh' }} />
            </div>

            {/* Reading Guide Overlay */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-20">
                {/* Top Gradient Fade */}
                <div className="absolute top-0 left-0 w-full h-[35vh] bg-gradient-to-b from-[#1a1a1a] via-[#1a1a1a]/60 to-transparent" />

                {/* Reading Line Indicator - Elegant Gold Line */}
                <div className="absolute top-[45vh] left-0 w-full flex items-center opacity-30">
                    <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent" />
                    <div className="w-1.5 h-1.5 rounded-full bg-[#d4af37] mx-4 shadow-[0_0_10px_rgba(212,175,55,0.5)]" />
                    <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent" />
                </div>

                {/* Bottom Gradient Fade */}
                <div className="absolute bottom-0 left-0 w-full h-[45vh] bg-gradient-to-t from-[#1a1a1a] via-[#1a1a1a]/80 to-transparent" />
            </div>

            {/* Controls Overlay */}
            <div className="absolute top-8 right-8 z-50 flex gap-3 opacity-0 hover:opacity-100 transition-opacity duration-500">
                <button
                    className="w-14 h-14 scribe-button rounded-full flex items-center justify-center text-[#d4af37] hover:scale-105 active:scale-95 shadow-xl bg-[#1a1a1a]"
                    onClick={() => {
                        if (!document.fullscreenElement) {
                            document.documentElement.requestFullscreen().catch(e => console.log(e));
                        } else {
                            document.exitFullscreen().catch(e => console.log(e));
                        }
                    }}
                    title="Toggle Fullscreen"
                >
                    <span className="text-2xl">⛶</span>
                </button>
            </div>

            {/* Connection Status */}
            <div className={`absolute bottom-8 right-8 flex items-center gap-2 px-3 py-1.5 rounded-sm border z-50 transition-all duration-500 ${socket?.connected
                ? 'opacity-30 hover:opacity-100 border-[#d4af37]/20 bg-[#d4af37]/5'
                : 'opacity-100 border-red-500/30 bg-red-500/5'}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${socket?.connected ? 'bg-[#d4af37]' : 'bg-red-500'}`} />
                <span className="text-[10px] font-sans font-bold tracking-widest uppercase text-gray-500">
                    {socket?.connected ? 'ONLINE' : 'OFFLINE'}
                </span>
            </div>
        </div>
    );
};

