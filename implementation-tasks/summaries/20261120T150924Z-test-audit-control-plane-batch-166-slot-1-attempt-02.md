# test-audit-control-plane-batch-166 実行Summary

- Task: test-audit-control-plane-batch-166
- Worker: slot-1
- Attempt: 032260ae-24f3-4aca-9d0b-db15a558e3b9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T15:09:24.896Z

## 実行結果

静的監査のみ。実際の登録は17宣言・17テストケース（queue 10、correlation 5、generation 2）。主分類は A=9、D=2、U=6、B=C=E=F=0。ループはテスト登録ではなく各テスト本体内の反復。Generationの2件は通常CI向けのコンパイル対象から外れているためDだが、検出価値は別途記載する。Uは価値や現行契約との関係を確定できないものであり、削除推奨ではない。基準commit 926772ffe2e8b13644de942190671860012db6c7からの変更有無は検証できていない。

## 変更Path

- なし

## 検証

- 静的読取: package.json、CI workflow、3つのtsconfig、compiled-test runner、対象3ファイル、関連実装と要件: 実行なし。宣言・内部ループ・CI到達性を静的に確認。基準commitとワークツリーの一致は未検証。

## Findings

- 報告（未検証）: CI入口: .github/workflows/ci.yml:33-39 は PR / workflow_dispatch の check で npm run check を実行。package.json:22,45,51-53 は3つのrepository targetをコンパイルし regular runner を起動。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125 は dist 配下の対象3ディレクトリから .test.js を収集し、database-gate-test-paths.ts:11-13,126-153 によりintegration gateのみを除外する。queue は tsconfig.control-plane-tests.json:71、correlation は tsconfig.repository-remaining.json:73 に含まれるため、正常な新規ビルドなら通常checkで発見される。実行結果の確認ではない。
- 報告（未検証）: generation-fence.test.ts は tsconfig.control-plane-tests.json:38-171、tsconfig.repository-remaining.json:33-109、tsconfig.repository-maintenance.json:28-42 の include に含まれず、参照検索でもテストファイルのimportや明示登録を確認できなかった。標準buildでは生成されず通常CIでは発見されない。既存distの残留物をrunnerが拾う可能性は排除していないため、クリーンなビルド経路に限定した判定。各Dと検出価値は重なりうる。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:12 — U: 不正な負の選択容量を共通の安全なError messageで拒否する。入力境界を実際に検査するが、この内部schedulerの契約上の独自性は未確認。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:19 — A: 複数Projectからラウンドロビンで選択しProject内候補順を守り、最後のcursorも検査。requirements/06-task-assignment.md:102、requirements/07-conflict-and-gates.md:130のProject公平性に対応。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:42 — A: 直前cursorが残る場合、次Projectから選ぶことで連続ラウンドの公平性を検査。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:54 — A: 前回Projectが排出済みでもその次のProjectから選ぶ公平性の境界を検査。src/control-server/task-assignment/queue/queue-scheduler.ts:358-369に異なる分岐がある。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:66 — A: peekではcursorが進まずcommitで進むことを検査。失敗したauthoritative handoffで公平な順番を失わないための状態境界。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:81 — U: enqueue差し替え経由の呼出順という内部詳細と、サイズ・単位・別instance分離・dequeue後in-flight・restoreを同時に検査。内部詳細のみならC候補だが、複数の状態観測を含むためテスト全体をCとは断定しない。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:110 — U: safetyのpeekが取り出しやサイズ変更を伴わず、その後dequeueできる。現行経路・代替テストの保証範囲を十分に確認できず。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:122 — U: safetyをheavyより先にdequeue、容量超過のreason/retryAt、同一IDの再送とpayload・project相違の衝突、空queueを同時に検査。requirements/13-decisions.md:145 と requirements/10-deployment-and-quality.md:114 は外部受付時の共通safety queue容量拒否を採用しない一方、src/control-server/task-assignment/queue/queue-repository.ts:787-810 はこのqueueを条件付きで利用する。現行の内部互換性と複数assertionの必要性を精査するまでFとしない。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:162 — U: 単一操作が2 units、capacity 1の場合に拒否・retryAtを返し使用unitsを増やさない。現行永続化受付の要件との対応が未確定。
- 報告（未検証）: tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:184 — U: dispatch handoff失敗後のrestoreが単位を回復し後続safety操作より先に戻す。受理済み操作の保護に関係するが、現行worker経路での役割と代替保証は未確認。
- 報告（未検証）: tests/unit/correlation-context.test.ts:32 — A: 5識別子の正常入力、同一内容、freeze、parse aliasのoperationIdを検査。src/shared/correlation-context.ts:10-20,206-217 の共有入力契約に対応。
- 報告（未検証）: tests/unit/correlation-context.test.ts:40 — A: 空contextを受け入れfreezeする。メッセージ別必須項目をこの共通validatorでは決めない契約（src/shared/correlation-context.ts:10-13,206-209）。
- 報告（未検証）: tests/unit/correlation-context.test.ts:47 — A: 未知fieldを拒否し固定エラーからfield名・値を漏らさずcodeも付けない。安全な入力境界の情報漏洩を検査。
- 報告（未検証）: tests/unit/correlation-context.test.ts:66 — A: 一つの登録テストの中で requestId/taskId/executionId/operationId/sessionId × 11値の最大55組を順次検査（失敗すると以降は未実行）。値は空、空白、制御文字、絶対・ホーム・Windows風path、Bearer風、secret-token風、undefined、null、object。各々拒否しエラーにplaceholderを含めない。動的テスト登録は0。
- 報告（未検証）: tests/unit/correlation-context.test.ts:99 — A: requestIdの256文字受理・257文字拒否、symbol key拒否、例外を投げるgetterの安全な拒否を一つのテストで検査。
- 報告（未検証）: tests/unit/generation-fence.test.ts:37 — D（価値はA候補）: 1登録テスト内の8反復で stale (6,7n)、future (8,7n)、current rowなし (7,null)、fractional (7.5,7n)、string ('7',7n)、negative (-1,7n)、unsafe input (MAX_SAFE_INTEGER+1,7n)、unsafe DB値 (MAX_SAFE_INTEGER,BigInt(MAX_SAFE_INTEGER)+1n) を共通singletonエラー・安全messageで拒否。動的登録は0。途中で失敗すれば後続反復は走らない。tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:251-263 は実DBでstale/futureだけを確認するが、残りの入力と非漏洩を同一境界で網羅しないためBにしない。
- 報告（未検証）: tests/unit/generation-fence.test.ts:62 — D（価値はA候補）: 同じmessageのDB例外をsingleton fence拒否と誤認せずその例外自体を伝播し、操作を実行せずsingletonをfreezeする。実DB失敗時の識別と書込み防止に関係するが、通常CIコンパイルから外れている。
- 報告（未検証）: カテゴリと実行状況は独立: Dの2件が無意味という意味ではない。またUは6件で、内部queueの現行Production wiringや既存互換性の追加調査が必要。B/Eは同一入力境界・観測・障害を保証する具体的代替を確認できず使用していない。Fは互換性・動的参照を網羅できず使用していない。

## Follow-up

- generation-fence.test.ts をCIコンパイル対象に含める必要性と、現在のdistに残留生成物がないクリーン環境での発見状況を確認する。
- queueのU 6件について、現行Production composition、互換性・動的参照、同一境界の代替テストを追加調査する。
