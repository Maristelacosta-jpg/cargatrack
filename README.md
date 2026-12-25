# CargaTrack 🚚

Painel colorido de rastreamento de cargas, responsivo para computadores e celulares, com instalação como aplicativo web progressivo (PWA).

## Funcionalidades

- Mapa esquemático com rotas e veículos simulados em movimento
- Seleção de cargas, zoom e detalhes de origem e destino
- Indicadores de trânsito, atrasos e entregas
- Filtros por status e alertas com marcação de leitura
- Pausa e retomada da simulação
- PWA com cache para uso offline após a primeira visita

## Executar

Requer Node.js 20 ou superior.

```bash
npm start
```

Abra http://localhost:3000. Não há dependências externas.

```bash
npm test
```

## Instalar no celular

Publique por HTTPS e abra o endereço no navegador. Use **Instalar app** quando disponível. No iPhone, use o menu de compartilhamento do Safari e **Adicionar à Tela de Início**.

## GitHub Pages

Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/(root)` e salve. A aplicação está na raiz do projeto. A instalação e o cache exigem HTTPS ou localhost.

## Dados e limites

As posições, rotas, velocidades e previsões são simuladas. O mapa é ilustrativo. A simulação roda no navegador e reinicia ao recarregar a página. Não há integração GPS, autenticação ou banco de dados. Uma versão operacional precisaria de uma API de rastreamento e controles de acesso.

## Estrutura

- `index.html`, `styles.css`, `app.js` — interface
- `core.js` — dados e cálculo de posições
- `manifest.webmanifest`, `sw.js` — instalação e cache
- `server.js` — servidor local
- `test/core.test.js` — testes da simulação
