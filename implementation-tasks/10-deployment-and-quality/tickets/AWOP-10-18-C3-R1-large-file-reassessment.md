# AWOP-10-18-C3-R1: 残存肥大Fileの再監査

- 状態：DONE
- 優先度：P1
- 見積もり：1.5人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3、AWOP-10-18-C3-F1、AWOP-10-18-C3-F2、AWOP-10-18-C3-F3、AWOP-10-18-C3-F4、AWOP-10-18-C3-F4-R1
- 対応要件：なし（Repository保守性の再監査）
- 依存：AWOP-10-18-C3、C3-F1〜F4-R1の受入済みSnapshot

## 目的

F1〜F4-R1完了後の現行Snapshotで、なお残る肥大Fileを全件再計測し、行数だけの形式的な分割を避けながら、保守性を損なう責務混在だけを実装Follow-upへ切り出せる状態にする。前回C3監査の分類をそのまま再利用せず、現在の実際の差分・呼出し経路・生成経路を根拠に再判定する。

## Write Scope

- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R1/`

## 対象

- [x] Git管理下の追跡対象について、Source、Test、Script、設定、Document、Migration、lockfileを含む現行の行数・byte数を再計測する
- [x] 500行以上の全File、1,000行以上の全File、`check:file-size`が警告するFileを、責務、Data所有者、信頼境界、生成／正本性、Caller、実行経路、要件／Ticket対応へ一件ずつ対応付ける
- [x] Source／Testで800行以上のFileは、独立した責務・変更理由・Test境界の有無を確認し、1,000行以上は現状維持の理由または具体的な分割Follow-upを必ず示す
- [x] `package-lock.json`、Prisma Migration、`EXECUTION_ORDER.md`など、機械生成・履歴／正本性を持つFileは、分割・削除の可否を専用の根拠で判定する
- [x] 分割候補ごとに、公開Contract、Security境界、依存、非重複Write Scope、局所Validationを実装Ticket粒度で提案する
- [x] import-onlyの入口、単なる再Export、重複設定、到達不能な一時Fileが残っていないかを、参照と実行経路から確認する

## 対象外

- Product Source、Test、設定、Migration、Document、正式Ticket、既存Summaryの削除・分割・書換え
- 行数だけを理由にした公開Contract、Schema、認証・認可、Runner安全境界、Migration、Test意味の変更
- `implementation-tasks/runtime`、Git履歴、外部Service、依存Package、Secret／Credentialの変更
- 監査結果を根拠にした実装作業（実装は別の正式Follow-up Ticketへ分離する）

## 受け入れ条件

- [x] 現行Snapshotの500行以上の追跡Text Fileと、file-size checker警告対象が漏れなく列挙されている
- [x] 1,000行以上の全Fileについて、現状維持・生成／正本・分割・削除候補の判定が、行数以外のEvidenceとともに記録されている
- [x] Source／Testの分割候補に、独立責務、Data所有者、信頼境界、Caller／Test境界、公開Contract維持方針が記録されている
- [x] 設定・Document・Migration・lockfile・生成／正本Fileを、Sourceと同じ基準で機械的に分割していない
- [x] 実行経路に接続しない重複Fileまたはimport-only入口が見つかった場合、参照元、削除影響、必要な別Ticket Scopeが明記されている。見つからない場合も確認Evidenceがある
- [x] Summaryに、次に作成すべき実装Follow-upの非重複Path、依存、局所Validation、優先順位が記録されている
- [x] Product挙動、公開Contract、Security境界、Schema、Migration、外部接続に変更がない
- [x] Write Scope外の差分がない

## 検証

- [x] `git ls-files`とText判定による行数・byte数の再計測
- [x] `rg`によるimport／export／CallerとPackage／CI／tsconfig経路の突合
- [x] `check:file-size`警告対象との突合
- [x] `git diff --check`

## 実装メモ

前回C3およびF1〜F4-R1の判定は参考情報に留め、現行Snapshotの実差分を確認する。500行未満でも責務混在が明確なら候補に含め、1,000行超でも単一の不変条件・正本性・生成境界を守るため分割しない場合は、その理由と検証経路を具体的に残す。不要性が確認できないFileは削除候補にしない。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Snapshot：`8063c31 chore: complete test entrypoint cleanup`
- 起点：利用者から「まだ肥大化しているファイルがある」と追加指摘があり、完了済みC3へ実装Scopeを直接追加せず、現行Snapshotの再監査を先行する

## Coordinator受入確認

- Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R1/attempt-01/coordination-report.json` とSummary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R1/20260904T060744Z-worker-1.md`を確認し、`_collect AWOP-10-18-C3-R1`を実行した。
- Reportの`changed_paths`は本TicketのWrite ScopeにあるSummary 1件だけで、Product Source、Test、設定、Migration、Document、runtimeに変更はない。
- 追跡1,430件・Text 1,430件、500行以上94件、1,000行以上6件を全件台帳化し、`check:file-size`の既存WARN 2件、failure 0、read-errors 0を確認した。
- 1,000行以上のうち、Credential lifecycle、Transport Session、Invite lifecycleは単一Facade／状態機械／Transaction境界として現状維持、`macos-d3-host-runner.ts`はbundle verificationとbroker／cleanupの分割候補と判定した。Draft ingress inputのpayload／message parser分離も別候補として記録した。
- import-only root、到達不能な一時File、未接続の大規模対象、不要な再Exportは検出されなかった。既存の生成／正本Fileは手動分割せず根拠を記録した。
- Worker Validation：行数・byte再計測、import／export／CallerとPackage／CI／tsconfig突合、`npm run check:file-size`、`git diff --check`、Summary台帳Path突合がすべて成功した。
