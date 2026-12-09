// ============================================================
// Código de solicitação → qual certificado é, situação e onde emitir
// ============================================================
// 1) AR da solicitação:
//    GET  https://arsoluti.acsoluti.com.br/pool/busca-urls?solicitacao=<código>
//         → {"status":"success","data":{"urls":[...],"ar_subdomain":"arsoluti"}}
// 2) Dados da solicitação (a mesma API do site Emissão Online):
//    POST https://emitir-api.emissaoonline.com.br/api/get-solicitation-data
//         {solicitacao, arsubdomain, recaptcha_token:""}
//         → { situacao:{id,descricao}, produto:{descricao,tipo,...}, titular:{...} }
//         não encontrada → 400 {"message":"Solicitação não encontrada."}
// A resposta traz dados do titular: a extensão não guarda nem mostra.
// ============================================================

const API_AR = "https://arsoluti.acsoluti.com.br/pool/busca-urls";
const API_DADOS = "https://emitir-api.emissaoonline.com.br/api/get-solicitation-data";

// ids de situação do SisAR (mesmos do site Emissão Online)
const APROVADA = 3;
const EMITIDA = 4;

const NAO_ENCONTRADO = "Não encontramos esse código de solicitação. Confira o código e tente de novo.";

// "11de 2601 1373 9200" → "11DE260113739200"
export const normalizarCodigo = (s) => String(s || "").replace(/[\s.\-/]/g, "").toUpperCase();
export const codigoValido = (c) => /^[A-Z0-9]{8,32}$/.test(c);

// ordem importa: Bird ID antes de A3/A1 (nomes como "Bird ID PF A3")
const TIPOS = [
    ["birdid", /bird\s*-?\s*id|nuvem|cloud/i],
    ["a3", /\bA3\b|token|cart[aã]o/i],
    ["a1", /\bA1\b/i],
];

// dados da API → { tipo, situacao: "aprovada"|"emitida"|"outra", descricaoSituacao, produto, ar }
export function identificar(dados) {
    const produto = dados?.produto?.descricao || "";
    const texto = `${produto} | ${dados?.produto?.tipo || ""}`;
    const tipo = (TIPOS.find(([, re]) => re.test(texto)) || [""])[0];
    const id = Number(dados?.situacao?.id);
    const situacao = id === APROVADA ? "aprovada" : id === EMITIDA ? "emitida" : "outra";
    return { tipo, situacao, descricaoSituacao: dados?.situacao?.descricao || "", produto, ar: dados?.ar || "" };
}

// histórico da AR → última emissão: { maquina, emissor: "go"|"java"|"" }
// linha "SOLICITACAO EMISSAO COMPUTADOR":
//   "Computador: LUCIANA-PC, Sistema operacional: Windows, versão software: go1.25.0, ..."  (plugin)
//   "Computador: user, Sistema operacional: Windows 10, versão software: java - 1.8.0_513, ..." (emissor Java)
export function extrairEmissao(html) {
    const linhas = [...String(html).matchAll(/Computador:\s*([^,<]+?)\s*(?:,|<)[^<]*/g)];
    if (!linhas.length) return { maquina: "", emissor: "" };
    const [linha, maquina] = linhas[linhas.length - 1];
    const software = (linha.match(/vers[aã]o software:\s*([^,]*)/i) || [, ""])[1];
    const emissor = /^\s*go/i.test(software) ? "go" : /java/i.test(software) ? "java" : "";
    return { maquina, emissor };
}

// Observações da solicitação (AR) → onde o titular consegue a senha de emissão
export function origemSenha(obs) {
    const o = String(obs || "").trim();
    const anotacao = "Verifique se você não tem uma anotação da senha salva em algum lugar, de quando a criou.";
    if (/fila de atendimento|ar virtual/i.test(o)) return "A senha de emissão foi mostrada na tela durante a videoconferência. Verifique se você não tem uma foto ou uma anotação da senha de quando ela apareceu na videoconferência.";
    if (/videoconfer/i.test(o)) return `A senha de emissão foi criada por você no início do processo. ${anotacao}`;
    if (/emiss[aã]o online|renova/i.test(o)) return `A senha de emissão foi criada por você durante a renovação feita com outro certificado. ${anotacao}`;
    if (!o) return "A senha de emissão foi entregue no documento reservado, no atendimento presencial. Se não tiver mais o documento, é preciso voltar à loja para pedir a segunda via do documento reservado.";
    return "";
}

// Roda DENTRO de uma aba da AR (chrome.scripting): mesma origem, então o login
// da AR vai junto. Da página da extensão o Chrome não manda o cookie de sessão.
async function buscarNaAR(codigo) {
    try {
        const filtros = JSON.stringify({ codigo });
        const base = `${location.origin}/certdig`;
        const r1 = await fetch(`${base}/gridlocalizar?${new URLSearchParams({ filtros, start: 0, count: 1 })}`);
        const item = JSON.parse(await r1.text()).items?.[0];
        if (!/^\d+$/.test(item?.idCDsolicitacao || "")) return { erro: "naoachou" };
        const html = await (await fetch(`${base}/historico/id/${item.idCDsolicitacao}`)).text();
        return { obs: item.obs || "", html };
    } catch {
        return { erro: "login" }; // sem login a AR devolve a página de login (não é JSON)
    }
}

// aba da AR já aberta, ou uma nova em segundo plano (fechada no fim)
async function abaDaAR(ar) {
    const [aberta] = await chrome.tabs.query({ url: `https://${ar}.acsoluti.com.br/*` });
    if (aberta) return { id: aberta.id, fechar: false };
    const nova = await chrome.tabs.create({ url: `https://${ar}.acsoluti.com.br/certdig/localizar`, active: false });
    await new Promise((ok) => {
        const fim = setTimeout(ok, 15000);
        chrome.tabs.onUpdated.addListener(function ouvir(id, mud) {
            if (id === nova.id && mud.status === "complete") { clearTimeout(fim); chrome.tabs.onUpdated.removeListener(ouvir); ok(); }
        });
    });
    return { id: nova.id, fechar: true };
}

// Máquina, emissor e origem da senha, pela AR logada neste Chrome
// (busca interna /certdig/gridlocalizar → /certdig/historico/id/<id>).
// erro: "login" (AR sem login neste Chrome) | "naoachou" | "falha"
export async function dadosEmissao(codigo, ar) {
    if (!/^[a-z0-9-]{2,40}$/i.test(ar || "")) return { erro: "falha" };
    let aba;
    try {
        aba = await abaDaAR(ar);
        const [{ result: r }] = await chrome.scripting.executeScript({ target: { tabId: aba.id }, func: buscarNaAR, args: [codigo] });
        if (!r || r.erro) return { erro: r?.erro || "falha" };
        return { ...extrairEmissao(r.html), senha: origemSenha(r.obs) };
    } catch {
        return { erro: "falha" };
    } finally {
        if (aba?.fechar) chrome.tabs.remove(aba.id).catch(() => {});
    }
}

async function pedir(url, opcoes) {
    try {
        return await fetch(url, { ...opcoes, signal: AbortSignal.timeout(15000) });
    } catch {
        throw new Error("Não conseguimos consultar agora. Verifique sua internet e tente de novo.");
    }
}

export async function consultar(codigo) {
    const r1 = await pedir(`${API_AR}?solicitacao=${encodeURIComponent(codigo)}`);
    const ar = (await r1.json().catch(() => null))?.data?.ar_subdomain;
    if (!ar) throw new Error(NAO_ENCONTRADO);

    const r2 = await pedir(API_DADOS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ solicitacao: codigo, arsubdomain: ar, recaptcha_token: "" }),
    });
    const json = await r2.json().catch(() => null);
    if (r2.status === 400 || r2.status === 404) throw new Error(NAO_ENCONTRADO);
    if (!r2.ok || !json?.situacao) throw new Error("A consulta está indisponível no momento. Tente de novo em instantes.");
    return { ar, situacao: json.situacao, produto: json.produto };
}
