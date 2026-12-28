const { EmbedBuilder } = require("discord.js");
const fs = require("fs");
const path = require("path");
const config = require("../config.json");

const minecraftVersion = process.env.MINECRAFT_VERSION || "Não configurada";
const minecraftLoader = process.env.MINECRAFT_LOADER || "Não configurado";
const minecraftLoaderVersion = process.env.MINECRAFT_LOADER_VERSION || "Não configurada";

module.exports = (client) => {

    client.on("messageCreate", async (message) => {

        if (message.author.bot) return;

        if (message.content !== "!painelmc") return;

        const embed = new EmbedBuilder()
            .setColor("#57F287")
            .setTitle("⛏️ Status do servidor Minecraft")
            .setDescription(
                "📡 Consultando o servidor... O status será atualizado automaticamente."
            )
            .addFields(
                {
                    name: "🔗 Endereço para entrar",
                    value: `\`\`${process.env.MINECRAFT_DISPLAY_IP || process.env.MINECRAFT_HOST || "Defina MINECRAFT_HOST no .env"}\`\``,
                    inline: false
                },
                {
                    name: "🎮 Versão",
                    value: minecraftVersion,
                    inline: true
                },
                {
                    name: "🧩 Loader",
                    value: `${minecraftLoader} ${minecraftLoaderVersion}`,
                    inline: true
                }
            )
            .setFooter({
                text: "O status é atualizado automaticamente"
            })
            .setTimestamp();

        const painel = await message.channel.send({
            embeds: [embed]
        });

        // Atualiza o config.json automaticamente
        config.minecraftStatusChannel = message.channel.id;
        config.minecraftStatusMessage = painel.id;

        fs.writeFileSync(
            path.join(__dirname, "../config.json"),
            JSON.stringify(config, null, 4)
        );

        await message.reply("✅ Painel criado com sucesso!");

        console.log("Canal:", message.channel.id);
        console.log("Mensagem:", painel.id);

    });

};