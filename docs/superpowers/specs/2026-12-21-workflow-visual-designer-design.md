# Visual workflow designer for 7.3 Process Builder — design

Date: 2026-12-21 · Branch: `sain-7.3.x`

## Intent

Admins edit workflow definitions in Control Panel → Workflow → Process Builder.
Today that page (`portal-workflow-web`, `definition/edit_workflow_definition.jsp`)
is an XML code editor (`aui-ace-editor`) plus an XML file upload. We want the
visual designer Liferay ships in 7.4 ("Edit Workflow Definition"): a canvas
with nodes and labeled transitions, a node palette on the right, a per-node
settings sidebar, and a `<>` toggle to the XML source. Users should be able to
build and change a complete workflow without writing XML.

We port the 7.4 designer rather than writing one. Its source is at
`C:\Liferay\lfr4\liferay-portal\modules\dxp\apps\portal-workflow\portal-workflow-kaleo-designer-web`
(7.4.13 u156). Files there are dual-licensed
`LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06`; we use them
under LGPL and keep the SPDX headers.

## Goals

- The Process Builder "new" and "edit" pages open the visual designer.
- Full node settings, as in 7.4, limited to what the 7.3 engine supports:
  - Node types: start, end, state, task, condition, fork, join, join-xor.
  - Per node: name, description, actions (scripts, Groovy), notifications
    (templates, recipients, notification types), assignments (role, role type,
    user, asset creator, resource actions, scripted), timers (with timer
    actions, notifications and reassignments).
  - Transitions: name and default flag.
- Source view (`<>`) shows and edits the XML; switching views keeps changes
  both ways. Importing an XML file stays possible (the 7.3 page has it today).
- Save as draft and Publish work as they do now; the definition list,
  version history and permissions are unchanged.
- **Round trip is lossless**: every definition 7.3 can run today (the stock
  ones in `portal-workflow-kaleo-runtime-impl/.../META-INF/definitions/` and
  any made with the designer) opens in the designer, shows correctly, and
  saves back with the same meaning.

## Non-goals

- 7.4-only features the 7.3 engine cannot run: AI nodes (ai-decision,
  ask-a-human, ai-hub-agent, LLM, RAG, MCP), HTTP request, java-delegate,
  labels, status, role/user external reference codes, account roles, AI Hub
  scope. None of these may appear in the palette or the sidebar.
- The legacy AlloyUI designer (`js/legacy/`) and Kaleo Forms integration.
- The 7.4 designer's own portlet, control panel entry and MVC action
  commands: the designer lives inside the existing Process Builder page.
- Upgrading React or Clay for the whole portal.

## Anti-goals (a failure even if it "works")

- Opening and saving a definition silently drops or changes XML the designer
  does not understand (scripts, custom recipients, timers, CDATA content).
- Offering something in the UI that 7.3 rejects at publish time or ignores
  at run time.
- Breaking existing published workflows or the upgrade path to 7.4.

## Constraints (checked in both repos)

- **XML schema**: 7.3 has `definitions/liferay-workflow-definition_7_3_0.xsd`;
  the 7.4 serializer writes `7_4_0`. Output must declare and validate against
  `7_3_0`. The 7.4 XSD adds only the elements listed under Non-goals.
- **React 16.12.0** in 7.3 (`frontend-js-react-web`), 18.2 in 7.4. The only
  React 18 API used is `useId` (`sidebar/SidebarPanel.js`).
- **Clay**: 7.3 has 3.2–3.12 (`@clayui/form` 3.12, `button` 3.5,
  `autocomplete` 3.2, `data-provider` 3.3.5, `multi-select` 3.8); 7.4 uses
  3.167. Expect prop/API differences.
- **Not in 7.3**: `react-flow-renderer` 9.7.0, `dagre` 0.8.2 (bundle them in
  the new module); `@liferay/object-js-components-web` (`MultipleSelect`,
  `CodeMirrorEditor`); `TranslationAdminSelector`; `uuidv4`, `sub`,
  `escapeHTML`, `localStorage` from `frontend-js-web` (7.3 exports only
  `fetch` and `openToast` of the ones used).
- **REST**: 7.3 `headless-admin-workflow` has `workflow-definitions/save` and
  `/deploy`, but its `WorkflowDefinition` has only `active, content,
  description, name, title, version` (no `title_i18n`). The current 7.3 page
  saves a localized title through its portlet actions
  (`/portal_workflow/save_workflow_definition`,
  `/portal_workflow/deploy_workflow_definition`).
- **Users/roles REST in 7.3**: `/roles`, `/roles/{id}`, `/user-accounts`,
  `/user-accounts/{id}` exist; `by-external-reference-code` and
  `accounts/{id}/account-roles` do not.
- 7.3 has a CodeMirror 5 React editor in
  `modules/apps/fragment/fragment-web/.../js/fragment-editor/CodeMirrorEditor.js`.

## Approaches considered

1. **Port the 7.4 React designer (chosen).** It is the screen the user asked
   for and already has XML↔diagram conversion (`source-builder/`, ~3.2k lines)
   and the full settings sidebar (~9.9k lines). Cost is adapting it to older
   React/Clay and removing 7.4-only features.
2. Port the legacy AlloyUI designer (`js/legacy/`, ~7.3k lines). Runs on 7.3
   almost unchanged, but it looks like the old 7.3 DXP designer, not the
   screenshot. Rejected.
3. Build a new designer on `aui-diagram-builder` (in 7.3). Most work, no
   reuse. Rejected.

Scope chosen by the user: everything (option "C"), including script editing.

## Decided by the user

- The new code lives in `modules/apps`, laid out like 7.4.
- Production is a CE build; the DXP designer is not deployed anywhere.
- No client definitions to test against: the feature is ours, and people will
  use it the way we design it. The target is "like 7.4".

## Decisions (calls made in design; the user may override)

- **Where the code goes**: a new module
  `modules/apps/portal-workflow/portal-workflow-kaleo-designer-web`, same
  module name, bundle symbolic name and npm name as 7.4
  (`com.liferay.portal.workflow.kaleo.designer.web`,
  `portal-workflow-kaleo-designer-web`), keeping the 7.4 folder layout under
  `META-INF/resources/designer/js/` so later diffs against upstream stay easy.
  `portal-workflow-web`'s `edit_workflow_definition.jsp` mounts it with
  `<react:component module="{DefinitionBuilder} from portal-workflow-kaleo-designer-web">`,
  replacing the ACE editor block. Props are computed in that JSP or its
  display context (locales, title map, definition name/version, read-only).
  The definition list, version history and actions stay in
  `portal-workflow-web`; we do not port 7.4's takeover of the whole Workflows
  tab (its `KaleoDesignerWorkflowPortletTab`, portlet and list pages).
- **The old 7.3 DXP designer** at
  `modules/dxp/apps/portal-workflow/portal-workflow-kaleo-designer-web`
  (AlloyUI, Liferay Enterprise Subscription License, not deployed) is
  deleted. It has the same bundle and npm names as the new module, and its
  Workflows tab (`service.ranking` 100) would hide the new designer if it
  were ever built. **No code is copied from it**: its license does not allow
  use in our CE build. All ported code comes from the 7.4 module (LGPL).
- **Saving goes through the existing 7.3 portlet actions**, not the REST
  `save`/`deploy` endpoints, because 7.3 REST cannot carry translated titles
  and the current page can. The designer's `saveDefinitionRequest` /
  `publishDefinitionRequest` are swapped for calls to those action URLs
  (passed in as props); error messages map to the existing
  `WorkflowDefinitionFileException` / `WorkflowDefinitionTitleException`
  texts.
- **Title translations**: keep the language selector, built from Clay in
  place of `TranslationAdminSelector`.
- **Script editor**: copy 7.3 fragment-web's CodeMirror component into the
  new module (Groovy/JavaScript/XML modes) in place of `CodeMirrorEditor`.
- **`MultipleSelect`**: replace with 7.3 `@clayui/multi-select`.
- **Missing helpers**: small local `uuidv4`/`sub`/`escapeHTML` utilities, or
  the `Liferay.Util` globals 7.3 already has.
- **`useId`**: replace with a stable id from `useRef` + a counter.
- **Script permission check** (`allowScriptContentToBeExecutedOrIncluded`,
  7.4 script-management config): not in 7.3; scripts are always allowed, as
  in the current XML editor.
- **Unsupported elements**: remove their node types, sidebar sections and
  serializer/deserializer branches.
- **XML the designer cannot represent** (only possible from hand-written or
  imported XML): when deserializing finds an element or attribute it does
  not model, the definition opens with the diagram **read-only** and a
  warning naming what was found; editing and saving happen in the source
  view only. Nothing is ever rebuilt from the diagram for such a definition,
  so nothing is lost. (Carrying unknown XML through the diagram was
  considered and rejected as a large extra layer for a rare case.)
- **Positions**: definitions without `<metadata>` node positions (all stock
  7.3 ones) are laid out automatically with `dagre`, as 7.4 does.
- **Java**: only what the mount needs (display context for props, language
  keys). 7.4 Java uses `jakarta.*`; anything taken from it is rewritten to
  the `javax.*` APIs 7.3 uses.

## Testing

- Port the 7.4 Jest tests for `source-builder` (serialize/deserialize).
- Round-trip test: each stock 7.3 definition (and the XML fixtures from the
  7.4 module's tests that use only 7.3 features) → deserialize → serialize →
  validate against `7_3_0` XSD. "Same meaning" = after parsing both XML
  documents and ignoring whitespace, CDATA wrapping, attribute order and
  `<metadata>`, the node set, each node's settings and the transitions are
  equal.
- Unknown-XML test: a definition with an element the designer does not
  model opens read-only and saves byte-for-byte from the source view.
- Manual: create Single Approver from scratch in the designer, publish,
  assign to Blogs, run approve/reject/resubmit end to end.

## Left to the builder

- The exact Clay fixes per component.
- Gradle/npm wiring for the new module (`package.json` with
  `react-flow-renderer`, `dagre`, `codemirror`; `bnd.bnd`; `build.gradle`)
  following 7.3 module conventions.
- Language keys: copy the ones the designer uses that 7.3's `portal-workflow-lang`
  lacks.
- CSS port (`designer/css/definition-builder`) to the 7.3 Clay/Atlas theme.
- Converting `.ts`/`.tsx` files to JS if the 7.3 npm toolchain cannot build
  TypeScript.
- Whether 7.3 `/roles` supports the `roleType` filtering the role pickers
  use; if not, filter on the client.
- Keeping or dropping the 7.4 revision-history panel inside the designer
  (7.3 already has version history on its own page).
