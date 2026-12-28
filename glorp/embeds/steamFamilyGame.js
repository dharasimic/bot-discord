const { EmbedBuilder } = require("discord.js");

module.exports = (game) => {
    const storeUrl = `https://store.steampowered.com/app/${game.appId}/`;

    return new EmbedBuilder()
        .setColor("#1E2A4A")
        .setTitle("🎮 Um jogo novo chegou à família!")
        .setURL(storeUrl)
        .setDescription("A biblioteca compartilhada ganhou um novo integrante! ✨")
        .addFields({
            name: "🕹️ Jogo",
            value: `**[${game.name}](<${storeUrl}>)**`
        })
        .setFooter({ text: "Hora de combinar a próxima jogatina 💙" })
        .setTimestamp();
};
