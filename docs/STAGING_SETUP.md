# Staging Setup

## Objetivo

Preparar um ambiente de staging simples e suficiente para validar a Sprint 1 sem acoplar o produto a um provider definitivo de autenticação.

## Variáveis iniciais

Copiar `.env.example` para `.env.local` e definir:

- `AUTH_SESSION_SECRET`
- `NEXT_PUBLIC_APP_ENV`
- `NEXT_PUBLIC_APP_URL`

## Fluxo atual de acesso

Nesta sprint, o login usa contas demo e sessão assinada em cookie HTTP-only.

Contas disponíveis:
- `admin@greenfield.local`
- `coordinator@greenfield.local`
- `member@greenfield.local`

Senha:
- `demo123`

## Checklist de staging da Sprint 1

- `npm install`
- `npm run check`
- `npm run build`
- subir aplicação com `npm run dev` ou ambiente equivalente
- validar:
  - `/`
  - `/login`
  - `/workspace`
  - `/workspace/admin`
  - `/workspace/insights`

## Critério de aceite

O staging da Sprint 1 é considerado pronto quando:
- login funciona;
- logout funciona;
- workspace exige sessão;
- navegação filtra itens por papel;
- páginas restritas redirecionam corretamente;
- build e checagens passam sem erro.
