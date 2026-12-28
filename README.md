# Bot de discord

Projeto pessoal de um bot para Discord, desenvolvido na pasta `glorp/`.

O bot foi feito para automatizar tarefas do servidor, responder eventos, gerenciar comandos internos e manter integrações que ajudam na organização da comunidade.

## O que o bot faz

- Gerencia eventos de entrada, saída e atualização de membros.
- Trabalha com mensagens e reações para automações do servidor.
- Possui comandos para criação de cargos e painel do Minecraft.
- Exibe e atualiza informações relacionadas ao status do servidor Minecraft.
- Usa um arquivo de configuração com os IDs e canais necessários para funcionar corretamente.

## Tecnologias e bibliotecas

- Node.js
- npm
- discord.js
- dotenv
- minecraft-server-util
- PM2 para manter o bot rodando em segundo plano

## Estrutura do projeto

- `glorp/index.js`: ponto de entrada do bot
- `glorp/commands/`: comandos do bot
- `glorp/events/`: eventos e automações
- `glorp/utils/`: utilitários internos
- `glorp/config.json`: IDs, canais e dados de configuração
- `glorp/.env`: variáveis sensíveis locais, como o token do bot e o endereço do servidor Minecraft

## Como executar

1. Entre na pasta do projeto:

   ```bash
   cd glorp
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Crie o arquivo `.env` com base no exemplo:

   ```bash
   copy .env.example .env
   ```

4. Preencha o token do bot e o endereço do servidor no arquivo `.env`:

   ```env
   TOKEN=seu_token_aqui
   MINECRAFT_HOST=seu_servidor_aqui
   MINECRAFT_PORT=27322
   MINECRAFT_DISPLAY_IP=seu_endereco_publico_ou_texto_que_sera_mostrado
   MINECRAFT_MODPACK_URL=https://drive.google.com/file/d/10R1f5eLwVOMr-4bAd_77kYHNssdPPNC6/view?usp=drive_link
   MINECRAFT_MODS_LIST_URL=https://docs.google.com/spreadsheets/d/1-Nu0_IJvpVu_5XVbTNGLMN4zuCBBdGbTNfpHt4NaSgQ/edit?usp=drive_link
   MINECRAFT_MODPACK_FOLDER_ID=1qGYNRJxJgo-qvLiiMg2rSj6sxmdWqhMu
   GOOGLE_APPLICATION_CREDENTIALS=C:/caminho/seguro/google-drive-service-account.json
   MINECRAFT_VERSION=1.21.1
   MINECRAFT_LOADER=NeoForge
   MINECRAFT_LOADER_VERSION=21.1.267
   ```

5. Confira se os valores em `config.json` estão corretos para o seu servidor.

Quando alguém entrar, o Glorp envia as boas-vindas em um embed verde e usa `glorp/assets/glorp-bongo.gif` como miniatura. O GIF é anexado à mensagem pelo bot, então não precisa ser hospedado em outro serviço.

Para comparar atualizações sem baixar o modpack, configure o acesso à Drive API. No Google Cloud Console, crie um projeto, ative a Google Drive API, crie uma conta de serviço e gere uma chave JSON. Compartilhe a pasta do modpack com o e-mail dessa conta como **Leitor**. Guarde o JSON da chave fora do repositório e configure `GOOGLE_APPLICATION_CREDENTIALS` com o caminho até ele; `MINECRAFT_MODPACK_FOLDER_ID` recebe o ID da pasta, que é o trecho entre `/folders/` e `?` no link do Drive. O bot consulta nomes e checksums dos arquivos `.jar`, sem baixar seus conteúdos.

Um administrador executa `!modpack atualizar` para criar o manifesto inicial e novamente após cada atualização no Drive; os jogadores consultam `!modpack` para ver o que baixar, remover ou substituir. Aguarde o upload dos arquivos terminar antes de atualizar o manifesto.

Para criar o painel de status em um canal, envie `!painelmc` nesse canal. O bot salva automaticamente o canal e a mensagem para as atualizações periódicas.

### Avisos de jogos novos na Família Steam

O bot consulta periodicamente a biblioteca compartilhada da conta configurada em `steamFamilySteamId`. Antes de iniciar o bot, execute `npm --prefix glorp run steam:auth` e escaneie o QR com o aplicativo oficial da Steam. O login deve ser feito na conta correspondente ao Steam ID em `glorp/config.json`.

A autenticação usa uma sessão MobileApp da Steam. O refresh token é protegido pelo DPAPI do Windows e salvo localmente em `glorp/data/steam-family-session.dpapi`; ele não é adicionado ao Git nem exibido no console. Execute o cadastro e o PM2 sob a mesma conta do Windows. Se a sessão for revogada ou expirar, execute novamente o comando de autenticação e reinicie o bot. A API de Família Steam usada não é documentada oficialmente e pode mudar.

Na primeira consulta bem-sucedida, o bot salva uma linha de base sem enviar avisos. Depois, jogos novos são anunciados no canal `steamFamilyChannel` com menção ao cargo `steamFamilyRole`. O bot precisa poder enviar mensagens e embeds no canal e mencionar o cargo.

Use `!steam biblioteca` para listar os jogos compartilhados e `!steam buscar <nome>` para procurar por parte do nome, sem diferenciar maiúsculas ou acentos. A consulta é feita na Steam quando o comando é executado e só funciona no servidor configurado.

Um administrador pode executar `!steam teste` no servidor para enviar um exemplo do embed ao canal configurado. Esse teste não menciona o cargo nem consulta a Steam.

6. Inicie o bot com o comando configurado no seu ambiente.

No Discord, `!ajuda` mostra os comandos e curiosidades para jogadores. `!comandos` exibe o inventário completo de recursos e comandos e só pode ser usado por membros com o cargo `1524404622180094103`.

## Usando PM2

O PM2 é o que eu uso para manter o bot online mesmo quando o VS Code é fechado e para reiniciar o processo automaticamente quando o computador liga.

### Instalar o PM2

```bash
npm install -g pm2
```

### Iniciar o bot com PM2

```bash
pm2 start index.js --name glorp
```

### Verificar processos

```bash
pm2 list
```

### Reiniciar o bot

```bash
pm2 restart glorp
```

### Salvar a lista de processos

Depois de iniciar o bot com PM2, salve a configuração atual:

```bash
pm2 save
```

### Iniciar junto com o Windows

No Windows desta máquina, a tarefa agendada `Glorp PM2 Startup` executa `pm2 resurrect` ao entrar na sua conta e restaura os processos salvos pelo PM2. Para removê-la:

```powershell
Unregister-ScheduledTask -TaskName "Glorp PM2 Startup" -Confirm:$false
```

## Observação importante

Se o token do bot já foi exposto em algum lugar, gere um novo token no Discord Developer Portal antes de continuar usando o projeto.
