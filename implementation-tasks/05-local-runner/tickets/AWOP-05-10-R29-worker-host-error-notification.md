# AWOP-05-10-R29: Worker開始失敗とCoordinator通知の復旧

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 所有Repository：ai-worker-operations-platform
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 依存：なし（利用者のHost障害修正依頼）

## 目的と観測

R27 attempt-01はworker-2、attempt-02はworker-1で「failed to begin Ticket attempt」「notification failed exit status 1」。両方ともASSIGNEDのままでReportなし。通常終了Reportだけでなく、開始失敗でもCoordinatorへ通知され、回収／retryできるようにする。ユーザーの通知不達修正依頼を含む。

重要な仮説：現在 `npm run agents` は毎回 `agents:build` の `rm -rf dist/repository-agents` を実行するため、固定Hostがpollして_begin／_notifyをspawnする時と次のCLI buildが競合し得る。最後のDispatchのR26／R28はRUNNINGに進み、連続Commandの途中にあるR27は開始失敗している。決めつけず、実コードと隔離fixtureで再現・原因確認する。

Hostはbeginのstderrを捨てており、outer catchはReportを保存せず通知失敗のexitだけ表示する。通知のsafe environmentではPATHと明示WezTerm socketだけを渡す設計を維持する。秘密の環境値を広く復元する修正やRaw stderrの通知は行わない。

## 対象・方針

- 既存HostとCLIが同時に稼働してもcompile中に実行入口／依存が消えたり部分生成物を読む問題を最小変更で修正し、原因を確認する。重い全Tooling frameworkは作らない。
- begin／spawnの実行事故でもHostがexec_error Report artifactを保存し、Ticketを業務BLOCKEDへ変更せず回収／retryできるようにする。Task JSONは作らない。
- 通知失敗を黙って失わず、既存WezTerm transportでCoordinator通知を届ける。利用できないTransportには限定したretry／永続未送達の保持と明確なsanitized診断を使い、成功を装わない。不要なSession restart／停止は実行しない。
- safe environmentの秘密保護、同じattemptの重複exec防止、Runtime RootとWorker identityの固定を保持する。未承認外部サービスは使わない。現在のWorker Hostは実行中なので、採用に再起動が必要な部分は正直にReportし、勝手に停止しない。

## Write Scope

- `scripts/agents/worker-host.ts`
- `scripts/agents/launcher.ts`
- `scripts/agents/coordination.ts`（回収／retry接続に必要な最小変更のみ）
- `scripts/agents/agent-cli.ts`（実Pathが異なる場合は先にReport）
- `scripts/agents/agent-transport.test.ts`
- `package.json`（agents:build／agents入口／check:agentsの接続だけ、既存差分を保持）
- `tsconfig.agents.json`（ビルド問題の最小変更のみ）
- `.agents/coordination/README.md`（必要な運用説明のみ）

正式Ticket・Summary、製品Runtime、他者のMakefile／local HTTPS差分は変更しない。Handwritten tooling/testはTS。

## 受け入れ条件

- [x] 隔離Runtimeでbegin実行事故を再現し、exec_error artifactと通知／未送達の保持を検証。TicketはIN_PROGRESSで回収／retry可能
- [x] CLI buildとHostのbegin／notifyの競合を確認して修正し、実入口を削除せず関連回帰を検証する
- [x] 通知成功／失敗／限定retryを副作用のないtransport fixtureで確認し、環境Secret・Raw Logを漏らさない
- [x] npm run check:agents、npm run agents -- --help、diff checkが成功。現在Sessionを停止／再起動していない

## 開始Gate

Worker-1のR27未開始attemptをCoordinatorがRuntime上でerror保持・解放して本Ticketを割り当てる。R27はIN_PROGRESSのまま。Tooling変更は唯一のspec Workerが所有し、Coordinatorは正式Ticketと運用Recoveryだけを担当する。既存dirty差分を消さず、変更の所有範囲を確認する。

## 実装中SnapshotへのCoordinator観測

新しいcurrent symlink経由の `npm run agents -- _collect` がexit0だが状態更新も結果出力もしない。Nodeのmain guardがprocess.argv[1]のsymlink文字列とimport.meta.urlのrealpathを比較するとmainが起動しないため、実入口 `_collect` と `--help` が実際に動作することを確認する。Coordinatorは受入済みと誤認せずRuntimeを確認している。

Coordinatorは生成済みagent-cli.jsのrealpathを直接実行してR26/R28を回収できた。current symlink経由と実生成Pathの差を実CLIで回帰検証する。Workerは指示に従いCoordinator操作を行わない。

## attempt-01後の継続

check:agentsを新current世代の15ケースとlink checkerへ接続するScopeを追加した。実help出力と同様に実際の検証が新世代で行われることを確認し、completedで引き渡す。書込み制約で変更できなかったcoordination READMEはCoordinatorが更新する。既存Hostは停止／再起動せず、新しいHost挙動の採用に利用者の再起動が必要なことを受入記録へ残す。

## Coordinator受入記録（2026-10-03）

attempt-02のcompleted Reportまで回収し、4実装Pathと運用READMEのScope・差分を確認。Buildは成功後だけcurrent世代を原子的に更新し、稼働中Hostの世代を削除しない。CLIのsymlink main guardと既定Host起動先も確認し、実際の_collect／_dispatch／--helpが作動することを確認した。

begin／spawn事故のsanitized exec_error保存、重複exec防止、通知の永続未送達状態と限定retry、秘密環境値を渡さない境界を隔離fixtureで確認。check:agentsは新世代の15ケースと44文書のlink checkerで成功、実help出力、diff check成功。README追記後のlink checkerも成功。元R27事故の実際のstderrは旧Hostが捨てていたため原因は断定しないが、入口削除の再現とBuild競合・失敗保存の回帰を検証した。

Sessionを停止／再起動していない。CLI側の修正は現在の呼び出しから適用。起動中Hostは旧コードを保持するので、新しいHostの失敗保存・通知再試行を有効にするには全Worker IDLE後に利用者がSessionを再起動する必要がある。未送達時は最大3回・各subprocess15秒であり、Transport不通の間の到達保証はしない。この採用条件と世代保持をREADMEへ明記した。Commit／Push／PRなし。
