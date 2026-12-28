const { EmbedBuilder } = require("discord.js");
const dns = require("dns");
const util = require("minecraft-server-util");
const config = require("../config.json");

const minecraftHost = process.env.MINECRAFT_HOST;
const minecraftPort = Number(process.env.MINECRAFT_PORT || 27322);
const minecraftDisplayIp = process.env.MINECRAFT_DISPLAY_IP || minecraftHost;
const minecraftVersion = process.env.MINECRAFT_VERSION || "Não configurada";
const minecraftLoader = process.env.MINECRAFT_LOADER || "Não configurado";
const minecraftLoaderVersion = process.env.MINECRAFT_LOADER_VERSION || "Não configurada";

function formatJogadoresOnline(sample) {
    if (!sample || !sample.length) {
        return "*Nenhum jogador online.*";
    }

    const jogadores = sample.slice(0, 10).map(player => `• ${player.name}`);
    const jogadoresExcedentes = sample.length - jogadores.length;

    if (jogadoresExcedentes > 0) {
        jogadores.push(`• +${jogadoresExcedentes} jogador${jogadoresExcedentes > 1 ? "es" : ""}`);
    }

    return jogadores.join("\n");
}

function criarEmbedStatus({ server, lastUpdated }) {
    const jogadoresOnline = `${server.players.online}/${server.players.max}`;
    const jogadores = formatJogadoresOnline(server.players.sample);

    return new EmbedBuilder()
        .setColor("#57F287")
        .setTitle("🟢 Servidor Minecraft online")
        .setDescription("O servidor está **online e pronto para jogar!**")
        .addFields(
            {
                name: "👥 Jogadores",
                value: jogadoresOnline,
                inline: true
            },
            {
                name: "🔗 Endereço",
                value: `\`\`${minecraftDisplayIp}\`\``,
                inline: true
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
            },
            {
                name: "🧑‍🤝‍🧑 Quem está jogando",
                value: jogadores,
                inline: false
            }
        )
        .setFooter({
            text: `Status atualizado às ${lastUpdated.toLocaleTimeString("pt-BR")}`
        })
        .setTimestamp();
}

async function enviarAvisoStatus(client, { content, title, description, color }) {
    const alertChannel = await client.channels.fetch(config.minecraftBackOnlineChannel);

    if (!alertChannel) {
        return;
    }

    const payload = {
        allowedMentions: {
            roles: [config.minecraftBackOnlineRole]
        }
    };

    if (content) {
        payload.content = content;
    } else {
        payload.embeds = [
            new EmbedBuilder()
                .setColor(color)
                .setTitle(title)
                .setDescription(description)
                .setTimestamp()
        ];
    }

    await alertChannel.send(payload);
}

module.exports = (client) => {
    let wasOnline = null;
    let lastOnline = null;
    let isUpdating = false;

    async function atualizarPainel() {
        if (isUpdating) {
            return;
        }

        isUpdating = true;

        try {
            dns.setServers(["1.1.1.1", "8.8.8.8"]);

            if (!minecraftHost) {
                throw new Error("Defina MINECRAFT_HOST no arquivo .env.");
            }

            const channel = await client.channels.fetch(config.minecraftStatusChannel);
            const message = await channel.messages.fetch(config.minecraftStatusMessage);

            let server;
            let isOnline = false;
            const lastUpdated = new Date();

            try {
                server = await util.status(minecraftHost, minecraftPort, {
                    enableSRV: true
                });
                isOnline = true;
            } catch (statusErr) {
                try {
                    await new Promise((res) => setTimeout(res, 2000));
                    server = await util.status(minecraftHost, minecraftPort, {
                        enableSRV: true
                    });
                    isOnline = true;
                } catch (statusErr2) {
                    throw statusErr2;
                }
            }

            if (wasOnline === false) {
                try {
                    await enviarAvisoStatus(client, {
                        content: `<@&${config.minecraftBackOnlineRole}> O servidor Minecraft foi aberto!`
                    });
                } catch (alertError) {
                    console.error("Erro ao enviar aviso de abertura do Minecraft:", alertError);
                }
            }

            lastOnline = lastUpdated;
            wasOnline = isOnline;

            const embed = criarEmbedStatus({
                server,
                lastUpdated
            });

            try {
                const topicOnline = `Status: Online — Jogadores: ${server.players.online}/${server.players.max}`;
                await channel.setTopic(topicOnline);
            } catch (topicErr) {
                console.error("Erro ao atualizar assunto do canal:", topicErr);
            }

            await message.edit({
                embeds: [embed]
            });
        } catch (err) {
            const wasPreviouslyOnline = wasOnline === true;
            wasOnline = false;

            console.error("Falha ao consultar o status do Minecraft:", err);

            if (wasPreviouslyOnline) {
                try {
                    await enviarAvisoStatus(client, {
                        content: `<@&${config.minecraftBackOnlineRole}> O servidor Minecraft foi fechado!`
                    });
                } catch (alertError) {
                    console.error("Erro ao enviar aviso de queda do Minecraft:", alertError);
                }
            }

            try {
                const channel = await client.channels.fetch(config.minecraftStatusChannel);
                const message = await channel.messages.fetch(config.minecraftStatusMessage);

                const lastUpdated = new Date();

                const embed = new EmbedBuilder()
                    .setColor("#ED4245")
                    .setTitle("🔴 Servidor Minecraft offline")
                    .setDescription(
                        "O servidor está **offline** no momento. Tente novamente mais tarde."
                    )
                    .addFields({
                        name: "🔗 Endereço",
                        value: `\`\`${minecraftDisplayIp}\`\``
                    })
                    .setFooter({
                        text: `Status atualizado às ${lastUpdated.toLocaleTimeString("pt-BR")}`
                    })
                    .setTimestamp();

                try {
                    const lastSeen = lastOnline ? lastOnline.toLocaleString("pt-BR") : "Desconhecido";
                    const topicOffline = `Status: Offline — Última vez online: ${lastSeen} — Jogadores: 0`;
                    await channel.setTopic(topicOffline);
                } catch (topicErr) {
                    console.error("Erro ao atualizar assunto do canal (offline):", topicErr);
                }

                await message.edit({
                    embeds: [embed],
                    allowedMentions: {
                        parse: []
                    }
                });
            } catch (erro) {
                console.error("Erro ao editar painel:", erro);
            }
        } finally {
            isUpdating = false;
        }
    }

    client.once("ready", async () => {
        console.log("Sistema de status do Minecraft iniciado.");

        await atualizarPainel();

        setInterval(async () => {
            await atualizarPainel();
        }, 60000);
    });
};