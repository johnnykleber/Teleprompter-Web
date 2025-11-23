import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Play,
  Pause,
  Settings,
  Type,
  Monitor,
  Smartphone,
  Copy,
  AlignLeft,
  AlignCenter,
  AlignRight,
  FlipHorizontal,
  MoveHorizontal
} from 'lucide-react';

/**
 * SERVIÇO DE COMUNICAÇÃO (SOCKET REAL)
 * Adaptado para usar socket.io-client com o backend fornecido.
 */
class SocketService {
  private socket: Socket | null = null;
  private listeners: { [key: string]: (payload: any) => void } = {};
  private roomId: string | null = null;

  constructor() {
    // Conecta ao backend na porta 3001 (conforme definido no server/index.js)
    // Usa window.location.hostname para funcionar na rede local
    const SERVER_URL = `http://${window.location.hostname}:3001`;
    this.socket = io(SERVER_URL);

    this.socket.on('connect', () => {
      console.log('Conectado ao servidor Socket.io');
    });

    this.socket.on('receive_state', (state: any) => {
      if (this.listeners['receive_state']) {
        this.listeners['receive_state'](state);
      }
    });
  }

  joinRoom(roomId: string) {
    this.roomId = roomId;
    this.socket?.emit('join_room', roomId);
    console.log(`Entrou na sala ${roomId}`);
  }

  sendState(state: any) {
    if (this.roomId && this.socket) {
      this.socket.emit('send_state', { roomId: this.roomId, state });
    }
  }

  onStateReceived(callback: (payload: any) => void) {
    this.listeners['receive_state'] = callback;
  }
}

// Instância única do serviço
const socketService = new SocketService();

/**
 * HOOK DE SCROLL SUAVE
 */
const useAutoScroll = (isPlaying: boolean, speed: number, containerRef: React.RefObject<HTMLDivElement | null>) => {
  useEffect(() => {
    let animationFrameId: number = 0;
    let lastTime = 0;
    let accumulator = 0;

    const scroll = (time: number) => {
      if (!lastTime) lastTime = time;
      const deltaTime = time - lastTime;
      lastTime = time;

      if (containerRef.current && isPlaying) {
        const pixelsPerSecond = speed * 15;
        const pixelsToScroll = (pixelsPerSecond * deltaTime) / 1000;

        accumulator += pixelsToScroll;

        if (accumulator >= 1) {
          const pixels = Math.floor(accumulator);
          containerRef.current.scrollTop += pixels;
          accumulator -= pixels;
        }
      }
      animationFrameId = requestAnimationFrame(scroll);
    };

    if (isPlaying) {
      animationFrameId = requestAnimationFrame(scroll);
    } else {
      cancelAnimationFrame(animationFrameId);
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, speed, containerRef]);
};

/**
 * COMPONENTE PRINCIPAL
 */
export default function TeleprompterApp() {
  const [step, setStep] = useState<'lobby' | 'host' | 'client'>('lobby');
  const [roomId, setRoomId] = useState('sala-1');

  // Estado Global do Prompter
  const [prompterState, setPrompterState] = useState({
    text: "Bem-vindo ao Teleprompter Web.\n\nEste é um texto de exemplo.\nVocê pode editá-lo no painel do Host e ele atualizará aqui em tempo real.\n\nAjuste a velocidade, tamanho da fonte e espelhamento conforme necessário.\n\nBom uso!",
    isPlaying: false,
    speed: 3,
    fontSize: 64,
    alignment: 'left' as 'left' | 'center' | 'right',
    marginH: 10, // NOVO: Margem lateral em porcentagem (0-45)
    isMirrored: false,
    bgColor: '#000000',
    textColor: '#ffffff'
  });

  // Função para entrar na sala
  const joinRoom = (role: 'host' | 'client') => {
    socketService.joinRoom(roomId);
    setStep(role);
  };

  // Função usada APENAS pelo HOST para atualizar estado
  const updateState = (updates: Partial<typeof prompterState>) => {
    const newState = { ...prompterState, ...updates };
    setPrompterState(newState);
    socketService.sendState(newState);
  };

  // Efeito usado APENAS pelo CLIENTE para ouvir mudanças
  useEffect(() => {
    if (step === 'client') {
      socketService.onStateReceived((newState) => {
        setPrompterState(prev => ({ ...prev, ...newState }));
      });
    }
  }, [step]);

  // Renderização condicional
  if (step === 'lobby') return <LobbyView roomId={roomId} setRoomId={setRoomId} onJoin={joinRoom} />;
  if (step === 'host') return <HostView state={prompterState} updateState={updateState} roomId={roomId} onExit={() => setStep('lobby')} />;
  if (step === 'client') return <ClientView state={prompterState} onExit={() => setStep('lobby')} />;

  return null;
}

/**
 * TELA DE ENTRADA (LOBBY)
 */
function LobbyView({ roomId, setRoomId, onJoin }: { roomId: string, setRoomId: (id: string) => void, onJoin: (role: 'host' | 'client') => void }) {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800 rounded-xl shadow-2xl p-8 border border-slate-700">
        <h1 className="text-3xl font-bold mb-2 text-center bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Teleprompter Sync
        </h1>
        <p className="text-slate-400 text-center mb-8">Controle remoto em tempo real via WebSocket</p>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Nome da Sala</label>
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
              placeholder="Ex: Estudio-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onJoin('host')}
              className="flex flex-col items-center justify-center p-6 bg-blue-600 hover:bg-blue-700 rounded-xl transition group"
            >
              <Monitor className="w-8 h-8 mb-3 text-blue-200 group-hover:text-white" />
              <span className="font-bold">Sou o Host</span>
              <span className="text-xs text-blue-200 mt-1">Controlador (PC/Mac)</span>
            </button>

            <button
              onClick={() => onJoin('client')}
              className="flex flex-col items-center justify-center p-6 bg-purple-600 hover:bg-purple-700 rounded-xl transition group"
            >
              <Smartphone className="w-8 h-8 mb-3 text-purple-200 group-hover:text-white" />
              <span className="font-bold">Sou o Prompter</span>
              <span className="text-xs text-purple-200 mt-1">iPad/Tablet/Celular</span>
            </button>
          </div>

          <div className="text-xs text-center text-slate-500 mt-4 bg-slate-900/50 p-2 rounded">
            💡 Dica: Abra esta página em duas abas (ou dispositivos) diferentes, use o mesmo nome de sala e teste a sincronia!
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * TELA DO CONTROLADOR (HOST)
 */
function HostView({ state, updateState, roomId, onExit }: { state: any, updateState: (u: any) => void, roomId: string, onExit: () => void }) {
  const [activeTab, setActiveTab] = useState<'script' | 'appearance'>('script');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Link copiado! (Na prática você enviaria isso para o tablet)");
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-4">
          <button onClick={onExit} className="text-slate-500 hover:text-red-500 font-bold">✕ Sair</button>
          <div className="flex items-center space-x-2 text-sm">
            <span className="text-slate-500">Sala:</span>
            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-300 font-bold">{roomId}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => updateState({ isPlaying: !state.isPlaying })}
            className={`flex items-center space-x-2 px-6 py-2 rounded-full font-bold transition-all shadow-lg ${state.isPlaying
              ? 'bg-red-500 hover:bg-red-600 text-white'
              : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
          >
            {state.isPlaying ? <><Pause size={20} /> <span>PAUSAR</span></> : <><Play size={20} /> <span>INICIAR</span></>}
          </button>
        </div>

        <button onClick={handleCopyLink} className="text-slate-400 hover:text-blue-600">
          <Copy size={20} />
        </button>
      </header>

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* Editor Area */}
        <div className="flex-1 flex flex-col p-4 bg-slate-50 relative">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
            <div className="border-b border-slate-100 p-2 flex space-x-1">
              <TabButton active={activeTab === 'script'} onClick={() => setActiveTab('script')} icon={<Type size={16} />} label="Roteiro" />
              <TabButton active={activeTab === 'appearance'} onClick={() => setActiveTab('appearance')} icon={<Settings size={16} />} label="Aparência" />
            </div>

            {activeTab === 'script' ? (
              <textarea
                value={state.text}
                onChange={(e) => updateState({ text: e.target.value })}
                className="flex-1 w-full p-6 text-lg text-slate-800 resize-none focus:outline-none font-mono leading-relaxed"
                placeholder="Cole seu roteiro aqui..."
              />
            ) : (
              <div className="p-6 space-y-8 overflow-y-auto">

                {/* --- NOVO CONTROLE: MARGEM LATERAL --- */}
                <ControlGroup label="Largura do Texto (Margens)">
                  <div className="flex items-center space-x-4">
                    <MoveHorizontal className="text-slate-400" />
                    <input
                      type="range" min="0" max="45" value={state.marginH}
                      onChange={(e) => updateState({ marginH: Number(e.target.value) })}
                      className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-sm font-mono w-12 text-right">{state.marginH}%</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Aumente para estreitar o texto em telas largas.</p>
                </ControlGroup>
                {/* ------------------------------------- */}

                {/* Controles de Aparência */}
                <ControlGroup label="Tamanho da Fonte">
                  <input
                    type="range" min="20" max="150" value={state.fontSize}
                    onChange={(e) => updateState({ fontSize: Number(e.target.value) })}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>Pequeno</span>
                    <span>{state.fontSize}px</span>
                    <span>Gigante</span>
                  </div>
                </ControlGroup>

                <ControlGroup label="Alinhamento">
                  <div className="flex bg-slate-100 p-1 rounded-lg w-fit">
                    <AlignBtn active={state.alignment === 'left'} onClick={() => updateState({ alignment: 'left' })} icon={<AlignLeft size={20} />} />
                    <AlignBtn active={state.alignment === 'center'} onClick={() => updateState({ alignment: 'center' })} icon={<AlignCenter size={20} />} />
                    <AlignBtn active={state.alignment === 'right'} onClick={() => updateState({ alignment: 'right' })} icon={<AlignRight size={20} />} />
                  </div>
                </ControlGroup>

                <ControlGroup label="Modo Espelho (Para Teleprompter Físico)">
                  <button
                    onClick={() => updateState({ isMirrored: !state.isMirrored })}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg border ${state.isMirrored ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-600'}`}
                  >
                    <FlipHorizontal size={20} />
                    <span>{state.isMirrored ? 'Espelhamento ATIVO' : 'Espelhamento DESATIVADO'}</span>
                  </button>
                  <p className="text-xs text-slate-500 mt-2">Inverte o texto horizontalmente para leitura em espelhos.</p>
                </ControlGroup>

                <ControlGroup label="Cores">
                  <div className="flex gap-4">
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">Fundo</label>
                      <input type="color" value={state.bgColor} onChange={(e) => updateState({ bgColor: e.target.value })} className="h-10 w-20 cursor-pointer rounded border border-slate-300" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">Texto</label>
                      <input type="color" value={state.textColor} onChange={(e) => updateState({ textColor: e.target.value })} className="h-10 w-20 cursor-pointer rounded border border-slate-300" />
                    </div>
                  </div>
                </ControlGroup>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Controls (Always visible speed control) */}
        <div className="w-20 bg-white border-l border-slate-200 flex flex-col items-center py-6 space-y-6 shadow-xl z-10">
          <div className="flex flex-col items-center h-full">
            <span className="text-xs font-bold text-slate-400 mb-2 rotate-180" style={{ writingMode: 'vertical-rl' }}>VELOCIDADE</span>
            <div className="h-64 relative w-2 bg-slate-100 rounded-full flex justify-center">
              <input
                type="range"
                min="0" max="10" step="0.5"
                value={state.speed}
                onChange={(e) => updateState({ speed: Number(e.target.value) })}
                className="absolute w-64 h-8 -rotate-90 origin-center top-28 cursor-pointer opacity-0 z-10"
              />
              <div
                className="absolute bottom-0 w-full bg-blue-500 rounded-full transition-all"
                style={{ height: `${(state.speed / 10) * 100}%` }}
              />
              <div
                className="absolute w-6 h-6 bg-white border-2 border-blue-500 rounded-full shadow-md pointer-events-none transition-all"
                style={{ bottom: `calc(${(state.speed / 10) * 100}% - 12px)` }}
              />
            </div>
            <span className="text-lg font-bold text-slate-700 mt-4">{state.speed}</span>
          </div>
        </div>

      </div>
    </div>
  );
}

/**
 * TELA DO PROMPTER (CLIENTE)
 */
function ClientView({ state, onExit }: { state: any, onExit: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Ativa o wake lock ao montar
  useEffect(() => {
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator) {
        try {
          await (navigator as any).wakeLock.request('screen');
          console.log('Wake Lock active');
        } catch (err) {
          console.log('Wake lock failed', err);
        }
      }
    };
    requestWakeLock();
  }, []);

  // Hook customizado de scroll
  useAutoScroll(state.isPlaying, state.speed, containerRef);

  return (
    <div
      className="fixed inset-0 overflow-hidden select-none z-50 transition-colors duration-300"
      style={{ backgroundColor: state.bgColor }}
    >
      {/* Botão de saída discreto (aparece no hover) */}
      <button
        onClick={onExit}
        className="absolute top-0 right-0 p-4 opacity-0 hover:opacity-50 text-white z-50 transition-opacity"
      >
        ✕
      </button>

      {/* Indicador de Status (apenas quando pausado) */}
      {!state.isPlaying && (
        <div className="absolute top-4 left-4 px-3 py-1 bg-red-500/80 text-white text-xs font-bold rounded uppercase tracking-wider z-50 backdrop-blur-sm animate-pulse">
          Pausado
        </div>
      )}

      {/* Container de Scroll */}
      <div
        ref={containerRef}
        className="w-full h-full overflow-y-auto no-scrollbar relative"
        style={{ scrollBehavior: 'auto' }} // Importante: auto para não brigar com JS
      >
        {/* Padding superior/inferior para permitir que o texto comece/termine no centro */}
        <div style={{ height: '45vh' }} />

        <div
          className="max-w-5xl mx-auto px-8 pb-12 transition-all duration-300 ease-linear origin-center"
          style={{
            color: state.textColor,
            fontSize: `${state.fontSize}px`,
            textAlign: state.alignment,
            transform: state.isMirrored ? 'scaleX(-1)' : 'none',
            lineHeight: 1.4,
            fontWeight: 600,
            // --- APLICAÇÃO DA MARGEM ---
            paddingLeft: `${state.marginH}vw`,
            paddingRight: `${state.marginH}vw`
            // ---------------------------
          }}
        >
          {state.text.split('\n').map((line: string, i: number) => (
            <p key={i} className={`mb-4 ${line.trim() === '' ? 'h-8' : ''}`}>
              {line}
            </p>
          ))}
        </div>

        <div style={{ height: '45vh' }} />

        {/* Marcador Central (Opcional - Ajuda na leitura) */}
        <div className="fixed top-1/2 left-4 right-4 h-px bg-red-500/20 pointer-events-none z-40 flex justify-between items-center">
          <div className="w-2 h-4 bg-red-500/50"></div>
          <div className="w-2 h-4 bg-red-500/50"></div>
        </div>
      </div>
    </div>
  );
}

/* --- Componentes UI Auxiliares --- */

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${active ? 'bg-slate-100 text-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
      }`}
  >
    {icon} <span>{label}</span>
  </button>
);

const ControlGroup = ({ label, children }: any) => (
  <div className="border-b border-slate-100 pb-6 last:border-0">
    <label className="block text-sm font-bold text-slate-700 mb-3">{label}</label>
    {children}
  </div>
);

const AlignBtn = ({ active, onClick, icon }: any) => (
  <button
    onClick={onClick}
    className={`p-2 rounded ${active ? 'bg-white shadow text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
  >
    {icon}
  </button>
);
