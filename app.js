import { normalizarCodigo, codigoValido, consultar, identificar, dadosEmissao, vencido, linkPluginA1, usuarioEmissao } from "./identificar.js";
import { LINKS_EMISSAO, LINKS_REEMISSAO, LINK_PLUGIN_A1, NOMES } from "./links.js";
import { DRIVERS, SISTEMAS } from "./drivers.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// etapa atual: mostra o passo, pinta a barra de progresso e leva o foco ao balão
function irPara(n) {
    [0, 1, 2].forEach((i) => { $(`passo${i}`).hidden = i !== n; });
    // ordem: 1 (código) → 0 (e-mail, sem barra de progresso) → 2 (resultado)
    document.querySelectorAll(".progresso span").forEach((s, i) => s.classList.toggle("feito", i < n));
    if (n === 0) $("wmMsg").hidden ? $("wmAbrir").focus() : $("passo0").querySelector(".email-btn").focus({ preventScroll: true });
    else if (n === 1) $("codigo").focus();
    else $(`passo${n}`).querySelector(".cena").focus?.(); // resultado: sem balão (escondido)
}

function erro(msg) {
    $("erro").textContent = msg;
    $("erro").hidden = !msg;
}

function ocupado(sim) {
    $("btnBuscar").disabled = sim;
    $("btnBuscar").textContent = sim ? "Buscando…" : "Buscar";
}

// A3 emitido: não há reemissão no token/cartão
const AVISO_A3_REEMISSAO = `<p class="aviso aviso-a3">⚠ <b>Atenção:</b> o certificado A3 <b>não pode ser reemitido</b> no token ou cartão. Se ele for apagado, será necessário emitir um <b>novo certificado</b>.</p>`;

// bloco de reemissão do A1, conforme o emissor usado na 1ª emissão
// antes dos links, pergunta se o titular tem a senha de emissão
function reemissao(info) {
    const { emissor, senha, maquina } = info;
    if (!LINKS_REEMISSAO[emissor]) return "";
    const avisos = `
        <ul class="avisos-reemissao">
            <li>A reemissão gera de novo o certificado já emitido.</li>
            <li>A reemissão precisa ser feita na <b>mesma máquina de origem</b> (<b>${esc(maquina)}</b>), a que fez a primeira emissão.</li>
            <li>Use o mesmo <b>código de solicitação</b> e a mesma <b>senha de emissão</b>.</li>
        </ul>`;
    // sem a máquina de origem não dá para reemitir: aviso de que precisa de um novo certificado
    const semMaquina = `
        <div class="sem-maquina">
            <button type="button" class="btn btn-sec" data-semmaquina aria-expanded="false" aria-controls="avisoSemMaquina">Não tenho acesso à máquina de origem</button>
            <p class="aviso" id="avisoSemMaquina" hidden>Sem acesso à máquina de origem (<b>${esc(maquina)}</b>), não é possível reemitir este certificado. Nesse caso, é necessário adquirir um <b>novo certificado</b>.</p>
        </div>`;
    const links = emissor === "go" ? `
            <p class="aviso-reemitir">Seu certificado já foi gerado na máquina <b>${esc(maquina)}</b>. Caso não tenha acesso ao arquivo, você pode gerar (reemitir) ele novamente. A reemissão precisa ser feita na <b>mesma máquina de origem</b> que fez a primeira emissão. Siga o passo a passo:</p>
            ${semMaquina}
            ${slidesA1(linkPluginA1(LINK_PLUGIN_A1, info.codigo, info) || LINKS_REEMISSAO.go, "Reemitir")}` : `
            <p class="mut">A primeira emissão foi feita pelo <b>emissor Java</b>. Antes de baixar o emissor, instale ou atualize o Java no computador.</p>
            ${avisos}
            ${semMaquina}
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
                <span><b class="slides-contador" id="slideContador" aria-live="polite"></b>${botoesSlide()}</span>
            </div>
            <div class="slides-legenda" id="slideLegenda" aria-live="polite" hidden></div>
            <img class="gif-passos" id="slideImg" data-pasta="a1" src="img/a1/1.jpg" width="560" height="480" alt="">
            <p class="aviso slides-legenda" id="slideAviso" aria-live="polite" hidden></p>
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
                <p class="aviso">${esc(senha || "Não conseguimos ver como a senha de emissão foi entregue. Se não encontrar a senha, fale com o suporte.")}<br>A senha de emissão consiste de <b>8 a 10 dígitos</b>, incluindo letras <b>maiúsculas</b>, <b>minúsculas</b> e <b>números</b>.</p>
                <button type="button" class="btn btn-sec" data-senha="sim">Encontrei a senha</button>
            </div>
            <div id="linksSenha" hidden>${conteudo}</div>
        </div>`;
}

// passos com imagem: img/<pasta>/1.jpg … (as imagens não têm legenda: o texto daqui aparece em #slideLegenda e no alt).
// Só muda de passo com Voltar/Próximo (não avança sozinho).
// Um passo também pode ser { img, alt }, com a imagem de outra pasta.
// instalação do .pfx no Windows (img/a1-instalar): depois da emissão do A1 e no A1 já emitido
const PASSOS_PFX = [
    "Instale o certificado no Windows: dê dois cliques no arquivo .pfx baixado. No assistente, deixe marcado Usuário Atual e clique em Avançar.",
    "Confira o arquivo .pfx em Nome do arquivo e clique em Avançar.",
    "Digite a senha do certificado (a senha de uso que você criou ou a senha de emissão). Marque Marcar esta chave como exportável e clique em Avançar.",
    "Deixe marcado Selecionar automaticamente o repositório de certificados conforme o tipo de certificado e clique em Avançar.",
    "Clique em Concluir.",
    "Pronto! A importação obteve êxito. Clique em OK: o certificado já pode ser usado neste computador.",
];
const SLIDES = {
    "a1-instalar": PASSOS_PFX,
    birdid: [
        "Abra o app Bird ID, informe seu CPF ou CNPJ e toque em Continuar.",
        "Toque em Adicionar seu Certificado ativo aqui neste celular.",
        "Digite a senha da sua Conta Bird ID e toque em Continuar.",
        "Escolha como receber o código de confirmação: e-mail, SMS ou outro celular.",
        "Digite o código que você recebeu e toque em Continuar.",
        "Pronto! O certificado aparece na tela inicial do app.",
    ],
    "birdid-emissao": [
        "Abra o app Bird ID, informe seu CPF ou CNPJ e toque em Continuar.",
        "Toque em Emitir o novo Certificado aprovado.",
        "Digite a senha de emissão e toque em Continuar.",
        {
            alt: "Se você já tem um Bird ID, o sistema vai identificá-lo. Se lembrar da senha, clique em Fazer login. Se não lembrar da senha, clique em Prosseguir com nova senha. Recomendamos a segunda opção: ela exclui seu Bird ID antigo e cria um novo, evitando que você fique com dois cadastros.",
            html: `<span class="legenda-par">Se você já tem um Bird ID, o sistema vai identificá-lo.</span>
                <ul class="legenda-lista">
                    <li>Se lembrar da senha: clique em <b>Fazer login</b>.</li>
                    <li>Se não lembrar da senha: clique em <b>Prosseguir com nova senha</b>.</li>
                </ul>
                <span class="legenda-par">Recomendamos a segunda opção. Ela exclui seu Bird ID antigo e cria um novo, evitando que você fique com dois cadastros.</span>`,
        },
        "Se tocou em Fazer login: digite a senha da Conta Bird ID e toque em Continuar.",
        "Se escolheu nova senha: leia o aviso (os certificados antigos da conta são substituídos) e toque em Entendi e desejo prosseguir.",
        "Crie a senha da Conta Bird ID (8 a 12 caracteres, com maiúscula, minúscula e número), repita, cadastre um lembrete e toque em Continuar.",
        "Confira nome, e-mail e celular, corrija se precisar e toque em Continuar.",
        "Aguarde: o app está configurando o seu certificado.",
        "Pronto! O certificado aparece na tela inicial do app.",
    ],
    a3: [
        "Abra o emissor, digite o usuário (que veio no e-mail) e a senha de emissão e clique em Emitir Certificado.",
        "Selecione o seu token ou cartão e clique em Executar.",
        "Digite a senha do token ou cartão e clique em Sim. Depois de carregar, a senha é pedida de novo: digite outra vez.",
        "Aguarde terminar. Pronto! O certificado foi gravado no seu token ou cartão.",
    ],
    a1: [
        "Digite o usuário (que veio no e-mail) e a senha de emissão e clique em Avançar.",
        "Solicitação aprovada! Clique em Baixar Plugin.",
        "O plugin foi baixado. Clique em Avançar.",
        "Clique duas vezes no arquivo baixado (birdid-sign-plugin) para abrir. Se o Windows perguntar, clique em Executar.",
        "Se o navegador pedir acesso, clique em Permitir. Depois marque Executei o plugin e clique em Avançar.",
        "Escolha criar uma senha de uso ou manter a senha de emissão e clique em Avançar.",
        "Se escolheu criar uma senha, clique em Desejo continuar.",
        "Crie a senha de uso (8 a 12 caracteres, com maiúscula, minúscula e número), repita e clique em Cadastrar e avançar.",
        "Certificado emitido! Clique em Baixar Certificado e fechar e salve o arquivo no computador.",
        // depois de baixar, instalar o .pfx
        ...PASSOS_PFX.map((alt, i) => ({ img: `img/a1-instalar/${i + 1}.jpg`, alt })),
    ],
};
// mais de um passo a passo na tela: cada um tem um grupo (sufixo dos ids: slideImg<grupo>, slideContador<grupo>…)
const posicao = {};
function mostrarSlide(n, g = "") {
    const img = $(`slideImg${g}`);
    if (!img) return; // tela sem passo a passo
    const legendas = SLIDES[img.dataset.pasta];
    const slide = posicao[g] = (n + legendas.length) % legendas.length;
    const passo = legendas[slide];
    img.src = passo.img || `img/${img.dataset.pasta}/${slide + 1}.jpg`;
    img.alt = `Passo ${slide + 1}: ${passo.alt || passo}`;
    $(`slideContador${g}`).textContent = `Passo ${slide + 1} de ${legendas.length}`;
    // texto do passo na tela (A1 e instalação do .pfx: as imagens não trazem a legenda)
    const legenda = $(`slideLegenda${g}`);
    if (legenda) {
        // passo com html: texto em parágrafos/lista (escrito aqui, não vem de fora)
        legenda.innerHTML = passo.html || esc(passo.alt || passo);
        legenda.hidden = false;
    }
    // aviso extra de alguns passos (só aparece no passo indicado)
    const aviso = $(`slideAviso${g}`);
    if (aviso) {
        const texto = AVISOS_SLIDE[img.dataset.pasta]?.[slide];
        aviso.innerHTML = texto || "";
        aviso.hidden = !texto;
    }
}
// avisos por passo (índice a partir de 0)
const AVISOS_SLIDE = {
};
// último passo da instalação do .pfx: guardar o arquivo como backup
const AVISO_BACKUP_PFX = `<b>Importante:</b> depois de instalar, <b>guarde o arquivo .pfx</b> em um local seguro (pen drive, nuvem ou outro computador). Ele é o seu <b>backup</b>: se o certificado for perdido, por exemplo ao formatar ou trocar de computador, basta instalar de novo a partir dele.`;
// início da instalação do .pfx: o passo a passo é do Windows
const AVISO_WINDOWS_PFX = `<b>Atenção:</b> este passo a passo de instalação é para o <b>Windows</b>. Em outros sistemas operacionais (como macOS ou Linux), a instalação do certificado é diferente.`;
AVISOS_SLIDE["a1-instalar"] = { 0: AVISO_WINDOWS_PFX, [PASSOS_PFX.length - 1]: AVISO_BACKUP_PFX };
// passos 2 a 5 do A1 (baixar, abrir e executar o plugin): o nome "Bird" do plugin confunde
const AVISO_NOME_PLUGIN = `<b>Observação:</b> o plugin se chama <b>Bird Sign Plugin</b>, mas não tem relação com o certificado <b>Bird ID</b>. É apenas o nome do plugin usado para emitir o seu certificado A1.`;
AVISOS_SLIDE.a1 = { 1: AVISO_NOME_PLUGIN, 2: AVISO_NOME_PLUGIN, 3: AVISO_NOME_PLUGIN, 4: AVISO_NOME_PLUGIN, [SLIDES.a1.length - PASSOS_PFX.length]: AVISO_WINDOWS_PFX, [SLIDES.a1.length - 1]: AVISO_BACKUP_PFX };
const botoesSlide = (g = "") => `
    <button type="button" class="btn-slide" data-slide="-1" data-grupo="${g}" aria-label="Etapa anterior">‹ Voltar</button>
    <button type="button" class="btn-slide" data-slide="1" data-grupo="${g}" aria-label="Próxima etapa">Próximo ›</button>`;

// A1 já emitido: como instalar o .pfx (recolhido, abre ao clicar)
function blocoInstalarA1() {
    return `
        <details class="reemissao instalar-pfx">
            <summary>
                <span class="pfx-icone" aria-hidden="true">💻</span>
                <span class="pfx-texto"><b>Já tem o arquivo .pfx?</b><span>Veja como instalar o certificado no computador com Windows</span></span>
                <span class="pfx-acao"><span class="pfx-ver">Ver passo a passo</span><span class="pfx-fechar">Fechar</span> <span class="pfx-seta" aria-hidden="true">▾</span></span>
            </summary>
            <div class="slides-a3">
                <div class="slides-barra">
                    <span class="mut">Passo a passo para o <b>Windows</b> (em outros sistemas a instalação é diferente).</span>
                    <span><b class="slides-contador" id="slideContadorPfx" aria-live="polite"></b>${botoesSlide("Pfx")}</span>
                </div>
                <div class="slides-legenda" id="slideLegendaPfx" aria-live="polite" hidden></div>
                <img class="gif-passos" id="slideImgPfx" data-pasta="a1-instalar" src="img/a1-instalar/1.jpg" width="543" height="534" alt="">
                <p class="aviso slides-legenda" id="slideAvisoPfx" aria-live="polite" hidden></p>
            </div>
        </details>`;
}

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
    const venceu = vencido(info.validade);
    const [dataValidade] = String(info.validade || "").split(" ");

    $("cenaEmissao").classList.toggle("cena-dupla", !venceu && info.situacao === "emitida" && info.tipo === "birdid");
    if (venceu) {
        // validade da AR já passou: não adianta emitir, reemitir nem sincronizar
        $("cenaEmissao").innerHTML = `
            <h2>Certificado expirado</h2>
            <p class="aviso alvo">Este certificado <b>já expirou</b>: a validade terminou em <b>${esc(dataValidade)}</b>.</p>
            <p class="mut">Um certificado vencido não pode mais ser emitido, reemitido ou usado. Para continuar, é preciso adquirir um novo certificado.</p>`;
        $("textoEmissao").innerHTML = `Este certificado <b>venceu</b> em <b>${esc(dataValidade)}</b>. Não é possível emitir nem usar. Para ter um certificado válido, faça um novo pedido ou fale com o suporte.`;
    } else if (info.situacao === "emitida" && info.tipo === "birdid") {
        // duas colunas (texto | imagem) para caber na tela sem rolar
        $("cenaEmissao").innerHTML = `
            <div class="col-texto">
                <h2>Certificado já emitido</h2>
                <p class="aviso aviso-ok alvo">O certificado desta solicitação já foi emitido.</p>
                <h3 class="titulo-slides">Como sincronizar o Bird ID no celular</h3>
                <p class="mut">Instale o app Bird ID e siga o passo a passo.</p>
                <p class="slides-contador" id="slideContador" aria-live="polite"></p><div class="slides-legenda slides-legenda-lado" id="slideLegenda" aria-live="polite" hidden></div>
                <div class="botoes-reemissao">${botoesSlide()}</div>
            </div>
            <img class="gif-passos" id="slideImg" data-pasta="birdid" src="img/birdid/1.jpg" width="420" height="588" alt="">`;
        $("textoEmissao").innerHTML = `Seu <b>Bird ID</b> já está emitido. Para usar no celular, sincronize pelo app seguindo o passo a passo ao lado.`;
    } else if (info.situacao === "emitida") {
        $("cenaEmissao").innerHTML = `
            <h2>Certificado já emitido</h2>
            <p class="aviso aviso-ok alvo">O certificado desta solicitação já foi emitido.</p>
            ${info.tipo === "a3" ? AVISO_A3_REEMISSAO : ""}
            ${info.maquina ? `<dl><div><dt>Emitido na máquina</dt><dd class="modelo">${esc(info.maquina)}</dd></div></dl>` : ""}
            ${info.tipo === "a1" ? blocoInstalarA1() : ""}
            ${info.maquina ? reemissao(info) : avisoAR(info)}
            ${info.tipo === "a3" ? blocoDrivers() : ""}`;
        $("textoEmissao").innerHTML = info.maquina && info.emissor
            ? info.emissor === "go"
                ? `Seu certificado já foi gerado na máquina <b>${esc(info.maquina)}</b>. Sem acesso ao arquivo? Gere de novo (<b>reemita</b>) seguindo o passo a passo. A reemissão precisa ser feita na <b>mesma máquina de origem</b> que fez a primeira emissão.`
                : `Esta solicitação já está <b>emitida</b> na máquina <b>${esc(info.maquina)}</b>. Para reemitir, clique em <b>Reemitir</b>. A reemissão precisa ser feita na <b>mesma máquina de origem</b> que fez a primeira emissão.`
            : info.tipo === "a3"
            ? `Esta solicitação já está <b>emitida</b>. Se a máquina for nova ou o certificado não for reconhecido, <b>instale o driver</b> do seu token ou cartão.`
            : `Esta solicitação já está <b>emitida</b>. Não é preciso emitir de novo.`;
    } else if (info.situacao !== "aprovada") {
        $("cenaEmissao").innerHTML = `
            <h2>Emissão indisponível</h2>
            ${info.descricaoSituacao ? `<dl><div><dt>Situação da solicitação</dt><dd class="modelo">${esc(info.descricaoSituacao)}</dd></div></dl>` : ""}
            <p class="aviso alvo">Não é possível emitir esta solicitação, porque ela não está <b>aprovada</b>. Para resolver, é necessário entrar em contato com a <b>loja que realizou o seu certificado</b>.</p>`;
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
                        <span><b class="slides-contador" id="slideContador" aria-live="polite"></b>${botoesSlide()}</span>
                    </div>
                    <div class="slides-legenda" id="slideLegenda" aria-live="polite" hidden></div>
                    <img class="gif-passos" id="slideImg" data-pasta="a3" src="img/a3/1.jpg" width="560" height="368" alt="">
                </div>`)}`;
        $("textoEmissao").innerHTML = `Sua solicitação está <b>aprovada</b>. Confirme que tem a <b>senha de emissão</b> e que o <b>driver</b> do token ou cartão está instalado. Depois instale o <b>Java</b>, baixe o <b>emissor</b> e siga o passo a passo.`;
    } else if (info.tipo === "a1") {
        $("cenaEmissao").innerHTML = `
            <h2>Solicitação aprovada</h2>
            <p class="aviso aviso-ok alvo">Sua solicitação está aprovada e liberada para emissão.</p>
            ${blocoSenha("Emitir o certificado", "emitir", info.senha, slidesA1(linkPluginA1(LINK_PLUGIN_A1, info.codigo, info) || link, "Abrir a emissão"))}`;
        $("textoEmissao").innerHTML = `Sua solicitação está <b>aprovada</b>. Confirme que tem a <b>senha de emissão</b>, clique em <b>Abrir a emissão</b> e siga o passo a passo.`;
    } else if (info.tipo === "birdid") {
        // emissão pelo app: texto | imagem, como na sincronização, depois da pergunta da senha
        $("cenaEmissao").innerHTML = `
            <h2>Solicitação aprovada</h2>
            <p class="aviso aviso-ok alvo">Sua solicitação está aprovada e liberada para emissão.</p>
            ${blocoSenha("Emitir o Bird ID pelo app", "emitir", info.senha, `
                <div class="cena-dupla">
                    <div class="col-texto">
                        <p class="mut">Instale o app <b>Bird ID</b> no celular e siga o passo a passo.</p>
                        <p class="slides-contador" id="slideContador" aria-live="polite"></p><div class="slides-legenda slides-legenda-lado" id="slideLegenda" aria-live="polite" hidden></div>
                        <div class="botoes-reemissao">${botoesSlide()}</div>
                        <p class="aviso" id="slideAviso" aria-live="polite" hidden></p>
                        ${link ? `<p class="link-guia"><a href="${esc(link)}" target="_blank" rel="noopener">Ver o guia completo no site ↗</a></p>` : ""}
                    </div>
                    <img class="gif-passos" id="slideImg" data-pasta="birdid-emissao" src="img/birdid-emissao/1.jpg" width="420" height="588" alt="">
                </div>`)}`;
        $("textoEmissao").innerHTML = `Sua solicitação está <b>aprovada</b>. Confirme que tem a <b>senha de emissão</b> e emita o <b>Bird ID</b> pelo app no celular, seguindo o passo a passo.`;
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
    mostrarSlide(0, "Pfx");
    // e a validade ao lado, quando a AR informou
    const validade = info.validade ? `<span class="selo ${venceu ? "selo-vencido" : "selo-validade"}">${venceu ? "Vencido em" : "Válido até"} ${esc(dataValidade)}</span>` : "";
    ($("cenaEmissao").querySelector(":scope > .col-texto") || $("cenaEmissao")).insertAdjacentHTML("afterbegin", `<span class="selo${nome ? "" : " selo-neutro"}">${esc(nome || "Certificado")}</span>${validade}`);
}

// webmail simulado (passo 0): abre o e-mail da lista e volta para a caixa de entrada
// "VITOR HUGO DIAS" → "Vitor"
const primeiroNome = (nome) => {
    const p = String(nome || "").trim().split(/\s+/)[0] || "";
    return p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : "";
};

// e-mail de aprovação com os dados da solicitação buscada (textContent: os dados vêm da API)
function preencherEmail(info) {
    const nome = primeiroNome(info.nome) || "Cliente";
    $("emailNome").textContent = nome;
    $("wmPrevia").textContent = `Olá, ${nome}!`;
    $("wmUsuario").textContent = nome[0];
    const usuario = usuarioEmissao(info.codigo, info);
    $("emailUsuario").textContent = usuario;
    $("emailUsuarioLinha").hidden = !usuario; // PJ sem o CNPJ da AR: sem a linha
    $("emailModelo").textContent = info.produto || NOMES[info.tipo] || "Certificado Digital";
    $("emailTitular").textContent = info.nome;
    $("emailTitularLinha").hidden = !info.nome;
    $("emailValidade").textContent = info.validade || "";
    $("emailValidadeLinha").hidden = !info.validade;
    $("emailCodigo").textContent = info.codigo;
    // sempre começa na caixa de entrada, com o e-mail não lido
    $("wmAbrir").classList.add("nao-lido");
    $("wmNaoLidos").hidden = false;
    $("wmLista").hidden = false;
    $("wmMsg").hidden = true;
}

function abrirEmail(abrir) {
    $("wmLista").hidden = abrir;
    $("wmMsg").hidden = !abrir;
    if (abrir) {
        $("wmAbrir").classList.remove("nao-lido");
        $("wmNaoLidos").hidden = true;
        $("wmMsg").querySelector(".email-corpo").scrollTop = 0;
        $("wmVoltar").focus();
    } else $("wmAbrir").focus();
}
$("wmAbrir").addEventListener("click", () => abrirEmail(true));
$("wmVoltar").addEventListener("click", () => abrirEmail(false));

// "?" ao lado do título: mostra onde fica o código no Termo de Titularidade
$("btnAjudaCodigo").addEventListener("click", () => $("ajudaCodigo").showModal());
for (const id of ["fecharAjudaCodigo", "okAjudaCodigo"]) $(id).addEventListener("click", () => $("ajudaCodigo").close());
// clique fora da caixa (no fundo escuro) também fecha
$("ajudaCodigo").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$("ajudaCodigo").addEventListener("close", () => $("codigo").focus());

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
        info.codigo = codigo;
        // dados da AR (qualquer situação): validade (para ver se já expirou) e origem da senha;
        // máquina/emissor só valem para o A1
        const ar = await dadosEmissao(codigo, info.ar);
        if (info.tipo !== "a1") { delete ar.maquina; delete ar.emissor; delete ar.erro; }
        Object.assign(info, ar);
        montar(info);
        // antes do resultado (qualquer situação), simula o e-mail de aprovação já preenchido;
        // o botão do e-mail leva ao resultado (ex.: "Emissão indisponível" se não estiver aprovada)
        // (só na primeira busca: depois de "Outro código" vai direto ao passo a passo)
        if (comEmail) {
            preencherEmail(info);
            irPara(0);
        } else irPara(2);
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
    if (sl) {
        const g = sl.dataset.grupo || "";
        mostrarSlide((posicao[g] || 0) + Number(sl.dataset.slide), g);
    }
    const sm = e.target.closest("[data-semmaquina]");
    if (sm) {
        const abrir = $("avisoSemMaquina").hidden;
        $("avisoSemMaquina").hidden = !abrir;
        sm.setAttribute("aria-expanded", String(abrir));
    }
    const s = e.target.closest("[data-senha]");
    if (s) {
        const tem = s.dataset.senha === "sim";
        $("perguntaSenha").hidden = true;
        $("semSenha").hidden = tem;
        $("linksSenha").hidden = !tem;
        if (tem) mostrarSlide(0); // o passo a passo começa do 1 ao aparecer
    }
});
// mostra o e-mail simulado antes do resultado? Só até clicar em "Outro código".
let comEmail = true;
$("recomecar").addEventListener("click", () => {
    comEmail = false;
    $("codigo").value = "";
    erro("");
    irPara(1);
});

irPara(1); // começa pelo código; depois da busca vem o e-mail de aprovação (simulação)
