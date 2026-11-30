# runner-setup-transaction-finish-review-20261105 実行Summary

- Task: runner-setup-transaction-finish-review-20261105
- Worker: slot-2
- Attempt: 88baa65a-0573-499d-ab11-e1eb76a5e65c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T17:26:27.869Z

## 実行結果

Prisma 6.17.1 の JavaScript 実装は、callback または commit の失敗後に rollback を試みますが、その失敗を破棄して元の例外を返します。したがって、外側の P2034、P2002、P2010/40001 だけでは rollback 完了も commit 不成立も証明できません。エンジン内部のコード変換と PostgreSQL での終了結果は、この読み取りだけでは確定できませんでした。

## 変更Path

- なし

## 検証

- 指定範囲の source、Git HEAD、Prisma 6.17.1 の runtime source map を読み取り: 完了。実 DB、ネットワーク、テスト実行、ファイル変更は行っていません。

## Findings

- 報告（未検証）: 観測: node_modules/@prisma/client/runtime/library.js.map に収録された ../src/runtime/getPrismaClient.ts:715-730 は、transaction 開始後に callback、commit の順で await し、いずれかの例外に対して rollback を試みます。rollback の例外は catch(() => {}) で破棄し、最初の例外を再送出します。開始失敗はこの try の外です。よって外側で受け取った例外は rollback の成功証明ではなく、rollback 自体の失敗も見えません。
- 報告（未検証）: 観測: 同 source map の ../src/runtime/core/engines/library/LibraryEngine.ts:189-220 は startTransaction、commitTransaction、rollbackTransaction を呼び、engine response の error_code と meta を既知 Prisma エラーへ移します。../src/runtime/RequestHandler.ts:224-233 も query error の code と meta を引き継ぎます。JavaScript 層はコードの発生源や commit の成否を追加しません。各 PostgreSQL エラーから Prisma コードへの native engine 内部の変換、および commit 後の確定状態はこの source map から確認できません。
- 報告（未検証）: 観測: Git HEAD 033f0e0089d495ad2168a0c0b6e4bc529a412bf8 の src/control-server/runner-transport/runner-repository-setup.ts:119-128 は、callback、commit、rollback の境界を区別せず、外側の P2034、P2002、P2010/meta.code=40001 を TASK_READ_CONTEXT では最大3回試行し、その他は409に変換していました。この旧挙動自体は安全性の根拠になりません。
- 報告（未検証）: 観測: 現在の src/control-server/runner-transport/runner-repository-setup.ts:73,126-154 は savepoint を作り、operation 中の3種類の既知コードを CONFLICT に変換した後、ROLLBACK TO と RELEASE の両方が成功してから FINISH に進みます。その後 outer transaction が正常終了して初めて結果を返します。savepoint 作成・rollback・release の失敗は FINISH 前に伝播します。ただし Prisma 自身による外側 rollback の成否は見えません。
- 報告（未検証）: 観測と判断: FINISH は callback が savepoint 処理を終えたことを示し、Prisma の実装と合わせれば通常の経路では後続 commit の例外と切り分けられます。しかし commit 例外後の rollback の成功や commit 不成立を示しません。現在の同ファイル:149-154 にある FINISH の P2034 を retry/409 とする判定も、この境界だけでは安全性を証明できません。P2002 と P2010/40001 は現在伝播し、同じ証拠の不足があります。
- 報告（未検証）: 観測: operation の catch は Prisma エラーのクラス、code、P2010 の meta.code を検査しますが、verify など callback 内の任意の呼び出しからも同型の例外が投げられ得ます。クラスとメタデータのみを DB 由来の証明に使うことはできません。ただし現在の operation 内 CONFLICT は、savepoint rollback・release と外側 transaction の正常終了を経た場合に限って返されます。
- 報告（未検証）: 観測: tests/unit/runner-task-read-context-conflict.test.ts:48-110 の fake は operation のコード分類、FINISH P2034 の期待値、および rollback/release エラーの伝播を表現しますが、実 Prisma の silent rollback や PostgreSQL commit の確定状態を実証しません。提示された以前の coordinator summary も finish の fake の限界を明記しています。

## Follow-up

- 提案: 確認済みの transaction 不成立を証明できる境界が得られるまでは、FINISH の P2034 を含む終了例外を通常の競合や retry に変換せず伝播する方針を検討してください。operation 内の競合については savepoint rollback、release、外側 transaction の成功を必須とする現在の境界を維持し、失敗を隠さない fake テストを追加してください。
- 未解決: 最終グループの専用 PostgreSQL テストでは、独立した接続と同期点を使って Serializable 競合を commit 時に発生させ、実際に返る Prisma code/meta と、別接続から観測した書き込みの有無を照合してください。必要なら遅延 unique 制約による commit 時の一意制約違反も別ケースで確認し、各コードの発生段階と永続結果を記録してください。rollback/release の失敗伝播は別に注入し、応答消失や rollback 失敗を通常の競合へ変換しないことを検証してください。これらの個別実験は観測した経路を確立しますが、任意の同一コードの例外すべてについて一般的な証明にはなりません。
