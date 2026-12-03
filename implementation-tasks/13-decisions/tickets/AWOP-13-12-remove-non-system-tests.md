# AWOP-13-12: 製品システム要件外テストの削除

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：なし（開発用テスト整理）
- 種別：Repository衛生・CI整理
- 依存：なし

## 目的

製品の`requirements/`に定義された挙動を検証しないテストを、製品システムの検証対象から分離する。開発用Coordinator／Worker、Repository保守、テスト・Build基盤だけを対象とし、製品の機能、安全性、永続化、Local Runner、外部接続制御、受け入れシナリオを検証するテストは残す。

## Write Scope

- `tests/unit/agent-accept-recovery.test.ts`
- `tests/unit/agent-coordination.test.ts`
- `tests/unit/agent-risk-routing.test.ts`
- `tests/unit/agent-terminal-launcher.test.ts`
- `tests/unit/agent-worker-host.test.ts`
- `tests/unit/compiled-test-runner.test.ts`
- `tests/unit/decision-checkers-registry.test.ts`
- `tests/unit/decision-checkers.test.ts`
- `tests/unit/file-size-check.test.ts`
- `tests/unit/reset-test-database.test.ts`
- `tsconfig.repository-agents.json`
- `tsconfig.repository-maintenance.json`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-12/`

`requirements/`、Product Source、Migration、`.agents/coordination`、実装用`src/`、削除対象以外のTest、不要な依存Packageは変更しない。設定2ファイルは今回削除するTestのinclude参照だけを除去する。曖昧なTestは削除せず、Summaryに未確認として記録する。

`tests/unit/rewrite-import-aliases.test.ts`はAWOP-10-16のWrite Scopeと重複するため本Ticketでは変更しない。その他の対象外Testは、依存Ticket完了後の追補候補としてSummaryへ記録する。

## 対象

- `tests/`を要件・受け入れシナリオ・製品実装との対応で分類する
- 製品システム要件を直接検証しないTestだけを削除する
- 削除により参照が壊れるTest script／対象設定だけを最小限更新する（今回の対象設定は2つのtsconfigの削除済みTest include）
- 削除対象、残置理由、要件対応、参照更新をSummaryへ記録する

## 受け入れ条件

- [x] 削除したTestはすべて、`requirements/`または製品受け入れシナリオを検証しないとEvidenceで説明できる
- [x] Productの機能、Security、Persistence、Local Runner、外部接続制御、受け入れシナリオに対応するTestを削除していない
- [x] 削除Testへの直接参照が残っていない
- [x] Product Source、要件、正式Ticket、`.agents/coordination`、対象外Testに変更がない
- [x] Worker Summaryに削除一覧、残置判断、検証結果、未確認事項を記録する

## 検証

- [x] 削除Testと`requirements/`／受け入れシナリオの対応を確認する
- [x] 削除Testの参照検索
- [x] `npm run build:repository`
- [x] `npm run test`（初回Worker実行ではPrisma cacheのEPERMが発生したが、Coordinatorの昇格再実行で成功）
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-12
- Integration target：`main`
- Group Branch：`codex/awop-13-12-test-prune`
- 所有者：Coordinator
- Base commit：`844eb6d3d2ad11cd91f50fd5b6659b752cfc7149`
- Child Task：AWOP-13-12、担当WorkerはDispatch時に決定

## Coordinator受入Evidence

- Worker-1の10件削除と、追補のtsconfig 2ファイルからのinclude参照8行除去を実差分で確認した。
- 削除Testの完全パス参照検索（設定、package、scripts、tests、src）は一致なし。履歴・手順上の文書記述は製品実行経路ではないため残置した。
- `npm run build:repository`：成功（Coordinator昇格実行）。
- `npm run test`：成功（133 tests、111 pass、22 skip、0 fail）。
- `git diff --check`：成功。
- 変更範囲は削除10 Test、tsconfig 2ファイル、正式Ticket、Worker Summary 2件に限定され、Product Source／requirements／Migration／`.agents/coordination`／対象外Testの変更はない。
