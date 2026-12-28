const { EmbedBuilder } = require("discord.js");
const path = require("path");
const config = require("../config.json");
const sendLog = require("../utils/logger");

const welcomeGifPath = path.join(__dirname, "..", "assets", "glorp-bongo.gif");

module.exports = (client) => {

    client.on("guildMemberAdd", async member => {

        const visitor = member.guild.roles.cache.get(config.visitorRole);

        if (visitor)
            await member.roles.add(visitor);

        // Log member join
        const embed = new EmbedBuilder()
            .setColor("#57F287") // Green
            .setTitle("🟢 Membro Entrou no Servidor")
            .addFields(
                {
                    name: "Usuário",
                    value: `${member.user.tag}`,
                    inline: true
                },
                {
                    name: "ID",
                    value: `${member.id}`,
                    inline: true
                }
            );

        await sendLog(member.guild, embed);

        const channel = member.guild.channels.cache.get(config.welcomeChannel);

        if (channel) {
            const welcomeEmbed = new EmbedBuilder()
                .setColor("#57F287")
                .setTitle("🐾 Boas-vindas à Cúpula!")
                .setDescription("Que alegria receber você por aqui! 💚\nAntes de explorar o servidor, falta só um passo:")
                .addFields(
                    {
                        name: "✨ Como liberar seu acesso",
                        value: "1. Clique no seu nome na lista de membros.\n2. Abra **Editar Perfil do Servidor**.\n3. Defina e salve um apelido."
                    },
                    {
                        name: "🎉 E depois?",
                        value: "Assim que definir seu apelido, o Glorp libera seu acesso aos demais canais automaticamente."
                    }
                )
                .setThumbnail("attachment://glorp-bongo.gif")
                .setFooter({ text: "Estamos felizes por ter você aqui! 💚" });

            await channel.send({
                content: `👋 ${member}`,
                embeds: [welcomeEmbed],
                files: [{ attachment: welcomeGifPath, name: "glorp-bongo.gif" }],
                allowedMentions: { users: [member.id] }
            });
        }

    });

};