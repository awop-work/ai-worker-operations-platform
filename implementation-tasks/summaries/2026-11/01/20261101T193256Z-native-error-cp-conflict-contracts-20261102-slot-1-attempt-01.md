# native-error-cp-conflict-contracts-20261102 実行Summary

- Task: native-error-cp-conflict-contracts-20261102
- Worker: slot-1
- Attempt: 688184b1-8273-459f-9566-5aab15570888
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:32:56.199Z

## 実行結果

両エラーを安全なメッセージを維持したネイティブErrorに置き換え、未使用のfactory、guard、fieldラベルと対象テストのメタデータ依存を整理した。対象テストと型検査は完了できていない。

## 変更Path

- src/control-server/conflict/conflict-decision.ts
- src/control-server/conflict/conflict-review-contract.ts
- tests/unit/awop-07-03-conflict-decision.test.ts
- tests/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts

## 検証

- shasum -a 256 src/control-server/conflict/conflict-decision.ts src/control-server/conflict/conflict-review-contract.ts: 変更前の両ハッシュは指定値と一致。
- npx eslint src/control-server/conflict/conflict-decision.ts src/control-server/conflict/conflict-review-contract.ts tests/unit/awop-07-03-conflict-decision.test.ts tests/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts: 成功。
- git diff --check: 成功。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-07-03-conflict-decision.test.ts tests/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts: 失敗。ソース直接実行では既存の@/ importを解決できず、テストは開始されなかった。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-07-03-conflict-decision.test.ts tests/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts: 失敗。インストール済み@awop/protocolに./common exportがなく、テストは開始されなかった。
- npm run typecheck:control-plane-tests: 長時間終了せず中断。型検査は未完了。
- npm run build:control-plane-tests: TypeScriptコンパイルが長時間終了せず中断。ビルド後テストは未実行。

## Findings

- 報告（未検証）: 対象の2エラーについて、名称、guard、code、field、メッセージ文字列の本番参照を検索した結果、直接の分類利用は確認されなかった。guardとcode／fieldへの対象参照は指定された2つのunit testに存在した。
- 報告（未検証）: decisionはconflict-decision-application.tsのcatchでapplication validation errorへ、conflict-decision-repository.tsでは入力エラーまたは不変条件エラーへ変換される。task-assignee-repository.tsの汎用catchも別のtask assignment errorへ変換する。
- 報告（未検証）: reviewはconflict-review-runner-recovery.tsのcatchで無効入力またはstale結果へ変換される。これらのcatchは対象エラーのcode、field、identity、name、messageを判定しない。
- 報告（未検証）: 別系統のConflictInputエラーはconflict-snapshot.tsでcodeとfieldを実際に参照しており、変更していない。既存の検証条件、Project境界、stale判定と安全なメッセージは維持した。
- 報告（未検証）: 変更した2つの実装ファイルは既存の責務内で縮小しており、分割は行っていない。旧factory、guard、throw-only helperの残存参照を検索した。

## Follow-up

- Coordinator側で現在のローカルProtocolと分離されたDBを使い、指定の対象テスト、型検査、および必要なグループ検証を実行してください。
