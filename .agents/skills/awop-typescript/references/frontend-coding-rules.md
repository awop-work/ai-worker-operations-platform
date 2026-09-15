# Frontend Coding Rules

この文書は、提供された「コーディングルール的なもの」のFrontend節をTypeScript／Next.js向けにSkill化した規約である。元資料の責務分離を正本とし、TypeScript固有の補足は「言語向け補足」として区別する。

## 適用順位

1. System Requirements、Formal Ticket、確定ADR
2. 所有Repositoryの `AGENTS.md`、既存公開Contract、現在の設定
3. このCoding Rule
4. 一般的なTypeScript／React慣例

要件に反するStyle統一は行わない。レビューでは、要件違反・実装欠陥・安全性の問題とStyleだけの指摘を区別する。

## 1. 命名

### Directory

- URLになるroute directoryは意図したPage URLに合わせる。
- route以外のdirectoryは `kebab-case` を基本とする。
- domain／feature directoryは技術名ではなく機能・責務を表す名前にする。

### File

- React Component: `UpperPascalCase.tsx`
- Hook、logic、service、action、helper: `kebab-case.ts` / 必要時 `kebab-case.tsx`
- Component名とComponent file名を一致させる。

### Symbol

- function、variable、parameter: `lowerCamelCase`
- Component、type、interface、class: `UpperPascalCase`
- importはRepositoryで設定されたaliasを優先し、architecture境界を跨ぐ深い相対importを作らない。

## 2. Directory責務

### `app`

Routingとroute-level compositionを所有する。

- `page.tsx`、`layout.tsx`、metadata、loading/errorなどroute責務を置く。
- reusableなdomain logic、shared API client、feature内部Componentを置かない。
- PageはServer Componentをdefaultとする。
- 小さなinteractive部分のためにPage全体をClient Componentへしない。

### `feature`

Domain固有のComponent、Hook、Reader、Writer、mapper、schema、typeを集約する。

- system全体で使うUIやlogicを置かない。
- 別featureのinternal fileへ直接依存しない。真に共有する責務はshared boundaryへ移す。

### `components`

System全体で再利用するUIを置く。domain判断やdomain固有API通信を持たせない。

### `helper`

System全体で再利用するsupport logicを置く。

- `helper/lib`: 外部library、SDK、framework facilityに依存するhelper
- `helper/util`: 明示inputに対して副作用を伴わないlogic

Repositoryで既に別のdirectory構成が確定している場合は、その構成を優先し、本節の責務原則だけを適用する。

## 3. Server / Client Component境界

- React Server Componentをdefaultとする。
- `page.tsx` に便宜的な `'use client'` を置かない。
- Client Componentは必要な境界だけへ局所化する。

`'use client'` が妥当なのは主に以下である。

- `useState`、`useEffect`、`useRef` 等のclient Hook
- browser event handler
- `window`、`document`、`localStorage` 等のbrowser API
- client runtime専用dependency

Reviewでは、Client Componentからserver-only moduleをimportしていないか、RSCで取得できるdataを理由なく`useEffect` fetchへ移していないかを確認する。

## 4. Component責務

- Componentは説明可能な1つのUI責務を持つ。
- data取得、domain判断、render、form state、無関係なevent処理が絡み始めたら責務で分割する。
- 行数だけを分割基準にしない。
- Component／Hook内にAPI通信logicを書かない。
- shared UIへdomain変換やworkflow判断を持ち込まない。
- Pageの主要content containerは構造上妥当なら `<main>` を優先する。
- layout目的の `<br>` を避ける。

## 5. Reader / Writer分離

### Reader: `service`

GET/read系はservice／Reader boundaryへ置く。

serviceは次を担当する。

- server-side read request
- response shapeの検証・安全な解釈
- transport namingからFrontend modelへの変換
- typed dataの返却
- browser bundleへ入れてはいけないmoduleでは `import 'server-only';` を先頭に置く

### Writer: `actions`

POST／PUT／PATCH／DELETE等の更新系はactions／Writer boundaryへ置く。

Writerは次を担当する。

- typed/validated inputの受取
- state-changing request／Server Action
- transport errorからApplication error contractへの変換
- caller向けstable resultの返却

Component、Hook、shared UIから直接 `fetch` / API clientを呼ばない。

## 6. Transport DTOと正規化

Backend transportとFrontend modelを分ける。

- request／response contractを明示する。
- Backendが `snake_case` の場合、service boundaryで `lowerCamelCase` へ正規化する。
- transport namingをComponentまで漏らさない。
- ad-hoc mappingを複数Componentへ重複させない。

例:

```ts
type TaskResponseDto = {
  task_id: string;
  created_at: string;
};

type Task = {
  taskId: string;
  createdAt: string;
};
```

## 7. Type Safety

- production codeで `any` を使わない。
- trustできない値は `unknown` とし、validate／narrowしてから使う。
- runtime検証なしの `as SomeType` で外部入力を信用しない。
- service、action、public feature API、shared helper等のarchitecture boundaryではinput/output typeを明示する。
- local variableは安全で明確なら型推論を使ってよい。

## 8. Lint

- ESLintを使用する。
- lintを通すための広域disableをしない。
- 必要なdisableは最小scopeに限定し理由を残す。
- formatterはRepository既存設定を正本とし、別policyを追加しない。

## 9. Dependency Rules

- feature internalをencapsulateする。
- feature間cycleを作らない。
- shared layerからconcrete feature internalへ依存しない。
- UI primitiveにdomain workflowを持たせない。
- browser codeからserver-only moduleをimportしない。
- API／transport clientをpresentationへ漏らさない。

## 10. 実装時チェック

1. 所有feature／domainを特定したか。
2. `app`、`feature`、sharedのどこが責務Ownerか決めたか。
3. RSC defaultを維持し、client boundaryを必要範囲へ限定したか。
4. GET/readをservice、mutationをactionsへ分離したか。
5. transport dataをboundaryで正規化したか。
6. Component／Hookから通信logicを排除したか。
7. `any`を使わず、外部入力をruntimeで検証したか。
8. Repository／Ticketが求めるlint、typecheck、testを実行したか。

## 11. Review時チェック

- 要件・Ticketを満たし、helperだけでなく必要なproduction pathへ接続されているか。
- 責務が正しいdirectory／layerに置かれているか。
- RSC／Client境界が過剰に広がっていないか。
- Reader／Writer分離とserver-only境界が維持されているか。
- DTOとFrontend modelが混同されていないか。
- `any`、unchecked cast、untrusted inputの通過がないか。
- domain／feature間の不要な相互依存やcycleがないか。

Styleだけの代替案、任意のcomponent分割、要件にない追加CI gateは、具体的な欠陥がない限りblockerにしない。

## 言語向け補足の出典区分

`unknown`＋narrowing、server-only module、DTO分離、Client boundary局所化、architecture boundaryの明示型は、元資料の意図をTypeScript／Next.jsへ移植した補足である。元資料そのものがこれらのTypeScript APIを明記していたとは扱わない。
