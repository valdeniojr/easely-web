---
name: validar-pr
description: Valida um pull request antes de declará-lo pronto, executando lint, checagem de tipos, testes, verificador de comentários, paridade de chaves de tradução e leitura do console do app no navegador integrado do Codex via Chrome DevTools MCP.
---

# Validar PR

Use esta skill quando o usuário pedir validação ou liberação de um PR. Produza um relatório verificável e marque o PR como **PRONTO** somente quando todas as verificações obrigatórias estiverem verdes.

## Regras do gate

- Esta skill valida e recomenda o estado do PR; não aprova, mescla, publica nem altera o estado remoto do PR.
- Leia as instruções `AGENTS.md` aplicáveis e identifique a raiz do repositório, a branch e o diff do PR antes de rodar comandos.
- Execute os comandos no diretório e com o gerenciador de pacotes definidos pelo projeto. Não invente scripts ausentes nem instale ferramentas/dependências.
- Um comando obrigatório ausente, não executável, interrompido ou com resultado inconclusivo é **BLOQUEADO** e impede o estado **PRONTO**.
- Chaves de tradução são **N/A** somente se o projeto não tiver catálogos/locales. Se houver traduções mas não for possível determinar ou comparar as chaves, marque **BLOQUEADO**.
- Não altere código para silenciar falhas durante uma validação. Relate a falha e o comando para reproduzi-la.

## Verificações

### 1. Lint

Descubra o gerenciador pelo lockfile e leia os scripts do projeto. Execute o script de lint documentado, por exemplo `npm run lint`. Em monorepos, execute lint nos pacotes afetados pelo diff e nos quais ele seja obrigatório.

Registre o comando exato, código de saída e resumo de erros/avisos. Se não houver lint configurado, marque **BLOQUEADO**.

### 2. Tipos

Use primeiro um script de tipos declarado pelo projeto (`typecheck`, `check-types`, `type-check` ou equivalente). Se não existir, identifique a linguagem e use o verificador oficial já instalado e configurado no projeto (por exemplo, `tsc --noEmit` quando houver TypeScript e `tsconfig.json`).

Não instale compiladores. Se não houver verificação de tipos aplicável ou o comando falhar, marque **BLOQUEADO** e explique.

### 3. Testes

Execute o script de testes do projeto. Se não houver script, procure configuração e convenções existentes do runner antes de escolher um comando. Execute os testes relevantes exigidos pelo projeto; não confunda lint ou build com testes.

Se não houver suíte/runner de testes configurado, marque **BLOQUEADO: testes não configurados**. Não crie testes nem altere o projeto nesta skill.

### 4. Verificador de comentários

Procure a instrução ou script explícito de comentários no `AGENTS.md`, documentação, `package.json` e diretório de scripts. Execute somente o verificador documentado ou claramente identificado (por exemplo, um script chamado `check:comments`).

Não deduza um comando lendo comentários aleatórios do código e não crie um verificador novo. Se o script não existir ou não for possível identificar com segurança qual executar, marque **BLOQUEADO: verificador de comentários não configurado**.

### 5. Paridade das chaves de tradução

Procure a configuração de i18n e os catálogos de tradução nos diretórios declarados pelo projeto. Se houver um script de validação de paridade, execute-o.

Se não houver script e os catálogos forem JSON, escolha o locale de referência conforme a configuração/documentação do projeto; compare recursivamente os caminhos de todas as chaves folha entre cada locale. Relate chaves ausentes e extras por locale. Não compare textos traduzidos, somente os caminhos das chaves. Se os catálogos forem código ou outro formato, use o checker documentado pelo projeto; não avalie módulos arbitrários com código executável.

Se não houver catálogos, registre **N/A: projeto sem traduções**. Se existirem catálogos e houver diferença ou não for possível compará-los, marque **BLOQUEADO**.

### 6. Aplicação no navegador do Codex e console

Use o navegador integrado do Codex (In-App Browser/IAB) para abrir a aplicação. Não abra uma janela do Chrome externo como alternativa.

1. Determine a URL de desenvolvimento pelas instruções do projeto ou por um servidor já em execução. Se for necessário iniciar o servidor, use o comando documentado pelo projeto e não exponha valores de `.env`.
2. Abra/navegue para a URL no IAB do Codex.
3. Consulte a lista de ferramentas disponível em `chrome-devtools`. Use `list_pages` para encontrar a página da aplicação que acabou de abrir no IAB.
4. Selecione o `pageId` dessa página, faça uma navegação/recarregamento e leia `list_console_messages`. Para erros relevantes, obtenha o detalhe com `get_console_message`.
5. Considere erros de console da aplicação como falha. Diferencie mensagens de extensão/navegador das mensagens originadas pelo app no relatório.

Os nomes atuais do Chrome DevTools MCP incluem `list_pages`, `navigate_page`, `select_page`, `list_console_messages` e `get_console_message`; confira as ferramentas e parâmetros disponíveis na sessão e a [referência oficial](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md).

Se o Chrome DevTools MCP estiver disponível e enxergar a aba do IAB, use `list_console_messages` e `get_console_message`. Se o MCP não estiver carregado nesta sessão ou não enxergar o IAB, use a API de desenvolvimento da própria aba do navegador Codex: `tab.dev.logs({ levels: ["error", "warn"] })`. Esse método precisa ler os logs da mesma página aberta no IAB; não abra o Chrome externo. Se nenhuma dessas duas interfaces puder ler o console do IAB, marque a verificação como **BLOQUEADO** e explique o motivo.

Se a rota exigir autenticação e não houver uma sessão já autenticada no IAB, não solicite nem insira credenciais. Verifique a tela pública que puder e marque a inspeção da rota autenticada como bloqueada.

## Relatório e decisão

Apresente uma linha por verificação com **resultado**, **comando/página**, e **evidência resumida**. Inclua falhas e etapas bloqueadas com os próximos passos concretos.

Finalize com exatamente um estado:

- **PRONTO** — lint, tipos, testes, comentários e console passaram; paridade de tradução passou ou é N/A por não haver catálogos.
- **BLOQUEADO** — qualquer verificação obrigatória falhou, está ausente ou não pôde ser concluída.

Não declare **PRONTO** se alguma verificação obrigatória estiver sem evidência.