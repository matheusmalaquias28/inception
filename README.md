# Inception

Plataforma interna para concepção, validação e produção de ofertas low ticket pela metodologia MVT.

## Requisitos

- Node.js 20+
- npm
- Docker Desktop, caso queira executar o Supabase localmente
- Um projeto Supabase para autenticação e dados remotos

## Configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env.local` e preencha:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```

3. Aplique a migração em um projeto remoto:

   ```bash
   npx supabase login
   npx supabase link
   npx supabase db push
   ```

   Para desenvolvimento local, inicie o Docker Desktop e execute:

   ```bash
   npx supabase start
   npx supabase db reset
   ```

4. Inicie a aplicação:

   ```bash
   npm run dev
   ```

Sem as variáveis do Supabase, a interface abre em modo de demonstração para permitir a revisão visual da fundação.

## Scripts

- `npm run dev`: servidor de desenvolvimento
- `npm run build`: build de produção
- `npm run lint`: análise estática
- `npm run typecheck`: verificação de tipos

## Banco de dados

A migração inicial cria o modelo completo da plataforma, RLS para usuários autenticados, bucket privado `inception-files`, colunas iniciais do kanban, 21 elementos MVT e as 18 tarefas padrão da esteira.
"# inception" 
