/**
 * 河里流的字：每一屏对应功能的真实源码，节选自公开仓库 molis-ai/molis-work。
 * 河面一行只放得下 38 个字，多出来的截掉；空行、注释和只剩括号的行去掉。
 */
export const source: string[][] = [
  // tooling/plugin-cli/src/create.ts
  `export async function createPluginProj
  const input = { ...given, plugin_id:
  const name = given.name?.trim();
  const safeLocaleName = name ? locale
  const owner = input.plugin_id;
  const words = sampleManifestWords();
  const directory = resolve(input.dire
  const resultType = sampleArtifactTyp
  const manifestJson = JSON.stringify(
    plugin_uuid: input.plugin_id,
    name: name || "Local Plugin Sample
    publisher: { publisher_id: input.p
    entrypoints: [{ deployment: "local
    permissions: words.permissions,
    actions: [...samplePluginActions(o
    ...(input.source === undefined ? {
      connection_services: [{ service_
      auth_kind: "none", auth: { metho
      integrations: [{ integration_id:
    databases: {
      partition: {
      version: 1,
      schema: "CREATE TABLE IF NOT EXI
      read_permission: "storage:privat
      write_permission: "storage:priva
    prompts: [{ prompt_id: "helper", k
    agent: {
      roles: [{ role_id: "helper", nam
    methods: [{
      skill_id: "guide",
      name: "Plugin guide",
      summary: "Guide for using this s
      description: "Guide for using th
      tools: [],
      applies_to: "both",
      body: "skills/guide/SKILL.md",
    }],
    state_machines: [sampleStateMachin
    artifacts: { produces: [resultType
      consumes: [{ artifact_type_id: r
    ui: { contributions: [owner + ".ma
      views: [{ view_id: "main", slot:
      stage_data: { action: owner + ".
      locales: { default: "en", availa
  }, (field, value) => field === "key"
  const manifest = parsePluginManifest
  const localeFiles = Object.fromEntri
    owner: input.plugin_id, locale, me
  const files: Record<string, string>
    "manifest.json": manifestJson + "\\
    "client.mjs": samplePageSource.rep
    "index.mjs": samplePluginSource.re
    "prompts/helper.md": "# Helper Rol
    "skills/guide/SKILL.md": "---\\nnam
    ...localeFiles,
    "package.json": JSON.stringify({ n
      type: "module",
      files: ["index.mjs", "client.mjs
      dependencies: { "@molis-ai/molis
    "README.md": \`# \${name || "Local P
      + "The plugin UUID identifies th
      + "Install the matching local Mo
      + "The manifest registers health
      + "Interface words use stable ke
      + "The saved result type has a d
      + "The result state machine is d
      + "With a source, each poll invo
      + "Health can be explicitly auth
      + "It performs no network reques
  await mkdir(directory, { recursive:
  if ((await readdir(directory)).lengt
  await mkdir(join(directory, "locales`.split('\n'),
  // tooling/plugin-cli/src/pack.ts
  `export async function packPluginProjec
  const { bundle } = await preparePlug
  await writePluginPackageFile(output,
  return bundle;
export async function bundlePluginProj
  return (await preparePluginProject(d
export async function preparePluginPro
  const read = await packageFileReader
  const file = async (path: string) =>
  const manifestFile = await file(PLUG
  const manifest = parsePluginPackageM
  const authoredSources = new Map<stri
  const resolveEntry = async (packaged
    const direct = await readFileOrNul
    const sourcePath = direct !== null
    if (sourcePath === null) {
      if (required) await read(package
      return null;
    const raw = direct ?? (await read(
    authoredSources.set(packagedPath,
    const bundled = await bundlePlugin
    if (bundled.byteLength > SKILL_LIM
    return { path: packagedPath, conte
  const files: PluginPackageBundle["pa
  if (!declaresOnly(manifest)) {
    const entry = await resolveEntry(P
    if (entry) files.push(entry);
    const client = await resolveEntry(
    if (client) files.push(client);
    const style = await readFileOrNull
    if (style !== null) {
      const stylePath = PLUGIN_PACKAGE
      if (!style.length) throw pluginE
      decodeUtf8(style, stylePath, "Pl
      files.push({ path: stylePath, co
  const packedPaths = new Set(files.ma
  const { prompts, methods, icons } =
  const addTextFile = async (path: str
    if (packedPaths.has(path)) return;
    const bytes = await read(path);
    decodeUtf8(bytes, path, "Plugin te
    packedPaths.add(path);
    files.push({ path, content_base64:
  for (const path of prompts) await ad
  for (const path of methods) {
    if (packedPaths.has(path)) continu
    packedPaths.add(path);
    files.push(await file(path));
  for (const path of icons) await addT
  const localeTexts = await packDeclar
  const localeNotes = mode === "pack"
    ? await validatePluginLocaleFiles(
    : assertPluginLocales(manifest, pa
  const bundle = parsePluginPackage({
  if (report) report(manifestAdvisorie
  return { bundle, localeNotes };
export interface PackContentOptions {
  pluginId: string;
  name: string;
  publisherId: string;
  scope?: "project" | "home";
  nameText?: PluginManifest["name_text
  summary?: string;
  summaryText?: PluginManifest["summar
  localeSource?: { directory: string;
  blueprintFrom?: string;
export const BUNDLED_PACK_OPTIONS_FILE
const OPTION_KEYS = new Set(["plugin_u
export type SystemPackDefault = "auto"
export interface SystemPackChoice {
  default_state: SystemPackDefault;
  skill_default_states?: Record<string`.split('\n'),
  // apps/local-host/src/plugin-install-actions.ts
  `export async function servePluginInsta
  host: HostPersonEntry, withCatalog:
  const disconnected = requestAbortSig
  try {
    const fields = ["operation", "home
    if (Object.keys(body).some(key =>
      || typeof body.project_id !== "s
      throw new ActionError("actions.i
    if (body.home_id !== actionGateway
    const projectId = body.project_id;
    const project = await withCatalog(
    if (!project) throw new ActionErro
    const reference = molisWorkHostPro
    const client = host.actionClient(r
    const context = await localWebActi
    const person = (step: string) => (
      user_action: { source: "manageme
    const preview = await client.invok
    if (preview.already_installed_here
      sendJson(response, 200, { previe
      return;
    if (preview.auth_pins?.length && !
      throw new ActionError("plugin.co
    const installed = await client.inv
      { preview_id: preview.preview_id
    sendJson(response, 200, { preview,
  } catch (error) { if (!response.dest
  finally { disconnected.dispose(); }
import type { IncomingMessage, ServerR
import { cliText } from "./cli-protoco
import { type ActionAvailability, type
import { isDirectHuman } from "@molis-
import { PLUGIN_RETAINED_KINDS, PLUGIN
import { SKILL_INSTALL_PREVIEW_SCHEMA,
import { actionErrorFromResponse } fro
import { ACTION_GATEWAY_PATH, actionGa
import type { SkillCaseStore } from ".
import { projectOrNull } from "./catal
import { molisWorkHostProjectReference
import { confirmInput, disableInput, e
import { LOCAL_OWNER_PERMISSIONS } fro
import { PLUGIN_INSTALL_PERMISSIONS, P
import { localWebActionContext } from
import type { BundledPluginList, Plugi
import { resolveConfiguredHome } from
import type { HostPersonEntry } from "
import { cliAccountUncertain, connectR
import { postToResidentHost, RESIDENT_
import { pluginPermissionSettingsDoor
import { saveOwnSkill, type SkillAutho
import type { SkillImportService } fro
import { requestAbortSignal, sendLocal
import type { LocalWebCatalogRunner }
export { PLUGIN_INSTALL_PERMISSIONS, P
const metadata = { audiences: ["user"]
const text = { type: "string" } as con
const permissionView = { type: "object
const consentRow = {
  type: "object", required: ["consent_
  properties: { consent_id: text, plug
    granted_at: text, granted_by: { en
const closedPermissions = { type: "arr
  properties: { permission: text, scop
const installedView = {
  type: "object",
  required: ["install_id", "plugin_id"
  properties: { install_id: text, plug
    jobs: { type: "array", items: { ty
    consents: { type: "array", items:
    pending_defaults: { type: "array",
      properties: { port: text, source
    recovery_error: { type: ["string",`.split('\n'),
  // apps/local-host/src/home-backup.ts
  `export async function restoreHomeSnaps
  const home = existingHome(options.ho
  options.signal?.throwIfAborted();
  const owner = acquireStorageOwner(ro
  let spaces: ReturnType<typeof holdSp
  try {
    spaces = holdSpaceOwners(home);
    releaseHeldHomeSqlite(home);
    const real = realpathSync(source),
    const control = () => { options.si
    assertPartitions(join(real, DATA),
    assertSealedContent(home, real, ma
    for (const name of readdirSync(hom
    const operation = randomUUID(), st
    try {
      stageSnapshot(real, manifest, st
      control();
      swapIntoHome(home, stage, origin
    } finally { rmSync(stage, { recurs
    try { homeRestored(home); } catch
    return { status: "restored", home_
  } finally {
    releaseHeldHomeSqlite(home);
    spaces?.release();
    owner.release();
export async function listRestoredOrig
  const home = existingHome(options.ho
  const names = readdirSync(home).filt
  return Promise.all(names.map(async n
export async function removeRestoredOr
  const home = existingHome(options.ho
  const found = (await listRestoredOri
  if (!found) throw homeRestoreErrors.
  await rm(found.path, { recursive: tr
  return found;
const SNAPSHOT_ALLOWED_FIELDS = ["oper
export async function serveHomeSnapsho
  request: IncomingMessage,
  response: ServerResponse,
  readBody: () => Promise<Record<strin
  home: string,
  host: object | null,
): Promise<void> {
  if (
    request.headers["x-molis-work-page
    || request.headers["sec-fetch-site
    || typeof request.headers["x-molis
    || !request.headers["x-molis-work-
  ) {
    sendLocalWebRefusal(response, new
    return;
  const disconnected = requestAbortSig
  try {
    const body = await readBody();
    if (
      Object.keys(body).some(key => !S
      || typeof body.home_id !== "stri
      || typeof body.destination !== "
      || !body.destination.trim()
      || !path.isAbsolute(body.destina
    ) {
      throw new ActionError("actions.i
    if (body.home_id !== actionGateway
      throw new ActionError("actions.h
    const result = host
      ? await createOnlineHomeSnapshot
      homeDirectory: home,
      destination: body.destination,
      signal: disconnected.signal,
      : await createHomeSnapshot({
      homeDirectory: home,
      destination: body.destination,`.split('\n'),
  // horizontal/installer/src/web-service.ts
  `export class MolisWorkWebServiceManage
  readonly homeDirectory: string;
  readonly userHomeDirectory: string;
  readonly plistPath: string;
  readonly receiptPath: string;
  readonly stdoutLog: string;
  readonly stderrLog: string;
  private readonly environment: WebSer
  private readonly process: WebService
  private readonly operations: WebServ
  private readonly plans = new Map<str
  constructor(host: InstallerHost, opt
    this.environment = new WebServiceE
    this.homeDirectory = this.environm
    this.userHomeDirectory = this.envi
    this.plistPath = this.environment.
    this.receiptPath = this.environmen
    this.stdoutLog = this.environment.
    this.stderrLog = this.environment.
    this.process = new WebServiceProce
    this.operations = new WebServiceOp
  async detect(): Promise<MolisWorkWeb
  async prepare(action: MolisWorkWebSe
    const { detection, words } = await
    const expectedPlist = this.environ
    const managedArtifactsAbsent = awa
    const status = planStatus(action,
    const repairFirst = status === "co
    const planWords = repairFirst
      ? { key: "workbench.installer.er
      : words;
    const plan: MolisWorkWebServicePla
      plan_id: \`web-service-plan-\${ran
      action, status, next_action: rep
      changes: serviceChanges(action,
      confirmation: confirmationFor(ac
      message: planMessage(action, sta
    this.plans.set(plan.plan_id, { pub
    return plan;
  async confirm(input: { plan_id: stri
    return serializeRuntimeConfirmatio
      const { prepared, authority } =
      const result = await this.applyP
      authority.current(); authority.e
      return result;
  async confirmFromWeb(input: { plan_i
    assertCurrent: () => void = () =>
    return serializeRuntimeConfirmatio
      const { prepared, authority } =
      if (input.decision === "confirme
      const detection = await this.det
      const running = detection.owned
      authority.current();
      if (running) {
      authority.effect();
      let dispatched = false;
      return {
      result: { status: "restarting",
      afterResponse: () => serializeRu
      if (dispatched) return;
      authority.current();
      dispatched = true;
      await this.process.restartLoaded
      const result = await this.applyP
      authority.current(); authority.e
      return { result };
  private async confirmation(input: {
    assertCurrent();
    const prepared = this.plans.get(in
    if (!prepared) throw installerErro
    if (input.decision !== "declined")
      if (prepared.publicPlan.status =`.split('\n'),
];
