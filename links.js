// ============================================================
// LINKS DE EMISSÃO — um por tipo de certificado
// ============================================================
// Preencha cada link entre as aspas. Enquanto estiver vazio, a tela
// identifica o certificado mas avisa que o link ainda não foi configurado.
// ============================================================

export const LINKS_EMISSAO = {
    a1: "https://emissao-online.soluti.com.br/issue/plugin",                    // Certificado A1
    a3: "https://emissor.ca.inf.br/prod/Emissor.jnlp",                         // Certificado A3: emissor Java (token ou cartão)
    birdid: "https://emissao-online.soluti.com.br/installation-guide-birdid",  // Bird ID (nuvem)
};

// EMISSÃO DO A1 pelo plugin, já com o usuário e a AR do cliente:
// <link>?solicitation=<código>+<000CPF | CNPJ>&ra_url=https://<AR>.acsoluti.com.br
// (sem o CPF/CNPJ, usa o LINKS_EMISSAO.a1)
export const LINK_PLUGIN_A1 = "https://emissao-online.soluti.com.br/arsoluti/issue/plugin";

// REEMISSÃO DO A1 —conforme o emissor usado na 1ª emissão (histórico da AR)
export const LINKS_REEMISSAO = {
    go: "https://emissao-online.soluti.com.br/issue/plugin",          // emitido pelo plugin (go…)
    java: "https://arsoluti.acsoluti.com.br/jnlp/emissor",            // emitido pelo emissor Java
    javaDownload: "https://www.java.com/pt-BR/download/",             // Java para o emissor
    javaTutorial: "https://emissao-online.soluti.com.br/ManualEmissaoA1.pdf", // manual de emissão do A1
};

export const NOMES = {
    a1: "Certificado A1",
    a3: "Certificado A3",
    birdid: "Bird ID",
};
