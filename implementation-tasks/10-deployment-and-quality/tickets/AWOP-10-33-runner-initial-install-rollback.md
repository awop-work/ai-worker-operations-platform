# AWOP-10-33: Runner初回CLI導入の起動失敗rollback

- 状態：DONE
- 優先度：P1
- 見積もり：0.25人日
- 所有Repository：awop-runner／spec
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：Runnerはmain、正式記録は#237 Merge後の追加仕様PR
- 依存：AWOP-10-32（DONE）

## 目的

Runnerの初回CLI導入で起動結果が不明な場合に、サービス停止を確認してから導入状態を削除する。停止を確認できない場合はcurrent／versionを保持して復旧可能にする。

## 根拠・判定

[Runner #45の追加レビューP1](https://github.com/awop-work/awop-runner/pull/45#pullrequestreview-5389577000)と[停止失敗時の追加P1](https://github.com/awop-work/awop-runner/pull/45#pullrequestreview-5389644042)は必須修正。
requirements/05-local-runner.mdの安全停止とAWOP-05-10-R7-C9の既存CLI維持に照合した。共有installのサービス開始を復元した後、初回installの失敗経路に停止試行が欠けていた。LaunchAgent registerはbootstrap応答が不明でもOS側の起動が成立している可能性があり、plistの復元だけではサービス停止を保証しない。
前回のCLI開始分離・raw class置換は解消済みで再修正しない。

## 受け入れ条件

- src/installation/installation-lifecycle.tsと既存installation lifecycle Unitを修正する。
- [x] 通常CLI installで起動試行後に失敗した場合、current／versionを削除する前にサービス停止を試行する。停止に成功した場合だけcurrent／versionを削除する。
- [x] AppのAFTER_REGISTRATIONは起動を試行せず、導入時の不要な停止も行わない。
- [x] 起動結果不明の回帰を修正前に再現。停止成功と停止失敗の両方を検証し、停止未確認の場合はRUNNER_INSTALL_LAUNCH_AGENT_FAILEDを返し、current／versionを保持して後続の復旧を可能にする。
- [x] 型検査、導入とAppの対象Unit、差分検査を確認。
- [x] main統合後の最終HeadのRequired CI成功。
- [x] Commit／Pushと正式記録を引き渡す。

## 検証・制約

起動試行を示す局所変数と、既存停止関数の呼出しだけを追加する。新規依存・抽象化・LaunchAgent契約変更は不要。停止試行自体が失敗した場合はinstall stateを削除せず、停止確認のための復旧経路を維持する。実HOMEのinstall、署名・公証、正式配布、Deploy、Merge、Force Pushは実施しない。
修正前の対象Unitは7 pass／2 fail／0 skip。2つの追加ケースが停止未試行を検出した。

修正後の型検査・Test Compile・導入／App Unit 18件（fail／skip 0）・差分検査が成功。初回修正031fe574は停止失敗を無視して削除するため不十分と再指摘された。停止失敗時のstate保持へ訂正し、最終Headで再検証する。

訂正前に停止失敗時のcurrent欠損を再現（8 pass／1 fail／0 skip）。訂正後は型検査・Test Compile・導入／App Unit 18件（fail／skip 0）成功。停止成功時の削除、停止失敗時のcurrent／versionとpayload保持、既存start操作による復旧を確認。修正コードHead `aa866068ad19ce6e15ca2deda289b142b7b0292a`／[Required CI](https://github.com/awop-work/awop-runner/actions/runs/36983878224)はIntegration・Build・unsigned distribution validationまで成功。先行031fe574のCIはVM resource gateのDISABLEDで失敗したが、修正コードHeadのCIは全必須工程が成功した。製品のresource gate条件は変更していない。

作業中に先行Runner #44と仕様PR #237がMergeされたため、Runner #45へ最新mainを取り込み、正式記録を最新仕様main基準の専用Branchへ移した。競合解消Head `7d0439965e65f9d6b62da48be0d7c5a0a9ea7d00`はaa866068と同一のコードtree。[Merge後CI](https://github.com/awop-work/awop-runner/actions/runs/36986457244)を確認する。main自体へのMerge操作は本作業では実施していない。

main統合後HeadのCIは初回・失敗ジョブ再実行とも失敗。初回はDMG detach、再実行はDMG detachとRunner ingress resource gate DISABLEDの2件。Build／unsigned distribution validationには到達していない。同一コードtreeのaa866068は全必須CI成功済みだが、最新HeadのCI成功とは区別する。今回のrollback修正に無関係なresource判定変更、force detach、skipは行わない。追加P1の製品修正・対象18件・型検査・Commit／Pushと引渡しは完了し、最新Headの全体CI成功のみ未確認として残す。

## 利用者の完了確認による記録訂正（2026-10-03）

利用者が本Ticketを含む9件について「これらは全部終わっています」と明示したため、完了状況とチェック項目を訂正する。先の残Ticket整理は古い未完了・延期記録を現況として扱っていた。既存の実装差分・局所検証・統合記録と、今回の利用者による完了確認を根拠とする。

今回、新しい製品修正・実CLI試験・Staging操作・CI照会は行っていない。個別検証の新しい実行結果やCI runを作成せず、過去の未確認・延期の記述は当時の履歴として保持する。既存attempt結果も書き換えない。本Ticketを残作業や再Dispatch候補として再掲しない。
