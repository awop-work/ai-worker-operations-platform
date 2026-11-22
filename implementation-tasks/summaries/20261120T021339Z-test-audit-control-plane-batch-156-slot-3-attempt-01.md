# test-audit-control-plane-batch-156 実行Summary

- Task: test-audit-control-plane-batch-156
- Worker: slot-3
- Attempt: f8d22d42-fdab-4c0c-ade3-49d78010113c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:13:39.662Z

## 実行結果

静的調査により、対象2ファイルのトップレベル17件と動的サブテスト3件を分類した。登録ノード20件の内訳はA 15、U 5、B/C/D/E/F 0。実行された結果ではなく静的な登録数であり、親子を重複して数えない末端ケースは19件。テスト実行・ファイル変更・外部接続は行っていない。基準コミット926772ffe2e8b13644de942190671860012db6c7からの変更有無は検証していない。

## 変更Path

- なし

## 検証

- 静的閲覧のみ: 対象ファイル全文、CI設定、コンパイル対象、テスト発見・除外処理、関連要件、関連integrationテストを確認。テストやコマンドの実行は契約により実施していない。

## Findings

- 報告（未検証）: 基準: requirements/10-deployment-and-quality.md:124-134 は新世代発行、旧Execution等の失効、WAITING、整合性検証と途中失敗時の安全維持を要求する。以下Aは対象ルールに対する検出価値が高く、同一境界・入力・故障を検出する安定した代替を確認できなかったという判断であり、全リポジトリでの絶対的な唯一性の証明ではない。Uは価値または重複判定に必要な証拠が不足している。
- 報告（未検証）: CI経路: .github/workflows/ci.yml:18-39 のPR・手動実行のcheckはRUN_DATABASE_INTEGRATION=0でnpm run checkを実施。package.json:45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-123により両unitファイルはコンパイル・発見・実行対象。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationパスのみ。静的なCI設定上の対象であり、実行成功の証拠ではない。実行状態とテスト価値は別軸で重なり得るため、未実行条件だけで価値を否定しない。対象にskip条件はない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:86 A — 現世代4から5を返し、4のcurrent解除と5作成のCAS引数を検査。モックなので実DBの原子性は証明しない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:112 A — 古いsnapshotの世代4に対し稼働中の下限7を与え、8へ進むことと更新・作成引数を確認。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:129 A — 期待世代4と現世代5の不一致を拒否し、更新・作成なしを確認。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:144 A — 下限MAX_SAFE_INTEGERでオーバーフローを拒否し、更新・作成なしを確認。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:158 A — CAS更新件数0の競合でエラーと生成なしを確認。モック故に実競合やロールバックの実証ではない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:173 U — 親テスト「generation persistence failures do not expose their details」。3段階のエラー秘匿を束ねる。公開エラー境界としての重要性と十分な代替を未確認。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:175 U — 生成サブテスト read: findFirst失敗を固定エラーへ変換しcreateしない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:175 U — 生成サブテスト update: updateMany失敗を固定エラーへ変換しcreateしない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:175 U — 生成サブテスト create: create失敗を固定エラーへ変換。作成成功の不在は例外によるもので、実DBのロールバックは検証しない。展開パラメータはread、update、create。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:193 A — Prisma境界のモックで新世代、各失効件数、Browser Session・Credential・Execution・Task・Commandの更新条件と値を検査。Runner Session・Lease・Queueは件数のみで更新条件そのものは検証せず、実Transactionも検証しない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:365 A — 改ざんsnapshotを整合性エラーで拒否し、安全開始・DB等の副作用前に停止。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:389 A — null project scopeと要求世代不一致の2入力について各エラーと副作用なしを検査。1登録内の2条件であり2ケース登録ではない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:411 A — safety開始→DB→世代更新→safety完了の順序、成功と結果を検査。fixtureのArtifactは空であり、名前と異なり削除・Artifact提供の順序自体は検出しない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:459 A — DB復元例外を安全なエラーへ変換しunsafeマーカーを呼び、世代更新・安全完了へ進まないことを確認。外部マーカーの永続状態自体はモックで未検証。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:492 A — safety完了失敗時に汎用エラーを返しunsafe通知に正しい復旧識別情報を渡すことを検査。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:542 A — 必須portを1つずつundefinedにした7入力で開始前拒否・副作用ゼロを確認。展開対象はbeginRestoreSafety、restoreDatabase、deleteArtifact、provideArtifact、advanceRestoreGeneration、markRestoreUnsafe、completeRestoreSafety。これは1テスト内ループであり、7件のテスト登録ではない。
- 報告（未検証）: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:563 U — generation boundary例外に対する汎用失敗を検査。tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:123-125,190-215 は実DB制約違反による境界失敗と同じ復元エラーを検査するが、integrationEnabled条件付きであり安定した代替と断定しない。
- 報告（未検証）: tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts:11 A — WAITING、旧世代INVALIDATED、同世代・現世代なし・不正型・RUNNINGの7入力で再開分類を検査。7アサーションを含む1登録。
- 報告（未検証）: tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts:106 A — 旧RUNNING ExecutionのINVALIDATED化、TaskのRUNNER_RECONNECT待機、時刻・version・履歴と件数を状態を持つ偽transactionで検査。実DB保存の証明ではない。
- 報告（未検証）: tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts:158 A — 既存WAITINGの理由・Task versionを保持し、旧Executionのみ失効・version増加し履歴を追加しないことを検査。
- 報告（未検証）: 登録の内訳: c0はトップレベル14件、そのうち1件が3子を動的登録。c1はトップレベル3件。合計17トップレベル＋3子＝20登録ノード、末端19件。分類は登録ノード単位でA 15、U 5。末端のみではA 15、U 4。

## Follow-up

- Uのエラー秘匿・boundary失敗について公開エラー契約と代替テストの安定性を確認する。必要なら基準コミットとの差分と実際のCI実行結果を別途確認する。
