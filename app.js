import { normalizarCodigo, codigoValido, consultar, identificar, dadosEmissao } from "./identificar.js";
import { LINKS_EMISSAO, LINKS_REEMISSAO, NOMES } from "./links.js";
import { DRIVERS, SISTEMAS } from "./drivers.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// etapa atual: mostra o passo, pinta a barra de progresso e leva o foco ao balão
function irPara(n) {
    [1, 2].forEach((i) => { $(`passo${i}`).hidden = i !== n; });
    document.querySelectorAll(".progresso span").forEach((s, i) => s.classList.toggle("feito", i < n));
    if (n === 1) $("codigo").focus();
    else $(`passo${n}`).querySelector(".balao .btn-balao:last-child").focus();
}

function erro(msg) {
    $("erro").textContent = msg;
    $("erro").hidden = !msg;
}

function ocupado(sim) {
    $("btnBuscar").disabled = sim;
    $("btnBuscar").textContent = sim ? "Buscando…" : "Buscar";
}

// bloco de reemissão do A1, conforme o emissor usado na 1ª emissão
// antes dos links, pergunta se o titular tem a senha de emissão
function reemissao(emissor, senha, maquina) {
    if (!LINKS_REEMISSAO[emissor]) return "";
    const avisos = `
        <ul class="avisos-reemissao">
            <li>A reemissão instala de novo o certificado já emitido, por exemplo em outro computador.</li>
            <li>Use o mesmo <b>código de solicitação</b> e a mesma <b>senha de emissão</b>.</li>
            <li>Faça a reemissão no computador onde o certificado vai ser usado.</li>
        </ul>`;
    const links = emissor === "go" ? `
            <p class="aviso-reemitir">Seu certificado já foi gerado na máquina <b>${esc(maquina)}</b>. Caso não tenha acesso ao arquivo, você pode gerar (reemitir) ele novamente pela mesma máquina. Siga o passo a passo:</p>
            ${slidesA1(LINKS_REEMISSAO.go, "Reemitir")}` : `
            <p class="mut">A primeira emissão foi feita pelo <b>emissor Java</b>. Antes de baixar o emissor, instale ou atualize o Java no computador.</p>
            ${avisos}
            <div class="botoes-reemissao">
                <a class="btn" href="${esc(LINKS_REEMISSAO.java)}" target="_blank" rel="noopener">Reemitir (baixar emissor)</a>
                <a class="btn btn-sec" href="${esc(LINKS_REEMISSAO.javaDownload)}" target="_blank" rel="noopener">Baixar o Java</a>
                <a class="btn btn-sec" href="${esc(LINKS_REEMISSAO.javaTutorial)}" target="_blank" rel="noopener">Tutorial de emissão</a>
            </div>`;
    return blocoSenha("Reemitir o certificado", "reemitir", senha, links);
}

// passo a passo do plugin A1 (img/a1): serve para a emissão e para a reemissão
function slidesA1(link, rotulo) {
    return `
        <div class="slides-a3">
            <div class="slides-barra">
                <span><a class="btn-slide btn-slide-verde" href="${esc(link)}" target="_blank" rel="noopener">${esc(rotulo)}</a></span>
                <span><b class="slides-contador" id="slideContador" aria-live="polite"></b>${botoesSlide}</span>
            </div>
            <img class="gif-passos" id="slideImg" data-pasta="a1" src="img/a1/1.jpg" width="560" height="582" alt="">
        </div>`;
}

// pergunta se o titular tem a senha de emissão; só depois mostra os links (conteudo)
// senha: onde o titular consegue a senha (origemSenha), mostrado quando responde "Não"
function blocoSenha(titulo, acao, senha, conteudo) {
    return `
        <div class="reemissao">
            <h3>${esc(titulo)}</h3>
            <div id="perguntaSenha">
                <p>Para ${esc(acao)}, você precisa da <b>senha de emissão</b>. Você tem essa senha?</p>
                <div class="botoes-reemissao">
                    <button type="button" class="btn" data-senha="sim">Sim, tenho a senha</button>
                    <button type="button" class="btn btn-sec" data-senha="nao">Não tenho</button>
                </div>
            </div>
            <div id="semSenha" hidden>
                <p class="aviso">${esc(senha || "Não conseguimos ver como a senha de emissão foi entregue. Se não encontrar a senha, fale com o suporte.")}</p>
                <button type="button" class="btn btn-sec" data-senha="sim">Encontrei a senha</button>
            </div>
            <div id="linksSenha" hidden>${conteudo}</div>
        </div>`;
}

// passos com imagem: img/<pasta>/1.jpg … (legenda já na imagem; o texto daqui vai no alt).
// Avança sozinho a cada 5,5 s, como um GIF; Voltar/Próximo reiniciam a contagem.
const SLIDES = {
    birdid: [
        "Abra o app Bird ID, informe seu CPF ou CNPJ e toque em Continuar.",
        "Toque em Adicionar seu Certificado ativo aqui neste celular.",
        "Digite a senha da sua Conta Bird ID e toque em Continuar.",
        "Escolha como receber o código de confirmação: e-mail, SMS ou outro celular.",
        "Digite o código que você recebeu e toque em Continuar.",
        "Pronto! O certificado aparece na tela inicial do app.",
    ],
    a3: [
        "Abra o emissor, digite o usuário e a senha de emissão (do e-mail) e clique em Emitir Certificado.",
        "Selecione o seu token ou cartão e clique em Executar.",
        "Digite a senha do token ou cartão e clique em Sim. Depois de carregar, a senha é pedida de novo: digite outra vez.",
        "Aguarde terminar. Pronto! O certificado foi gravado no seu token ou cartão.",
    ],
    a1: [
        "Digite o usuário e a senha de emissão (que vieram no e-mail) e clique em Avançar.",
        "Solicitação aprovada! Clique em Baixar Plugin.",
        "O plugin foi baixado. Clique em Avançar.",
        "Clique duas vezes no arquivo baixado (birdid-sign-plugin) para abrir. Se o Windows perguntar, clique em Executar.",
        "Se o navegador pedir acesso, clique em Permitir. Depois marque Executei o plugin e clique em Avançar.",
        "Escolha criar uma senha de uso ou manter a senha de emissão e clique em Avançar.",
        "Se escolheu criar uma senha, clique em Desejo continuar.",
        "Crie a senha de uso (8 a 12 caracteres, com maiúscula, minúscula e número), repita e clique em Cadastrar e avançar.",
        "Certificado emitido! Clique em Baixar Certificado e fechar e salve o arquivo no computador.",
    ],
};
let slide = 0, slideTimer;
function mostrarSlide(n) {
    const img = $("slideImg");
    clearInterval(slideTimer);
    if (!img) return; // tela sem passo a passo
    const legendas = SLIDES[img.dataset.pasta];
    slide = (n + legendas.length) % legendas.length;
    img.src = `img/${img.dataset.pasta}/${slide + 1}.jpg`;
    img.alt = `Passo ${slide + 1}: ${legendas[slide]}`;
    $("slideContador").textContent = `Passo ${slide + 1} de ${legendas.length}`;
    slideTimer = setInterval(() => mostrarSlide(slide + 1), 5500);
}
const botoesSlide = `
    <button type="button" class="btn-slide" data-slide="-1" aria-label="Etapa anterior">‹ Voltar</button>
    <button type="button" class="btn-slide" data-slide="1" aria-label="Próxima etapa">Próximo ›</button>`;

// A3 emitido: drivers por aparelho (foto) e sistema operacional (drivers.js)
const meuSistema = /Mac/i.test(navigator.platform) ? "mac" : /Linux/i.test(navigator.platform) ? "linux" : "windows";
// semCaixa: sem a borda de .reemissao (quando já está dentro de outro bloco)
function blocoDrivers(semCaixa = false) {
    const cartoes = (grupo) => DRIVERS.filter((d) => d.grupo === grupo).map((d) => `
        <button type="button" class="aparelho" data-driver="${d.id}">
            <img src="img/drivers/${d.img}" alt="">
            <span>${esc(d.nome)}</span>
        </button>`).join("");
    return `
        <div class="${semCaixa ? "" : "reemissao "}drivers">
            ${semCaixa ? "" : "<h3>Máquina nova ou certificado não reconhece?</h3>"}
            <p class="mut">Instale o driver. Escolha o seu token ou cartão:</p>
            <p class="grupo-aparelho">Token</p>
            <div class="aparelhos">${cartoes("Token")}</div>
            <p class="grupo-aparelho">Cartão</p>
            <div class="aparelhos">${cartoes("Cartão")}</div>
            <div id="driverPainel" hidden></div>
        </div>`;
}
function mostrarDriver(id, sistema) {
    const d = DRIVERS.find((x) => x.id === id);
    if (!d) return;
    document.querySelectorAll("[data-driver]").forEach((b) => b.classList.toggle("ativo", b.dataset.driver === id));
    const sis = Object.keys(d.sistemas);
    const atual = sis.includes(sistema) ? sistema : sis.includes(meuSistema) ? meuSistema : sis[0];
    $("driverPainel").hidden = false;
    $("driverPainel").innerHTML = `
        <div class="sistemas" role="tablist">${sis.map((s) => `
            <button type="button" role="tab" aria-selected="${s === atual}" class="sistema${s === atual ? " ativo" : ""}" data-driver="${d.id}" data-sistema="${s}">
                <img src="img/drivers/${s}.png" alt="">${SISTEMAS[s]}
            </button>`).join("")}
        </div>
        <ul class="links-driver">${d.sistemas[atual].map(([nome, url]) => `
            <li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(nome)}</a></li>`).join("")}
        </ul>`;
}

// A1 emitido sem máquina: diz por quê (a busca do histórico depende da AR logada)
function avisoAR(info) {
    if (info.tipo !== "a1") return "";
    const motivo = {
        login: `Para ver a máquina da emissão e a opção de reemitir, entre na AR (<b>${esc(info.ar)}</b>) neste Chrome e busque de novo.`,
        naoachou: "Não encontramos esta solicitação na busca da AR.",
        falha: "Não conseguimos consultar o histórico da AR agora. Tente de novo.",
    }[info.erro] || "O histórico da AR não mostra em qual máquina o certificado foi emitido.";
    return `<p class="aviso">${motivo}</p>`;
}

// monta as etapas 2 e 3 com o que a consulta identificou
function montar(info) {
    const nome = NOMES[info.tipo];
    const link = LINKS_EMISSAO[info.tipo] || "";

    $("cenaEmissao").classList.toggle("cena-dupla", info.situacao === "emitida" && info.tipo === "birdid");
    if (info.situacao === "emitida" && info.tipo === "birdid") {
        // duas colunas (texto | imagem) para caber na tela sem rolar
        $("cenaEmissao").innerHTML = `
            <div class="col-texto">
                <h2>Certificado já emitido</h2>
                <p class="aviso aviso-ok alvo">O certificado desta solicitação já foi emitido.</p>
                <h3 class="titulo-slides">Como sincronizar o Bird ID no celular</h3>
                <p class="mut">Instale o app Bird ID e siga o passo a passo.</p>
                <p class="slides-contador" id="slideContador" aria-live="polite"></p>
                <div class="botoes-reemissao">${botoesSlide}</div>
            </div>
            <img class="gif-passos" id="slideImg" data-pasta="birdid" src="img/birdid/1.jpg" width="420" height="708" alt="">`;
        $("textoEmissao").innerHTML = `Seu <b>Bird ID</b> já está emitido. Para usar no celular, sincronize pelo app seguindo o passo a passo ao lado.`;
    } else if (info.situacao === "emitida") {
        $("cenaEmissao").innerHTML = `
            <h2>Certificado já emitido</h2>
            <p class="aviso aviso-ok alvo">O certificado desta solicitação já foi emitido.</p>
            ${info.maquina ? `<dl><div><dt>Emitido na máquina</dt><dd class="modelo">${esc(info.maquina)}</dd></div></dl>` : ""}
            ${info.maquina ? reemissao(info.emissor, info.senha, info.maquina) : avisoAR(info)}
            ${info.tipo === "a3" ? blocoDrivers() : ""}`;
        $("textoEmissao").innerHTML = info.maquina && info.emissor
            ? info.emissor === "go"
                ? `Seu certificado já foi gerado na máquina <b>${esc(info.maquina)}</b>. Sem acesso ao arquivo? Gere de novo (<b>reemita</b>) pela mesma máquina, seguindo o passo a passo.`
                : `Esta solicitação já está <b>emitida</b> na máquina <b>${esc(info.maquina)}</b>. Para usar o certificado em outro computador, clique em <b>Reemitir</b>.`
            : info.tipo === "a3"
            ? `Esta solicitação já está <b>emitida</b>. Se a máquina for nova ou o certificado não for reconhecido, <b>instale o driver</b> do seu token ou cartão.`
            : `Esta solicitação já está <b>emitida</b>. Não é preciso emitir de novo.`;
    } else if (info.situacao !== "aprovada") {
        $("cenaEmissao").innerHTML = `
            <h2>Emissão indisponível</h2>
            <p class="aviso alvo">Não é possível emitir o certificado no momento.</p>`;
        $("textoEmissao").innerHTML = `A solicitação está <b>${esc((info.descricaoSituacao || "em outra situação").toLowerCase())}</b>. A emissão só é liberada quando a solicitação está aprovada. Fale com o suporte se precisar de ajuda.`;
    } else if (info.tipo === "a3") {
        $("cenaEmissao").innerHTML = `
            <h2>Solicitação aprovada</h2>
            <p class="aviso aviso-ok alvo">Sua solicitação está aprovada e liberada para emissão.</p>
            ${blocoSenha("Emitir o certificado", "emitir", info.senha, `
                <div id="etapaDriver">
                    ${blocoDrivers(true)}
                    <div class="pergunta-driver">
                        <p id="perguntaDriver"><b>O driver do seu token ou cartão já está instalado?</b></p>
                        <button type="button" class="btn-slide" data-driverok="sim">Sim, já está instalado</button>
                        <button type="button" class="btn-slide btn-slide-sec" data-driverok="nao">Não</button>
                    </div>
                </div>
                <div class="slides-a3" id="etapaEmissao" hidden>
                    <div class="slides-barra">
                        <span>
                            <a class="btn-slide btn-slide-sec" href="${esc(LINKS_REEMISSAO.javaDownload)}" target="_blank" rel="noopener">1. Baixar o Java</a>
                            <a class="btn-slide btn-slide-verde" href="${esc(link)}" target="_blank" rel="noopener">2. Baixar o emissor</a>
                        </span>
                        <span><b class="slides-contador" id="slideContador" aria-live="polite"></b>${botoesSlide}</span>
                    </div>
                    <img class="gif-passos" id="slideImg" data-pasta="a3" src="img/a3/1.jpg" width="560" height="470" alt="">
                </div>`)}`;
        $("textoEmissao").innerHTML = `Sua solicitação está <b>aprovada</b>. Confirme que tem a <b>senha de emissão</b> e que o <b>driver</b> do token ou cartão está instalado. Depois instale o <b>Java</b>, baixe o <b>emissor</b> e siga o passo a passo.`;
    } else if (info.tipo === "a1") {
        $("cenaEmissao").innerHTML = `
            <h2>Solicitação aprovada</h2>
            <p class="aviso aviso-ok alvo">Sua solicitação está aprovada e liberada para emissão.</p>
            ${blocoSenha("Emitir o certificado", "emitir", info.senha, slidesA1(link, "Abrir a emissão"))}`;
        $("textoEmissao").innerHTML = `Sua solicitação está <b>aprovada</b>. Confirme que tem a <b>senha de emissão</b>, clique em <b>Abrir a emissão</b> e siga o passo a passo.`;
    } else if (link) {
        $("cenaEmissao").innerHTML = `
            <h2>Solicitação aprovada</h2>
            <p class="aviso aviso-ok alvo">Sua solicitação está aprovada e liberada para emissão.</p>
            ${blocoSenha("Emitir o certificado", "emitir", info.senha, `
                <p class="mut">Emita o seu certificado pelo link:</p>
                <a class="link-emissao" href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a>`)}`;
        $("textoEmissao").innerHTML = `Sua solicitação está <b>aprovada</b>. Confirme que tem a <b>senha de emissão</b> para ver o link. A emissão abre em uma nova aba: tenha em mãos o token, o cartão ou o celular, conforme o seu certificado.`;
    } else {
        $("cenaEmissao").innerHTML = `
            <h2>Link para a emissão</h2>
            <p class="aviso alvo">${nome ? `O link de emissão do ${esc(nome)} ainda não foi configurado (arquivo <code>links.js</code>).` : "Não conseguimos identificar o tipo do certificado."}</p>`;
        $("textoEmissao").innerHTML = `Não conseguimos mostrar o link de emissão desta solicitação. Fale com o suporte para emitir o seu certificado.`;
    }
    // modelo do certificado no topo (a antiga tela de dados foi tirada)
    mostrarSlide(0);
    ($("cenaEmissao").querySelector(".col-texto") || $("cenaEmissao")).insertAdjacentHTML("afterbegin", `<span class="selo${nome ? "" : " selo-neutro"}">${esc(nome || "Certificado")}</span>`);
}

$("codigo").addEventListener("input", (e) => { e.target.value = e.target.value.toUpperCase(); });

$("formCodigo").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("btnBuscar").disabled) return;
    const codigo = normalizarCodigo($("codigo").value);
    if (!codigoValido(codigo)) return erro("Digite o código de solicitação completo (só letras e números).");
    erro("");
    ocupado(true);
    try {
        const info = identificar(await consultar(codigo));
        // dados da AR: máquina/emissor (A1 emitido) e origem da senha (aprovada ou A1 emitido)
        if (info.situacao === "aprovada" || (info.tipo === "a1" && info.situacao === "emitida")) Object.assign(info, await dadosEmissao(codigo, info.ar));
        montar(info);
        irPara(2);
    } catch (err) {
        erro(err.message);
    } finally {
        ocupado(false);
    }
});

document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ir]");
    if (b) irPara(+b.dataset.ir);
    const ok = e.target.closest("[data-driverok]");
    if (ok && ok.dataset.driverok === "sim") {
        $("etapaDriver").hidden = true;
        $("etapaEmissao").hidden = false;
        mostrarSlide(0);
    } else if (ok) {
        $("perguntaDriver").classList.add("aviso-driver");
        $("perguntaDriver").innerHTML = `Escolha o seu token ou cartão acima e instale o driver. Depois clique em <b>Sim, já está instalado</b>.`;
    }
    const dr = e.target.closest("[data-driver]");
    if (dr) mostrarDriver(dr.dataset.driver, dr.dataset.sistema);
    const sl = e.target.closest("[data-slide]");
    if (sl) mostrarSlide(slide + Number(sl.dataset.slide));
    const s = e.target.closest("[data-senha]");
    if (s) {
        const tem = s.dataset.senha === "sim";
        $("perguntaSenha").hidden = true;
        $("semSenha").hidden = tem;
        $("linksSenha").hidden = !tem;
    }
});
$("recomecar").addEventListener("click", () => {
    $("codigo").value = "";
    erro("");
    irPara(1);
});

irPara(1);
