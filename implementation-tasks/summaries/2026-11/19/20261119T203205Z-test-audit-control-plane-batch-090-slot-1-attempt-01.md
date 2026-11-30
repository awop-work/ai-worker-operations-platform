# test-audit-control-plane-batch-090 実行Summary

- Task: test-audit-control-plane-batch-090
- Worker: slot-1
- Attempt: 27805370-d78e-4807-9217-9e2613d8d75b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:32:05.456Z

## 実行結果

静的な独立監査。対象3ファイルに test 宣言14件、登録される node:test ケース14件。宣言内ループを展開すると合計18シナリオ。主分類は A=13、U=1、B=C=D=E=F=0。A は対象の観測境界と確認した関連テストに基づく判定で、リポジトリ全体に代替が絶対に存在しないという証明ではない。実行状況とテスト価値は別軸であり重複し得る。テスト実行は禁止されているため実施していない。指定 baseline 926772ffe2e8b13644de942190671860012db6c7 からの変更を示す証拠は見ていないが、現在の HEAD は検証していない。

## 変更Path

- なし

## 検証

- 静的調査: 対象3ファイル、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled test runner、DB gate filter、関連実装・仕様・テストの読取: 完了。実行による検証は契約により未実施。

## Findings

- 報告（未検証）: CI実行経路: .github/workflows/ci.yml:17-39 の check は PR と手動実行で npm run check を呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:65-70、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125 により対象3ファイルはコンパイル後に通常テストへ発見される想定。除外は scripts/quality/database-gate-test-paths.ts:11-13,126-151 の integration パスだけで、対象 unit は除外されない。静的経路の確認であり、CIの実行・成功を確認したものではない。対象に skip 条件はない。
- 報告（未検証）: 要件根拠: spec/implementation-tasks/04-workflow/tickets/AWOP-04-13-production-workflow-continuity.md:26-32,45-55 は重複拒否、Checkpoint正本、Finalizer継続を扱う。spec/requirements/04-workflow.md:162-164,188-196,251 は Finalizer の後段停止と未保存監査イベントを捏造しない条件を示す。以下 spec/ は仕様リポジトリ、その他は control-plane の相対パス。
- 報告（未検証）: tests/unit/awop-04-13-checkpoint-receipt.test.ts:47 — A: malformed Receipt、余分なプロパティを拒否し UNCONFIRMED を返す。Proxy が DB アクセスを失敗させるため、入力拒否と DB 非アクセスの両方を検出する。
- 報告（未検証）: tests/unit/awop-04-13-checkpoint-receipt.test.ts:54 — A: 認証済み server context と異なる runnerSessionId を UNCONFIRMED、DB 非アクセスで拒否。tests/integration/awop-04-13-checkpoint-receipt.test.ts:219-231 に同種 session 不一致はあるが DB 非アクセスの保証は観測していないため B としない。
- 報告（未検証）: tests/unit/awop-04-13-checkpoint-receipt.test.ts:61 — A: checkpointSavedAt が ingress receivedAt より後の観測を UNCONFIRMED、DB 非アクセスで拒否。時間の逆転による無効な証拠の受理を検出。
- 報告（未検証）: tests/unit/awop-04-13-checkpoint-receipt.test.ts:69 — U: 状態読取より先に checkpointId を引数とする advisory transaction lock の scalar CTE を発行し、例外を伝播することを検査。SQL文字列や mock 呼出順に強く依存する一方、atomicity に関係する。tests/integration/awop-04-13-checkpoint-receipt.test.ts:163-169 は実DBの並行収束を検査するが同じ SQL 形状と障害を観測せず、安定した同等代替や低価値を断定できない。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-audit-continuation.test.ts:180 — A: production composition で commit→push→draft PR の全成功を COMPLETED とし、監査 append が呼ばれず架空 auditEvent を返さず continuation が渡されることを検査。外部 remote と transaction はスタブなので実 Git や DB の成功を証明しない。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-audit-continuation.test.ts:252 — A: commit の UNKNOWN で WAITING、後続 push/draft PR・audit append を実行せず、結果に UNKNOWN と未存在 auditEvent を保持。未確認 remote の安全停止という別の失敗境界。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:216 — A: 模擬 JSONB キー順変更後、旧 digest の修復、同一 continuation の DUPLICATE、claim/deliver と一度の callback、handled 時刻を検査。実 PostgreSQL JSONB は使っていない。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:267 — A: 最初の読取後に競合 insert が起きたと模擬し、再読込で同じ command と保存 result を DUPLICATE として返し行を増やさない。実 DB 並行実行の証明ではない。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:291 — A: 登録1件、内部2反復 field=[commandPayload,resultPayload]。不正保存 command または result の再送が UNAVAILABLE となり行と不正値を変更しないことを検査。別々のパース境界を同じ登録で検証する。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:313 — A: 登録1件、内部2反復 mismatch=[command,continuation]。競合 insert 後の再読込で異なる command または continuation を OPERATION_CONFLICT とし、追加行を作らず continuation を保持。競合は fake の例外で模擬。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:340 — A: 既存行への通常再送で continuation sequence を変更すると OPERATION_CONFLICT。:313 の continuation 反復とは最初の findUnique の成否および競合後再読込という入力経路が異なる。実装上は src/control-server/persistence/runner-finalizer-command-queue.ts:435-468,500-510 で replayExisting を共有するが、同一入力境界の安定代替とまでは認定しない。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:359 — A: 旧形式 digest を残した保存 payload を sequence 99 に改変し、元内容の再送を conflict として digest を修復しない。無条件に legacy digest を修復する不正な復旧を検出。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:383 — A: 登録1件、内部3反復 invalidDigest=[undefined,null,'not-a-sha256-digest']。各欠落・null・不正形式の保存 digest に対し再送を conflict とし、値を修復しない。undefined はプロパティ削除で再現。
- 報告（未検証）: tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:415 — A: DELIVERED 行の continuation payload 改変後に resumePendingContinuations を呼び callback が呼ばれないことを検査。:359 の enqueue 時拒否と異なり配送前検証を対象とする。
- 報告（未検証）: 内部ループは新たな test() を登録せず単一ケース内で逐次実行する。従って14宣言=14実行時登録、比較用シナリオ数は 14-3+2+2+3=18。最初の反復が失敗すれば同じケース内の残りは実行されない。Eの実境界重複判定は対象が fake/stub 境界のため適用せず、Fも互換性・動的参照を排除する証拠がない。Dは未検出であり、実行されるとの静的根拠は実際にCIで完走した証拠ではない。

## Follow-up

- なし
