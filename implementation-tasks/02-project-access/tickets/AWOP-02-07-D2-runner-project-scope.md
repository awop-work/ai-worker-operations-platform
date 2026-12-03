# AWOP-02-07-D2: Runner Project Scope入口

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/05-local-runner.md` 8.1、8.6、8.7
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-02-07
- 依存：AWOP-02-07-D0、AWOP-02-07-D1、AWOP-02-03-D1、Runner Principal／Binding契約

## 目的

05側が検証済みとして渡すRunner PrincipalからOwner、Runner、Project／Repository Binding、Membership、対象Record ProjectをD0へ接続する。

## Write Scope

- `src/control-server/authorization/project-scope-runner.ts`
- `tests/unit/project-scope-runner.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-07-D2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Credential Store、Keychain、Pairing、Transport、Runner process、Binding CRUDは変更しない。

## 受け入れ条件

- [x] Credentialの値を受け取らず、検証済みOwner／Runner／Binding／Sessionの現在性をServer側Readで確認する
- [x] Owner Membership、有限Operation、対象Record Projectを同じ判定で検査する
- [x] 失効Credential／Session、Binding不一致、別Owner偽装、別Project権限混入、Record越境を副作用なく拒否する
- [x] Browser入口と同じ外部非開示結果を使う

## 検証

- [x] 合成PrincipalによるOwner／Runner／Binding／Membership／Operation／Record差替えのUnit Test
- [x] 失効、旧Session、Restore Generation、別Project混入、Credential非記録の否定Test
- [x] `npm run lint`、`npm run typecheck`、`git diff --check`

## 実装停止条件

AWOP-05-03／05-05／05-07が提供する検証済みRunner Principal、Credential失効、Session、Binding Read契約が確定するまで開始しない。

## Coordinator開始ゲート（2026-09-01）

- AWOP-02-07-D0、AWOP-02-07-D1、AWOP-02-03-D1、AWOP-05-02-C2、AWOP-05-07はDONEを確認済み。
- AWOP-05-03-D2とAWOP-05-05-C0は正式受入前であり、Credential／Session境界契約は未成立。D2はこれらが提供する検証済みPrincipal／失効状態のRead結果だけを消費し、Credential値・Keychain・Transportを扱わない。公開factoryでPrincipalをmintしたり、D2側でCredential検証を代替したりしない。
- AWOP-05-03-D3の実macOS Evidence待ちは本Ticketの依存ではなく、D2の開始を妨げない。
- Group：`AWOP-02-07`、Integration target：`main`、Group Branch：`coordination/awop-02-07`、所有者：Coordinator、Base commit：`origin/main`の確認済み先頭。
- 実装は専用Group Branch上で行い、変更Scopeは本TicketのWrite Scopeに限定する。`package.json`、共有tsconfig、Schema／Migration、05側実装は変更しない。

## Coordinator受入Evidence（2026-09-03）

- `src/control-server/authorization/project-scope-runner.ts`、`tests/unit/project-scope-runner.test.ts`、本Ticket用SummaryをWrite Scopeと突合し、Scope外のProduct／Schema／設定変更がないことを確認した。実装はmainへ取り込まれた`17d379f`以降変更されていない。
- AWOP-02-07-D0、D1、AWOP-02-03-D1、AWOP-05-03-D2、AWOP-05-05-C0、AWOP-05-05、AWOP-05-07の必要契約・依存が`DONE`であることを確認した。AWOP-05-03-D3の実macOS Evidenceは本Ticketの開始・受入条件ではない。
- `JITI_TSCONFIG_PATHS=true node --env-file-if-exists=.env node_modules/jiti/lib/jiti-cli.mjs tests/unit/project-scope-runner.test.ts`を再実行し、6 PASS、0 FAIL、0 SKIPを確認した。対象ESLintと`git diff --check`も成功した。
- Worker Summaryに記録された`npm run lint`、`npm run typecheck`の成功結果と、今回の実差分・局所Validationを突合した。Repository全体回帰はValidation ownershipに従い統合Gate／PR CIへ委譲する。

## Coordinatorレビュー再実行メモ（2026-09-01）

PR #63の指摘により、公開factoryから任意のRunner Principalをmintする構造は受け入れない。D2は05側の検証済みopaque capabilityまたはverifier結果をconsumeする境界だけを持ち、Credential値・Keychain・Transportの検証を代替実装しない。構造コピーと公開API経由の偽造、Credential失効後の既存Principal利用を拒否するTestを追加する。05側契約が未受入の間は最終`DONE`判定を行わない。
