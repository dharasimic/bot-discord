const { EmbedBuilder } = require("discord.js");

const COMMANDS_ACCESS_ROLE_ID = "1524404622180094103";

function addGlorpThumbnail(embed, glorpEmoji) {
    if (glorpEmoji) {
        embed.setThumbnail(glorpEmoji.imageURL({ size: 128 }));
    }

    return embed;
}

function createUserHelpEmbed(glorpEmoji) {
    const embed = new EmbedBuilder()
        .setColor("#57F287")
        .setTitle("🐾 Ajuda do Glorp")
        .setDescription("Comandos para os jogadores do servidor.")
        .addFields(
            {
                name: "✨ Comandos",
                value: [
                    "`!ajuda` — mostra esta lista.",
                    "`!minecraft` — mostra endereço, modpack, lista de mods, versão e loader.",
                    "`!modpack` — mostra as mudanças da última atualização do modpack.",
                    "`!steam biblioteca` — lista os jogos compartilhados.",
                    "`!steam buscar <nome>` — procura um jogo na biblioteca compartilhada."
                ].join("\n")
            },
            {
                name: "🐱 Curiosidades",
                value: [
                    "O painel Minecraft atualiza a cada minuto e avisa quando o servidor cai ou volta.",
                    "A biblioteca compartilhada Steam é verificada a cada 5 minutos; jogos adicionados após a linha de base são anunciados.",
                    "O Glorp responde à palavra `glorp` e reage a comandos ou mensagens com o emoji :glorp:, quando disponível."
                ].join("\n")
            }
        )
        .setFooter({ text: "Glorp • Cúpula" });

    return addGlorpThumbnail(embed, glorpEmoji);
}

function createCompleteCommandsEmbed(glorpEmoji) {
    const embed = new EmbedBuilder()
        .setColor("#57F287")
        .setTitle("🐾 Manual completo do Glorp")
        .setDescription("Comandos e funções atualmente ativos no bot.")
        .addFields(
            {
                name: "📜 Comandos",
                value: [
                    "`!ajuda` — lista os comandos básicos para jogadores.",
                    "`!comandos` — mostra este manual; exige o cargo `1524404622180094103`.",
                    "`!cargos` — publica o painel de cargos com as reações 😎, 🏳️‍🌈, 🗿 e 🥶.",
                    "`!minecraft` — mostra endereço, links do modpack e dos mods, versão e loader.",
                    "`!painelmc` — publica um painel de status no canal atual e salva sua mensagem para atualizações.",
                    "`!modpack` — mostra arquivos adicionados, removidos ou substituídos na última comparação.",
                    "`!modpack atualizar` — examina os arquivos `.jar` no Drive e atualiza o manifesto (requer Gerenciar servidor).",
                    "`!steam biblioteca` — lista os jogos compartilhados em páginas.",
                    "`!steam buscar <nome>` — busca jogos por parte do nome, ignorando maiúsculas e acentos.",
                    "`!steam teste` — envia um embed de teste no canal Steam configurado (somente Administrador)."
                ].join("\n")
            },
            {
                name: "👋 Entrada, cargos e reações",
                value: [
                    "Ao entrar, a pessoa recebe o cargo de visitante, uma mensagem de boas-vindas com instruções para definir apelido e um registro no canal de logs.",
                    "Quando um visitante define um apelido, o Glorp remove o cargo de visitante e adiciona o cargo de membro.",
                    "As reações 😎, 🏳️‍🌈, 🗿 e 🥶 adicionam ou removem os cargos configurados. O sistema processa essas reações em mensagens do servidor, não apenas no painel `!cargos`.",
                    "Ao sair, a pessoa também é registrada no canal de logs."
                ].join("\n")
            },
            {
                name: "🧾 Logs de mensagens",
                value: [
                    "Mensagens apagadas registram autor, canal e conteúdo; mensagens editadas registram autor, canal, texto anterior e novo texto.",
                    "Mensagens de bots, parciais e o painel de status Minecraft são ignorados. Edições que não mudam o texto também não são registradas."
                ].join("\n")
            },
            {
                name: "⛏️ Monitoramento Minecraft",
                value: [
                    "Ao conectar, o bot consulta o servidor e depois atualiza o painel e o tópico do canal a cada minuto; em uma falha de consulta, tenta novamente após 2 segundos.",
                    "O painel mostra online/offline, quantidade de jogadores, endereço, versão, loader e até 10 nomes de jogadores online.",
                    "Quando o status muda entre online e offline, envia um aviso e menciona o cargo configurado. A primeira consulta estabelece o estado inicial."
                ].join("\n")
            },
            {
                name: "🎮 Biblioteca compartilhada Steam",
                value: [
                    "O monitor consulta a biblioteca da Família Steam a cada 5 minutos e anuncia jogos novos no canal configurado, mencionando o cargo de avisos.",
                    "Na primeira consulta bem-sucedida, salva a linha de base sem anunciar jogos que já estavam na biblioteca. As consultas e os comandos Steam funcionam no servidor configurado.",
                    "`!steam teste` envia um exemplo sem mencionar o cargo."
                ].join("\n")
            },
            {
                name: "📦 Atualizações do modpack",
                value: [
                    "`!modpack atualizar` percorre as pastas do Drive e compara os arquivos `.jar` com o manifesto anterior.",
                    "Na primeira execução cria a linha de base; nas seguintes registra arquivos para baixar, remover ou substituir. `!modpack` mostra o resultado da última comparação."
                ].join("\n")
            },
            {
                name: "🐱 Interações do Glorp",
                value: [
                    "Responde à mensagem `glorp` sem diferenciar maiúsculas de minúsculas.",
                    "Quando o emoji personalizado `:glorp:` existe no servidor, reage a mensagens que o contêm e a mensagens que começam com `!`."
                ].join("\n")
            }
        )
        .setFooter({ text: "Glorp • Cúpula" });

    return addGlorpThumbnail(embed, glorpEmoji);
}

module.exports = (client) => {
    client.on("messageCreate", async (message) => {
        if (message.author.bot) {
            return;
        }

        const command = message.content.trim().toLowerCase();
        const glorpEmoji = message.guild?.emojis.cache.find((emoji) => emoji.name === "glorp");

        if (command === "!ajuda") {
            await message.reply({
                embeds: [createUserHelpEmbed(glorpEmoji)],
                allowedMentions: { repliedUser: false }
            });
            return;
        }

        if (command !== "!comandos") {
            return;
        }

        if (!message.member?.roles.cache.has(COMMANDS_ACCESS_ROLE_ID)) {
            await message.reply({
                content: "Você não tem o cargo necessário para usar `!comandos`.",
                allowedMentions: { repliedUser: false }
            });
            return;
        }

        await message.reply({
            embeds: [createCompleteCommandsEmbed(glorpEmoji)],
            allowedMentions: { repliedUser: false }
        });
    });
};
