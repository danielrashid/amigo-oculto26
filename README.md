# Amigo Oculto da Vovó

Site para sorteio de amigo oculto da família, com listas de **adultos** e **crianças** sorteadas separadamente. Cada participante seleciona seu nome, informa o email e recebe por email quem tirou.

## Como funciona

- **/**: participante escolhe grupo (Adultos/Crianças), seleciona o nome e informa email. Nomes já escolhidos ficam desabilitados. O resultado é enviado por email.
- **/admin**: organizador entra com senha, cadastra listas de adultos/crianças, salva ou gera sorteio. Salvar listas reseta seleções e sorteio anterior.

## Configuração

1. Instale dependências:
   ```bash
   npm install
   ```
2. Crie `.env.local` com base em `.env.example`.
3. Configure na Vercel:
   - Integração Redis/Upstash (fornece `KV_REST_API_URL` e `KV_REST_API_TOKEN`)
   - `BREVO_API_KEY`, `EMAIL_FROM` e `EMAIL_FROM_NAME` (remetente verificado no Brevo)
   - `ADMIN_PASSWORD`

## Desenvolvimento

```bash
npm run dev
```

## Deploy

Suba no Vercel e configure as variáveis de ambiente acima. O build usa `npm run build`.
