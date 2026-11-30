# runner-transport-native-error-outcomes-20261104 実行Summary

- Task: runner-transport-native-error-outcomes-20261104
- Worker: slot-2
- Attempt: 88e1c843-e03c-4b0c-b90b-751b6556b7d4
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T18:32:15.936Z

## 実行結果

初期解析の digest 不一致判定を try の外へ移し、従来の例外伝播を維持した。認証、connector、Artifact の偽装例外とセッション状態、および digest 不一致の回帰テストを追加した。Runner Transport のカスタム Error 識別子と callback 契約の移行は未完了。

## 変更Path

- src/initial-analysis/command.ts
- tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts
- tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts
- tests/unit/initial-analysis/runner.test.ts

## 検証

- npm run typecheck: 成功。最終変更後に実行。
- ./node_modules/.bin/tsc -p tsconfig.test.json --outDir <一時出力先>: 成功。既存のテスト出力を削除せず、一時出力先へコンパイルした。
- node --test <一時出力先>/tests/unit/awop-05-05-transport-session/connection-and-handshake.test.js: 10件成功。
- node --test <一時出力先>/tests/unit/awop-09-09-automatic-artifact-snapshot.test.js: 9件成功。
- node --test --test-name-pattern='same Binding|mismatched command digest|scope with a different Repository Runner Binding ID' tests/unit/initial-analysis/runner.test.js: 一時出力先で実行し、4件成功。実 Git 操作を含むケースは選択しなかった。
- node --test <一時出力先>/tests/unit/awop-05-05-transport-session/{message-authorization,rotation-recovery}.test.js: 2ファイルを指定して実行し、18件成功。
- node --test <一時出力先>/tests/unit/awop-05-03-credential-lifecycle/*.test.js: 61件成功。
- node --test <一時出力先>/tests/unit/awop-05-06-{operation-journal,intent-result-lifecycle,crash-recovery-faults,idempotent-receive-replay,pr76-review}.test.js: 5ファイルを指定して実行し、18件成功。
- node --test <一時出力先>/tests/unit/{awop-05-08-runner-entrypoint,awop-09-19-c11-finalizer-production-session}.test.js: 2ファイルを指定して実行し、15件成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: RunnerTransportError、RunnerTransportValidationError、isRunnerTransportError は Session、Task ingress、Finalizer、初期解析などに残っており、主要な受け入れ条件は未達成。上記の既存テストの成功は移行完了の証拠ではない。
- 報告（未検証）: Task ingress は Journal callback の例外を分類し、Journal は effect 例外時に UNKNOWN を記録してから再送出する。セッション失効、checkpoint 復元、再実行安全性を保つ明示結果への移行が必要。
- 報告（未検証）: 書き込み範囲外の src/runtime/task-workflow-dispatch.ts は ingress から渡された assertCurrent と assertResultCurrent を void callback として実行する。この契約まで変更が必要かは未確定。
- 報告（未検証）: 実ソケット、DB、ブラウザ、グループ化された Integration は指定どおり未実行。最終的な不要コードとファイル構成の確認も未完了。

## Follow-up

- Credential、connector、Artifact、Journal、Task ingress の callback 契約と直接の利用側を明示結果へ移行し、残る Transport Error 識別子と関連テストを更新する。
- Workflow callback の移行方法を検証し、書き込み範囲外の契約変更が不可欠と判明した場合は対象を確定する。
