# test-audit-control-plane-batch-118 実行Summary

- Task: test-audit-control-plane-batch-118
- Worker: slot-1
- Attempt: 75bdb20a-ae82-4775-8080-7b460ad5659a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:36:08.097Z

## 実行結果

静的調査による暫定分類: 宣言18件、登録されるランタイムテスト18件。A=16、U=2、B/C/D/E/F=0。ループはテスト登録ではなく既存テスト内の複数入力を検証する。Aは確認した関連テストとの比較で独自性を見いだした暫定評価であり、全リポジトリの完全な重複不存在を証明したものではない。実行状態と検出価値は独立し、CI対象でもアサーション不足はあり得る。テスト実行・変更・外部接続は行っていない。指定ベースラインは提示情報に基づき、現在のHEADとの一致は検証していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled-test runner、database gate filter、関連要件: 18宣言・18登録を確認。実行、テスト成功、HEAD一致、全代替テストの不存在は未検証。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:18-39 のPR・手動checkは npm run check を実行。package.json:45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-123 により対象3ファイルをコンパイルして通常テストとして発見する設計。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外はintegrationパスに限られ、unitは対象外。環境や先行ステップ成功が前提で、実行成功の証拠ではない。対象の宣言にskip・条件付き登録はない。
- 報告（未検証）: 仕様根拠: spec/requirements/07-conflict-and-gates.md:321-333 は無効Executionの更新拒否、未統合のPR close／branch削除、統合済みRevert後のCANCELEDを要求。spec/requirements/05-local-runner.md:46-48,121 はCredentialのbinding・期限・更新・失効と再接続時の新規Sessionを要求。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:170 A — post-Revert confirmation validates Session and binding before accepting: 正常受理1回、空入力・別session・別generation・不正confirmation・欠落session・別runner bindingをINVALIDとし、受理数不変と依存未構成時のunavailableを確認。ループ内4入力は別登録ではない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:217 A — claim pauses only for a genuine stale handoff and rejects a missing Session: 真正staleをPAUSED/PROJECT_SCOPE_DENIEDに変換し、同じcodeの偽オブジェクトは伝播、session欠落ではrepository呼び出しを防ぐ。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:241 A — claim returns one protocol command and then EMPTY: repositoryが一度handoffを返した後nullを返すとCLAIMED→EMPTY、PR targetとassignedRunnerId・attemptを正しく出力する。実DBのclaim排他を検証するものではない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:280 A — claim maps an integrated target to one Revert Request command: INTEGRATED/SQUASH bindingをCREATE_REVERT_REQUESTとsource PR・base・integrated SHA・method・content IDへ変換する。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:323 A — claim rejects mismatched targets and incomplete dispatch bindings: null target、bindingId/projectId/taskId/executionId/snapshotId不一致、assignedRunnerId欠落、repositoryRunnerBindingId欠落、dispatchAttemptId欠落の9入力すべてunavailable。1登録内のループ。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:351 U — acceptResult forwards a confirmed Revert integration observation: mock repositoryへCREATE_REVERT_REQUESTとREVERT_INTEGRATED stateが渡ることのみ確認。branch・commit・method・content等のフィールド完全性や結果を検証せず、他のテストとの同一境界重複も未確定。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:413 A — stale attempt errors stay fixed and contain no remote data: mock repositoryの真正staleエラーが同じ型・codeで伝播しmessageにfeature/github/credentialを含まない。古いattemptの実際の判定自体は検証しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:460 U — production bootstrap validates deployment-owned HMAC configuration: credentials directory欠落時の例外と一時ファイルを用いたowner生成・2メソッド存在を検証。startや実際の認証、TTL反映、鍵の利用までは検証せず、他のbootstrapテストとの重複未確定。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:195 A — credential issuance persists only a dedicated HMAC digest: 発行値の形式・runner・generation、保存されたdigest長、平文との相違および保存rowに平文がないことを確認。固定HMAC値の正しさは確認しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:209 A — request verification distinguishes rejection from dependency failures: 不正credentialとDISABLED runnerはnull、credential/runner/generationの各storeが投げる偽codeオブジェクトは固定unavailableとなる。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:241 A — a reconnect closes the previous session and generation mismatch fails closed: 旧session CLOSED、新session CONNECTED、runner PAUSED・receipt intent保持・version、およびgeneration不一致時nullを確認。mock transactionでありDB競合は未検証。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:268 A — aborting a prepared rotation preserves the old credential: rotation準備・abort受理・新credential拒否を確認。ただし旧credential接続の戻り値はassertされず、名称が示す旧credentialの正常利用は直接検出しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:318 A — expired credentials cannot authenticate: 発行後30日でconnectSessionがnullになる期限境界を確認。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:329 A — credential revocation and session fields independently fail closed: revokedAt、session runnerId・generation・status・closedAtの個別変更でnull、正常sessionを受理し、runner不一致時にstatus getterを評価せず拒否する。4 patchは1テスト内ループ。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:357 A — finalization activates the replacement before rejecting the old credential: prepare・finalize受理・再送受理と旧credential拒否を確認。ただし新credential接続の戻り値はassertせず、実際の有効化や処理順序は直接証明しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:410 A — a conflicting credential activation rolls back the preceding revocation: PREPARED更新件数0を注入しnullとcredential rowsの完全復元を確認。fixtureがrollbackを模擬しており実PostgreSQL transactionのatomicityは未確認。
- 報告（未検証）: tests/unit/awop-07-12-r6-runner-authentication.test.ts:439 A — invalid credential requests reject without exposing the credential: 不正credentialの接続・不正lifecycle requestがnullでsessionが増えないことを確認。エラー・ログにcredentialが出ないことはassertしていない。
- 報告（未検証）: tests/unit/awop-07-12-remote-cancel-contracts.test.ts:9 A — remote branch syntax keeps shared and boundary-specific restrictions: shared parserで有効5値・無効11値、両boundaryで通常branch受理・末尾slashとcredential風文字列拒否、release-/fixのboundary差を検証。全て1登録。対象値は有効: main、feature/task-123、a/、a.lock/next、a×512；無効: null、1、空、先頭空白、先頭slash、空白、二重点、二重slash、末尾点、末尾.lock、a×513。
- 報告（未検証）: ループ展開の残り: transport:170 の入力は {}、別session、generation=2、空integrationConfirmation；transport:323 は記載の9件。authentication:329 は別runner・generation=2n・CLOSED・closedAt設定の4件。contracts:16 はcloseDeleteBranchとtargetBindingBranchの2 parser。これらはデータ駆動の追加test登録ではなく、18登録中の反復assertion。
- 報告（未検証）: B/Eに必要な同一入力境界・結果・faultを満たす代替は特定していない。C/D/Fに該当すると断定する根拠もない。Aには重要な安全契約を含むが部分的な弱いassertionも混在するため、個別削除やカバレッジの十分性をこの分類から推定しない。

## Follow-up

- なし
