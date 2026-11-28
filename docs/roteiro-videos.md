# Vídeos de /recursos

A seção **Recursos** da landing (`site/recursos.js`) mostra 7 recursos, cada um com um vídeo do app rodando de verdade. Os arquivos ficam em `site/assets/app/video/<nome>-<dark|light>[-hd].mp4|webm` e são gerados por `tools/encode-clips.sh`.

| # | Recurso | Arquivo | O que o vídeo mostra |
|---|---|---|---|
| 1 | Traga o conteúdo | `nova-tarefa` | colar o link de uma aula, escolher a IA, criar e acompanhar o pipeline (baixar, converter, transcrever, resumir) |
| 2 | Monte livros com suas páginas | `livros` | um livro pronto aberto; depois criar um livro, organizar, adicionar páginas e ver o sumário |
| 3 | Mapa mental | `mapa-mental` | abrir uma página e gerar o mapa |
| 4 | Infográfico | `infografico` | abrir uma página e montar o infográfico |
| 5 | Leitura sem distração | `leitura` | entrar no modo leitura (só o texto) e ajustar o tamanho da letra pela margem |
| 6 | Pergunte ao seu texto (RAG) | `chat-rag` | perguntar na Conversa; a resposta cita as páginas da biblioteca e abre a referência |
| 7 | Backup em um clique | `backup` | (gravação antiga, ainda não refeita) |

## Como foram gravados
O app (`main` do repositório do desktop) rodou com uma **cópia** da biblioteca e das configurações (nada do uso real foi alterado), controlado por Playwright. Os quadros vêm do screencast do Chromium e o cursor é desenhado por cima, porque o screencast não grava o cursor. As partes de IA (infográfico, chat, resumo de vídeo) usaram a chave Gemini configurada no app.

## Como regravar um recurso
1. Grave a tela do app em 1360x820, já começando na ação (sem o mouse andando antes do primeiro clique).
2. `START=0.5 DURATION=8 SPEED=1.2 tools/encode-clips.sh gravacao.mp4 <nome> dark` (e o mesmo com `light`).
3. O nome do arquivo tem de bater com o `data-clip` do botão em `site/index.html`. Um teste confere que os 7 recursos têm vídeo nos dois temas.

Os ícones das IAs (`site/assets/ia/`) são os mesmos de `renderer/src/assets/providers` do app. As marcas são das empresas; a Anthropic pede aprovação para usar o logo (veja o README dessa pasta no app).
