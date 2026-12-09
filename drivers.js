// ============================================================
// DRIVERS DO A3 — mesmos links da página de suporte:
// https://soluti.com.br/duvidas-e-suporte/suporte-certificado-a3/
// Um aparelho → sistemas → links. Imagens em img/drivers/.
// ============================================================

const AWP_WIN = [
    ["Windows 32 bits (AWP 5.1.8)", "https://site.solutinet.com.br/drivers/Cartao/AWP/Windows/AWP_5.1.8_SR1_x32_Admin.exe"],
    ["Windows 64 bits (AWP 5.1.8)", "https://site.solutinet.com.br/drivers/Cartao/AWP/Windows/AWP_5.1.8_SR1_x64_Admin.exe"],
];
const AWP_MAC = [
    ["macOS 10.13 a 11.2 (High Sierra, Mojave, Catalina, Big Sur)", "https://site.solutinet.com.br/drivers/Cartao/AWP/Mac/AWP_5.2.2_10.13_a_11.2.dmg"],
    ["macOS 10.12 (Sierra)", "https://site.solutinet.com.br/drivers/Cartao/AWP/Mac/AWP_5.2.0_10.12.dmg"],
];
const AWP_LINUX = [
    ["Ubuntu 64 bits", "https://site.solutinet.com.br/drivers/Cartao/AWP/Linux/AWP_Debian_Ubuntu_x64_5.2.0_SR2_amd64.deb"],
];
const GD = {
    windows: [
        ["Windows 64 bits", "https://safesign.gdamericadosul.com.br/content/windows_x64_3.5.3.0_aet.zip"],
        ["Windows 32 bits", "https://safesign.gdamericadosul.com.br/content/windows_x86_3.5.3.0_aet.zip"],
    ],
    mac: [
        ["macOS 12.5 e 11.6", "https://safesign.gdamericadosul.com.br/content/SafeSignMacOS3.8.zip"],
        ["macOS 10.15.7, 11.6 ou 12.1", "https://safesign.gdamericadosul.com.br/content/SafeSign%20IC%20Standard%20MacOS%20macos%203.7.1.0-AET.000%20x86_64.zip"],
        ["macOS 10.13", "https://safesign.gdamericadosul.com.br/content/350/safesign%20ic%20standard%203.5.0.0-aet.000%20macta%20x86_64.app.zip"],
    ],
    linux: [
        ["Ubuntu 22.04", "https://safesign.gdamericadosul.com.br/content/SafeSign_IC_Standard_Linux_ub2204_3.8.0.0_AET.000.zip"],
        ["Ubuntu 20.04", "https://safesign.gdamericadosul.com.br/content/SafeSign_IC_Standard_Linux_3.7.0.0_AET.000_ub2004_x86_64.rar"],
        ["Ubuntu 18.04", "https://safesign.gdamericadosul.com.br/content/SafeSign_IC_Standard_Linux_3.7.0.0_AET.000_ub1804_x86_64.rar"],
        ["CentOS 7", "https://safesign.gdamericadosul.com.br/content/centos.rpm"],
    ],
};

export const SISTEMAS = { windows: "Windows", mac: "Mac", linux: "Linux" };

export const DRIVERS = [
    // ---------- Tokens ----------
    { id: "epass", grupo: "Token", nome: "ePass", img: "epass.png", sistemas: {
        windows: [
            ["Token ePass Windows", "https://site.solutinet.com.br/drivers/Token/ePass2003/Windows/ePass2003_Setup.exe"],
            ["Token ePass Windows (administrador)", "https://site.solutinet.com.br/drivers/Token/ePass2003/Windows/ePass2003_Admin.exe"],
        ],
        mac: [
            ["macOS Tahoe", "https://soluti.com.br/wp-content/uploads/2023/08/Epass2003_1.dmg"],
            ["macOS Tahoe (chip M4)", "https://docs.ftsafe.cn/s/g8RaZP6QjSqj3tN/download/ePass2003-Castle-mac-20251103.dmg"],
            ["macOS Sequoia", "https://soluti.com.br/wp-content/uploads/2025/04/ePass2003-Castle-mac-20241119.zip"],
            ["macOS Big Sur", "https://soluti.com.br/wp-content/uploads/2023/08/ePass2003-Castle-mac-20200824.zip"],
            ["macOS Big Sur (chip M1)", "https://soluti.com.br/wp-content/uploads/2023/08/ePass2003-Castle-mac-20210327.zip"],
            ["macOS Catalina / Mojave", "https://soluti.com.br/wp-content/uploads/2023/08/ePass2003-Castle-mac-20210327.zip"],
        ],
        linux: [
            ["Debian / Ubuntu", "https://soluti.com.br/wp-content/uploads/2023/07/AWP_Debian_Ubuntu_x64_5.2.0_SR2_amd64.zip"],
        ],
    } },
    { id: "safenet", grupo: "Token", nome: "SafeNet", img: "safenet.png", sistemas: {
        windows: [["SafeNet 9.0 (32 e 64 bits)", "https://soluti.com.br/wp-content/uploads/2023/07/SafeNetAuthenticationClient-x32-x64-9.0.zip"]],
        mac: [["macOS 11.0 a 15.7", "https://globalsign.com/en/safenet-drivers/USB/10.8/GlobalSign-Safenet-Authentication-Tools-Mac-10.8-R2.zip"]],
        linux: [["Debian 64 bits", "https://soluti.com.br/wp-content/uploads/2023/02/Safenet_Linux_Installer_DEB_x64.zip"]],
    } },
    { id: "dxsafe", grupo: "Token", nome: "DX Safe", img: "dxsafe.png", sistemas: {
        windows: [["DX Safe Windows", "https://publicado.dexon.ind.br/DXSafe/Instaladores/DXSafe_1.x/1.0.29/Instalador%20DXSafe%20Middleware%20-%20%201.0.29.exe"]],
    } },
    { id: "gd-token", grupo: "Token", nome: "G+D", img: "gd-token.png", sistemas: GD },

    // ---------- Cartões ----------
    { id: "idemia", grupo: "Cartão", nome: "IDEMIA", img: "idemia.jpg", sistemas: { windows: AWP_WIN, mac: AWP_MAC, linux: AWP_LINUX } },
    // shortcut: o site não lista driver Windows para o OT; usa o mesmo AWP do IDEMIA (mesmo middleware). Trocar se o site publicar um próprio.
    { id: "ot", grupo: "Cartão", nome: "OT", img: "ot.jpg", sistemas: { windows: AWP_WIN, mac: AWP_MAC, linux: AWP_LINUX } },
    { id: "gemalto", grupo: "Cartão", nome: "Gemalto", img: "gemalto.jpg", sistemas: {
        windows: [
            ["Windows 32 bits", "https://site.solutinet.com.br/drivers/Cartao/Gemalto/Windows/iti-x32-10.8.msi"],
            ["Windows 64 bits", "https://site.solutinet.com.br/drivers/Token/Safenet/Windows/iti-x64-10.8.msi"],
        ],
        mac: [
            ["macOS Big Sur", "https://site.solutinet.com.br/drivers/Token/Safenet/Mac/SafeNetAuthenticationClient_11.0_a_11.2.dmg"],
            ["macOS Sierra, High Sierra, Mojave, Catalina", "https://site.solutinet.com.br/drivers/Token/Safenet/Mac/SafeNetAuthenticationClient.10.0.26_10.12_a_10.15.dmg"],
            ["macOS Mavericks, Yosemite, El Capitan", "https://site.solutinet.com.br/drivers/Token/Safenet/Mac/SafeNetAuthenticationClient.9.0.43.0_10.9_a_10.11.dmg"],
        ],
    } },
    { id: "morpho", grupo: "Cartão", nome: "Morpho", img: "morpho.jpg", sistemas: {
        windows: [
            ["Windows 64 bits", "https://site.solutinet.com.br/drivers/Cartao/Morpho/Windows/SafeSign_IC_30124_X64_ADMIN.exe"],
            ["Windows 32 bits", "https://site.solutinet.com.br/drivers/Cartao/Morpho/Windows/SafeSign_IC_30124_X32_ADMIN.exe"],
        ],
        mac: [
            ["macOS High Sierra, Mojave, Catalina", "https://site.solutinet.com.br/drivers/Cartao/Morpho/Mac/SafeSign_3.0.77_10.13_a_10.15.pkg"],
            ["macOS Snow Leopard a Sierra", "https://site.solutinet.com.br/drivers/Cartao/Morpho/Mac/SafeSign_3.0.0.5_10.6a_10.12.dmg"],
        ],
        linux: [["Debian / Ubuntu", "https://site.solutinet.com.br/drivers/Cartao/Morpho/Linux/soluti-safesign-ubuntu.tar.gz"]],
    } },
    { id: "gd-cartao", grupo: "Cartão", nome: "G+D", img: "gd-cartao.jpg", sistemas: GD },
];
