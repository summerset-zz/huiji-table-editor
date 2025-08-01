import 'core-js/features/array/includes';
import './styles.css';
import { MwQueryResponse } from './types/mw';
import { TableData, TableFile } from './types/table';
import type Handsontable from 'handsontable';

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
        console.log(...args);
        window.$message?.info(args.join('<br />'));
    }
    warn(...args: any[]) {
        console.warn(...args);
        window.$message?.warning(args.join('<br />'));
    }
    error(...args: any[]) {
        console.error(...args);
        window.$message?.error(args.join('<br />'));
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
        outerContainer.className = 'huiji-table-editor-outer-container';
        this.outerContainer = outerContainer;
        const containerTop = document.createElement('div');
        containerTop.className = 'huiji-table-editor-container-top';
        this.containerTop = containerTop;
        outerContainer.appendChild(containerTop);
        const mainContainer = document.createElement('div');
        mainContainer.className = 'huiji-table-editor-main-container';
        this.mainContainer = mainContainer;
        outerContainer.appendChild(mainContainer);
        const containerBottom = document.createElement('div');
        containerBottom.className = 'huiji-table-editor-container-bottom';
        this.containerBottom = containerBottom;
        outerContainer.appendChild(containerBottom);
        const saveButton = document.createElement('button');
        saveButton.className = 'huiji-table-editor-save-button';
        saveButton.textContent = '保存';
        saveButton.addEventListener('click', async () => {
            if (this.saveButtonDisabled) {
                this.warn('[huijiTableEditor] 保存按钮已禁用，请稍后再试。');
                return;
            }
            this.saveButtonDisabled = true;
            await this.save();
            this.saveButtonDisabled = false;
        });
        this.saveButton = saveButton;
        containerBottom.appendChild(saveButton);
        container.appendChild(outerContainer);
    }
    checkFormat(input: any): boolean {
        // 检查输入格式是否符合TableFile
        if (!input || typeof input !== 'object') {
            return false;
        }
        if (
            !Array.isArray(input.data) ||
            !input.description ||
            typeof input.description !== 'string'
        ) {
            return false;
        }
        for (const row of input.data) {
            if (!Array.isArray(row)) {
                return false;
            }
            for (const cell of row) {
                if (
                    cell !== null &&
                    typeof cell !== 'string' &&
                    typeof cell !== 'number' &&
                    typeof cell !== 'boolean'
                ) {
                    return false;
                }
            }
        }
        return true;
    }
    async loadData(): Promise<boolean> {
        const pid = this.pid;
        if (!pid) {
            this.warn('[huijiTableEditor] 未找到页面ID。');
            return false;
        }
        const response = await window.axios?.get<MwQueryResponse>('api.php', {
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
        const pageContentStr = response?.data.query?.pages[pid]?.revisions?.slots?.['main']?.['*'];
        if (!pageContentStr) {
            this.warn('[huijiTableEditor] 未找到页面内容。', response?.data);
            return false;
        }
        let pageContent;
        try {
            pageContent = JSON.parse(pageContentStr);
        } catch (error) {
            this.error('[huijiTableEditor] 解析页面内容失败。', error);
            return false;
        }
        if (!this.checkFormat(pageContent)) {
            this.warn('[huijiTableEditor] 页面内容格式不符合要求。');
            return false;
        }
        this.content = pageContent.data;
        return true;
    }

    async init() {
        await this.loadData();
    }

    async render() {
        // use handsontable to render the table, inside of this.mainContainer
        if (!this.content) {
            this.warn('[huijiTableEditor] 未加载数据，无法渲染表格。');
            return;
        }
        if (!window.Handsontable) {
            this.error('[huijiTableEditor] Handsontable未从CDN加载，请检查配置。');
            return;
        }
        const hot = new window.Handsontable(this.mainContainer, {
            data: this.content.data,
            colHeaders: true,
            rowHeaders: true,
            contextMenu: true,
            height: 'auto',
            width: '100%',
            stretchH: 'all',
            autoWrapRow: true,
            manualColumnResize: true,
            manualRowResize: true,
        });
        this.renderer = hot;
        hot.render();
    }
    async save() {
        if (!this.content || !this.renderer) {
            this.warn('[huijiTableEditor] 未加载数据或渲染器，无法保存。');
            return;
        }
        const newData = this.renderer.getData();
        if (JSON.stringify(newData) === JSON.stringify(this.content)) {
            this.warn('[huijiTableEditor] 数据未修改，无需保存。');
            return;
        }
        const pid = this.pid;
        if (!pid) {
            this.warn('[huijiTableEditor] 未找到页面ID，无法保存。');
            return;
        }
        const content = JSON.stringify({
            description: this.content.description,
            data: newData,
        });
        try {
            await window.axios!.post('api.php', null, {
                params: {
                    action: 'edit',
                    format: 'json',
                    title: this.fullTitle,
                    content: content,
                },
            });
        } catch (error) {
            this.error('[huijiTableEditor] 保存数据失败。', error);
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
        return;
    }
    const namespaceIds = window.huijiTableEditorConfig.namespaceIds;
    if (!namespaceIds) {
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

    const scriptUrl =
        'https://huiji-fs-1300115157.cos.ap-shanghai.myqcloud.com/handsontable/v16.0.1/handsontable.full.min.js';
    const styles = [
        'https://huiji-fs-1300115157.cos.ap-shanghai.myqcloud.com/handsontable/v16.0.1/handsontable.min.css',
        'https://huiji-fs-1300115157.cos.ap-shanghai.myqcloud.com/handsontable/v16.0.1/ht-theme-main.min.css',
    ];

    // Load Handsontable script
    await loadScript(scriptUrl);

    // Load CSS files
    for (const styleUrl of styles) {
        loadCss(styleUrl);
    }

    const tableHandler = new TableHandler(container);
    await tableHandler.init();
    await tableHandler.render();
    // @ts-ignore
    window.tableHandler = tableHandler; // for debugging
})();
