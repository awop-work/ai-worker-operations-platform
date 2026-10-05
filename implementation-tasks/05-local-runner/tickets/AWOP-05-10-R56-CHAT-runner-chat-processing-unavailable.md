# AWOP-05-10-R56-CHAT: 受領済みWeb ChatのRunner処理停止を調査・修復

旧ID `AWOP-05-10-R56` はこのTicketのhistorical alias。文書上の正式IDは `AWOP-05-10-R56-CHAT`。過去のartifact directoryとSource testのID・名称は変更しない。Main側の `AWOP-05-10-R56` Ticketとは別の作業である。

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/03-request-contract.md §5（Local RunnerのSupervisor）、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R54-AUTH（DONE）

## 目的

登録済み・AVAILABLEなRunnerがWeb ChatのCommandを受領してもSAFE_STOPPED／RUNNER_UNAVAILABLEを返し、会話処理が進まない原因を調査・修復する。

## Write Scope

- `src/runtime/runner-conversation.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/conversation-transport-http.ts`
- `src/runtime/` の既存Conversation／AI CLI／Supervisor composition関連ファイル（上記経路に必要な範囲だけ）
- `tests/unit/`
- `tests/integration/`
- 型検査の既存設定（新Testを含める場合のみ）

## 受け入れ条件

- [x] Installed RunnerのWeb Conversation処理に入る経路を追い、RUNNER_UNAVAILABLEになる原因を外部AIへ送信せず再現する
- [x] 登録・接続・Repository実行許可・AI CLI設定が正常なとき、受領した新規WebメッセージをSupervisorへ渡し、Resultを送信できる
- [x] Session／世代の失効、不完全設定、Journal失敗、CLI失敗の既存安全停止とCredential保護を維持する。結果理由を成功に置き換えるだけの修正はしない
- [x] 会話CLIの作業場所とSandboxを明示し、会話処理からRepositoryのコードを変更しない。Task用Worktreeにコード変更を限定する既存要件を維持する
- [x] Journal／idempotencyにより同一Commandの再送でAIの重複実行を防ぐ
- [x] 修正前失敗・修正後成功の回帰Test、実配布composition相当のCLI test doubleを使う受領→実行→Result検証、対象型検査／Lint／diff checkが成功する

## 対象外

外部AI／Appleへの送信、CLI認証操作、署名・新版配布、利用者の開発DB変更、既存メッセージの自動再送、公開Protocol／Schema変更、認証／安全条件を外す変更、WorkerのCommit／Push。配布が必要なら正確な引渡しScopeをReportし、Coordinatorが後続を判断する。

## 調査入力

直前の新規送信で開発DBにConversation Command2件が生成され、RunnerがclaimしResult2件がAPPLIEDとなった。ただし両方SAFE_STOPPED／RUNNER_UNAVAILABLE。ローカルconversation journalが作られた。現在RunnerはAVAILABLE、受領意思ENABLED、設定完了、現在世代のSession・新鮮なHeartbeat、Project Binding1・Repository Binding1。従来の401はR54-AUTHで解消済み。過去の「Command0」の観測だけで未配信バグと断定しない。

Installed Runnerのstateを読む場合は値を出力せず設定の有無・安全なenumだけをEvidenceにする。Workerはユーザーのstate／アプリ／LaunchAgentを書換えない。まずSourceのdefault Supervisor／AI CLI compositionとrunner-conversation.tsの各RUNNER_UNAVAILABLE分岐、Journal、CLI availabilityを追う。安全なtest doubleで経路を再現し、原因に限定して直す。R55-CHATはControl Planeの配信経路を別Workerが検証しScope競合なし。

追加の読み取り確認では選択ProviderはCODEX、直近のCLI availabilityはAVAILABLE、Journal2件ともResult保存済みSAFE_STOPPED／RUNNER_UNAVAILABLE。常駐Runnerのcwdは非Git DirectoryであるOS root。default Codex argsは`exec --json`、cwd指定なし。CLI availability probeと実execの起動条件の違いを確認する。CLIのローカルhelpはGit外の実行に明示Optionが必要であることを示すが、承認／sandboxを迂回してはならない。会話用途の安全な実行場所と実行制限を保つこと。

## READY判定

R54-AUTH DONE、Runner Group worktree clean、同Branch・実行先を確認済み、Runner Scopeのactive attemptなし。新しい外部操作・Decision不要。

## 受入レビューの着眼点

REQ-05の「コード変更はTask用Worktreeに限定する」を守り、会話用CLIへ通常Repositoryの変更権限を与えない。単に通常Repositoryをcwdにする案は明示的なread-only境界のEvidenceを要する。REQ-05は複数Repository接続を許すため、ProjectにRepositoryが複数あるだけで通常会話を恒久拒否する条件を追加しない。公開Conversation CommandにはRepository選択がない。既存認可済み会話Contextを維持した安全な実行場所とread-only条件の最小解を検討する。

## attempt-01レビュー・継続

非Git cwdの実Codex preflightが外部AIへ接続する前に失敗すること、修正前の回帰失敗、Unit49／Integration7成功・型検査・Compile成功を確認して回収。配信HTTP／Journal／CLI doubleを含む受入Evidence。ただしResolverがProjectの許可済みRepositoryを1件に限定する新制限を追加していたため未受入。複数Repositoryを維持する会話作業領域とread-only実行の最小案へ同Ticketで修正継続する。TicketはIN_PROGRESSを維持。

## Coordinator受入

attempt-02の8Path実差分とSource／HTTP・CLI double・認可・停止・Journal Testをレビュー。会話作業領域をRunner所有のprivate Directoryへ分離し、CodexをGit外の明示read-onlyで起動。単一Repository制限と不要cwdProviderを除去した。Project／Owner／Runner／世代・ローカル実行許可、停止中のawait後の実行拒否を保持。公開Contract／Schema変更なし。修正前失敗、最終48 pass／0 fail／0 skip、型検査・Compile・diff check成功を確認。全体Buildと新版の署名・ローカル反映はR57が所有し、実AI送信は未実施。構造レビューでは既存compositionの小さい変更で責務が一貫し、追加の構造改善は不要。
