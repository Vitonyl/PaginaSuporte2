// Clicar no ícone da extensão abre a tela (ou volta para a aba dela, se já estiver aberta).
const PAGINA = chrome.runtime.getURL("index.html");

chrome.action.onClicked.addListener(async () => {
    const [aba] = await chrome.tabs.query({ url: PAGINA + "*" });
    if (aba) {
        await chrome.tabs.update(aba.id, { active: true });
        await chrome.windows.update(aba.windowId, { focused: true });
    } else {
        await chrome.tabs.create({ url: PAGINA });
    }
});
