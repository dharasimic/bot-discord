const fs = require("node:fs/promises");
const path = require("node:path");
const { spawn } = require("node:child_process");

const TOKEN_PATH = path.join(__dirname, "..", "data", "steam-family-session.dpapi");

const PROTECT_SCRIPT = [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.Security",
    "$token = [Console]::In.ReadToEnd()",
    "$bytes = [System.Text.Encoding]::UTF8.GetBytes($token)",
    "$protected = [System.Security.Cryptography.ProtectedData]::Protect($bytes, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write([Convert]::ToBase64String($protected))"
].join("\n");

const UNPROTECT_SCRIPT = [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.Security",
    "$encoded = [Console]::In.ReadToEnd().Trim()",
    "$protected = [Convert]::FromBase64String($encoded)",
    "$bytes = [System.Security.Cryptography.ProtectedData]::Unprotect($protected, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write([System.Text.Encoding]::UTF8.GetString($bytes))"
].join("\n");

function runDpapi(script, input) {
    if (process.platform !== "win32") {
        throw new Error("O armazenamento DPAPI da sessão Steam só está disponível no Windows.");
    }

    const encodedCommand = Buffer.from(script, "utf16le").toString("base64");

    return new Promise((resolve, reject) => {
        const process = spawn(
            "powershell.exe",
            ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", encodedCommand],
            { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] }
        );
        let output = "";
        let failed = false;

        process.stdout.setEncoding("utf8");
        process.stderr.resume();
        process.stdout.on("data", (chunk) => {
            output += chunk;
        });
        process.on("error", () => {
            if (!failed) {
                failed = true;
                reject(new Error("Não foi possível iniciar o Windows PowerShell para proteger a sessão Steam."));
            }
        });
        process.on("close", (code) => {
            if (failed) {
                return;
            }

            const result = output.trim();
            if (code !== 0 || !result) {
                reject(new Error("O Windows DPAPI falhou ao processar a sessão Steam."));
                return;
            }

            resolve(result);
        });
        process.stdin.on("error", () => {
            if (!failed) {
                failed = true;
                reject(new Error("Não foi possível enviar a sessão Steam ao Windows DPAPI."));
            }
        });
        process.stdin.end(input, "utf8");
    });
}

async function saveSteamRefreshToken(refreshToken) {
    if (typeof refreshToken !== "string" || !refreshToken.trim()) {
        throw new Error("Não há token de renovação Steam para salvar.");
    }

    const encryptedToken = await runDpapi(PROTECT_SCRIPT, refreshToken);
    const temporaryPath = `${TOKEN_PATH}.${process.pid}.tmp`;

    await fs.mkdir(path.dirname(TOKEN_PATH), { recursive: true });
    try {
        await fs.writeFile(temporaryPath, encryptedToken, "utf8");
        await fs.rename(temporaryPath, TOKEN_PATH);
    } finally {
        await fs.rm(temporaryPath, { force: true });
    }
}

async function loadSteamRefreshToken() {
    let encryptedToken;
    try {
        encryptedToken = (await fs.readFile(TOKEN_PATH, "utf8")).trim();
    } catch (error) {
        if (error.code === "ENOENT") {
            return null;
        }

        throw error;
    }

    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encryptedToken)) {
        throw new Error("O arquivo local de sessão Steam está inválido; execute npm --prefix glorp run steam:auth.");
    }

    return runDpapi(UNPROTECT_SCRIPT, encryptedToken);
}

module.exports = {
    loadSteamRefreshToken,
    saveSteamRefreshToken
};
