const { LoginSession, EAuthTokenPlatformType } = require("steam-session");
const { SteamAPI } = require("node-steam-family-group-api");
const { loadSteamRefreshToken, saveSteamRefreshToken } = require("../utils/steamTokenStore");

const ACCESS_TOKEN_REFRESH_WINDOW_MS = 5 * 60 * 1000;
const REFRESH_TOKEN_RENEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

let steamSession = null;

function getTokenExpiration(token, label) {
    const payload = token.split(".")[1];
    if (!payload) {
        throw new Error(`O token Steam ${label} está em formato inválido; execute npm --prefix glorp run steam:auth.`);
    }

    let claims;
    try {
        claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    } catch (error) {
        throw new Error(`Não foi possível ler a validade do token Steam ${label}.`, { cause: error });
    }

    if (!claims || typeof claims !== "object" || !Number.isFinite(claims.exp)) {
        throw new Error(`O token Steam ${label} não contém uma validade verificável.`);
    }

    return claims.exp * 1000;
}

async function refreshAccessToken(session) {
    const refreshTokenExpiry = getTokenExpiration(session.refreshToken, "de renovação");

    try {
        if (refreshTokenExpiry <= Date.now() + REFRESH_TOKEN_RENEW_WINDOW_MS) {
            const previousRefreshToken = session.refreshToken;
            await session.renewRefreshToken();
            if (session.refreshToken !== previousRefreshToken) {
                await saveSteamRefreshToken(session.refreshToken);
            }
        } else {
            await session.refreshAccessToken();
        }
    } catch (error) {
        throw new Error(
            "Não foi possível renovar a sessão Steam. Execute npm --prefix glorp run steam:auth novamente.",
            { cause: error }
        );
    }

    if (!session.accessToken) {
        throw new Error("A Steam não forneceu um token de acesso após a renovação.");
    }
}

async function initializeSteamFamilyAuth(expectedSteamId) {
    const refreshToken = await loadSteamRefreshToken();
    if (!refreshToken) {
        throw new Error("Sessão Steam não cadastrada. Execute npm --prefix glorp run steam:auth.");
    }

    const session = new LoginSession(EAuthTokenPlatformType.MobileApp);
    session.refreshToken = refreshToken;

    if (session.steamID.getSteamID64() !== expectedSteamId) {
        throw new Error("A sessão Steam salva não corresponde ao Steam ID configurado.");
    }

    await refreshAccessToken(session);
    steamSession = session;
}

async function getCurrentAccessToken() {
    if (!steamSession?.accessToken) {
        throw new Error("A sessão Steam ainda não foi inicializada.");
    }

    const accessTokenExpiry = getTokenExpiration(steamSession.accessToken, "de acesso");
    if (accessTokenExpiry <= Date.now() + ACCESS_TOKEN_REFRESH_WINDOW_MS) {
        await refreshAccessToken(steamSession);
    }

    return steamSession.accessToken;
}

function assertApiSuccess(result, method) {
    if (!result?.ok) {
        throw new Error(`A Steam recusou ${method} (HTTP ${result?.status ?? "desconhecido"}).`);
    }
}

async function getFamilyGamesWithAccessToken(accessToken, steamId) {
    const steamApi = new SteamAPI(accessToken);
    const familyResult = await steamApi.familyGroup.getFamilyGroupForUser({
        steamid: BigInt(steamId),
        includeFamilyGroupResponse: true
    }, accessToken);
    assertApiSuccess(familyResult, "GetFamilyGroupForUser");

    const familyGroupId = familyResult.data?.familyGroupid;
    if (!familyGroupId) {
        throw new Error("A Steam não retornou o identificador da Família Steam.");
    }

    const libraryResult = await steamApi.familyGroup.getFamilyGroupShardLibrary({
        familyGroupid: familyGroupId,
        includeOwn: true,
        includeExcluded: false,
        language: "english"
    }, accessToken);
    assertApiSuccess(libraryResult, "GetSharedLibraryApps");

    const apps = libraryResult.data?.apps;
    if (!Array.isArray(apps)) {
        throw new Error("A Steam não retornou a lista de jogos da família.");
    }

    return apps.map((app) => {
        const appId = String(app.appid ?? "").trim();
        const name = String(app.name ?? "").trim();

        if (!/^\d+$/.test(appId) || !name) {
            throw new Error("A Steam retornou um jogo sem ID ou nome válido.");
        }

        return { appId, name };
    });
}

async function getFamilyGames(steamId) {
    return getFamilyGamesWithAccessToken(await getCurrentAccessToken(), steamId);
}

module.exports = {
    getFamilyGames,
    getFamilyGamesWithAccessToken,
    initializeSteamFamilyAuth
};
