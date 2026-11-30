# control-error-family-inventory-review-20261107 実行Summary

- Task: control-error-family-inventory-review-20261107
- Worker: slot-1
- Attempt: 828bd80a-6618-4efa-bc00-7b0650eec61a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T16:45:42.625Z

## 実行結果

次の小さな候補は Restore Generation の進行失敗だけに使う issued-error ファミリーの整理。ただし、入力から投げられた既発行エラーの同一性まで維持する必要があるか未解決のため、完全な振る舞い保存は確定できない。

## 変更Path

- なし

## 検証

- 読み取り専用の rg、cat、sed、nl による指定範囲の調査: 実施。テスト、DB、外部サービスへの接続、ファイル変更は契約に従い実施していない。

## Findings

- 報告（未検証）: 観察: src/shared/error-family.ts は WeakSet により発行元のオブジェクト同一性を判定する。src には defineErrorFamily の参照が多数あり、Object.assign(new Error, ...) や個別の create/is も残る。一律に不要とは判断できない。例えば src/control-server/runner-transport/runner-authentication.ts の個別 predicate は認証処理の catch で使用され、src/control-server/pairing-exchange.ts と persistence/pairing-code-store.ts の predicate は失敗分類の受け渡しに使われる。
- 報告（未検証）: 観察: 固定コードでも分類が必要な例として、src/control-server/persistence/generation-fence.ts の GenerationFenceError は、conflict-decision-repository.ts、human-gate-decision-repository.ts、queue/queue-repository.ts などが判定する。conflict/conflict-decision-application.ts も判定結果で処理を分けるため、コード文字列だけの判定や単純な Error への置換は偽造エラーの扱いを変え得る。このファミリーは今回の候補に含めない。
- 報告（未検証）: 提案: 同じ generation-fence.ts の RestoreGenerationAdvanceError は、ファクトリー、rejectAdvance、唯一の本番 predicate 消費箇所が同じファイルにある。入力検証部分を、内部で発行した例外を再捕捉して判別する構造から、検証失敗を一つの境界で固定の組み込み Error に変換する構造へ整理し、createRestoreGenerationAdvanceError、isRestoreGenerationAdvanceError とその WeakSet 登録を取り除く。外へ出る Error の name、message、RESTORE_GENERATION_ADVANCE_REJECTED code は維持し、入力由来の同じ code を持つ偽造値を信用せず固定の失敗へ変換する。クラス、互換コンストラクター、再 export は追加しない。
- 報告（未検証）: 観察: generation-fence.ts の advanceRestoreGeneration は期待世代、下限、日時、actor、reason を検証し、現在世代の取得、compare-and-swap 更新、次世代作成を行う。src/control-server/backup/backup-restore.ts:309 はこれを Prisma transaction 内で呼び、同じ transaction で Session、Runner、Execution などを失効させる。失敗を transaction 内で throw し続け、失敗を成功値に変換しないことが rollback の条件。backup-restore.ts:589 は restore 失敗時に安全マーカーを維持し、汎用失敗へ変換する。調査した本番利用箇所では進行エラーの HTTP status/code 分岐は見つからず、この呼び出し経路の上位変換を維持する。
- 報告（未検証）: 既存テスト: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts の「advances one shared generation with compare-and-swap semantics」「advances beyond the live generation floor after restoring an older snapshot」「does not advance when the restored snapshot generation is stale」、安全マーカーと失敗時のテストを維持し、predicate に依存する assertion を公開される name・message・code と副作用の確認に更新する。tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts の「restoring a snapshot advances the current generation in the same database transaction」も必要。実 DB ケースは RUN_DATABASE_INTEGRATION=1 と専用ローカル awop_test DB が必要で、skip は成功を意味しない。
- 報告（未検証）: 具体的なテスト不足: 上記 integration ファイルの rollback ケースは fence の可視性を検証しており、advanceRestoreGeneration が旧世代を demote した後、次世代の create または後続 invalidation が失敗した場合に旧世代と関連状態が実 DB 上で rollback されることを直接検証していない。変更時はその失敗境界を実 DB で検証するケースを追加または既存ケースへ組み込む。入力 getter が偽の code を持つ Error を投げる場合も、成功や特権的な分類にならず固定失敗になることを unit 層で確認する。
- 報告（未検証）: 未解決: 現在は export された createRestoreGenerationAdvanceError が発行した Error を入力 getter が投げると、検証 catch が同一オブジェクトを再 throw する。常に新しい固定 Error を投げる案はその特殊な同一性を変える。指定された現行本番呼び出しにその利用は見つからないが、完全な同一性保存が要件なら、このファミリーの issued identity を安全に除去できるとは現時点で断定できない。
- 報告（未検証）: 調査の限界: 対象パターンは広範囲に存在し、全ファミリーの全呼び出し経路や指定範囲外の正式 Ticket・CI 設定は確認していない。したがって本報告は代表例と候補の追跡であり、全残存エラーファミリーの完全な棚卸しではない。requirements/05-local-runner.md:141 は受信時の最新権限確認、同:143 は失効 Runner や切断前 Execution の更新拒否を要求しており、分類簡素化でもこれらを維持する必要がある。

## Follow-up

- 入力 getter が投げた既発行 RestoreGenerationAdvanceError のオブジェクト同一性を維持対象とするか確認する。維持が必要なら別の小規模候補を選ぶ。
- 実装担当は変更前に対象 Ticket と必須 CI の DB ゲートを確認し、専用テスト DB で rollback を含む対象ケースを実行する。
