# R2-W05の結合確認と後続の作業

- Worker: `coordinator`
- Attempt: 手動記録／R2-W05-integration 01
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-17T16:33:00Z

## 実行結果

R2-W05で確認した15件は、前の区切りで対応済みの3件を含めて個別に確認した。報告前の訂正APIは、着手順ではR2-W03に計上し、残り14件をR2-W05に計上する。下書きから別の相談を始める4件と、一括再解析の連続確定1件も同じPRに収めた。依存順に従い、追加の5件はR2-W06とR2-W07に計上する。

## 変更Path

| リポジトリとPR | 提出先 | 照合した版 | 確認範囲 |
| --- | --- | --- | --- |
| [Protocol #33](https://github.com/awop-work/awop-protocol/pull/33) | main | 0b19a17c | 担当通知、報告の訂正、管理用認証、PR提出先と下書きの契約 |
| [Workflow #8](https://github.com/awop-work/awop-workflow/pull/8) | main | 8fc0e064 | 検証と評価を通じた自動修正の上限と予約 |
| [Runner #85](https://github.com/awop-work/awop-runner/pull/85) | main | f3602c5a | 停止・再開と両CLIの実行、下書きの明示操作 |
| [Web #71](https://github.com/awop-work/awop-web/pull/71) | develop | b131dddc | 優先度、受領、報告の訂正、下書きの確認と開始 |
| [Control Plane #205](https://github.com/awop-work/awop-control-plane/pull/205) | develop | 335ee13d | 下書きの保存と削除、解析の予約と確定、移行3件 |

## 検証

- [下書きの保存と別の相談](../../tickets/17-phase-2/AWOP-17-04-C7/20261217T163042Z-coordinator-attempt-01.md)はWebの通信実装とサーバーで処理した合成データを照合した。両CLIの模擬通信とサーバー側のCLI用HTTP試験を別々に確認した。
- [解析結果の確定](../../tickets/17-phase-2/AWOP-17-15-C11/20261217T163042Z-coordinator-attempt-01.md)は修正前の競合を再現した後、専用DBで両順序と拒否時の保存状態を検査した。Control Planeは全ターゲットのClippyと既定のワークスペース試験が成功。既定で除外される試験は変更対象のものを個別に実行した。
- Webでは優先度を変えた後の並び、受領の応答が失われた場合の照合、[訂正と取消し](./20261217T121454Z-AWOP-17-19-C7-coordinator-attempt-01.md)を模擬APIとブラウザーで確認した。
- Workflowは検証・評価の混在、途中合格、再送、上限到達時の停止を専用DBで確認した。Runnerは[両CLIの実行と通知](./20261217T145620Z-AWOP-17-13-C3-coordinator-attempt-01.md)をMacとLinux ARM64の隔離試験で確認した。
- 実装の5リポジトリとも、PR作成時のGitHub上の変更ファイルとコミットを照合し、作成直後の作業ツリーにステージ済み・未ステージ・未追跡の変更がないことを確認した。

## Findings

- 共通契約に処理を重ねず、Workflowで予約、Runnerで実行可否と停止記録、Webで表示と明示操作、Control Planeで本人・版の照合と永続化を行う。各変更から主な呼び出し元と失敗時の試験を追った。機能の切り替えや不要な依存を追加する変更はなく、構造の修正を別途要する点は見つからなかった。
- 共通契約の固定版はWebが13453344、Runnerが27a09ae8、Control Planeが8087d7c1。下書きは既存の本文と応答の形式を保ち、別の相談を始めるときにだけ専用のクエリを使う。

## Follow-up

[実行順](../../../EXECUTION_ORDER.md#機能間の結合確認)に、受付・受領・通知・権限と保存を含む後続の確認先を記載した。実環境への配布、実際のAIや顧客データでの実行、実機検証の代替は行っていない。
