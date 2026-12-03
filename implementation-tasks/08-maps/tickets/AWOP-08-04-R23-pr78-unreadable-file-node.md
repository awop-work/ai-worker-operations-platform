# AWOP-08-04-R23: PR #78 unreadable File Nodeと未確認事項の分離

- 状態：DONE
- 優先度：P0
- 見積もり：1.5人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.10〜§13.12、`requirements/09-interface-and-artifacts.md` §16.3〜§16.4
- 対応AC：AWOP-08-04親TicketのAC-09、R18／R21のINITIAL coverage契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R22

## 目的

Git Treeで存在とmetadataが確認できる読取不能FileをBaseline Nodeから除外せず、File Nodeと`UNREADABLE_FILE`の未確認事項を別々に保持して、構造のcoverageと解析上の不確実性を同時に表現する。

## Group実装境界

Group ID、Integration target、Group Branchは既存のPR #78追補と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78 Source Branchとする。R22受入後に単独dispatchする。R22と同じbaseline parserを変更するため、R22実行中は開始しない。

## Write Scope

- `src/control-server/analysis/change-set-draft.ts`
- `src/control-server/analysis/baseline-map-draft.ts`
- `tests/unit/awop-08-03-change-set-draft.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R23/`（新規Summaryのみ）

R22のcommit同一性・空Repository対応、Generic Analyzerのread処理、Schema／Migration、増分解析、画面／Route、既存Ticket、`implementation-tasks/EXECUTION_ORDER.md`、`package.json`は変更しない。

## 対象

- [x] `UNREADABLE_FILE`のPathでもGit Tree由来のFile Node（Path、mode、objectId、entryKind）をDraftへ保持する
- [x] `unconfirmedItems`は同じFile Pathを別レコードとして保持し、Node／Edgeの構造coverageから除外する理由に使わない
- [x] Evidence count、scope coverage、未確認事項の整合を維持し、競合判定に影響する未確認事項は既存のExplore／Conflict Review境界へ渡せる状態を保つ
- [x] unreadable Fileを含むDraftを提出・confirmし、MapVersion／MapVersionNodeと未確認事項の両方を保存できる回帰を追加する

## 対象外

- unreadable FileのSource本文、Credential、Raw Logの保存・送信
- Binary／Symlink／Submoduleのunsupported semantics変更
- INITIALのbase／target同一性、空Repository対応（R22）
- `MapNode.repository_id`のSchema／Migration修正（R24）
- 画面／Route、PR自動Merge、外部Git操作

## 受け入れ条件

- [x] Git Treeに存在する読取不能FileがFile Nodeとしてconfirm可能であり、同一Pathの`UNREADABLE_FILE`情報も失われない
- [x] unreadable Fileの親Directoryがある場合、通常の`CONTAINS` Edgeを保持し、Node除外による部分coverageを作らない
- [x] 未確認事項があるために構造Nodeを削除する旧挙動がなく、R18／R21のmetadata・count・Path不変条件を回帰させない
- [x] confirm後のMapVersion／MapVersionNodeとEvidence／未確認項目の保存をFocused Integration Testで確認する
- [x] 実差分がWrite Scope内に限定され、Source本文やLocal Runner絶対PathをControl Serverへ追加しない
- [x] Ticket固有のUnit／Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] unreadable FileのNode／Edge保持と未確認項目併存のFocused Unit Test
- [x] unreadable Fileを含むDraftのconfirm・rollback・provenance回帰
- [x] `npm run build:spikes`
- [x] `npm run typecheck:web`
- [x] 対象ESLint
- [x] `git diff --check`

## 実装メモ

Git TreeはFileの存在、mode、object ID、entry kindを証明する一方、内容解析の可否は別の不確実性である。Node構造を保持したまま未確認事項を併記し、競合判定に関係する場合だけ既存のExplore／Conflict Review境界で扱う。

## Coordinator受入記録（2026-09-05）

Workerの実差分、Summary、Write Scopeを確認した。Control ServerのChange Set生成とBaseline Draft parser／persistenceで、同一PathのFile Node・親`CONTAINS` Edge・`UNREADABLE_FILE`未確認事項を併存させ、confirm／rollback／Evidence／Audit provenanceを確認した。R22／R21の既存metadata・coverage回帰、対象Typecheck／Lint、`git diff --check`も成功している。

Local Runnerの`createAnalyzerDraftTransportPayload`には同種のNode除外filterが残るが、これはR23のWrite Scope外であるため、要件のtransport経路を別Ticket `AWOP-08-04-R26`へ切り出す。
