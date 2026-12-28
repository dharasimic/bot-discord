const { EmbedBuilder } = require("discord.js");

const minecraftDisplayIp = process.env.MINECRAFT_DISPLAY_IP || process.env.MINECRAFT_HOST;
const minecraftModpackUrl = process.env.MINECRAFT_MODPACK_URL;
const minecraftModsListUrl = process.env.MINECRAFT_MODS_LIST_URL;
const minecraftVersion = process.env.MINECRAFT_VERSION || "Não configurada";
const minecraftLoader = process.env.MINECRAFT_LOADER || "Não configurado";
const minecraftLoaderVersion = process.env.MINECRAFT_LOADER_VERSION || "Não configurada";

module.exports = (client) => {

    client.on("messageCreate", async (message) => {

        if (message.author.bot) return;

        if (message.content !== "!minecraft") return;

        const embed = new EmbedBuilder()
            .setColor("#57F287")
            .setTitle("⛏️ Informações do servidor")
            .setDescription(
                "Tudo o que você precisa para entrar no servidor:"
            )
            .addFields(
                {
                    name: "🌐 Endereço",
                    value: `\`${minecraftDisplayIp || "Defina MINECRAFT_HOST no .env"}\``,
                    inline: false
                },
                {
                    name: "📦 Modpack",
                    value: minecraftModpackUrl ? `[⬇️ Baixar o modpack](${minecraftModpackUrl})` : "Link não configurado",
                    inline: true
                },
                {
                    name: "📚 Lista de mods",
                    value: minecraftModsListUrl ? `[📋 Ver os mods](${minecraftModsListUrl})` : "Link não configurado",
                    inline: true
                },
                {
                    name: "🎮 Versão do Minecraft",
                    value: minecraftVersion,
                    inline: true
                },
                {
                    name: "🧩 Loader",
                    value: `${minecraftLoader} ${minecraftLoaderVersion}`,
                    inline: true
                }
            )
            .addFields({
                name: "⚠️ Antes de entrar",
                value: `Inicie o jogo com **${minecraftLoader} ${minecraftLoaderVersion}** e a versão **${minecraftVersion}** para conseguir conectar.`
            })
            .setFooter({
                text: "Boa aventura! ⛏️"
            });

        await message.channel.send({
            embeds: [embed]
        });

    });

};