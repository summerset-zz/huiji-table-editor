# Huiji Table Editor

为灰机wiki提供的表格式数据编辑器。

该表格仅存储原始数据，不会进入站点的mongoDB中。

# 安装

建议通过[https://templatemanager.huijiwiki.com/p/2357 灰机workshop]安装到你的站点。

## 手动编译安装

安装依赖后执行`build`将输出`huijiTableEditor.css`和`huijiTableEditor.js`两个文件。请按如下方式映射到你的站点：

* `huijiTableEditor.css` -> `Gadget:HuijiTableEditor.css`
* `huijiTableEditor.js` -> `Gadget:HuijiTableEditor.js`

创建`Gadget_definition:HuijiTableEditor`，并录入如下内容：

```json
{
	"settings": {
		"rights": [],
		"default": true,
		"package": false,
		"hidden": false,
		"skins": [],
		"actions": [],
		"category": "",
		"supportsUrlLoad": false
	},
	"module": {
		"scripts": [
			"huijiTableEditor.js"
		],
		"styles": [
			"huijiTableEditor.css"
		],
		"datas": [],
		"peers": [],
		"dependencies": [],
		"messages": [],
		"type": ""
	}
}
```

该零件将在符合条件的情况下自动启用（见“使用”一章）。

# 配置

## 准备NS

首先，你需要联系管理员创建一个新的命名空间。该命名空间的限制条件如下：
* 默认内容模型为`json`；
* NS名称不与现有NS重复（可以设置若干个别名）；
* NS编号不是系统NS编号，建议使用1000-3000中的某个偶数。
* 你也可以向管理员要求设置该NS的编辑门槛（所有注册用户/自动确认用户/高级用户/管理员/开发者）。

然后，请在`Mediawiki:Common.js`添加全局变量。该全局变量应当尽量早运行，不必放在`$.ready()`中。
```js
window.huijiTableEditorConfig = {
	namespaceIds:[1000] // 你刚才创建的NS的ID
}
```

# 使用

## 启动条件

该零件会在以下条件下启用：
1. 当前页面的NS在上述配置中；
2. 当前页面的内容模型为`json`；
3. 当前用户已登录；
4. 当前操作为`view`，且不是在view历史记录或diff。

## 创建数据

1. 在这个NS下创建一个空白页面并且提交。此时默认内容为一个空对象（`{}`），提交保存。
2. 此时零件会提示格式错误，因为空对象不符合本零件要求。点击“使用空表格代替”，页面内容将被替换为一个5x5的表格并且自动提交。
3. 在此之后按照一般excel的操作方法进行编辑即可。
4. 支持从excel中复制内容，但不支持公式。

## 数据格式

符合条件的数据格式如下：
```ts
export type TableCellContent = string | number | boolean | null;
export type TableData = TableCellContent[][];
export interface TableFile {
    description: string;
    data: TableData;
    tableOptions?: Omit<Handsontable.GridSettings, 'data'>;
    cellMeta?: Handsontable.CellProperties[]; // 用于存储单元格配置，如宽度、只读状态等
}
```



其他信息请访问[https://templatemanager.huijiwiki.com/p/2357 灰机workshop]查看。


# 开发
TBA

