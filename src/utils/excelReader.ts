import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';
import { Logger } from './logger';

/**
 * Excel data row type
 */
export interface ExcelRow {
  [key: string]: string | number | boolean | Date | null;
}

/**
 * Excel read options
 */
export interface ExcelReadOptions {
  sheetName?: string;
  sheetIndex?: number;
  range?: string;
  header?: number | string[];
  raw?: boolean;
  defval?: any;
  dateNF?: string;
}

/**
 * Excel sheet information
 */
export interface SheetInfo {
  name: string;
  index: number;
  range: string;
  rowCount: number;
  columnCount: number;
}

/**
 * Excel Reader Class for handling Excel file operations
 */
export class ExcelReader {
  private workbook: XLSX.WorkBook | null = null;
  private filePath: string = '';

  /**
   * Load Excel file
   * @param filePath - Path to Excel file
   */
  load(filePath: string): void {
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Excel file not found: ${filePath}`);
      }

      this.filePath = filePath;
      this.workbook = XLSX.readFile(filePath);
      Logger.info(`Excel file loaded successfully: ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to load Excel file: ${error}`);
      throw error;
    }
  }

  /**
   * Get all sheet names
   */
  getSheetNames(): string[] {
    if (!this.workbook) {
      throw new Error('Workbook not loaded. Call load() first.');
    }
    return this.workbook.SheetNames;
  }

  /**
   * Get sheet information
   * @param sheetIdentifier - Sheet name or index
   */
  getSheetInfo(sheetIdentifier?: string | number): SheetInfo {
    const sheet = this.getSheet(sheetIdentifier);
    const sheetName = this.getSheetName(sheetIdentifier);
    const sheetIndex = this.getSheetIndex(sheetName);
    const range = sheet['!ref'] || 'A1';
    const decodedRange = XLSX.utils.decode_range(range);

    return {
      name: sheetName,
      index: sheetIndex,
      range,
      rowCount: decodedRange.e.r - decodedRange.s.r + 1,
      columnCount: decodedRange.e.c - decodedRange.s.c + 1
    };
  }

  /**
   * Read data from Excel sheet
   * @param options - Read options
   */
  readSheet(options: ExcelReadOptions = {}): ExcelRow[] {
    try {
      const sheet = this.getSheet(options.sheetName || options.sheetIndex);
      
      const readOptions: XLSX.Sheet2JSONOpts = {
        header: options.header,
        range: options.range,
        raw: options.raw !== undefined ? options.raw : false,
        defval: options.defval,
        dateNF: options.dateNF
      };

      const data = XLSX.utils.sheet_to_json<ExcelRow>(sheet, readOptions);
      
      const sheetName = this.getSheetName(options.sheetName || options.sheetIndex);
      Logger.info(`Read ${data.length} rows from sheet: ${sheetName}`);
      
      return data;
    } catch (error) {
      Logger.error(`Failed to read Excel sheet: ${error}`);
      throw error;
    }
  }

  /**
   * Read all sheets from Excel file
   */
  readAllSheets(options: ExcelReadOptions = {}): Record<string, ExcelRow[]> {
    if (!this.workbook) {
      throw new Error('Workbook not loaded. Call load() first.');
    }

    const result: Record<string, ExcelRow[]> = {};

    for (const sheetName of this.workbook.SheetNames) {
      const sheet = this.workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json<ExcelRow>(sheet, {
        header: options.header,
        raw: options.raw !== undefined ? options.raw : false,
        defval: options.defval
      });
      result[sheetName] = data;
    }

    Logger.info(`Read ${Object.keys(result).length} sheets from Excel file`);
    return result;
  }

  /**
   * Read data from specific cell
   * @param cell - Cell address (e.g., 'A1', 'B5')
   * @param sheetIdentifier - Sheet name or index
   */
  readCell(cell: string, sheetIdentifier?: string | number): any {
    const sheet = this.getSheet(sheetIdentifier);
    const cellData = sheet[cell];
    
    if (!cellData) {
      return null;
    }

    return cellData.v; // Return cell value
  }

  /**
   * Read data from specific range
   * @param range - Range address (e.g., 'A1:C10')
   * @param sheetIdentifier - Sheet name or index
   */
  readRange(range: string, sheetIdentifier?: string | number): any[][] {
    const sheet = this.getSheet(sheetIdentifier);
    const data = XLSX.utils.sheet_to_json<any[]>(sheet, {
      header: 1,
      range
    });
    
    return data;
  }

  /**
   * Filter rows based on condition
   * @param filterFn - Filter function
   * @param options - Read options
   */
  filterRows(
    filterFn: (row: ExcelRow) => boolean,
    options: ExcelReadOptions = {}
  ): ExcelRow[] {
    const data = this.readSheet(options);
    return data.filter(filterFn);
  }

  /**
   * Find first row matching condition
   * @param findFn - Find function
   * @param options - Read options
   */
  findRow(
    findFn: (row: ExcelRow) => boolean,
    options: ExcelReadOptions = {}
  ): ExcelRow | undefined {
    const data = this.readSheet(options);
    return data.find(findFn);
  }

  /**
   * Get column data
   * @param columnName - Column header name
   * @param options - Read options
   */
  getColumn(columnName: string, options: ExcelReadOptions = {}): any[] {
    const data = this.readSheet(options);
    return data.map(row => row[columnName]);
  }

  /**
   * Get row by index
   * @param rowIndex - Row index (0-based)
   * @param options - Read options
   */
  getRow(rowIndex: number, options: ExcelReadOptions = {}): ExcelRow | undefined {
    const data = this.readSheet(options);
    return data[rowIndex];
  }

  /**
   * Write data to Excel file
   * @param data - Data to write
   * @param outputPath - Output file path
   * @param sheetName - Sheet name
   */
  static writeExcel(
    data: ExcelRow[],
    outputPath: string,
    sheetName: string = 'Sheet1'
  ): void {
    try {
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      
      // Ensure directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      XLSX.writeFile(workbook, outputPath);
      Logger.info(`Excel file written successfully: ${outputPath}`);
    } catch (error) {
      Logger.error(`Failed to write Excel file: ${error}`);
      throw error;
    }
  }

  /**
   * Append data to existing Excel file
   * @param data - Data to append
   * @param outputPath - Output file path
   * @param sheetName - Sheet name
   */
  static appendToExcel(
    data: ExcelRow[],
    outputPath: string,
    sheetName: string = 'Sheet1'
  ): void {
    try {
      let workbook: XLSX.WorkBook;

      // Load existing workbook or create new
      if (fs.existsSync(outputPath)) {
        workbook = XLSX.readFile(outputPath);
      } else {
        workbook = XLSX.utils.book_new();
      }

      // Get or create sheet
      let worksheet: XLSX.WorkSheet;
      if (workbook.Sheets[sheetName]) {
        // Append to existing sheet
        const existingData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
        const combinedData = [...existingData, ...data];
        worksheet = XLSX.utils.json_to_sheet(combinedData);
        workbook.Sheets[sheetName] = worksheet;
      } else {
        // Create new sheet
        worksheet = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      }

      XLSX.writeFile(workbook, outputPath);
      Logger.info(`Data appended to Excel file: ${outputPath}`);
    } catch (error) {
      Logger.error(`Failed to append to Excel file: ${error}`);
      throw error;
    }
  }

  /**
   * Convert Excel to JSON file
   * @param excelPath - Excel file path
   * @param jsonPath - JSON output path
   * @param options - Read options
   */
  static convertToJson(
    excelPath: string,
    jsonPath: string,
    options: ExcelReadOptions = {}
  ): void {
    try {
      const reader = new ExcelReader();
      reader.load(excelPath);
      
      const data = options.sheetName || options.sheetIndex !== undefined
        ? reader.readSheet(options)
        : reader.readAllSheets(options);

      // Ensure directory exists
      const dir = path.dirname(jsonPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
      Logger.info(`Excel converted to JSON: ${jsonPath}`);
    } catch (error) {
      Logger.error(`Failed to convert Excel to JSON: ${error}`);
      throw error;
    }
  }

  /**
   * Convert JSON to Excel file
   * @param jsonPath - JSON file path
   * @param excelPath - Excel output path
   * @param sheetName - Sheet name
   */
  static convertFromJson(
    jsonPath: string,
    excelPath: string,
    sheetName: string = 'Sheet1'
  ): void {
    try {
      if (!fs.existsSync(jsonPath)) {
        throw new Error(`JSON file not found: ${jsonPath}`);
      }

      const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      
      // Handle both single array and object with multiple sheets
      if (Array.isArray(jsonData)) {
        ExcelReader.writeExcel(jsonData, excelPath, sheetName);
      } else {
        const workbook = XLSX.utils.book_new();
        
        for (const [sheetKey, sheetData] of Object.entries(jsonData)) {
          if (Array.isArray(sheetData)) {
            const worksheet = XLSX.utils.json_to_sheet(sheetData);
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetKey);
          }
        }

        XLSX.writeFile(workbook, excelPath);
      }

      Logger.info(`JSON converted to Excel: ${excelPath}`);
    } catch (error) {
      Logger.error(`Failed to convert JSON to Excel: ${error}`);
      throw error;
    }
  }

  // Private helper methods
  private getSheet(sheetIdentifier?: string | number): XLSX.WorkSheet {
    if (!this.workbook) {
      throw new Error('Workbook not loaded. Call load() first.');
    }

    if (sheetIdentifier === undefined) {
      return this.workbook.Sheets[this.workbook.SheetNames[0]];
    }

    if (typeof sheetIdentifier === 'number') {
      const sheetName = this.workbook.SheetNames[sheetIdentifier];
      if (!sheetName) {
        throw new Error(`Sheet index ${sheetIdentifier} not found`);
      }
      return this.workbook.Sheets[sheetName];
    }

    if (!this.workbook.Sheets[sheetIdentifier]) {
      throw new Error(`Sheet '${sheetIdentifier}' not found`);
    }

    return this.workbook.Sheets[sheetIdentifier];
  }

  private getSheetName(sheetIdentifier?: string | number): string {
    if (!this.workbook) {
      throw new Error('Workbook not loaded. Call load() first.');
    }

    if (sheetIdentifier === undefined) {
      return this.workbook.SheetNames[0];
    }

    if (typeof sheetIdentifier === 'number') {
      const sheetName = this.workbook.SheetNames[sheetIdentifier];
      if (!sheetName) {
        throw new Error(`Sheet index ${sheetIdentifier} not found`);
      }
      return sheetName;
    }

    return sheetIdentifier;
  }

  private getSheetIndex(sheetName: string): number {
    if (!this.workbook) {
      throw new Error('Workbook not loaded. Call load() first.');
    }

    const index = this.workbook.SheetNames.indexOf(sheetName);
    if (index === -1) {
      throw new Error(`Sheet '${sheetName}' not found`);
    }

    return index;
  }
}

/**
 * Backward compatible function for simple Excel reading
 * @param path - Path to Excel file
 * @param options - Read options
 */
export function readExcel(path: string, options: ExcelReadOptions = {}): ExcelRow[] {
  const reader = new ExcelReader();
  reader.load(path);
  return reader.readSheet(options);
}

/**
 * Read Excel file with specific sheet
 * @param path - Path to Excel file
 * @param sheetName - Sheet name
 */
export function readExcelSheet(path: string, sheetName: string): ExcelRow[] {
  return readExcel(path, { sheetName });
}

/**
 * Read all sheets from Excel file
 * @param path - Path to Excel file
 */
export function readExcelAllSheets(path: string): Record<string, ExcelRow[]> {
  const reader = new ExcelReader();
  reader.load(path);
  return reader.readAllSheets();
}

/**
 * Write data to Excel file
 * @param data - Data to write
 * @param path - Output file path
 * @param sheetName - Sheet name
 */
export function writeExcel(
  data: ExcelRow[],
  path: string,
  sheetName?: string
): void {
  ExcelReader.writeExcel(data, path, sheetName);
}
