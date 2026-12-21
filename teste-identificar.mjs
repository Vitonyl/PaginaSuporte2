// node teste-identificar.mjs  — confere as regras de identificação (sem chamar a API)
import assert from "node:assert/strict";
import { normalizarCodigo, codigoValido, identificar, extrairEmissao, origemSenha, extrairValidade, vencido, usuarioEmissao, linkPluginA1, extrairCnpj } from "./identificar.js";

assert.equal(normalizarCodigo(" 11de 2601-1373.9200 "), "11DE260113739200");
assert.ok(codigoValido("11DE260113739200"));
assert.ok(!codigoValido("123"));
assert.ok(!codigoValido("11DE26011373920<"));

const t = (descricao, tipo = "", id = "3") => identificar({ ar: "arsoluti", situacao: { id, descricao: "x" }, produto: { descricao, tipo } });
assert.equal(t("ACRFB PJ A1 V5 Fluxo RFB", "A1 PJ").tipo, "a1");
assert.equal(t("ACS PF A3 - até 5 anos V5 G2").tipo, "a3");
assert.equal(t("ACS Bird ID PF A3 ATÉ 5 ANOS", "A3 PF").tipo, "birdid"); // Bird ID vence A3
assert.equal(t("Produto sem tipo").tipo, "");

// situação: 3 aprovada, 4 emitida, o resto não emite
assert.equal(t("A1", "", "3").situacao, "aprovada");
assert.equal(t("A1", "", "4").situacao, "emitida");
for (const id of ["0", "1", "2", "5", "6", "7", "11", null]) assert.equal(t("A1", "", id).situacao, "outra");

// resposta real (código 11DE261208614D44, sem o titular)
const real = identificar({ ar: "arsoluti", situacao: { id: "4", descricao: "Emitida" }, produto: { descricao: "ACRFB PJ A1 V5 Fluxo RFB", tipo: "A1 PJ" } });
assert.deepEqual(real, { tipo: "a1", situacao: "emitida", descricaoSituacao: "Emitida", produto: "ACRFB PJ A1 V5 Fluxo RFB", ar: "arsoluti", pj: true, cpf: "", nome: "" });

// usuário e link do plugin do A1: PF = código + 000 + CPF; PJ = código + CNPJ
const base = "https://emissao-online.soluti.com.br/arsoluti/issue/plugin";
const pf = t("ACS PF A1 V5 G2", "A1 PF");
assert.equal(pf.pj, false);
assert.equal(usuarioEmissao("11DE000000000001", { pj: false, cpf: "123.456.789-01" }), "11DE000000000001 00012345678901");
assert.equal(usuarioEmissao("11DE000000000001", { pj: true, cnpj: "11.222.333/0001-81" }), "11DE000000000001 11222333000181");
assert.equal(usuarioEmissao("11DE000000000001", { pj: true, cpf: "12345678901" }), ""); // PJ sem CNPJ
assert.equal(linkPluginA1(base, "11DE000000000001", { ar: "arsoluti", pj: false, cpf: "12345678901" }),
    "https://emissao-online.soluti.com.br/arsoluti/issue/plugin?solicitation=11DE000000000001+00012345678901&ra_url=https%3A%2F%2Farsoluti.acsoluti.com.br");
assert.equal(linkPluginA1(base, "11DE000000000001", { ar: "outraar", pj: true, cnpj: "11222333000181" }),
    `${base}?solicitation=11DE000000000001+11222333000181&ra_url=https%3A%2F%2Foutraar.acsoluti.com.br`);
assert.equal(linkPluginA1(base, "11DE000000000001", { ar: "arsoluti", pj: false, cpf: "" }), "");
assert.equal(extrairCnpj({ cnpjTitular: "11.222.333/0001-81" }, ""), "11222333000181");
assert.equal(extrairCnpj({}, "<td>CNPJ:</td><td>11.222.333/0001-81</td>"), "11222333000181");
assert.equal(extrairCnpj({}, "<html>sem</html>"), "");

// máquina e emissor da emissão: último "Computador:" do histórico da AR (linhas reais)
const go = (pc) => `<td class="tabela">Computador: ${pc}, Sistema operacional: Windows, versão software: go1.25.0, Interface Ethernet :ip: 192.168.0.8 ,mac: d8:cb:8a:db:3c:e7 </td>`;
const java = `<td class="tabela">Computador: user, Sistema operacional: Windows 10, versão software: java - 1.8.0_513, Interface Realtek PCIe GbE Family Controller #2 :ip: 192.168.1.102 ,mac: 00-E0-4C-5F-82-43 , Emissor: AC SOLUTI</td>`;
assert.deepEqual(extrairEmissao(go("LUCIANA-PC")), { maquina: "LUCIANA-PC", emissor: "go" });
assert.deepEqual(extrairEmissao(java), { maquina: "user", emissor: "java" });
assert.deepEqual(extrairEmissao(java + go("LUCIANA-PC")), { maquina: "LUCIANA-PC", emissor: "go" }); // vale a última
assert.deepEqual(extrairEmissao("<td>Computador: SO-NOME</td>"), { maquina: "SO-NOME", emissor: "" });
assert.deepEqual(extrairEmissao("<html>login</html>"), { maquina: "", emissor: "" });

// validade (página de andamento da AR) e vencimento
assert.equal(extrairValidade(`<tr><td class="rotulo">Validade do certificado</td><td>08/12/2028 16:38:12</td></tr>`), "08/12/2028 16:38:12");
assert.equal(extrairValidade(`<b>Validade do certificado</b>&nbsp;08/12/2028`), "08/12/2028");
assert.equal(extrairValidade(`<td>Validade do certificado</td><td>15/10/2026 20:52:00 UTC</td>`), "15/10/2026 20:52:00"); // AR com "UTC" no fim
assert.equal(extrairValidade(`<td>Validade do certificado</td><td>00/00/0000 00:00:00</td>`), "");
assert.equal(extrairValidade("<html>login</html>"), "");
const hoje = new Date(2026, 11, 10, 10, 0, 0);
assert.ok(!vencido("08/12/2028 16:38:12", hoje));
assert.ok(vencido("09/12/2026 16:38:12", hoje));
assert.ok(!vencido("10/12/2026", hoje)); // sem hora: vale até o fim do dia
assert.ok(vencido("10/12/2026 09:59:59", hoje));
assert.ok(!vencido("", hoje));

// observações da AR → origem da senha de emissão
assert.match(origemSenha("Fila de Atendimento - via AR VIRTUAL"), /mostrada na tela durante a videoconferência/);
assert.match(origemSenha("Videoconferência"), /criada por você no início/);
assert.match(origemSenha("Emissão Online"), /renovação/);
assert.match(origemSenha("Renovação"), /renovação/);
assert.match(origemSenha("Fila de Atendimento - via AR VIRTUAL"), /foto ou uma anotação/);
assert.match(origemSenha("Videoconferência"), /anotação da senha salva/);
assert.match(origemSenha("Emissão Online"), /anotação da senha salva/);
assert.match(origemSenha(""), /voltar à loja para pedir a segunda via/);
assert.match(origemSenha(null), /documento reservado/);
assert.equal(origemSenha("Outra coisa"), "");

// drivers do A3: todo aparelho tem imagem, ids únicos, todo sistema tem link https
import { DRIVERS, SISTEMAS } from "./drivers.js";
import { existsSync } from "node:fs";
assert.equal(new Set(DRIVERS.map((d) => d.id)).size, DRIVERS.length);
for (const d of DRIVERS) {
    assert.ok(existsSync(new URL(`./img/drivers/${d.img}`, import.meta.url)), d.img);
    for (const [s, links] of Object.entries(d.sistemas)) {
        assert.ok(SISTEMAS[s] && links.length, `${d.id} ${s}`);
        for (const [nome, url] of links) assert.ok(nome && url.startsWith("https://"), url);
    }
}

console.log("ok");
