# draft-explicit-outcomes-v2-review-20261103 実行Summary

- Task: draft-explicit-outcomes-v2-review-20261103
- Worker: slot-1
- Attempt: 6760d952-642a-4397-9fbd-4d4bc23e9b4a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T05:38:00.229Z

## 実行結果

候補パッチを適用した状態について、修正を要する具体的な回帰は確認されませんでした。現行の未適用コードには、不完全な Draft の拒否を曖昧な永続化失敗として記録し、修正済み Result の再送も拒否する回帰があります。候補パッチは準備処理をトランザクション前に移し、この回帰を解消します。

## 変更Path

- なし

## 検証

- shasum -a 256: 指定パッチと、指定順の3件の事前スナップショットは期待された SHA-256 と一致。候補2ファイルの現行との差分もパッチと一致。
- 静的差分・呼び出し経路・テストの確認: 実行、DB接続、ネットワーク接続は指定に従い行っていない。

## Findings

- 報告（未検証）: 候補適用後、準備中の例外は任意の例外プロパティを読まず PRE_WRITE_REJECTED として返る。一方、Draft port、CAS、insert、commit の例外は Supervisor によって曖昧な失敗として記録され、同じ Operation の再送で再実行されない。根拠: src/control-server/persistence/contract-draft/contract-draft-repository.ts:1137、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:336。
- 報告（未検証）: Request の所有者、既存 Operation の内容と状態、Request の状態と Version は書き込み前に検査される。OPEN Question の拒否は Request の更新前に返り、通常の save は拒否を例外化する。transaction-bound repository は Supervisor ingress を公開せず、通常 save の拒否は外側のトランザクションに伝播する。根拠: src/control-server/persistence/contract-draft/contract-draft-repository.ts:995、src/control-server/persistence/request-repository.ts:378、src/control-server/persistence/contract-draft/contract-draft-repository.ts:1302。
- 報告（未検証）: 追加された Supervisor テストは CAS、insert、書き込み後 commit の失敗について、同一 Result と Result ID を変更した再送が拒否され、トランザクションが1回しか呼ばれないことを確認する。また修正済み Draft の readCurrent の ID 検査は復元される。ただし CAS と insert の注入は各 mutation の実行前に throw するため、mutation 実行後に応答が失われた場合の挙動までは直接検証しない。根拠: [local path omitted]
- 報告（未検証）: 実 PostgreSQL の既存テストには不完全 Draft の修正再送、OPEN Question、stale Request があるが、今回の候補に対する実行結果はない。失敗注入と transaction-bound rollback の実 DB 検証も未確認。根拠: tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:402。

## Follow-up

- 候補適用後、専用 PostgreSQL で対象 Integration Test を実行し、必要な失敗注入と transaction-bound rollback を確認する。
- CAS と insert の処理後に例外を返すケースを追加し、曖昧な結果の再送でも2回目のトランザクションが始まらないことを確認する。
