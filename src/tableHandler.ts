import Handsontable from 'handsontable';
import { TableFile } from './types/table';
import { MwApiEditResponse, MwQueryResponse } from './types/mw';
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

class Logger {
    get tag() {
        return `[HTE-${BUILD_TIME}]`;
    }
    log(...args: any[]) {
        console.log(this.tag, ...args);
        window.$message?.info(args[0]);
    }
    warn(...args: any[]) {
        console.warn(this.tag, ...args);
        window.$message?.warning(args[0]);
    }
    error(...args: any[]) {
        console.error(this.tag, ...args);
        window.$message?.error(args[0]);
    }
}
export class TableHandler extends Logger {
    outerContainer: HTMLDivElement;
    containerTop: HTMLDivElement;
    mainContainer: HTMLDivElement;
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

    contentChanged: boolean = false;

    getTableOptions() {
        // omit 'data' from Handsontable.GridSettings
        if (!this.renderer) return {};
        const settings = this.renderer.getSettings();
        const { data, ...rest } = settings;
        return rest;
    }

    getCellMeta() {
        if (!this.renderer) return null;
        const tableData = this.renderer.getData();
        // iterate all cells and get their meta
        const output: Handsontable.CellProperties[] = [];
        for (let row = 0; row < tableData.length; row++) {
            for (let col = 0; col < tableData[row].length; col++) {
                const cellMeta = this.renderer.getCellMeta(row, col);
                output.push(cellMeta);
            }
        }
        return output;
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
        createNewButton.className = 'hte-create-button btn btn-default';
        createNewButton.textContent = '使用空表格代替本页数据';
        createNewButton.addEventListener('click', async () => {
            this.createNew();
        });
        this.createNewButton = createNewButton;

        containerTop.appendChild(saveButton);
        containerTop.appendChild(createNewButton);

        const versionArea = document.createElement('div');
        versionArea.className = 'hte-version-area';
        versionArea.innerHTML = `<div class="hte-version"><a href="https://templatemanager.huijiwiki.com/wiki/Manifest:HTE">HuijiTableEditor</a> 版本${__BUILD_TIME__}</div>`;
        containerTop.appendChild(versionArea);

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
        if (!this.content) {
            this.warn('未加载数据，无法渲染表格。');
            return;
        }
        if (!window.Handsontable) {
            this.error('Handsontable未从CDN加载，请检查配置。');
            return;
        }
        this.log('开始渲染表格数据', this.content.data);
        const { data, ...optionsFromContent } = this.content;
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
            ...optionsFromContent,
            cell: this.content.cellMeta || [],
        });
        this.renderer = hot;
        hot.render();
        hot.addHook('afterChange', () => {
            this.contentChanged = true;
        });
        window.addEventListener('beforeunload', e => {
            this.handleBeforeUnload(e as BeforeUnloadEvent);
        });

        // 修复皮肤z-index问题
        const style = document.createElement('style');
        style.textContent = `
        #skin-root {
            z-index: 250;
        }
        .skin-subnav {
            z-index: 249;
        }
        `;
        document.head.appendChild(style);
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
            tableOptions: this.getTableOptions(),
            cellMeta: this.getCellMeta(),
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
            this.contentChanged = false;
            const confirmResult = window.confirm('数据已保存，是否刷新页面？');
            if (confirmResult) {
                window.location.reload();
            }
        } catch (error) {
            this.error('保存数据失败。', error);
        }
    }
    async createNew() {
        let result = window.prompt(
            '使用空表格数据(5X5)代替当前页面数据吗？现有的数据将被清空，之后页面将会刷新。\n输入"confirm"以确认操作。'
        );
        if (result?.toLowerCase() == 'confirm') {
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

    async handleBeforeUnload(e: BeforeUnloadEvent) {
        if (this.contentChanged) {
            const confirmResult = window.confirm(
                '您有未保存的更改，是否离开？如果离开，您的更改将丢失。'
            );
            if (!confirmResult) {
                // 如果用户选择不离开，则阻止默认行为
                e.preventDefault();
            }
        }
    }
}
