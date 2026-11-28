# Configuração dos lembretes por e-mail

O app envia lembretes individuais de mensalidades pendentes pela API transacional do Resend. Os envios são iniciados pelo administrador na tela **Lembretes**; não há disparo em massa ou agendamento automático.

## Configuração do servidor

Crie uma conta Resend, gere uma API key e verifique um domínio de envio. Depois configure no ambiente do servidor (por exemplo, no `.env` local e no painel de hospedagem):

```env
RESEND_API_KEY=
RESEND_FROM_EMAIL="Easely <cobranca@seudominio.com>"
```

O endereço usado em `RESEND_FROM_EMAIL` precisa pertencer a um domínio verificado no Resend. Mantenha `RESEND_API_KEY` no servidor, sem prefixo `NEXT_PUBLIC_`, e reinicie ou publique novamente o app depois de configurar.

## Dados dos alunos

O e-mail é obrigatório para novos cadastros. Para alunos já existentes, use **Editar e-mail** na lista de alunos. Registros sem e-mail não aparecem na lista de envio. O telefone é opcional e foi mantido no banco para preservar dados já cadastrados.

## Proteções implementadas

- Só aparecem cobranças não pagas pertencentes ao administrador autenticado.
- Cada envio é iniciado individualmente e registrado no Supabase.
- O app impede novo envio para a mesma cobrança no mesmo dia e envia uma chave de idempotência ao Resend para proteger também contra duplicações por timeout.
- As credenciais ficam no servidor. O histórico guarda o status, o código de falha e o identificador retornado pelo provedor.
