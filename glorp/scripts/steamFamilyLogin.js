const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const QRCode = require("qrcode");
const { LoginSession, EAuthTokenPlatformType } = require("steam-session");
const config = require("../config.json");
const { getFamilyGamesWithAccessToken } = require("../services/steamFamily");
const { loadSteamRefreshToken, saveSteamRefreshToken } = require("../utils/steamTokenStore");

function waitForAuthentication(session) {
    return new Promise((resolve, reject) => {
        session.once("authenticated", resolve);
        session.once("timeout", () => reject(new Error("O login Steam expirou.")));
        session.once("error", () => reject(new Error("O login Steam falhou.")));
    });
}

function openQrFile(filePath) {
    return new Promise((resolve, reject) => {
        const viewer = spawn("explorer.exe", [filePath], {
            detached: true,
            stdio: "ignore"
        });

        viewer.once("error", reject);
        viewer.once("spawn", () => {
            viewer.unref();
            resolve();
        });
    });
}

async function main() {
    const loginSession = new LoginSession(EAuthTokenPlatformType.MobileApp);
    loginSession.loginTimeout = 2 * 60 * 1000;
    const qrPath = path.join(os.tmpdir(), `glorp-steam-login-${process.pid}.svg`);

    try {
        const { qrChallengeUrl } = await loginSession.startWithQR();
        const authentication = waitForAuthentication(loginSession);
        await QRCode.toFile(qrPath, qrChallengeUrl, {
            type: "svg",
            width: 280,
            margin: 2
        });
        await openQrFile(qrPath);
        console.log("QR aberto localmente. Escaneie-o no app Steam em até 2 minutos.");
        await authentication;

        const steamId = loginSession.steamID.getSteamID64();
        if (steamId !== config.steamFamilySteamId) {
            throw new Error("A conta autenticada não corresponde ao Steam ID configurado.");
        }

        const accessToken = loginSession.accessToken;
        if (!accessToken) {
            throw new Error("A Steam não forneceu um token de acesso.");
        }

        const initialGameCount = (await getFamilyGamesWithAccessToken(accessToken, steamId)).length;
        await loginSession.refreshAccessToken();

        const refreshedAccessToken = loginSession.accessToken;
        if (!refreshedAccessToken) {
            throw new Error("A Steam não retornou um token renovado.");
        }

        const refreshedGameCount = (await getFamilyGamesWithAccessToken(refreshedAccessToken, steamId)).length;

        console.log(`Login QR, renovação de token e leitura da família funcionaram (${refreshedGameCount} jogos).`);
        if (initialGameCount !== refreshedGameCount) {
            console.log("A biblioteca mudou durante o teste; a contagem pode variar entre as consultas.");
        }

        const refreshToken = loginSession.refreshToken;
        if (!refreshToken) {
            throw new Error("A Steam não forneceu um token de renovação.");
        }

        await saveSteamRefreshToken(refreshToken);
        const storedRefreshToken = await loadSteamRefreshToken();
        if (storedRefreshToken !== refreshToken) {
            throw new Error("A sessão Steam protegida não pôde ser validada após o salvamento.");
        }

        console.log("Sessão salva localmente com proteção DPAPI do Windows.");
        console.log("Reinicie o Glorp para iniciar o monitor automático.");
    } finally {
        await fs.rm(qrPath, { force: true });
    }
}

main().catch((error) => {
    console.error(`Teste de autenticação Steam falhou: ${error.message}`);
    process.exitCode = 1;
});
