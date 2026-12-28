const fs = require("fs").promises;
const path = require("path");
const config = require("../config.json");
const createGameEmbed = require("../embeds/steamFamilyGame");
const { getFamilyGames, initializeSteamFamilyAuth } = require("../services/steamFamily");

const POLL_INTERVAL_MS = 5 * 60 * 1000;
const STATE_PATH = path.join(__dirname, "..", "data", "steam-family-games.json");

async function loadKnownGameIds() {
    try {
        const content = await fs.readFile(STATE_PATH, "utf8");
        const state = JSON.parse(content);

        if (!Array.isArray(state.gameIds) || state.gameIds.some((id) => !/^\d+$/.test(String(id)))) {
            throw new Error("O arquivo local da biblioteca Steam está em um formato inválido.");
        }

        return new Set(state.gameIds.map(String));
    } catch (error) {
        if (error.code === "ENOENT") {
            return null;
        }

        throw error;
    }
}

async function saveKnownGameIds(gameIds) {
    await fs.mkdir(path.dirname(STATE_PATH), { recursive: true });
    const temporaryPath = `${STATE_PATH}.tmp`;
    const content = JSON.stringify({ gameIds: [...gameIds] }, null, 2);

    await fs.writeFile(temporaryPath, content, "utf8");
    await fs.rename(temporaryPath, STATE_PATH);
}

module.exports = (client) => {
    let isChecking = false;

    async function checkFamilyLibrary() {
        if (isChecking) {
            return;
        }

        isChecking = true;

        try {
            const games = await getFamilyGames(config.steamFamilySteamId);
            const currentGameIds = new Set(games.map((game) => game.appId));
            const knownGameIds = await loadKnownGameIds();

            if (knownGameIds === null) {
                await saveKnownGameIds(currentGameIds);
                console.log(`Linha de base da Família Steam salva (${games.length} jogos).`);
                return;
            }

            const guild = await client.guilds.fetch(config.steamFamilyGuild);
            const role = await guild.roles.fetch(config.steamFamilyRole);
            const channel = await client.channels.fetch(config.steamFamilyChannel);

            if (!role) {
                throw new Error("O cargo configurado para os avisos da Steam não foi encontrado.");
            }

            if (
                !channel ||
                !channel.isTextBased() ||
                typeof channel.send !== "function" ||
                channel.guildId !== guild.id
            ) {
                throw new Error("O canal configurado para os avisos da Steam é inválido.");
            }

            for (const game of games) {
                if (knownGameIds.has(game.appId)) {
                    continue;
                }

                await channel.send({
                    content: `<@&${role.id}> 🎉`,
                    embeds: [createGameEmbed(game)],
                    allowedMentions: { roles: [role.id] }
                });

                knownGameIds.add(game.appId);
                await saveKnownGameIds(knownGameIds);
            }

            await saveKnownGameIds(currentGameIds);
        } catch (error) {
            console.error("Falha ao verificar a biblioteca da Família Steam:", error);
        } finally {
            isChecking = false;
        }
    }

    client.once("ready", async () => {
        try {
            await initializeSteamFamilyAuth(config.steamFamilySteamId);
        } catch (error) {
            console.error("Monitoramento da Steam não iniciado:", error);
            return;
        }

        console.log("Monitoramento da biblioteca da Família Steam iniciado.");
        void checkFamilyLibrary();
        setInterval(() => {
            void checkFamilyLibrary();
        }, POLL_INTERVAL_MS);
    });
};
