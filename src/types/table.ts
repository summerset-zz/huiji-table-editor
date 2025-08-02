import type Handsontable from 'handsontable';

export type TableCellContent = string | number | boolean | null;
export type TableData = TableCellContent[][];
export interface TableFile {
    description: string;
    data: TableData;
    tableOptions?: Omit<Handsontable.GridSettings, 'data'>;
    cellMeta?: Handsontable.CellProperties[];
}
