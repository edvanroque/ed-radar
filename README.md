<p align="center"><img src="imagens/logo.png" width="110" alt="Logo do Ed Radar"></p>

<h1 align="center">Ed Radar</h1>
<p align="center"><b>Plataforma de inteligência para afiliados de e-commerce</b><br>
Descobre o que está vendendo, gera o link de afiliado e divulga sozinha.</p>

<p align="center">
  🔗 <a href="https://edradar.com.br/achados"><b>Ver a vitrine no ar</b></a>
</p>

---

## O problema

Quem trabalha como afiliado (Shopee, Mercado Livre, Amazon) gasta horas por dia procurando produtos,
copiando links, escrevendo legendas e postando nos grupos. É difícil saber **o que realmente está vendendo**
e **qual post trouxe venda**.

## A solução

O Ed Radar automatiza o ciclo inteiro:

1. **Coleta** todo dia milhares de produtos pelas APIs oficiais das lojas (~2.600 só da Shopee).
2. **Analisa** vendas, comissão, nota e variação de preço e monta um **ranking** e um **Raio-X de tendências**
   (produtos em alta, oportunidades, novidades).
3. **Agenda** as ofertas em turnos, misturando lojas e nichos, com **legenda gerada por modelos**.
4. **Publica** sozinho nos grupos de WhatsApp, nos Stories do Instagram e numa **vitrine pública** com busca.
5. **Mede** cliques (link curto próprio) e vendas (relatório de conversões da API) por grupo, horário e modelo de legenda.

Está **em produção**, usado todos os dias.

## Telas

| Início | Ranking | Raio-X |
|:---:|:---:|:---:|
| <img src="imagens/inicio.jpg" width="230"> | <img src="imagens/ranking-1.jpg" width="230"> | <img src="imagens/raiox.jpg" width="230"> |
| **Fila de postagens** | **Métricas** | **Vitrines temáticas** |
| <img src="imagens/fila-1.jpg" width="230"> | <img src="imagens/metricas.jpg" width="230"> | <img src="imagens/vitrines-1.jpg" width="230"> |

<sub>Os números laranja nas fotos são marcações do tutorial interno do sistema. Dados pessoais foram borrados.</sub>

## Arquitetura

```mermaid
flowchart LR
    subgraph Coleta diária
        GA[GitHub Actions<br/>+ pg_cron] --> PY[Coletor Python]
        PY -->|GraphQL assinado SHA256| SH[API de afiliados<br/>Shopee]
        CR[pg_cron] --> MLC[Coleta Mercado Livre<br/>OAuth 2.0 + PKCE]
    end

    PY --> DB[(PostgreSQL<br/>Supabase<br/>RLS por usuário)]
    MLC --> DB

    subgraph Painel Next.js na Vercel
        UI[Painel React<br/>login Supabase Auth] --> API[Rotas de servidor]
    end

    DB <--> API
    CRON[pg_cron a cada minuto] --> FILA[/api/fila/processar/]
    FILA --> WA[Grupos de WhatsApp]
    FILA --> IG[Instagram Graph API<br/>Stories e carrossel]
    FILA --> VIT[Vitrine pública]
    VIT --> LC[Link curto próprio<br/>conta cliques]
    SH -->|relatório de conversões| API
```

## Funcionalidades

- **Ranking** por loja e nicho, com filtros de comissão, nota e 4 ordenações.
- **Raio-X**: compara coletas de 24 h, 7 e 30 dias e aponta produtos em alta, oportunidades (comissão alta + muitas vendas) e novidades.
- **Piloto automático**: todo dia escolhe produtos novos (em alta, com queda de preço, que já venderam antes) e completa a fila sozinho.
- **Fila inteligente**: agendamento por turnos ou intervalos, fuso de Brasília, limite diário por grupo, sem repetir produto
  (inclusive o mesmo produto em anúncios diferentes) e com mistura ponderada de lojas e nichos.
- **Legendas por modelo** (oferta direta, problema e solução, prova social…) com rodízio sem repetir o último e regras para nunca inventar desconto ou prazo.
- **Envio automático** com foto, publicação imediata e controle de falhas (trava contra envio duplicado, 3 tentativas, reagendamento).
- **Instagram**: Story de cada oferta, carrossel diário e respostas automáticas por direct via webhook.
- **Vitrine pública** com busca por número, filtros por nicho e vitrines temáticas (Black Friday, Natal até R$ 50).
- **Métricas**: cliques, melhores horários, conversão por produto, por grupo e por modelo de legenda.
- **Extensão para o Chrome** (Manifest V3) para cadastrar produtos de lojas sem API.

## Tecnologias

| Camada | Ferramentas |
|---|---|
| Coleta | Python, `requests`, GraphQL, GitHub Actions |
| Banco | PostgreSQL (Supabase), Row Level Security, views, `pg_cron`, `pg_net`, Vault |
| Back-end | Next.js 16 (rotas de servidor), `postgres.js`, OAuth 2.0 com PKCE, webhooks com assinatura HMAC |
| Front-end | React 19, CSS com tema claro e escuro, layout para celular |
| Integrações | API de afiliados da Shopee, API do Mercado Livre, Instagram Graph API, API de WhatsApp |
| Infra | Vercel (deploy a cada push), Supabase, domínio próprio com SSL |

Em números: ~19 mil linhas de código, 47 migrações de banco e 5 lojas integradas.

## Segurança

- Chaves e senhas só em variáveis de ambiente, nunca no front-end nem no Git.
- **RLS em todas as tabelas**: cada usuário só vê os próprios dados; o acesso anônimo recebe 401.
- Chamadas às APIs das lojas só em rotas de servidor que exigem login.
- Webhooks e rotas agendadas validam assinatura e segredo compartilhado.
- Só APIs oficiais para coletar dados, respeitando os limites de requisição.

## Exemplos de código

O código completo é privado (sistema em uso comercial). Dois trechos ilustrativos:

- [`exemplos/api_shopee.py`](exemplos/api_shopee.py): chamada GraphQL assinada com SHA256, com *retry* e *backoff* para limite de requisições.
- [`exemplos/intercalar.js`](exemplos/intercalar.js): algoritmo que distribui os posts da fila misturando nichos e lojas com pesos.

## Autor

**Edvan Roque**: projeto pessoal desenvolvido durante o curso de programação (2026).
