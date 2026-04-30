declare module "crypto" { export function randomUUID(): string; }
declare module "fs" {
  export const promises: {
    access(path: string): Promise<void>;
    mkdir(path: string, options?: { recursive?: boolean }): Promise<void | string>;
    readFile(path: string, encoding: string): Promise<string>;
    rename(oldPath: string, newPath: string): Promise<void>;
    rm(path: string, options?: { recursive?: boolean; force?: boolean }): Promise<void>;
    writeFile(path: string, data: string, encoding: string): Promise<void>;
  };
}
declare module "path" { const path: { resolve(...paths: string[]): string; dirname(path: string): string; }; export default path; }
