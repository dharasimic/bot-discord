module.exports = (client) => {

    client.on("messageCreate", async (message) => {

        if (message.author.bot) return;

        const content = message.content?.trim();
        const glorpEmoji = message.guild?.emojis.cache.find((emoji) => emoji.name === "glorp");

        if (!content) return;

        if (content.toLowerCase() === "glorp") {
            await message.channel.send(
                glorpEmoji ? `glorp ${glorpEmoji}` : "glorp :glorp:"
            );
            return;
        }

        if (/<!?a?:glorp:\d+>/i.test(content) || /<a:glorp:\d+>/i.test(content)) {
            if (!glorpEmoji) return;

            try {
                await message.react(glorpEmoji);
            } catch (error) {
                console.error("Falha ao reagir com :glorp:", error);
            }

            return;
        }

        if (content.startsWith("!")) {
            if (!glorpEmoji) return;

            try {
                await message.react(glorpEmoji);
            } catch (error) {
                console.error("Falha ao reagir em comando com :glorp:", error);
            }
        }

    });

};
