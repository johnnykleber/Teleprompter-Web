# Teleprompter Web

Uma aplicação web de Teleprompter moderna com controle remoto em tempo real via WebSocket. Ideal para criadores de conteúdo, apresentações e estúdios.

## 🚀 Funcionalidades

- **Sincronização em Tempo Real**: O que o controlador (Host) faz, o Prompter reflete instantaneamente.
- **Controles Completos**:
  - Play/Pause e ajuste de velocidade de rolagem.
  - Tamanho da fonte e cores (fundo e texto).
  - Alinhamento de texto (Esquerda, Centro, Direita).
  - **Modo Espelho**: Inverte o texto horizontalmente para uso com espelhos de teleprompter profissionais.
  - **Margem Lateral**: Ajuste a largura do texto para facilitar a leitura em monitores ultrawide.
- **Multi-Dispositivo**: Controle pelo computador e leia no tablet/celular.

## 🛠️ Tecnologias

- **Frontend**: React, Vite, TailwindCSS, Lucide React.
- **Backend**: Node.js, Express, Socket.io.

## 📦 Como Rodar

### Pré-requisitos

- Node.js instalado.

### Passo a Passo

1. **Instale as dependências**:
   ```bash
   npm install
   ```

2. **Inicie o Servidor Backend** (Responsável pela sincronização):
   ```bash
   node server/index.js
   ```
   _O servidor rodará na porta 3001._

3. **Inicie o Frontend** (Em outro terminal):
   ```bash
   npm run dev
   ```

4. **Acesse**:
   - Abra o link fornecido pelo Vite (geralmente `http://localhost:5173`).
   - Abra em duas abas/dispositivos diferentes.
   - Em uma escolha **Host** (Controlador).
   - Na outra escolha **Prompter** (Visualizador).
   - Use o mesmo "Nome da Sala" em ambos.

## 📱 Uso

1. **Lobby**: Digite o nome da sala (ex: "Estudio1") e escolha sua função.
2. **Host**: Cole seu roteiro, ajuste a aparência e controle a reprodução.
3. **Prompter**: Coloque em tela cheia no seu dispositivo de leitura.

---

Desenvolvido com ❤️.
