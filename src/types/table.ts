export type TableCellContent = string | number | boolean | null;
export type TableData = TableCellContent[][];
export interface TableFile  {
    description: string;
    data: TableData;

}