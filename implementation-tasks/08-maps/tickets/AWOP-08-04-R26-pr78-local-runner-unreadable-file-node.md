# AWOP-08-04-R26: PR #78 Local Runner unreadable File Node保持

- 状態：READY
- 優先度：P0
- 見積もり：1人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.10〜§13.12、`requirements/09-interface-and-artifacts.md` §16.3〜§16.4
- 対応AC：AWOP-08-04親TicketのAC-09、R23のunreadable File Node契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R22、AWOP-08-04-R23

## 目的

Local RunnerがAnalyzer結果をtransport payloadへ変換する経路でも、Git Treeで存在とmetadataが確認できるunreadable FileのNode／親Edgeを保持し、`UNREADABLE_FILE`を別の未確認事項として同時に送信できるようにする。

## Group実装境界

Group ID、Integration target、Group Branchは既存のPR #78追補と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78 Source Branchとする。R23受入後に開始でき、R25とはWrite Scopeが分離している。

## Write Scope

- `src/local-runner/analysis-draft-parser.ts`
- `tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts`（新規）
- `implementation-tasks/summaries/AWOP-08-04-R26/`（新規Summaryのみ）

R22／R23のServer実装、Generic AnalyzerのGit read処理、Schema／Migration、画面／Route、`package.json`、既存Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。

## 対象

- [ ] `createAnalyzerDraftTransportPayload`がunreadable FileのFile Node（Path、mode、objectId、entryKind）を除外しない
- [ ] 同一Pathの`UNREADABLE_FILE`を`unconfirmedItems`へ保持し、通常の親`CONTAINS` EdgeとEvidence countを維持する
- [ ] Local Runner transportからServerのR23 parserへ到達するpayloadで、Source本文・Raw Log・Local absolute Pathを追加しない
- [ ] R22のINITIAL commit同一性、空Repository、R18／R21 coverageを回帰させない

## 対象外

- unreadable Fileの内容復元、Credential、Raw Log保存
- Binary／Symlink／Submodule semantics変更
- Server側Change Set／Baseline parser、Schema／Migration、外部Git操作

## 受け入れ条件

- [ ] unreadable Fileを含むAnalyzer結果のtransport payloadに、File Nodeと同一Pathの`UNREADABLE_FILE`が併存する
- [ ] 親Directoryがある場合、File Nodeへの通常の`CONTAINS` Edgeがpayloadに含まれる
- [ ] EvidenceのanalyzedPath／change／unconfirmed countsとPath coverageが整合する
- [ ] 実差分がWrite Scope内に限定され、既存R18／R21／R23契約を回帰させない
- [ ] Ticket固有Unit、対象Runner／Spike Typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [ ] `npm run build:spikes`
- [ ] Local Runner unreadable File NodeのFocused Unit Test
- [ ] R22／R23のBaseline／Change Set focused regression
- [ ] `npm run typecheck:runner`、`npm run typecheck:spikes`
- [ ] 対象ESLint
- [ ] `git diff --check`

## 実装メモ

Git Treeの存在・mode・object ID・entry kindと、内容解析の可否は別の事実である。Node構造を削除して不確実性を表すのではなく、Nodeと未確認事項をtransport payloadの別フィールドで保持する。
