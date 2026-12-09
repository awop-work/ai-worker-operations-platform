# g1-finalizer-concurrent-replay-review 実行Summary

- Task: g1-finalizer-concurrent-replay-review
- Worker: slot-1
- Attempt: 5022c1c7-c744-485d-add0-4c4b35fd2c13
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-06T02:32:18.752Z

## 実行結果

指定された CI の 503 を断定する証拠は得られなかった。ローカルには PR head 31f11a03 が存在せず、確認できた HEAD は 3dc0c73554354d78095da29ef63d72f339b6bad8 で、テストファイルにも未コミット差分がある。以下はそのローカルソースに基づく原因候補と観測案である。

## 変更Path

- なし

## 検証

- git cat-file -t 31f11a03: 対象 commit がローカルに存在しない。CI の実行ソースとの一致は未確認。
- 指定されたソースと要件の読み取り: 実施。制約に従い、テスト、DB 接続、外部サービス接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: runner_finalizer_automatic.rs:49-62,111-114,202-221 では、SQLSTATE 40001 または 40P01 と Controller ロック取得失敗が RetryTransaction になり、初回後最大3回の再試行が尽きると FINALIZER_AUTOMATIC_UNAVAILABLE を返す。同じ応答は一般的な SQL エラー、待機失敗、intake 拒否などの Unavailable からも返るため、503 の本文だけでは経路を特定できない。
- 報告（未検証）: 観測事実: runner_revocation.rs:10-24 の transaction は SERIALIZABLE。runner_finalizer_automatic.rs:230-245,267-312 と runner_session.rs:279-292,324-348 による順序は、Runner・Session・世代の SHARE、credential の SHARE、認可と snapshot の読み取り、snapshot と設定の SHARE、Controller advisory try-lock、Project の FOR UPDATE。Controller を取れなければ transaction を終了し、db.rs:210-220 の別 transaction で最大5秒待ってから、新しい transaction で認証を含めて再実行する。
- 報告（未検証）: 原因候補: Controller 解放後、二つの待機 transaction はそれぞれロックを取得して直ちに解放するだけで、次の apply に所有権を引き継がない。そのため一方が処理中に他方が再び try-lock に失敗し、さらに競合や SERIALIZABLE の衝突が重なれば再試行上限で503になる。wait の完了は後続 apply の優先権を保証しない。ただし、この1回の競合や1.2秒の保持だけで3回の再試行が必ず尽きるわけではなく、実際の回数は未観測。
- 報告（未検証）: 別の候補: db.rs:50-55 の接続取得は3秒、db.rs:211-220 の advisory lock 待機は5秒で、これらの失敗も同じ503に変換される。SQLSTATE 40001/40P01 以外の SQL エラーも該当し得る。1.2秒の保持自体は5秒のロック待機上限未満であり、タイムアウトを原因と断定する根拠はない。
- 報告（未検証）: 再送の根拠: runner_finalizer_automatic_test.rs:462-475 は同一入力の並行 POST に同じ200 WAITING応答を期待し、477-481 は operationId を差し替えた要求を拒否する。runner_workflow_finalizer_recovery.rs:247-288,448-515 は保存済み受付と command を読み直す経路を持つ。過去の TS 実装 finalizer-commit-result-reconcile.ts:523-540 も同じ operationId と payload digest を DUPLICATE、同じ ID で異なる内容を IDENTITY_CONFLICT とし、Commit の再実行を抑止する。ただしこれは Commit command の重複契約であり、並行 HTTP 受付が必ず同一応答を返す仕様そのものの証明ではない。

## Follow-up

- 原因確定には、承認された隔離環境で同一テストの各要求について attempt 番号、失敗段階、Controller try-lock 成否、wait の所要時間と失敗種別、SQLSTATE、commit 成否だけを局所観測する。credential、payload、SQL パラメータは記録しない。併せて実際の CI head 31f11a03 の同じ箇所を照合する。
- 再試行上限への到達が確認された場合は、Controller の待機と実処理の間の競合を減らす修正を検討する。例えば、新しい SERIALIZABLE transaction で認証前に Controller を確保し、その transaction 内で認証・認可、既存受付の照合、Project 排他と処理を完結させる案がある。適用前に他経路のロック順と失効・競合テストを確認する。認証を省略した replay や、単純な回数増加だけを根本修正とは扱わない。
