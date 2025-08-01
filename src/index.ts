import 'core-js/features/array/includes';
import './styles.css';
import { MwApiEditResponse, MwQueryResponse } from './types/mw';
import { TableData, TableFile } from './types/table';
import Handsontable from 'handsontable';
import { getZhDict } from './lang-zhCN';

// Build time injected by Rollup at compile time
declare const __BUILD_TIME__: string;
const BUILD_TIME = __BUILD_TIME__;

const getCsrfToken = async () => {
    const response = await window.axios!.get('/api.php', {
        params: {
            action: 'query',
            format: 'json',
            meta: 'tokens',
        },
    });
    return response.data?.query.tokens.csrftoken ?? '';
};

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

class Logger {
    log(...args: any[]) {
        console.log(`[huijiTableEditor]`, ...args);
        window.$message?.info(args[0]);
    }
    warn(...args: any[]) {
        console.warn(`[huijiTableEditor]`, ...args);
        window.$message?.warning(args[0]);
    }
    error(...args: any[]) {
        console.error(`[huijiTableEditor]`, ...args);
        window.$message?.error(args[0]);
    }
}
class TableHandler extends Logger {
    outerContainer: HTMLDivElement;
    containerTop: HTMLDivElement;
    mainContainer: HTMLDivElement;
    containerBottom: HTMLDivElement;
    content: TableFile | null = null;
    renderer: Handsontable | null = null;
    saveButton: HTMLButtonElement | null = null;
    createNewButton: HTMLButtonElement | null = null;
    get pid(): number | null {
        return window.mw?.config?.values?.wgArticleId || null;
    }
    get fullTitle(): string | null {
        return window.mw?.config?.values?.wgPageName || null;
    }

    private _saveButtonDisabled: boolean = false;
    get saveButtonDisabled(): boolean {
        return this._saveButtonDisabled;
    }
    set saveButtonDisabled(value: boolean) {
        this._saveButtonDisabled = value;
        if (this.saveButton) {
            this.saveButton.disabled = value;
            this.saveButton.classList.toggle('disabled', value);
        }
    }

    constructor(container: HTMLElement) {
        super();
        while (container.firstChild) {
            container.removeChild(container.firstChild);
        }
        const outerContainer = document.createElement('div');
        outerContainer.className = 'hte-outer-container';
        this.outerContainer = outerContainer;
        const containerTop = document.createElement('div');
        containerTop.className = 'hte-container-top';
        this.containerTop = containerTop;
        outerContainer.appendChild(containerTop);

        const mainContainer = document.createElement('div');
        mainContainer.className = 'hte-main-container';
        this.mainContainer = mainContainer;
        outerContainer.appendChild(mainContainer);

        const containerBottom = document.createElement('div');
        containerBottom.className = 'hte-container-bottom';
        this.containerBottom = containerBottom;
        outerContainer.appendChild(containerBottom);

        const saveButton = document.createElement('button');
        saveButton.className = 'hte-save-button btn btn-primary';
        saveButton.textContent = '保存';
        saveButton.addEventListener('click', async () => {
            if (this.saveButtonDisabled) {
                this.warn('保存按钮已禁用，请稍后再试。');
                return;
            }
            this.saveButtonDisabled = true;
            await this.save();
            this.saveButtonDisabled = false;
        });
        this.saveButton = saveButton;
        const createNewButton = document.createElement('button');
        createNewButton.className = 'hte-create-button btn btn-secondary';
        createNewButton.textContent = '使用空表格代替本页数据';
        createNewButton.addEventListener('click', async () => {
            this.createNew();
        });
        this.createNewButton = createNewButton;

        containerTop.appendChild(saveButton);
        containerTop.appendChild(createNewButton);

        container.appendChild(outerContainer);
    }
    checkFormat(input: any): boolean {
        // 检查输入格式是否符合TableFile
        if (!input || typeof input !== 'object') {
            return false;
        }
        if (!Array.isArray(input.data) || typeof input.description !== 'string') {
            return false;
        }

        return true;
    }
    async loadData(): Promise<boolean> {
        const pid = this.pid;
        if (!pid) {
            this.warn('未找到页面ID。');
            return false;
        }
        const response = await window.axios?.get<MwQueryResponse>('/api.php', {
            params: {
                action: 'query',
                format: 'json',
                prop: 'revisions',
                pageids: pid,
                utf8: 1,
                rvprop: 'content',
                rvslots: 'main',
            },
        });
        const pageContentStr =
            response?.data.query?.pages[String(pid)]?.revisions?.[0].slots?.['main']?.['*'];
        if (!pageContentStr) {
            this.warn('未找到页面内容。', response?.data);
            return false;
        }
        let pageContent;
        try {
            pageContent = JSON.parse(pageContentStr);
        } catch (error) {
            this.error('解析页面内容失败。', error);
            return false;
        }
        if (!this.checkFormat(pageContent)) {
            this.warn('页面内容格式不符合要求。', pageContent);
            return false;
        }
        this.content = pageContent;
        return true;
    }

    async init() {
        const loadResult = await this.loadData();
        if (!loadResult) {
            this.warn('加载数据失败，无法初始化。');
            return;
        }
        this.log('加载数据成功', this.content);
        this.render();
    }

    async render() {
        // use handsontable to render the table, inside of this.mainContainer
        if (!this.content) {
            this.warn('未加载数据，无法渲染表格。');
            return;
        }
        if (!window.Handsontable) {
            this.error('Handsontable未从CDN加载，请检查配置。');
            return;
        }
        this.log('开始渲染表格数据', this.content.data);
        const hot = new window.Handsontable(this.mainContainer, {
            data: this.content.data,
            language: 'zh-CN',
            colHeaders: true,
            rowHeaders: true,
            contextMenu: true,
            height: 'auto',
            width: '100%',
            stretchH: 'all',
            autoWrapRow: true,
            manualColumnResize: true,
            manualRowResize: true,
            licenseKey: 'non-commercial-and-evaluation',
            themeName: 'ht-theme-main',
            autoWrapCol: true,
        });
        this.renderer = hot;
        hot.render();
    }
    async save() {
        if (!this.content || !this.renderer) {
            this.warn('未加载数据或渲染器，无法保存。');
            return;
        }
        const newData = this.renderer.getData();
        if (JSON.stringify(newData) === JSON.stringify(this.content)) {
            this.warn('数据未修改，无需保存。');
            return;
        }
        const pid = this.pid;
        if (!pid) {
            this.warn('未找到页面ID，无法保存。');
            return;
        }
        const content = JSON.stringify({
            description: this.content.description,
            data: newData,
        });
        try {
            const csrfToken = await getCsrfToken();
            if (!csrfToken) {
                this.warn('未获取到CSRF令牌，无法保存。');
                return;
            }
            const result = await window.axios!.post<MwApiEditResponse>(
                '/api.php',
                window.$cockpitUtil.parseForm({
                    action: 'edit',
                    format: 'json',
                    title: this.fullTitle,
                    text: content,
                    summary: '使用huijiTableEditor编辑表格数据',
                    token: csrfToken,
                })
            );
            if (result.data.error) {
                this.error(`保存数据失败。${result.data.error.info || result.data.error['*']}`);
            }
            const confirmResult = window.confirm('数据已保存，是否刷新页面？');
            if (confirmResult) {
                window.location.reload();
            }
        } catch (error) {
            this.error('保存数据失败。', error);
        }
    }
    async createNew() {
        let result = window.confirm(
            '使用空表格数据(5X5)代替当前页面数据吗？现有的数据将被清空，之后页面将会刷新！'
        );
        if (result) {
            const content: TableFile = {
                description: '',
                data: [
                    [null, null, null, null, null],
                    [null, null, null, null, null],
                    [null, null, null, null, null],
                    [null, null, null, null, null],
                    [null, null, null, null, null],
                ], // 空表格数据
            };
            const contentStr = JSON.stringify(content);
            const pid = this.pid;
            if (!pid) {
                this.warn('未找到页面ID，无法保存。');
                return;
            }
            try {
                const csrfToken = await getCsrfToken();
                if (!csrfToken) {
                    this.warn('未获取到CSRF令牌，无法创建新表格数据。');
                    return;
                }
                const result = await window.axios!.post<MwApiEditResponse>(
                    '/api.php',
                    window.$cockpitUtil.parseForm({
                        action: 'edit',
                        format: 'json',
                        title: this.fullTitle,
                        text: contentStr,
                        token: csrfToken,
                    })
                );
                if (result.data.error) {
                    this.error(
                        '创建新表格数据失败。',
                        result.data.error.info || result.data.error['*']
                    );
                    return;
                }
                // 刷新页面
                window.location.reload();
            } catch (error) {
                this.error('创建新表格数据失败。', error);
            }
        }
    }
}

(async () => {
    await window.CHP;
    const systemNS = [
        0, 2, 4, 6, 8, 10, 12, 14, 102, 106, 108, 114, 274, 276, 500, 828, 2300, 2302, 3500, 3502,
    ];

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
