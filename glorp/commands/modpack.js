const fs = require("fs").promises;
const path = require("path");
const { PermissionFlagsBits } = require("discord.js");
const { google } = require("googleapis");

const manifestPath = path.join(__dirname, "..", "data", "modpack-manifest.json");

async function createDriveClient() {
    const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (!keyFile) throw new Error("Configure GOOGLE_APPLICATION_CREDENTIALS.");

    const credentials = JSON.parse(await fs.readFile(path.resolve(keyFile), "utf8"));
    const auth = new google.auth.JWT({
        email: credentials.client_email,
        key: credentials.private_key,
        keyId: credentials.private_key_id,
        scopes: ["https://www.googleapis.com/auth/drive.readonly"]
    });
    return google.drive({ version: "v3", auth });
}

async function scanDriveFolder(drive, folderId, relativeDirectory = "", files = {}) {
    let pageToken;

    do {
        const { data } = await drive.files.list({
            q: `'${folderId}' in parents and trashed = false`,
            fields: "nextPageToken, files(id,name,mimeType,md5Checksum,size,modifiedTime)",
            pageSize: 1000,
            pageToken,
            supportsAllDrives: true,
            includeItemsFromAllDrives: true
        });

        for (const file of data.files || []) {
            if (file.mimeType === "application/vnd.google-apps.folder") {
                await scanDriveFolder(drive, file.id, path.posix.join(relativeDirectory, file.name), files);
            } else if (file.name.toLowerCase().endsWith(".jar")) {
                const filePath = path.posix.join(relativeDirectory, file.name);
                files[filePath] = file.md5Checksum || `${file.size || ""}:${file.modifiedTime || ""}`;
            }
        }

        pageToken = data.nextPageToken;
    } while (pageToken);

    return files;
}

async function readManifest() {
    try {
        return JSON.parse(await fs.readFile(manifestPath, "utf8"));
    } catch (error) {
        if (error.code === "ENOENT") return null;
        throw error;
    }
}

async function writeManifest(manifest) {
    await fs.mkdir(path.dirname(manifestPath), { recursive: true });
    await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

function getChanges(previousFiles, currentFiles) {
    const previousPaths = Object.keys(previousFiles);
    const currentPaths = Object.keys(currentFiles);

    return {
        added: currentPaths.filter((file) => !(file in previousFiles)).sort(),
        removed: previousPaths.filter((file) => !(file in currentFiles)).sort(),
        updated: currentPaths
            .filter((file) => file in previousFiles && previousFiles[file] !== currentFiles[file])
            .sort()
    };
}

function formatChanges(changes) {
    const sections = [
        ["Baixar", changes.added],
        ["Remover", changes.removed],
        ["Substituir", changes.updated]
    ].filter(([, files]) => files.length > 0);

    if (sections.length === 0) return ["Nenhuma alteração desde a última atualização do modpack."];

    return sections.flatMap(([label, files]) => [
        `**${label} (${files.length}):**`,
        ...files.map((file) => `• ${file}`)
    ]);
}

async function sendLines(channel, lines) {
    let message = "";

    for (const line of lines) {
        const safeLine = line.length > 1800 ? `${line.slice(0, 1797)}...` : line;
        if (message && message.length + safeLine.length + 1 > 1900) {
            await channel.send(message);
            message = "";
        }
        message += `${message ? "\n" : ""}${safeLine}`;
    }

    if (message) await channel.send(message);
}

module.exports = (client) => {
    client.on("messageCreate", async (message) => {
        if (message.author.bot || !message.content.startsWith("!modpack")) return;

        const [command, subcommand] = message.content.trim().split(/\s+/);
        if (command !== "!modpack" || (subcommand && subcommand !== "atualizar")) return;

        if (subcommand === "atualizar") {
            if (!message.member?.permissions.has(PermissionFlagsBits.ManageGuild)) {
                await message.reply("Somente administradores do servidor podem atualizar o manifesto do modpack.");
                return;
            }

            const folderId = process.env.MINECRAFT_MODPACK_FOLDER_ID;
            if (!folderId) {
                await message.reply("Configure `MINECRAFT_MODPACK_FOLDER_ID` no arquivo `.env` com o ID da pasta do modpack no Google Drive.");
                return;
            }

            try {
                const drive = await createDriveClient();
                const currentFiles = await scanDriveFolder(drive, folderId);
                const previousManifest = await readManifest();
                const scannedAt = new Date().toISOString();

                if (!previousManifest || previousManifest.source !== "google-drive") {
                    await writeManifest({ version: 2, source: "google-drive", scannedAt, files: currentFiles, changes: null });
                    await message.channel.send("Manifesto inicial criado. Na próxima atualização, vou listar os arquivos adicionados, removidos ou substituídos.");
                    return;
                }

                const changes = getChanges(previousManifest.files, currentFiles);
                await writeManifest({ version: 2, source: "google-drive", scannedAt, files: currentFiles, changes });
                await sendLines(message.channel, [
                    "**Manifesto do modpack atualizado.** Estas são as diferenças desde a atualização anterior:",
                    ...formatChanges(changes)
                ]);
            } catch (error) {
                console.error("Falha ao atualizar o manifesto do modpack:", error);
                await message.reply("Não consegui consultar o Drive. Confira as credenciais da conta de serviço, o ID da pasta e se ela foi compartilhada com essa conta como leitora.");
            }
            return;
        }

        try {
            const manifest = await readManifest();
            if (!manifest) {
                await message.reply("Ainda não há um manifesto. Um administrador precisa executar `!modpack atualizar` primeiro.");
                return;
            }

            if (!manifest.changes) {
                await message.reply("O manifesto inicial já foi criado, mas ainda não há uma atualização comparada. Um administrador pode executar `!modpack atualizar` após a próxima mudança no modpack.");
                return;
            }

            await sendLines(message.channel, [
                "**Arquivos da última atualização do modpack:**",
                ...formatChanges(manifest.changes)
            ]);
        } catch (error) {
            console.error("Falha ao consultar o manifesto do modpack:", error);
            await message.reply("Não consegui ler o manifesto do modpack. Peça a um administrador para verificar a configuração.");
        }
    });
};
