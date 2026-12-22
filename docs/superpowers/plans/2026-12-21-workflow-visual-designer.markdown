# Visual Workflow Designer (7.3 port of the 7.4 designer) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the XML editor on the 7.3 Process Builder edit page with the 7.4 visual workflow designer, ported into a new CE module.

**Architecture:** New OSGi/npm module `modules/apps/portal-workflow/portal-workflow-kaleo-designer-web` carries the 7.4 React `DefinitionBuilder`, adapted to React 16.12, 7.3 Clay and the `7_3_0` workflow schema. `portal-workflow-web`'s `definition/edit_workflow_definition.jsp` mounts it in place of the ACE editor and keeps its own save/deploy MVC actions; the designer posts to them with a hidden form.

**Tech Stack:** Java 8 / OSGi DS, JSP, React 16.12, Clay 3.x (7.3 versions), react-flow-renderer 9.7.0, dagre 0.8.2, CodeMirror 5, Jest via liferay-npm-scripts.

**Spec:** `docs/superpowers/specs/2026-12-21-workflow-visual-designer-design.markdown`

**Names used below:**
- `NEW` = `modules/apps/portal-workflow/portal-workflow-kaleo-designer-web`
- `SRC74` = `C:\Liferay\lfr4\liferay-portal\modules\dxp\apps\portal-workflow\portal-workflow-kaleo-designer-web`
- `JS` = `src/main/resources/META-INF/resources/designer/js` (same relative path in `NEW` and `SRC74`)
- `WEB` = `modules/apps/portal-workflow/portal-workflow-web`

## Global Constraints

- Copy code only from `SRC74`; keep each file's SPDX header (`LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06`). Copy nothing from `modules/dxp/apps/portal-workflow/portal-workflow-kaleo-designer-web` in this repo (Enterprise license).
- Module names: Bundle-SymbolicName `com.liferay.portal.workflow.kaleo.designer.web`, npm name `portal-workflow-kaleo-designer-web`, Web-ContextPath `/portal-workflow-kaleo-designer-web`.
- Keep the 7.4 folder layout under `JS` (`definition-builder/{diagram-builder,source-builder,shared,util}`).
- React `16.12.0`, `react-dom` `16.12.0`; Clay packages at the versions already used in 7.3 (`@clayui/form` 3.12.0, `button` 3.5.0, `autocomplete` 3.2.0, `data-provider` 3.3.5, `multi-select` 3.8.0; others: the highest version any 7.3 module's `package.json` already uses). No React 18 APIs (`useId`, `createRoot`, …).
- Bundled libs: `react-flow-renderer` `9.7.0`, `dagre` `0.8.2`, `codemirror` `^5.52.0`.
- Schema: namespace `urn:liferay.com:liferay-workflow_7.3.0`, schemaLocation `urn:liferay.com:liferay-workflow_7.3.0 http://www.liferay.com/dtd/liferay-workflow-definition_7_3_0.xsd`; output must validate against `definitions/liferay-workflow-definition_7_3_0.xsd`.
- Never offered in UI or produced by the serializer: ai-decision, ask-a-human, ai-hub-agent, llm, rag, mcp, http-request, java-delegate, labels, status, role/user external reference codes, account roles, `scope`/AI Hub, script-management permission checks.
- Node types offered: start, end, state, task, condition, fork, join, join-xor.
- Java uses `javax.*` (portlet-api 3.0.1, servlet-api via felix 1.1.2, jsp-api 2.3.1), never `jakarta.*`.
- No REST calls for loading/saving definitions; user/role pickers use 7.3 `/o/headless-admin-user/v1.0` `/roles`, `/roles/{id}`, `/user-accounts`, `/user-accounts/{id}` only.

## Review Focus

1. Node names, descriptions, transition names and titles in Persian/non-ASCII and with `& < > "` → saved and reloaded unchanged; script bodies containing `]]>` survive (Task 3 test `roundTripsSpecialCharacters`).
2. Two transitions with the same name leaving different nodes → both kept on round trip (Task 3 test using `SRC74/test/dependencies/same-name-transitions-workflow-definition.xml`).
3. Malformed XML typed in the source view, then switching to the diagram → error shown, source text kept, diagram not replaced with an empty one (Task 7 test `invalidSourceKeepsText`).
4. Deleting a node that has incoming/outgoing transitions → those transitions are removed and the serialized XML still validates (Task 5 test `deletingNodeRemovesItsTransitions`).
5. Publish rejected by the server (no title, invalid definition) → the 7.3 error message shows and the user's edited XML is what the page reopens with (Task 8 manual step 6).

---

### Task 1: Remove the old 7.3 DXP designer

**Files:**
- Delete: `modules/dxp/apps/portal-workflow/portal-workflow-kaleo-designer-web/` (whole folder)
- Delete: `modules/dxp/apps/portal-workflow/portal-workflow-kaleo-designer-test/` (whole folder; its Poshi tests target the removed UI)
- Delete: `modules/.releng/dxp/apps/portal-workflow/portal-workflow-kaleo-designer-web/`
- Modify: `modules/dxp/apps/portal-workflow/source-formatter-suppressions.xml` (remove entries naming `portal-workflow-kaleo-designer-web`)

Leave `portal-workflow-kaleo-designer-lang` and `portal-workflow-kaleo-forms-*` untouched. Kaleo Forms web (DXP, not built or deployed here) keeps a `compileOnly` on the removed project; that is accepted per the spec.

- [ ] **Step 1:** `git rm -r` the three folders; edit the suppressions file.
- [ ] **Step 2: Verify no workspace or build reference remains outside Kaleo Forms**

Run: `git grep -l "portal-workflow-kaleo-designer-web" -- modules ':!*Language*.properties' ':!modules/dxp/apps/portal-workflow/portal-workflow-kaleo-forms-*'`
Expected: only `modules/apps/portal-workflow/portal-workflow-kaleo-service/src/main/resources/resource-actions/default.xml` (portlet-name reference; harmless).

- [ ] **Step 3: Commit** — `git commit -m "Remove unused 7.3 DXP Kaleo designer (replaced by CE port)"`

### Task 2: Module skeleton mounted on the Process Builder edit page

Proves the build, npm bundling and cross-module React mount before any porting.

**Files:**
- Create: `NEW/.lfrbuild-portal` (empty), `NEW/bnd.bnd`, `NEW/build.gradle`, `NEW/package.json`, `NEW/.npmbundlerrc` (copy `WEB/.npmbundlerrc`), `NEW/test/setup.js` (copy `SRC74/test/setup.js`, `SRC74/test/mock/mockResizeObserver.js`)
- Create: `NEW/JS/index.js` exporting `DefinitionBuilder`; `NEW/JS/definition-builder/DefinitionBuilder.js` (stub: renders `<div className="definition-builder-stub">{props.title}</div>`)
- Modify: `WEB/build.gradle` (add `compileOnly project(":apps:frontend-taglib:frontend-taglib-react")`), `WEB/package.json` (add dependency `"portal-workflow-kaleo-designer-web": "*"`), `WEB/src/main/resources/META-INF/resources/init.jsp` (add `react` taglib as in `adaptive-media-web/.../init.jsp:25`)
- Modify: `WEB/src/main/resources/META-INF/resources/definition/edit_workflow_definition.jsp` (add `<react:component>` above the ACE editor block for now)

**Interfaces:**
- Produces: npm module `portal-workflow-kaleo-designer-web`, main `designer/js/index.js`, export `DefinitionBuilder(props)`. Props (final contract, used by Tasks 7–8):
  `{content: string|null, defaultLanguageId: string, definitionName: string|null, displayNames: string[], isView: boolean, languageIds: string[], portletNamespace: string, publishURL: string, saveURL: string, title: string, translations: {[languageId: string]: string}, version: string}`

`bnd.bnd`: Bundle-Name `Liferay Portal Workflow Kaleo Designer Web`, symbolic name/context path from Global Constraints, Bundle-Version `1.0.0`, resource-bundle `Provide-Capability` aggregating `com.liferay.portal.workflow.lang` (as in `WEB/bnd.bnd`), `-dsannotations-options: inherit`.
`package.json`: name/version `1.0.0`, `main`, scripts `build`/`checkFormat`/`format`/`test` = `liferay-npm-scripts build|check|fix|test`, jest `setupFiles`/`setupFilesAfterEnv` as `SRC74/package.json`, dependencies per Global Constraints plus `classnames` 2.3.1, `prop-types` 15.7.2, `frontend-js-web` `*`, `frontend-js-react-web` `*`.

How `<react:component module=...>` names a module from another bundle in 7.3 is not settled: try `module="portal-workflow-kaleo-designer-web/designer/js/index"` with the dependency in `WEB/package.json`; if the 7.3 resolver rejects it, add `WEB/src/main/resources/META-INF/resources/js/DefinitionBuilderLoader.es.js` re-exporting `DefinitionBuilder` as default and mount that (`module="js/DefinitionBuilderLoader.es"`). Record which worked in the commit message.

- [ ] **Step 1:** Create the files; `cd modules && yarn install`.
- [ ] **Step 2: Build and deploy both modules**

Run: `cd modules/apps/portal-workflow/portal-workflow-kaleo-designer-web && ../../../../gradlew deploy` then the same in `WEB`.
Expected: `BUILD SUCCESSFUL`; Tomcat log shows `STARTED com.liferay.portal.workflow.kaleo.designer.web_1.0.0`.

- [ ] **Step 3: Verify in the browser** — Control Panel → Workflow → Process Builder → edit Single Approver: the stub shows the definition title above the XML editor; no JS console errors.
- [ ] **Step 4: Commit**

### Task 3: Source builder on the 7.3 schema

**Files:**
- Create (copy from `SRC74`, then edit): `NEW/JS/definition-builder/source-builder/{constants.js,deserializeUtil.js,serializeUtil.js,utils.js,xmlDefinition.js,xmlSchemaUtil.js,xmlUtil.js}`, plus the `util/` and `diagram-builder/util/` helpers they import
- Test: `NEW/test/js/designer/definition-builder/source-builder/{deserializeUtil,serializeUtil}.spec.js` (copied, AI/parameters/variables/model cases removed), `NEW/test/js/designer/definition-builder/source-builder/roundTrip.spec.js` (new)
- Test fixtures: `NEW/test/dependencies/` ← the four stock 7.3 definitions from `modules/apps/portal-workflow/portal-workflow-kaleo-runtime-impl/src/main/resources/META-INF/definitions/`, `SRC74/test/dependencies/*.xml`, `SRC74/test/js/designer/legacy/resources/*.xml`

**Interfaces:**
- Produces: `new DeserializeUtil(content: string)` with `.getElements(): Array<Node|Edge>` and `.getMetadata(): {description, name, version}`; `serializeDefinition(xmlNamespace, metadata, nodes, transitions): string`; `xmlNamespace` (7.3 values from Global Constraints). Signatures unchanged from 7.4.

Strip from `constants.js`, `serializeUtil.js`, `deserializeUtil.js`, `utils.js`, `xmlSchemaUtil.js` every branch for the non-goal elements in Global Constraints (and the `deserializeModel/Parameters/Variables`, `serializeModel/Parameters/Variables` code paths).

- [ ] **Step 1: Write `roundTrip.spec.js`**

For every XML in `test/dependencies/`: `const out = serializeDefinition(xmlNamespace, d.getMetadata(), nodes, edges)` from `new DeserializeUtil(xml).getElements()`, then assert `canonical(out)` equals `canonical(xml)`, where `canonical` (test helper in `NEW/test/utils/canonicalXML.js`) parses with `DOMParser`, drops `<metadata>`, whitespace-only text, comments and CDATA wrapping (keeps text), sorts attributes, and returns a nested `{tag, attrs, text, children}` object. Also assert `out` contains `liferay-workflow_7.3.0` and not `7.4.0`.
Named cases also asserted explicitly:
  - `roundTripsSameNameTransitions`: both `same-name-transitions` transitions present after round trip.
  - `roundTripsSpecialCharacters`: inline fixture with node name `بررسی & <تأیید>`, description `"quoted"`, Groovy script containing `]]>` → canonical equality.

- [ ] **Step 2:** Run `yarn test -- source-builder` in `NEW`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Copy and adapt the source-builder files as above.
- [ ] **Step 4: XSD check** — add `NEW/src/test/java/com/liferay/portal/workflow/kaleo/designer/web/internal/SerializedDefinitionXSDTest.java` (JUnit 4.12) that validates every file in `NEW/test/output/*.xml` against `definitions/liferay-workflow-definition_7_3_0.xsd` with `javax.xml.validation.SchemaFactory`; `roundTrip.spec.js` writes each `out` to `NEW/test/output/<fixture>.xml` (gitignored). Run `yarn test -- source-builder` then `../../../../gradlew test --tests *SerializedDefinitionXSDTest`. Expected: both PASS.
- [ ] **Step 5: Commit**

### Task 4: Detect XML the designer cannot represent

**Files:**
- Create: `NEW/JS/definition-builder/source-builder/unsupportedContent.js`
- Test: `NEW/test/js/designer/definition-builder/source-builder/unsupportedContent.spec.js`

**Interfaces:**
- Produces: `findUnsupportedContent(content: string): string[]` — returns sorted unique XPath-like paths (e.g. `task[name=review]/foo`) of elements/attributes present in `content` but absent after `serializeDefinition(...DeserializeUtil(content))`; empty array = fully supported. Implemented by comparing the Task 3 canonical forms (move `canonicalXML` from `test/utils` into `JS/definition-builder/source-builder/canonicalXML.js` and import it from both).

- [ ] **Step 1: Tests:** every fixture from Task 3 → `[]`; single-approver with an added `<task><foo>x</foo>` → `['task[name=review]/foo']`; with an added `<http-request>` node → non-empty.
- [ ] **Step 2:** Run, expect FAIL. **Step 3:** Implement. **Step 4:** Run, expect PASS. **Step 5:** Commit.

### Task 5: Canvas, palette and nodes

**Files:**
- Create (copy from `SRC74`, adapt): `NEW/JS/definition-builder/DefinitionBuilderContext.tsx`, `constants.ts`, `diagram-builder/DiagramBuilder.js`, `diagram-builder/DiagramBuilderContextProvider*`, `diagram-builder/components/nodes/**` (only the 8 node types), `diagram-builder/components/transitions/**`, `diagram-builder/components/shared-components/**`, `diagram-builder/util/{collisionDetection,getBezierEdgeCenter,insertNodeAt}.js`, `NEW/src/main/resources/META-INF/resources/designer/css/definition-builder/**`
- Test: copy `ConditionNode`, `ForkNode`, `JoinNode`, `JoinXorNode`, `state/{Start,End,State}Node`, `TaskNode`, `DiagramBuilder` specs; new `diagram-builder/deleteNode.spec.js`

**Interfaces:**
- Consumes: Task 3 `DeserializeUtil`, `serializeDefinition`.
- Produces: `DiagramBuilder` reading/writing `elements` in `DefinitionBuilderContext` (`{elements, setElements, ...}` as in 7.4). `DefinitionBuilderContext` drops the AI/MCP/statuses/functionActionExecutors/scope/accountEntryId fields.

Replace `DiagramBuilder.js`'s `retrieveDefinitionRequest(definitionName)` with reading the `content` prop. When elements have no positions, lay them out with `dagre` (top-to-bottom, `ranksep` 100, `nodesep` 80). Replace `useId` with a `useRef`-held counter id. Fix Clay prop mismatches as they surface in tests.

- [ ] **Step 1: Test `deletingNodeRemovesItsTransitions`** — load single-approver, delete `update`, assert no edge has `source`/`target` `update` and `serializeDefinition` output passes `findUnsupportedContent` with `[]`.
- [ ] **Step 2: Test `autoLayoutWhenNoMetadata`** — stock single-approver → every node has numeric `position.x/y`, no two equal.
- [ ] **Step 3:** Run, expect FAIL. **Step 4:** Port. **Step 5:** Run all specs from this task, expect PASS. **Step 6:** Commit.

### Task 6: Node settings sidebar

**Files:**
- Create (copy, adapt): `NEW/JS/definition-builder/diagram-builder/components/sidebar/**` except `sections/{ask-a-human,http-request,mcp-servers,model,parameters,service,variables}` and AI-only DefinitionInfo parts; `diagram-builder/util/{detectGroovyOrJavaScript,filterScriptOption,populateAssignmentsData,populateNotificationsData,toLocalDateTimeFormatted}.*`; `util/fetchUtil.ts` reduced to the role/user calls listed in Global Constraints
- Create: `NEW/JS/definition-builder/shared/components/CodeMirrorEditor.js` (modelled on `modules/apps/fragment/fragment-web/.../js/fragment-editor/CodeMirrorEditor.js`; props `{mode: 'groovy'|'javascript'|'xml', onChange(value: string), readOnly: boolean, value: string}`), `NEW/JS/definition-builder/util/helpers.js` (`uuidv4(): string`, `sub(template, ...args): string`, `escapeHTML(s): string`)
- Test: copy `populateAssignmentsData`, `populateNotificationsData`, `notifications/utils`, `BaseRole`, `HelpIcon`, `NodeInformationBaseSection`, `Sidebar`, `SidebarPanel` specs; `test/utils/userAccounts.js`, `test/mock/*`

**Interfaces:**
- Consumes: Task 5 context.
- Produces: `CodeMirrorEditor` (also used by Task 7 source view); `helpers.js`.

Replace `@liferay/object-js-components-web` `MultipleSelect` with `@clayui/multi-select` 3.8.0 and `CodeMirrorEditor` with the new one. Role lookups by external reference code become lookups by id; role-type filtering done client-side if `/roles?filter=roleType` is rejected by 7.3. Script content is always allowed.

- [ ] **Step 1:** Copy the specs, delete AI/ERC/account-role cases. Add `assignsRoleById` to `populateAssignmentsData.spec.js`: XML `<role><role-id>20</role-id></role>` → assignment with `roleId: 20` and no ERC field.
- [ ] **Step 2:** Run, expect FAIL. **Step 3:** Port. **Step 4:** Run all specs so far, expect PASS. **Step 5:** Commit.

### Task 7: Source view, toolbar, save/publish, read-only mode

**Files:**
- Create (copy, adapt): `NEW/JS/definition-builder/source-builder/SourceBuilder.js`, `shared/components/toolbar/{UpperToolbar,…}.js`, `DefinitionBuilder.js` (real one, replacing the stub)
- Create: `NEW/JS/definition-builder/util/submitDefinition.js`, `shared/components/TranslationSelector.js`
- Test: `NEW/test/js/designer/definition-builder/{DefinitionBuilder,shared/components/toolbar/UpperToolbar}.js` (copied, adapted), new `util/submitDefinition.spec.js`, new `readOnlyUnsupported.spec.js`

**Interfaces:**
- Consumes: Task 2 props contract; Task 4 `findUnsupportedContent`; Task 6 `CodeMirrorEditor`.
- Produces: `submitDefinition({content: string, name: string, portletNamespace: string, translations: {[languageId: string]: string}, url: string}): void` — builds a `<form method="post">` with inputs `${portletNamespace}name`, `${portletNamespace}content`, `${portletNamespace}title_${languageId}` per translation, appends to `document.body`, submits. Matches `SaveWorkflowDefinitionMVCActionCommand` / `DeployWorkflowDefinitionMVCActionCommand` (`LocalizationUtil.getLocalizationMap(actionRequest, "title")`, `ParamUtil.getString(actionRequest, "content"|"name")`).

UpperToolbar: Save → `submitDefinition({url: saveURL, …})`, Publish/Update → `publishURL`; drop the version-history/revision panel (7.3 has its own page). `TranslationSelector`: Clay dropdown of `languageIds`/`displayNames` with flag icon, editing `translations[languageId]`. On load, `findUnsupportedContent(content)` non-empty → diagram read-only, source view forced editable, Clay `Alert` (warning) listing the paths, Save/Publish submit the source text verbatim.

- [ ] **Step 1: Tests**
  - `submitDefinition.spec.js`: posts to `url` with exactly `_ns_name`, `_ns_content`, `_ns_title_en_US`, `_ns_title_fa_IR` for `portletNamespace: '_ns_'`.
  - `readOnlyUnsupported.spec.js`: content with `<foo>` → diagram nodes not draggable, alert text contains `task[name=review]/foo`, Save submits the original content byte-for-byte.
  - `invalidSourceKeepsText` (in `DefinitionBuilder` spec): type `<workflow-definition><state>` in source, switch to diagram → error alert shown, source text unchanged, previous diagram elements unchanged.
- [ ] **Step 2:** Run, expect FAIL. **Step 3:** Implement. **Step 4:** `yarn test` (whole module), expect PASS. **Step 5:** Commit.

### Task 8: Final mount, language keys, end-to-end check

**Files:**
- Modify: `WEB/src/main/resources/META-INF/resources/definition/edit_workflow_definition.jsp` — remove the ACE editor fieldset, upload link and the `aui-ace-editor` script; mount `DefinitionBuilder` with the Task 2 props: `content` = existing `content` variable, `definitionName` = `name` (null for new), `version`, `title`, `translations` from `workflowDefinition.getTitleMap()` (empty map for new), `languageIds`/`displayNames` from `LanguageUtil.getAvailableLocales()`, `defaultLanguageId`, `isView` = false, `portletNamespace` = `liferayPortletResponse.getNamespace()`, `saveURL` = `saveWorkflowDefinitionURL`, `publishURL` = `deployWorkflowDefinitionURL`. Keep the info bar, info side panel and error messages.
- Modify: `modules/apps/portal-workflow/portal-workflow-lang/src/main/resources/content/Language.properties` — add every key `Liferay.Language.get('…')` in `NEW/JS` that the file lacks (copy English text from 7.4's `portal-workflow-lang`).
- Modify: `NEW/JS` — the source view gets an "Import a file" action (file input `accept="application/xml"` loading into the source editor), replacing the removed upload link.

- [ ] **Step 1: Find missing keys** — script listing keys in `NEW/JS` not present in `Language.properties`; add them. Re-run; expected: empty list.
- [ ] **Step 2:** Deploy `NEW`, `WEB`, `portal-workflow-lang` (`../../../../gradlew deploy` in each). Expected: `BUILD SUCCESSFUL`, bundles STARTED.
- [ ] **Step 3: Manual — new workflow:** Process Builder → Add; build created(start) → review(task, role Portal Content Reviewer) → approved(end), review –reject→ update(task, asset creator) –resubmit→ review; add an email notification on review; title in en_US and fa_IR; Publish. Expected: published, listed, XML view shows `liferay-workflow_7.3.0`.
- [ ] **Step 4: Manual — run it:** assign it to Blogs Entry, post a blog as a non-admin, reject, resubmit, approve. Expected: blog ends Approved; notification visible.
- [ ] **Step 5: Manual — existing definitions:** open each of the four stock definitions, Save as draft without changes. Expected: diagrams laid out, no warning, no error.
- [ ] **Step 6: Manual — server rejection:** clear the title and Publish. Expected: "please-add-a-workflow-title-before-publishing" message; the editor reopens with the edited definition, not the old one.
- [ ] **Step 7: Commit**