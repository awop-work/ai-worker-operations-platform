import {
  LAUNCH_AGENT_CONFIGURATION_INVALID_CODE,
  LAUNCH_AGENT_DEFAULT_THROTTLE_INTERVAL_SECONDS,
  LAUNCH_AGENT_LABEL,
  LAUNCH_AGENT_PLIST_INVALID_CODE,
  LAUNCH_AGENT_PLIST_VERSION,
  LAUNCH_AGENT_SESSION_TYPE,
  LaunchAgentError,
  type LaunchAgentErrorCode,
  type LaunchAgentPlistConfiguration,
  type LaunchAgentPlistOptions,
} from "./launch-agent.js";
import { isAbsolute, resolve, sep } from "node:path";

type PlistPrimitive = string | number | boolean;
interface PlistArray {
  readonly [index: number]: PlistValue;
  readonly length: number;
}
interface PlistDictionary {
  readonly [key: string]: PlistValue;
}
type PlistValue = PlistPrimitive | PlistArray | PlistDictionary;

const PLIST_HEADER =
  '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">';

function normalizedPath(value: unknown): string | undefined {
  if (
    !isSafeText(value, 4096) ||
    !isAbsolute(value) ||
    value.includes("\\") ||
    /[\r\n]/u.test(value)
  ) {
    return undefined;
  }

  const components = value.split(sep);
  if (components.some((component) => component === "..")) {
    return undefined;
  }

  return resolve(value);
}

function fail(code: LaunchAgentErrorCode): never {
  throw new LaunchAgentError(code);
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  return (
    ownKeys.length === keys.length &&
    ownKeys.every((key) => typeof key === "string" && keys.includes(key))
  );
}

export function isSafeText(value: unknown, maxLength = 1024): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ud800-\udfff]/u.test(
      value,
    )
  );
}

export function isSafeLabel(value: unknown): value is string {
  return (
    isSafeText(value, 128) &&
    /^[A-Za-z0-9][A-Za-z0-9.-]{0,127}$/u.test(value) &&
    !value.endsWith(".")
  );
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

function serializePlistString(value: string): string {
  if (!isSafeText(value, 4096)) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  return `<string>${xmlEscape(value)}</string>`;
}

function serializeLaunchAgentPlist(
  configuration: LaunchAgentPlistConfiguration,
): string {
  const argumentsXml = configuration.programArguments
    .map((argument) => `    ${serializePlistString(argument)}`)
    .join("\n");
  return [
    PLIST_HEADER,
    `<plist version="${LAUNCH_AGENT_PLIST_VERSION}">`,
    "  <dict>",
    `    <key>Label</key>${serializePlistString(configuration.label)}`,
    "    <key>ProgramArguments</key>",
    "    <array>",
    argumentsXml,
    "    </array>",
    "    <key>RunAtLoad</key>",
    "    <true/>",
    "    <key>KeepAlive</key>",
    "    <true/>",
    "    <key>ThrottleInterval</key>",
    `    <integer>${configuration.throttleInterval}</integer>`,
    "    <key>LimitLoadToSessionType</key>",
    `    ${serializePlistString(configuration.limitLoadToSessionType)}`,
    "  </dict>",
    "</plist>",
    "",
  ].join("\n");
}

function validProgramArguments(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((argument) => isSafeText(argument, 4096))
  );
}

function validateParsedPlist(value: unknown): LaunchAgentPlistConfiguration {
  if (!isPlainRecord(value)) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  const keys = [
    "Label",
    "ProgramArguments",
    "RunAtLoad",
    "KeepAlive",
    "ThrottleInterval",
    "LimitLoadToSessionType",
  ] as const;
  if (!hasOnlyKeys(value, keys)) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }

  const label = value.Label;
  const programArguments = value.ProgramArguments;
  const throttleInterval = value.ThrottleInterval;
  if (
    !isSafeLabel(label) ||
    !validProgramArguments(programArguments) ||
    value.RunAtLoad !== true ||
    value.KeepAlive !== true ||
    typeof throttleInterval !== "number" ||
    !Number.isSafeInteger(throttleInterval) ||
    throttleInterval <= 0 ||
    value.LimitLoadToSessionType !== LAUNCH_AGENT_SESSION_TYPE
  ) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }

  return Object.freeze({
    label,
    programArguments: Object.freeze([...programArguments]),
    runAtLoad: true,
    keepAlive: true,
    throttleInterval,
    limitLoadToSessionType: LAUNCH_AGENT_SESSION_TYPE,
  });
}

function decodeXmlEntities(value: string): string {
  let result = "";
  let cursor = 0;
  while (cursor < value.length) {
    const ampersand = value.indexOf("&", cursor);
    if (ampersand < 0) {
      result += value.slice(cursor);
      break;
    }
    result += value.slice(cursor, ampersand);
    const semicolon = value.indexOf(";", ampersand + 1);
    if (semicolon < 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const entity = value.slice(ampersand + 1, semicolon);
    let decoded: string;
    if (entity === "amp") decoded = "&";
    else if (entity === "lt") decoded = "<";
    else if (entity === "gt") decoded = ">";
    else if (entity === "quot") decoded = '"';
    else if (entity === "apos") decoded = "'";
    else if (/^#x[0-9A-Fa-f]+$/u.test(entity)) {
      decoded = String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    } else if (/^#[0-9]+$/u.test(entity)) {
      decoded = String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    } else {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    if (!isSafeText(decoded, 4096)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    result += decoded;
    cursor = semicolon + 1;
  }
  return result;
}

type OpeningTag = Readonly<{
  name: string;
  attributes: Readonly<Record<string, string>>;
  selfClosing: boolean;
}>;

class PlistXmlParser {
  #position = 0;

  constructor(private readonly input: string) {}

  parse(): PlistValue {
    this.skipTrivia();
    const value = this.parseElement();
    this.skipTrivia();
    if (this.#position !== this.input.length) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    return value;
  }

  private skipTrivia(): void {
    while (this.#position < this.input.length) {
      const rest = this.input.slice(this.#position);
      if (/^\s/u.test(rest)) {
        this.#position += 1;
        continue;
      }
      if (rest.startsWith("<?xml")) {
        const end = this.input.indexOf("?>", this.#position + 5);
        if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        this.#position = end + 2;
        continue;
      }
      if (rest.startsWith("<!--")) {
        const end = this.input.indexOf("-->", this.#position + 4);
        if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        this.#position = end + 3;
        continue;
      }
      if (rest.startsWith("<!DOCTYPE")) {
        const end = this.input.indexOf(">", this.#position + 9);
        if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        const declaration = this.input.slice(this.#position, end + 1);
        if (declaration !== `${PLIST_HEADER.split("\n")[1]}`) {
          return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        }
        this.#position = end + 1;
        continue;
      }
      break;
    }
  }

  private parseElement(): PlistValue {
    const opening = this.readOpeningTag();
    switch (opening.name) {
      case "plist":
        return this.parsePlist(opening);
      case "dict":
        return this.parseDictionary(opening);
      case "array":
        return this.parseArray(opening);
      case "string":
        return this.parseTextValue(opening, "string");
      case "integer":
        return this.parseInteger(opening);
      case "true":
        if (!opening.selfClosing || Object.keys(opening.attributes).length > 0) {
          return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        }
        return true;
      case "false":
        if (!opening.selfClosing || Object.keys(opening.attributes).length > 0) {
          return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        }
        return false;
      default:
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
  }

  private parsePlist(opening: OpeningTag): PlistValue {
    if (
      opening.selfClosing ||
      Object.keys(opening.attributes).length !== 1 ||
      opening.attributes.version !== LAUNCH_AGENT_PLIST_VERSION
    ) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.skipTrivia();
    const value = this.parseElement();
    this.skipTrivia();
    this.readClosingTag("plist");
    if (!isPlainRecord(value)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    return value;
  }

  private parseDictionary(opening: OpeningTag): PlistValue {
    if (opening.selfClosing || Object.keys(opening.attributes).length > 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const dictionary: Record<string, PlistValue> = {};
    this.skipTrivia();
    while (!this.peekClosing("dict")) {
      const keyOpening = this.readOpeningTag();
      if (
        keyOpening.name !== "key" ||
        keyOpening.selfClosing ||
        Object.keys(keyOpening.attributes).length > 0
      ) {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      const key = this.readText();
      this.readClosingTag("key");
      if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      this.skipTrivia();
      dictionary[key] = this.parseElement();
      this.skipTrivia();
    }
    this.readClosingTag("dict");
    return dictionary;
  }

  private parseArray(opening: OpeningTag): PlistValue {
    if (opening.selfClosing || Object.keys(opening.attributes).length > 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const values: PlistValue[] = [];
    this.skipTrivia();
    while (!this.peekClosing("array")) {
      values.push(this.parseElement());
      this.skipTrivia();
    }
    this.readClosingTag("array");
    return values;
  }

  private parseTextValue(opening: OpeningTag, name: string): string {
    if (opening.selfClosing || Object.keys(opening.attributes).length > 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const value = this.readText();
    this.readClosingTag(name);
    return value;
  }

  private parseInteger(opening: OpeningTag): number {
    const value = this.parseTextValue(opening, "integer");
    if (!/^-?[0-9]+$/u.test(value)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const number = Number(value);
    if (!Number.isSafeInteger(number)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    return number;
  }

  private readOpeningTag(): OpeningTag {
    if (this.input[this.#position] !== "<") {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.#position += 1;
    const name = this.readName();
    const attributes: Record<string, string> = {};
    while (this.#position < this.input.length) {
      this.skipSpaces();
      if (this.input.startsWith("/>", this.#position)) {
        this.#position += 2;
        return { name, attributes, selfClosing: true };
      }
      if (this.input[this.#position] === ">") {
        this.#position += 1;
        return { name, attributes, selfClosing: false };
      }
      const attributeName = this.readName();
      this.skipSpaces();
      if (this.input[this.#position] !== "=") {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      this.#position += 1;
      this.skipSpaces();
      const quote = this.input[this.#position];
      if (quote !== '"' && quote !== "'") {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      this.#position += 1;
      const valueStart = this.#position;
      const quoteEnd = this.input.indexOf(quote, valueStart);
      if (quoteEnd < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      if (Object.prototype.hasOwnProperty.call(attributes, attributeName)) {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      attributes[attributeName] = decodeXmlEntities(
        this.input.slice(valueStart, quoteEnd),
      );
      this.#position = quoteEnd + 1;
    }
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }

  private readClosingTag(name: string): void {
    const expected = `</${name}>`;
    if (!this.input.startsWith(expected, this.#position)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.#position += expected.length;
  }

  private readName(): string {
    const match = /^[A-Za-z][A-Za-z0-9._-]*/u.exec(
      this.input.slice(this.#position),
    );
    if (match === null) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    this.#position += match[0].length;
    return match[0];
  }

  private readText(): string {
    const end = this.input.indexOf("<", this.#position);
    if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    const value = decodeXmlEntities(this.input.slice(this.#position, end));
    if (!isSafeText(value, 4096)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.#position = end;
    return value;
  }

  private skipSpaces(): void {
    while (/\s/u.test(this.input[this.#position] ?? "")) {
      this.#position += 1;
    }
  }

  private peekClosing(name: string): boolean {
    return this.input.startsWith(`</${name}>`, this.#position);
  }
}

/** Parse and validate the exact LaunchAgent plist contract used by AWOP. */
export function parseLaunchAgentPlist(value: unknown): LaunchAgentPlistConfiguration {
  if (typeof value !== "string" || value.length === 0 || value.length > 64 * 1024) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  try {
    const parsed = new PlistXmlParser(value).parse();
    return validateParsedPlist(parsed);
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) {
      throw error;
    }
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
}

export const validateLaunchAgentPlist = parseLaunchAgentPlist;

/** Return false for malformed or unsafe plist input without exposing details. */
export function isValidLaunchAgentPlist(value: unknown): value is string {
  try {
    parseLaunchAgentPlist(value);
    return true;
  } catch {
    return false;
  }
}

/** Generate a deterministic user LaunchAgent plist. */
export function createLaunchAgentPlist(
  options: LaunchAgentPlistOptions,
): string {
  try {
    if (!isPlainRecord(options)) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const label = options.label ?? LAUNCH_AGENT_LABEL;
    if (!isSafeLabel(label)) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const executablePath = normalizedPath(options.executablePath);
    if (executablePath === undefined) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const additionalArguments = options.additionalArguments ?? [];
    if (
      !Array.isArray(additionalArguments) ||
      additionalArguments.some((argument) => !isSafeText(argument, 1024))
    ) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const configuration: LaunchAgentPlistConfiguration = Object.freeze({
      label,
      programArguments: Object.freeze([executablePath, ...additionalArguments]),
      runAtLoad: true,
      keepAlive: true,
      throttleInterval: LAUNCH_AGENT_DEFAULT_THROTTLE_INTERVAL_SECONDS,
      limitLoadToSessionType: LAUNCH_AGENT_SESSION_TYPE,
    });
    const serialized = serializeLaunchAgentPlist(configuration);
    parseLaunchAgentPlist(serialized);
    return serialized;
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) throw error;
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }
}

export const generateLaunchAgentPlist = createLaunchAgentPlist;
export const buildLaunchAgentPlist = createLaunchAgentPlist;
