import fs from "fs";
import os from "os";
import path from "path";


export type Config = {
    dbUrl: string;
    currentUserName?: string;
}

export function setUser(userName: string) {
    const cfg = readConfig();
    cfg.currentUserName = userName;
    writeConfig(cfg);
}

export function readConfig(): Config {
  const filePath = getConfigFilePath();

  const rawContent = fs.readFileSync(filePath, { encoding: "utf-8" });
  const rawConfig = JSON.parse(rawContent);

  return validateConfig(rawConfig);
}


function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json");
}

function writeConfig(cfg: Config): void {
  const filePath = getConfigFilePath();

  const raw = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  };

  fs.writeFileSync(filePath, JSON.stringify(raw, null, 2), {
    encoding: "utf-8",
  });
}

function validateConfig(rawConfig: any): Config {
  if (!rawConfig.db_url || typeof rawConfig.db_url !== "string") {
    throw new Error("Invalid config file: db_url is required");
  }

  if (
    rawConfig.current_user_name &&
    typeof rawConfig.current_user_name !== "string"
  ) {
    throw new Error("Invalid config file: current_user_name must be string");
  }

  return {
    dbUrl: rawConfig.db_url,
    currentUserName: rawConfig.current_user_name,
  };
}