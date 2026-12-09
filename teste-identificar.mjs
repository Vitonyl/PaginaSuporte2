// node teste-identificar.mjs  — confere as regras de identificação (sem chamar a API)
import assert from "node:assert/strict";
import { normalizarCodigo, codigoValido, identificar, extrairEmissao, origemSenha } from "./identificar.js";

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
assert.deepEqual(real, { tipo: "a1", situacao: "emitida", descricaoSituacao: "Emitida", produto: "ACRFB PJ A1 V5 Fluxo RFB", ar: "arsoluti" });

// máquina e emissor da emissão: último "Computador:" do histórico da AR (linhas reais)
const go = (pc) => `<td class="tabela">Computador: ${pc}, Sistema operacional: Windows, versão software: go1.25.0, Interface Ethernet :ip: 192.168.0.8 ,mac: d8:cb:8a:db:3c:e7 </td>`;
const java = `<td class="tabela">Computador: user, Sistema operacional: Windows 10, versão software: java - 1.8.0_513, Interface Realtek PCIe GbE Family Controller #2 :ip: 192.168.1.102 ,mac: 00-E0-4C-5F-82-43 , Emissor: AC SOLUTI</td>`;
assert.deepEqual(extrairEmissao(go("LUCIANA-PC")), { maquina: "LUCIANA-PC", emissor: "go" });
assert.deepEqual(extrairEmissao(java), { maquina: "user", emissor: "java" });
assert.deepEqual(extrairEmissao(java + go("LUCIANA-PC")), { maquina: "LUCIANA-PC", emissor: "go" }); // vale a última
assert.deepEqual(extrairEmissao("<td>Computador: SO-NOME</td>"), { maquina: "SO-NOME", emissor: "" });
assert.deepEqual(extrairEmissao("<html>login</html>"), { maquina: "", emissor: "" });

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
