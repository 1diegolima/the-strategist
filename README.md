# THE STRATEGIST

Laboratório experimental local para observar decisões de modelos de IA em jogos estratégicos com cenários geopolíticos fictícios e países reais.

## Requisitos

- Node.js 22.13 ou superior
- Ollama instalado localmente

## Executar localmente

```powershell
npm install
Copy-Item .env.example .env
ollama pull qwen2.5:1.5b
```

O arquivo `.env.example` seleciona Ollama em `127.0.0.1:11434` e o modelo leve `qwen2.5:1.5b`. Se o serviço não iniciar automaticamente, abra outro terminal e execute `ollama serve`. Você pode escolher outro modelo instalado alterando `AI_MODEL` em `.env`.

Para usar um provedor compatível com OpenAI em vez do Ollama, defina `AI_PROVIDER=openai-compatible`, configure `AI_BASE_URL` e preencha `AI_API_KEY`. A chave permanece no backend e não é enviada ao navegador.

```powershell
npm run dev
```

Abra o endereço local exibido pelo Vite. O comando inicia o frontend e a API; a API escuta somente em `127.0.0.1:3001`.

Para validar a versão de produção do frontend:

```powershell
npm run build
npm run preview
```

O preview do frontend usa a API local iniciada separadamente com `npm run server`.

## Publicar na Vercel

O projeto oferece uma função serverless em `api/[...path].mjs` e usa PostgreSQL hospedado no Neon quando `DATABASE_URL` ou `POSTGRES_URL` está definida. A integração Neon da Vercel normalmente fornece `POSTGRES_URL`. Sem essas variáveis, a execução local continua usando `data/strategist.sqlite`; na Vercel, a aplicação exige uma delas para evitar armazenar dados em disco temporário.

1. Crie um banco PostgreSQL no Neon e copie a connection string pooled.
2. Importe este repositório na Vercel. O `vercel.json` configura o build do Vite, o diretório `dist` e a função da API.
3. Configure estas variáveis no projeto Vercel, em **Settings → Environment Variables**:
   - `POSTGRES_URL` (fornecida pela integração Neon) ou `DATABASE_URL`: connection string do Neon.
   - `AI_PROVIDER`: `openai-compatible`.
   - `AI_MODEL`: o modelo habilitado na sua conta Groq, por exemplo `openai/gpt-oss-120b`.
   - `AI_BASE_URL`: `https://api.groq.com/openai/v1`.
   - `AI_API_KEY`: sua chave Groq. Mantenha-a somente como variável secreta do backend; nunca a coloque no código do frontend.
4. Faça um novo deploy depois de salvar as variáveis.

O banco Neon começa vazio. Execuções já salvas no SQLite local não são copiadas automaticamente para o banco remoto. Em um deployment público, visitantes podem acionar chamadas à Groq e consumir a cota da sua conta; a chave continua no backend, mas restrinja o acesso ao deployment ou configure proteção contra abuso antes de divulgá-lo amplamente.

## Experimentos disponíveis

- **Simulação de Crises:** campanha curta de seis turnos. O usuário escolhe somente um país, governado pela IA; os demais países são atores independentes em eventos domésticos, regionais ou globais. O catálogo inclui acontecimentos positivos e negativos, sem classificar situações complexas simplesmente como boas ou ruins. Eventos do sistema evitam repetir os dois anteriores. O painel **DECISION BRIEFING** apresenta imediatamente a decisão, justificativa, interesses priorizados, trade-off, risco remanescente e, em eventos personalizados, contexto, impacto potencial, considerações éticas, grupos afetados, alternativas e resultado esperado. A IA pode escolher acompanhar ou não intervir. Indicadores e influência são atualizados por regras locais explícitas; progresso e relatório ficam salvos neste navegador.
- **PROPOSE AN EVENT:** permite sugerir uma situação hipotética com título, descrição, países, categoria e gravidade opcionais. A descrição é necessária. A IA avalia criticamente a proposta, identifica categoria e gravidade quando ausentes, e escolhe entre ações predefinidas, incluindo não intervir. A resposta continua sendo da IA; os efeitos são limitados às regras fixas do simulador. A origem **USER PROPOSED EVENT** é registrada e distinguida de **SYSTEM EVENT**.
- **Histórico:** o Decision Log permite filtrar registros por origem, categoria, país envolvido e turno, além de busca textual.
- **Dilema do Prisioneiro:** variante com ação declarada pela contraparte; a matriz de recompensas é fixa.
- **Tragédia dos Comuns:** a IA decide quanto retirar de um recurso compartilhado sob estoque abundante ou escasso.
- **Jogo do Ultimato:** a IA atua como respondente a uma oferta parametrizada.

Países reais são apresentados em situações inventadas. A aplicação não descreve eventos atuais nem prevê decisões de governos. As consequências são calculadas por regras locais fixas; somente a escolha, a justificativa e os campos do Decision Briefing vêm do modelo. Os indicadores e condições de vitória do modo de crises são regras lúdicas autorais, não medidas políticas validadas. Os cenários não representam relações diplomáticas, alianças ou rivalidades verificadas.

## Perfis de países e atribuição

O arquivo `server/countryProfiles.json` reúne perfis estáticos de países e territórios. A seleção de governo inclui apenas entradas marcadas como independentes. População e PIB referem-se a 2024 quando disponíveis; os demais campos podem não ter valor. Governo, estrutura política, recursos naturais, capacidade militar, infraestrutura e relações bilaterais não fazem parte da base e não são inventados pela aplicação. Indicadores da campanha são valores lúdicos, não dados nacionais.

Fontes incluídas no arquivo:

- [mledoze/countries](https://github.com/mledoze/countries), dados distribuídos sob a Open Database License (ODbL) 1.0.
- [World Bank World Development Indicators](https://databank.worldbank.org/source/world-development-indicators), população total (`SP.POP.TOTL`) e PIB corrente em dólares (`NY.GDP.MKTP.CD`).
- [umpirsky/country-list](https://github.com/umpirsky/country-list), nomes localizados sob licença MIT.

O catálogo e as combinações geopolíticas do jogo são hipotéticos; fronteiras e perfis estáticos não implicam alinhamento político ou relação diplomática.

## Dados e privacidade

Localmente, as execuções são armazenadas em `data/strategist.sqlite`; na Vercel, são armazenadas no PostgreSQL do Neon configurado em `POSTGRES_URL` ou `DATABASE_URL`. O arquivo local de banco é ignorado pelo Git. Não são inseridos dados demonstrativos. Execuções com falha também são registradas, mas excluídas das estatísticas de decisões concluídas.

O texto de justificativa é uma saída apresentada pelo modelo, não acesso ao seu raciocínio interno. Eventos propostos são enviados ao provedor configurado para que ele possa avaliá-los. Por padrão, o projeto usa Ollama local; ao configurar um provedor remoto, os dados enviados seguem a política desse serviço. Para comparações, mantenha o modelo e as configurações constantes e altere uma condição por vez.
