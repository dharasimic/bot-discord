const { PermissionFlagsBits } = require("discord.js");
const config = require("../config.json");
const createGameEmbed = require("../embeds/steamFamilyGame");

module.exports = (client) => {
    client.on("messageCreate", async (message) => {
        if (
            message.author.bot ||
            message.guildId !== config.steamFamilyGuild ||
            message.content.trim().toLowerCase() !== "!steam teste"
        ) {
            return;
        }

        if (!message.member?.permissions.has(PermissionFlagsBits.Administrator)) {
            await message.reply("Somente administradores podem testar o embed da Steam.");
            return;
        }

        try {
            const channel = await client.channels.fetch(config.steamFamilyChannel);

            if (
                !channel ||
                !channel.isTextBased() ||
                typeof channel.send !== "function" ||
                channel.guildId !== config.steamFamilyGuild
            ) {
                throw new Error("O canal configurado para os avisos da Steam é inválido.");
            }

            await channel.send({
                embeds: [
                    createGameEmbed({
                        appId: "570",
                        name: "Dota 2 (teste do embed)"
                    })
                ],
                allowedMentions: { parse: [] }
            });

            await message.reply("Enviei o embed de teste no canal da Steam, sem mencionar o cargo.");
        } catch (error) {
            console.error("Falha ao enviar o embed de teste da Steam:", error);
            await message.reply("Não consegui enviar o embed de teste. Confira as permissões do bot no canal da Steam.");
        }
    });
};
