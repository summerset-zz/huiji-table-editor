import 'core-js/features/array/includes';
import './styles.css';
import { getZhDict } from './lang-zhCN';
import { TableHandler } from './tableHandler';

// Build time injected by Rollup at compile time

const loadScript = async (src: string): Promise<HTMLScriptElement> => {
    const scriptElement = document.createElement('script');
    scriptElement.src = src;
    return new Promise<HTMLScriptElement>((resolve, reject) => {
        scriptElement.onload = () => resolve(scriptElement);
        scriptElement.onerror = () => reject(new Error(`Failed to load script: ${src}`));
        document.head.appendChild(scriptElement);
    });
};

const loadCss = async (href: string): Promise<HTMLLinkElement> => {
    const linkElement = document.createElement('link');
    linkElement.rel = 'stylesheet';
    linkElement.href = href;
    return new Promise<HTMLLinkElement>((resolve, reject) => {
        linkElement.onload = () => resolve(linkElement);
        linkElement.onerror = () => reject(new Error(`Failed to load CSS: ${href}`));
        document.head.appendChild(linkElement);
    });
};

(async () => {
    if (!window.mw) {
        return;
    }
    if (!window.mw?.config.values.wgUserId) {
        return; // 匿名用户不加载
    }
    await window.CHP;
    const systemNS = [
        0, 2, 4, 6, 8, 10, 12, 14, 102, 106, 108, 114, 274, 276, 500, 828, 2300, 2302, 3500, 3502,
    ];

    // get current url's search params, same them to a Record<string, string>
    const searchParams = new URLSearchParams(window.location.search);
    const searchParamsRecord: Record<string, string> = {};
    searchParams.forEach((value, key) => {
        searchParamsRecord[key] = value;
    });

    if (window.mw.config.values.wgDiffNewId) {
        return;
    }

    // check window.huijiTableEditorConfig, if not exist, skip
    if (!window.huijiTableEditorConfig) {
        console.warn(
            '[huijiTableEditor] 未找到window.huijiTableEditorConfig，无法加载表格编辑器。',
            window.huijiTableEditorConfig
        );
        return;
    }
    const namespaceIds = window.huijiTableEditorConfig.namespaceIds;
    if (
        !namespaceIds ||
        !Array.isArray(namespaceIds) ||
        namespaceIds.length === 0 ||
        namespaceIds.some(i => typeof i !== 'number')
    ) {
        console.warn(
            '[huijiTableEditor] 未找到window.huijiTableEditorConfig.namespaceIds或格式不符合要求，无法加载表格编辑器。',
            window.huijiTableEditorConfig
        );
        return;
    }
    // check if namespaceIds contains current namespace id
    const ns = window.mw?.config?.values?.wgNamespaceNumber;
    const contentModel = window.mw?.config?.values?.wgPageContentModel;
    const action = window.mw?.config?.values?.wgAction;
    if (ns === undefined || !namespaceIds.includes(ns)) {
        // 配置正常但是不加载的情况
        return;
    }
    if (systemNS.includes(ns)) {
        // 系统namespace不加载
        console.warn(
            `[huijiTableEditor] 无法在当前页面加载表格编辑器，当前页面的namespace为${ns}, 该namespace为系统namespace，请检查配置。`
        );
        return;
    }
    if (action !== 'view') {
        // 仅在view模式下加载
        return;
    }
    if (contentModel !== 'json') {
        console.warn(
            `[huijiTableEditor] 无法在当前页面加载表格编辑器，当前页面的contentmodel为${contentModel}`
        );
        return;
    }
    if (!window.axios) {
        console.warn('[huijiTableEditor] 未找到axios，可能是加载顺序问题，请联系User:Summerset。');
        return;
    }

    const container = document.getElementById('bodyContent');
    if (!container) {
        console.warn('[huijiTableEditor] 未找到bodyContent容器，请检查页面结构。');
        return;
    }

    // 可以开始加载handsontable了。

    console.log('[huijiTableEditor] 符合加载条件，开始加载表格编辑器。');

    const scriptUrl =
        'https://huiji-fs.huijistatic.com/handsontable/v16.0.1/handsontable.full.min.js';
    const styles = [
        'https://huiji-fs.huijistatic.com/handsontable/v16.0.1/handsontable.min.css',
        'https://huiji-fs.huijistatic.com/handsontable/v16.0.1/ht-theme-main.min.css',
    ];

    // Load Handsontable script
    await loadScript(scriptUrl);

    // Load CSS files
    for (const styleUrl of styles) {
        loadCss(styleUrl);
    }
    // @ts-ignore
    const C = window.Handsontable.languages.dictionaryKeys;
    window.Handsontable!.languages.registerLanguageDictionary(getZhDict(C));

    const tableHandler = new TableHandler(container);
    await tableHandler.init();
    // @ts-ignore
    window.tableHandler = tableHandler; // for debugging
    // @ts-ignore
    window.BUILD_TIME = BUILD_TIME; // for debugging
})();
