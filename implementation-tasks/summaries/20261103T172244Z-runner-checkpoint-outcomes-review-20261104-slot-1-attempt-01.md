# runner-checkpoint-outcomes-review-20261104 実行Summary

- Task: runner-checkpoint-outcomes-review-20261104
- Worker: slot-1
- Attempt: ae5bcee9-03cc-4e87-a407-18cba20c01a2
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T17:22:44.088Z

## 実行結果

読み取り専用レビューで、再接続時の不正な outcome による fail-open と、安全なフィールド診断の消失を確認しました。指定された4ファイルの SHA256 はすべて一致しました。

## 変更Path

- なし

## 検証

- shasum -a 256 src/recovery/checkpoint.ts src/recovery/reconnect-reconcile.ts src/recovery/reconnect-reconcile-contract.ts tests/unit/awop-05-09-checkpoint-state.test.ts: 契約に指定された4件のハッシュと一致。
- git diff および HEAD の対象実装・直接テストの静的照合: 実施。契約に従いテスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: [P1] 不正な VALID outcome が EMPTY として扱われ、再接続のフェンスを解除し得る。src/recovery/reconnect-reconcile.ts:228-242 では、readOutcome() が実行時に { state: "VALID", checkpoint: null } を返すと、共通の null 判定で EMPTY になる。続く同ファイル:253-266 では fresh-state 観測が成功すれば IDLE を返し、Task receipt と finalizer を許可する。型に反する依存先の結果でも実行時には成立する再現条件であり、VALID の payload を検証して不正なら WAITING にする必要がある。既存の read() が null を返す正規の EMPTY 経路とは区別すべきである。
- 報告（未検証）: [P2] 安全なフィールド診断が消失した。src/recovery/checkpoint.ts:370-419 の catch は、従来の内部 CheckpointError の field を引き継がず、常に一般的なエラーを投げる。例えば正常な入力の decisions を循環参照にして createCheckpoint() を呼ぶと、以前はメッセージに Field: decisions. が含まれたが、現在は含まれない。影響する内部診断は schemaVersion、sessionId、internalPhase、taskContract、evidence、gitState、commands、summary、decisions、nextAction、savedAt。validateCheckpointRecord() と、不正なレコードを読む store.read() でも同様に該当フィールドが失われる。一方、createCheckpoint() が parseRecord 前に検証する savedAt や、外部 protocol parser が投げる元々フィールドなしの失敗は区別が必要。カスタムエラー識別の削除とは別のメッセージ上の回帰である。
- 報告（未検証）: 直接テスト tests/unit/awop-05-09-checkpoint-state.test.ts:42-52 はエラーメッセージの先頭だけを検査するため、既存の循環 decisions や不正 evidence のケースでもフィールド消失を検出しない。安全なフィールド名の完全一致と、値・パスを含まないことを検証する余地がある。
- 報告（未検証）: tests/unit/awop-05-09-reconnect-reconcile.test.ts:947-999 は checksum 不一致の read fallback、STORAGE_INVALID outcome、偽装例外を確認するが、実際の CheckpointStore.readOutcome と reconciler を組み合わせた VALID、EMPTY、CHECKSUM_MISMATCH、READ_FAILED の経路や、不正な VALID payload を直接確認していない。
- 報告（未検証）: 静的照合では、通常の read() の有効値・欠落、checksum 不一致・破損・I/O 障害の区別と、書き込みの一時ファイル作成から rename までの順序は維持されている。例外の name/code による識別の撤去と、偽装された依存先例外を DEPENDENCY_UNAVAILABLE とする変更は、依頼された識別方式の移行として扱った。src/runtime/task-checkpoint-host.ts:220-225, 480-498 は保存後の read と再検証を引き続き行う。

## Follow-up

- VALID outcome の payload を EMPTY に変換せず fail-closed で検証し、fresh-state 成功時もフェンスが開かない回帰テストを追加する。
- 信頼できる内部検証から安全なフィールド名を保持し、公開 API ごとの正確な診断と機微情報の非露出を検証する。
