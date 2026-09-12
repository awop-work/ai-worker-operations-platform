# AWOP-03-03-R2: PR #7 Clarifying Result ingress・直列化修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.2、`requirements/07-conflict-and-gates.md` 10.2
- 対応AC：AWOP-03-03のSupervisor提案保存、未解決Clarifying Gate、遅延Result否定、Supervisor Mock Integration
- 関連親チケット：AWOP-03-03
- 依存：AWOP-03-03-D0、AWOP-03-03-D1、AWOP-03-03-R1

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch：`coordination/awop-03-03`
- Review対象Head：`7a07d570fe190115dee42e4aee2b77b3ded497e2`
- Review：Control Plane PR #7、Review ID `5183976533`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| `CLARIFYING_PROPOSAL`が永続化されずDraft Gateを迂回できる | 必須修正 | REQ-03-06 6.1〜6.2、親TicketのSupervisor提案保存と未解決Gate | validated Resultを必須のserver-owned ingressからOPEN Questionとして保存する |
| Question作成とDraft遷移が同じ直列化境界にない | 必須修正 | REQ-03-06 6.1〜6.2、D0/D1の状態・Version・遅延Result AC | Request state/versionをCASまたは同等の直列化境界で検査し競合を拒否する |
| D0/D1 Integrationがrequired CIで実行されない | 必須修正 | 親Ticket、D0、D1の検証条件 | 専用PostgreSQL GateをCIへ追加し0 skipを検査する |

## 目的

SupervisorのClarifying Resultを現在Requestの状態とVersionへ結び付けて永続化し、Question作成とContract Draft遷移を競合しても不変条件を破らない同一の直列化規則へ接続する。

## 対象

- [x] validated `CLARIFYING_PROPOSAL`を`ClarifyingQuestionRepository`へ必ず保存する
- [x] Clarifying ingress portをResult受入境界で必須にし、未構成時はfail-closedにする
- [x] dispatch時Request versionと受信時current state/versionを照合して遅延Resultを拒否する
- [x] Question作成を`CLARIFYING`状態と期待Request versionに限定する
- [x] Question作成と`CLARIFYING -> CONTRACT_DRAFT`の未解決判定をCAS、Serializable transaction、または同等の直列化境界で競合安全にする
- [x] AWOP-03-03の専用Database／Supervisor Integrationをrequired CIで非skip実行する

## 対象外

- Requester Approval、画面、Runner、Map、Human Gate、Cancel
- 会話Rule Engine、新しいQueue、別のDraft lifecycle
- 既存Migrationの変更

## 受け入れ条件

- [x] `CLARIFYING_PROPOSAL`受信後にOPEN Questionが保存され、そのRequestのDraft保存が拒否される
- [x] 非`CLARIFYING`状態または古いRequest versionからQuestionを作成できない
- [x] Question作成とDraft遷移が競合しても、`CONTRACT_DRAFT`とOPEN Questionが同時成立しない
- [x] 遅延Clarifying Resultが現在状態やVersionを巻き戻さない
- [x] ingress未構成時にClarifying Resultを成功扱いしない
- [x] required CI Gateが対象Testを1件以上実行し、fail／cancel／skip／todoが0であることを検査する

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/persistence/clarifying-question-repository.ts`
- `src/control-server/persistence/request-repository.ts`
- `src/control-server/persistence/contract-draft/contract-draft-repository.ts`（同一直列化境界への最小接続だけ）
- `tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts`
- `tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts`
- `tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts`
- `tests/integration/awop-03-03-D0-clarifying-state-guard.test.ts`
- `tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts`
- `tests/integration/awop-03-03-R2-clarifying-ingress-serialization.test.ts`（必要なら新規）
- `.github/workflows/ci.yml`

上記以外のApplication Source、Schema、既存Migration、他PRのbranch、仕様RepositoryのTicket状態は変更しない。追加Pathが不可欠な場合は実装を広げず`partial` Reportで返す。

## Validation

- 対象Unit Test
- 専用PostgreSQL Integration：Clarifying Result保存、Draft block、非CLARIFYING／stale version拒否、Question対Draft競合
- Prisma validate／generate（Schemaを変更しないことも確認する）
- 対象Typecheck／Lint／Build
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #7 CIを正本とする

## 継続Attempt向けCoordinator検証証拠（2026-09-12）

- Control Plane PR #7へcommit `3af94f4b5e78f1e12ff00123cf2cfd44ae5fb6a4`までpush済み。
- 更新後CI run `34665990541`のrequired `check`は成功した。
- `Run mandatory AWOP-03-03 D0/D1/R2 database integration gate`は5件を実行し、pass 5、fail 0、cancelled 0、skipped 0、todo 0を確認した。

## Coordinator Acceptance（2026-09-12）

attempt-02〜05のReport、PR #7の実差分、受け入れ条件、更新後CIを突合した。validated `CLARIFYING_PROPOSAL`をserver-owned ingressからOPEN Questionとして保存し、Project、requester、Request state/versionを再検査する。Question作成はRequest rowのCASでversionを進めるため、Contract Draft保存との競合では片側だけが成立する。未構成ingress、非`CLARIFYING`、古いversion、scope不一致はいずれも副作用なく拒否する。

対象Unit 25/25、Prisma validate／generate、Typecheck、ESLint、compiled build、`git diff --check`が成功した。Control Plane PR #7のHead `3af94f4b5e78f1e12ff00123cf2cfd44ae5fb6a4`に対するCI run `34665990541`も成功し、専用PostgreSQL gateは5/5、fail／cancelled／skipped／todo 0だった。
