const path = require('path');
const fs = require('fs');

const envCandidates = [
    path.join(__dirname, '.env'),
    path.join(process.cwd(), '.env')
];

const envPath = envCandidates.find((candidate) => fs.existsSync(candidate));

require('dotenv').config({
    path: envPath ?? path.join(__dirname, '.env')
});

const requiredEnvVars = [
    { key: 'TOKEN', description: 'token do bot do Discord' }
];

const missingEnvVars = requiredEnvVars.filter(({ key }) => {
    const value = process.env[key];
    return !value || !String(value).trim();
});

if (missingEnvVars.length > 0) {
    const missingList = missingEnvVars.map(({ key, description }) => `${key} (${description})`).join(', ');
    console.error(`Configuração incompleta. Preencha as variáveis de ambiente: ${missingList}`);
    process.exit(1);
}

const {
    Client,
    GatewayIntentBits,
    Partials
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction
    ]
});

// Eventos
require('./events/guildMemberAdd')(client);
require('./events/guildMemberUpdate')(client);
require('./events/guildMemberExit')(client);
require('./events/reactionRole')(client);
require('./events/glorp')(client);
require('./events/messageDelete')(client);
require('./events/messageUpdate')(client);

require('./commands/criarCargos')(client);
require('./commands/minecraft')(client);
require('./commands/modpack')(client);
require("./commands/ajuda")(client);
require("./commands/steamTest")(client);
require("./commands/steamFamilyLibrary")(client);
require("./commands/criarPainelMinecraft")(client);
require("./events/minecraftStatus")(client);
require("./events/steamFamilyGames")(client);

client.once("ready", (client) => {
    console.log(`Bot conectado como ${client.user.tag}`);
});

client.login(process.env.TOKEN);