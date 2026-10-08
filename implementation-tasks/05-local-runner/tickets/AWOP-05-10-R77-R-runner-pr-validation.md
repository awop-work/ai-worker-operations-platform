# AWOP-05-10-R77-R: Runner未公開修正のPR検証

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：9a1fc10fa08f56278f3e9ad58be28cbb6679a95b
- Integration target：origin/main
- 優先度：P1
- 見積もり：0.3人日
- 対応要件：親R77、AWOP-05-10-R76-R
- 依存：AWOP-05-10-R76-R（DONE）

## 目的

Runnerの接続安定性・返信保持・更新終了待ち・安全なPath修正を最終回帰で確認し、今回Sourceのcompiled runtimeとPR入力を引渡す。

## Write Scope

- `src/installation/installation-lifecycle.ts`
- `src/runtime/cli-adapters/conversation-path-boundary.ts`
- `src/runtime/runner-conversation.ts`
- `src/transport/task-transport-http.ts`
- `src/transport/transport-session-contract.ts`
- `src/transport/transport-session.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-05-11-c2-task-transport.test.ts`
- `tests/unit/awop-09-21-c3-runner-conversation.test.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `tests/integration/awop-12-05-runner-faults.test.ts`（一時TCP失敗後も同一Sessionで再試行する契約へ期待を整合）
- `tests/unit/runner-task-watch.test.ts`（client abortとserver側socket closeの非同期差を待ち、polling停止を検証）
- `tests/fixtures/awop-05-10-c1-macos-installation/index.ts`（終了待ちに整合するsynthetic Launchctl stateのみ）
- `dist/retained-source-pr-validation/`（sanitized検証handoff、build後に作る）

## 受け入れ条件

- [ ] 最終10採用fileでnpm run typecheck、npm test、npm run test:integration:compiled、npm run build成功。必要環境によるskipを明示し、safe fixtureと実機/署名を区別する。
- [ ] 今回Sourceのdist実体をCP synthetic processへ引渡し、runtime entrypoint/checksumを示す。Buildで消える旧dist/local-source-cleanupのhandoffはrootに既に恒久保持済み。署名配布物/consumer artifactが別途distにある場合は消去前に報告する。
- [ ] 認証失効/世代/owner拒否、unsafe path/secret防止、same-operation重複、Web journal保持と旧Sessionへ送信しない、更新停止待ちを保持する。
- [ ] package0.1.31と固定Protocol、nested integration discoveryを維持。Version bump、署名、公証、配布、installed Runner再起動、R67不足の実装はしない。
- [ ] 129局所成功を保持し、全体counts/skip理由・Source checksum・compiled consumer handoffをsanitized記録。手書きToolingはTS型検査対象のみ、JS/MJSを追加しない。

## Gateと制約

all Workers IDLE、dirty10fileはR76採用Source、origin/main更新なし、他Repoと非重複。R67 attempt CLOSED/同時retryなし。rootR76恒久handoffが入力、破棄済みコピー不要。Source修正は上記範囲の回帰だけ。他Scope不具合は最小pathを報告。普通checkout/他Repo/DB/実AI/credential/Session/Commit/Pushに触れない。

## Attempt 2 修正指示

Attempt 1を回収済み。Coordinatorが制限外unitを実行中のため、開始時はfixtureの調査・局所Source修正だけを行い、build/full testは実行しない。Launchctl print fixtureのstdout/stateを終了待ちContractに整合させる。実装の停止待ちを弱めない。報告に最小変更と必要compiled更新Commandを示す。Coordinatorが最新compiledへの局所反映と制限外integrationを担当する。現在の恒久compiled archiveはroot acceptance-artifacts/retained-source-pr-r77/runnerへ保持済み。Product Sourceを変更しない。

## Coordinator検証（進行中）

Attempt2 fixture変更を回収・実差分確認。制限外npm testは714件中713成功、失敗0、署名App入力を要する任意1件skip。Attempt1のsocket/GUI失敗は制限外で再現せず。build/typecheck成功済み。fixtureを含むtest TSを削除なしで再compileし、制限外全integrationを実行中。Runtime Source10fileはR76同一のまま。恒久Archive checksumは6e86d96145ca66a7d574a1e0a7ac954bdb7afdeacab4337981f6038cd4f22716。

## PR引渡し

利用者の指示により追加ローカル検証を待たずPR https://github.com/awop-work/awop-runner/pull/50 を作成。Head cc331eedc8344d5e670939fa88be90f311fef50a、base main。完了していないACは未確認のまま保持し、PR存在のみを根拠に_acceptしない。

## 2026-10-06 PR指摘修正

一時TCP失敗後のIntegration Testを、同一Sessionで再試行する契約へ修正した。再接続なし、結果送信1回、Commandの投影1回、同じSessionでのHeartbeat成功を確認する。認証失敗・明示的なSession失効の拒否Testは保持した。

制限外の全Integration Testは175成功・失敗0・skip0。型検査、Test compile、TypeScript／Native Buildも成功した。制限内で発生したsocket EPERM・AppKit失敗・VM設定timeoutは制限外で解消した。送信前に同じworktreeへ別作業の変更が追加されたため、PR Headの独立checkoutへ今回の1ファイルだけを移し、型検査・Test compile・対象Integration 1件・通信Unit 13件を再確認した。別作業の変更はCommitへ含めていない。

利用者の明示許可後、Commit f0557ee99a16fc938c9464c2a03bbaebfc2943e9をPR #50へPush。元のGroup worktreeもfast-forwardし、別作業の未Commit変更を保持した。最終HeadのCIは確認中。署名・公証・配布・Mergeは行っていない。

そのCIで既存IPC監視Testが、client abort直後のserver側polling回数を即時に固定して失敗した。socket closeの通知は非同期のため、処理中のpollが終わるまで最大1秒待ち、pollingが停止することを検証するようTestだけを修正した。独立checkoutの型検査・Test compileと全Unit Testは714件中713成功・失敗0・署名App入力を要する任意1件skip。追加ファイルの送信許可を得てCommit 2653087ee071335439533bb073ca2fc2dd3a23a0をPushした。最終HeadのCIは確認中。

最終HeadのCI run 37357289397は成功。型検査、Unit／Integration Test、Runner Build、未署名配布物検証が通過した。

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
