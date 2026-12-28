const config = require("../config.json");
const { getFamilyGames } = require("../services/steamFamily");

const MAX_PAGE_LENGTH = 1700;
const MAX_LINES_PER_PAGE = 30;

function normalizeSearchText(value) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");
}

function createPages(games) {
    const pages = [];
    let lines = [];
    let length = 0;

    for (const [index, game] of games.entries()) {
        const name = game.name.length > 300 ? `${game.name.slice(0, 297)}...` : game.name;
        const line = `${index + 1}. ${name}`;

        if (
            lines.length > 0 &&
            (lines.length >= MAX_LINES_PER_PAGE || length + line.length + 1 > MAX_PAGE_LENGTH)
        ) {
            pages.push(lines.join("\n"));
            lines = [];
            length = 0;
        }

        lines.push(line);
        length += line.length + 1;
    }

    if (lines.length > 0) {
        pages.push(lines.join("\n"));
    }

    return pages;
}

async function sendGamePages(channel, title, games) {
    const pages = createPages(games);

    for (const [index, page] of pages.entries()) {
        await channel.send({
            content: `**${title} — ${index + 1}/${pages.length}**\n${page}`,
            allowedMentions: { parse: [] }
        });
    }
}

module.exports = (client) => {
    client.on("messageCreate", async (message) => {
        if (message.author.bot || message.guildId !== config.steamFamilyGuild) {
            return;
        }

        const match = /^!steam\s+(biblioteca|buscar)(?:\s+([\s\S]*))?$/i.exec(message.content.trim());
        if (!match) {
            return;
        }

        const subcommand = match[1].toLowerCase();
        const searchTerm = match[2]?.trim();

        if (subcommand === "buscar" && !searchTerm) {
            await message.reply({
                content: "Uso: `!steam buscar <nome do jogo>`.",
                allowedMentions: { repliedUser: false }
            });
            return;
        }

        try {
            const games = await getFamilyGames(config.steamFamilySteamId);

            if (subcommand === "biblioteca") {
                if (games.length === 0) {
                    await message.reply({
                        content: "A biblioteca compartilhada não retornou jogos.",
                        allowedMentions: { repliedUser: false }
                    });
                    return;
                }

                const sortedGames = [...games].sort((left, right) =>
                    left.name.localeCompare(right.name, "pt-BR", { sensitivity: "base" })
                );
                await sendGamePages(
                    message.channel,
                    `Biblioteca compartilhada (${sortedGames.length} jogos)`,
                    sortedGames
                );
                return;
            }

            const normalizedSearch = normalizeSearchText(searchTerm);
            const matches = games.filter((game) =>
                normalizeSearchText(game.name).includes(normalizedSearch)
            );

            if (matches.length === 0) {
                await message.reply({
                    content: `Não encontrei esse jogo na biblioteca compartilhada (${games.length} jogos consultados).`,
                    allowedMentions: { repliedUser: false }
                });
                return;
            }

            await sendGamePages(
                message.channel,
                `Encontrei ${matches.length} resultado(s) para a busca`,
                matches
            );
        } catch (error) {
            console.error("Falha ao consultar a biblioteca compartilhada da Steam:", error);
            await message.reply({
                content: "Não consegui consultar a biblioteca Steam agora. Confira o log do bot.",
                allowedMentions: { repliedUser: false }
            });
        }
    });
};
