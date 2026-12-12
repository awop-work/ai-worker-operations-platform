# G1の初回解析とG2のHTTP移植照合

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane、spec、runner
- Updated At: 2026-11-30T08:56:00Z

## Stagingの開始状態

共有Stagingの `awop-demo` で登録コミット `504a6944aec6`、Runner許可1台・PAUSED、依頼・承認・READYタスク・解析割当・草案・確定マップ各0件を確認した。マップのルートは1件で、自動初回解析の要求は保留中だった。

## 初回解析

Control Planeの[PR #175](https://github.com/awop-work/awop-control-plane/pull/175)のコミット `692fb3a` は、リポジトリ登録時に保存された初回解析要求を自動処理で扱う。登録者の管理権限とRunnerの権限・セッション・CLI利用可否を確認したあと、GitHubのデモのmainが対象コミットを指すか照合する。実行前に権限とセッションを再確認し、登録コミット更新と解析発行を同一トランザクションで確定する。対象はデモPR直前の登録に限り、既存の依頼・解析・草案・マップがある場合は登録を更新しない。

pushしたコミットの使い捨てPostgreSQL 16で移行80件を適用し、自動初回解析2件、固定タスクの受領・Lease・結果返送1件、Runner失効1件が成功した（計4件、スキップ0件）。GitHubの[修正コミットのCI](https://github.com/awop-work/awop-control-plane/actions/runs/46371255843)を開始した。

## G2で確認した範囲

M0のTS側74ルートファイルから96操作、配布コミット `c81dc98f` の75ファイルから97操作を抽出し、HTTPメソッド・パスで比較した。差分は実行前Lease照会の追加1件。Staging VPSのRustバイナリが出力した97操作は、配布コミットのTS側と全件一致した。PR #175のバイナリが出力したカタログもVPS上の出力とバイト単位で一致した。[機能台帳](../../../../research/migrations/rust/feature-inventory.md)

中央の両配布ワークフローがRustのパッケージを選ぶ条件、Control Plane側でNextを呼ぶ開発入口、実DBのTSテスト21ファイルと別の結果返送テストを照合した。実際のVPS配布先はStaging。HTTP入口の照合だけでは各テストの副作用・権限・競合の同等性までは確認できない。

旧TSの登録解除試験とRustの `runner_session_http` を照合し、最終コミットの使い捨てPostgreSQLで固定タスク試験1件と登録解除試験1件が成功した（各スキップ0件）。登録解除の途中失敗・認証との競合・資格情報更新との競合の3ケースは、今回のRust試験では確認できていない。

## 署名済みRunnerとゲスト

MacにインストールされたRunner 0.2.0はmacOSの厳格な署名検証に合格し、ローカル状態は接続済みだった。専用ゲストの独立した複製に、Agentインストーラを読み取り専用ディスクとして接続した。ネットワーク、ホストフォルダ共有、クリップボード共有は無効。署名済みRunnerによる実タスクの受領・Lease照会・結果返送・取消し・再接続と、旧実装の最終撤去は未完了。

ゲストの通常終了要求後もUTMがディスクを保持したため、利用者の選択に従いG1専用コピー1台の電源を切った。停止とディスク解放を確認し、macOSのDataボリュームを読み取り専用で照合した。macOS初期設定は完了済み。テストAgent、本体用LaunchDaemon、パッケージ `app.awop.c6-r9.test-guest-agent` のインストール記録はいずれも無かった。検証後、ボリュームを取り外した。


## Rust RunnerのCLI利用可否通知

Stagingで許可済みのRunnerは `PAUSED`、受付意思は `ENABLED`。設定は完了し、現在の世代に直近30秒の接続がある。Control PlaneはこのセッションにCodexが利用可能という報告を持っていなかった。Macのローカル診断はCodexの認証を確認できている。0.2.0のソース `050172c` では通常のRust常駐サービスに旧版相当のCLI利用可否の送信処理がなかった。移植元チケットは [AWOP-09-21-C12-D1](../../../09-interface-and-artifacts/tickets/AWOP-09-21-C12-D1-runner-cli-availability.md)。

修正版0.2.1はRunnerの `f25d5bc` を基に、接続中のセッションへCodexとClaude Codeの状態を通知する。プローブの出力から列挙値だけを送信する。送信失敗後の再試行と、確認中にセッションが変わった場合の送信中止をテストした。`cargo fmt` 検査、ライブラリ269件（既定の除外3件）、リリースビルド、未署名配布物の検証に成功した。ローカル検証版のソース差分はSHA-256先頭 `09e0426d5d47bf97`。Appleはアプリの公証を承認し、署名、公証チケット、Gatekeeperの検証が通った。

DMGもAppleの公証を通過し、公証チケット、署名、SHA-256（先頭 `40485c8bd9ef6daa`）と内部アプリを検証した。このMacで常駐サービスとFinderのアプリを0.2.0から0.2.1に更新。登録ファイルはバイト単位で一致し、Runner IDも維持された。PAUSEDでの起動を確認して通常起動に切り替えた。Stagingの現在のセッションでCodexとClaude Codeの `NOT_CONFIGURED / CLI_CONFIGURATION_MISSING` が初めて記録された。Macの設定と一致する。更新前後とも、このRunnerの未終了Executionは0件だった。

Control Plane PR #175の通常CIは `test:run:regular` の途中で30分の上限に達した。それ以前のアーキテクチャ検査、Lint、Webの型検査は終了している。Rust契約ジョブは44分23秒で成功。通常CIに依存する初回のDBジョブはスキップされ、同じコミットで試行2を開始した。

## PR #175のマージと新しい検証用VM

CIの試行2では通常検査が15分39秒、重要なDB検査が11分17秒で成功し、先のRust契約検査と合わせて必要な3ジョブが通った。PRを `develop` にsquashマージしたコミットは `3136fdf165ce`。[自動Staging配布](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46380966671)が開始した。

利用者が選んだ新規ゲストに、手元のmacOS復元イメージ（ビルド `26B131`）からOSのインストールを開始した。旧ゲストとは異なるマシンIDと64 GiBの空ディスクを用意した。ゲストのネットワークとホスト共有は無効。Agent配布用の読み取り専用メディアは元のISOとSHA-256が一致した。

macOSのインストールが正常終了し、UTMで新規ゲスト「AWOP G1 Fresh macOS」を起動した。日本語の初回設定画面が表示され、利用者にゲストのローカル管理者アカウントの作成を依頼した。旧試験用コピーは状態をディスクに保存して一時停止した。

## 結果返送後のDBテスト

TSの専用DBゲート11ケースをRustと突き合わせた。実装結果の重複排除、Explore後のSupervisor判断、CLI受領からの継続の3ケースで検査内容が一部重なる。残り8ケースは直接対応する実DB検証を特定できなかった。例えば、確認済みの影響範囲を保存してからFinalizerを配信する順序と、checkpoint保存失敗時のロールバックは旧試験が検査する。G2でこのCIを撤去する前に同じ性質を保証する必要がある。[11ケースの照合記録](./20261130T082900Z-g2-result-continuation-parity-slot-1-attempt-01.md)

参考評価を12項目とも実際のDBアサーションで再確認した。Jevは指摘1をNO_FIX、2・5・7・8をFOLLOW_UP、3・4・6・9〜12をUNRESOLVEDとした。いずれも確信度が基準未満だった。Coordinatorは1を既存試験の説明として受け入れた。2〜12の修正要否を決めるには、各項目で同じ失敗を検出できる実DB試験の結果が必要となる。今回の照合で旧ゲートの撤去条件を満たした項目はなかった。

## Protocolの配布差分

現行StagingのRust Control Planeと署名版RunnerはProtocol `529b060` を利用する。main `37b6880` との間でschema・生成物・共通fixtureは一致したが、計画リビジョンの再送判定に差があった。同一の合成コマンドで数値表記を変えて両版のRust関数を実行した。基準値 `1` に対して、配布版は `1.0` と `1e0` を拒否し、mainは両方を再送として認識した。`2` は両方で拒否した。CPとRunner双方の会話処理にこの関数の実際の利用箇所がある。G2の台帳に依存更新・再確認が必要な差分として記載した。

## Runnerの旧CLI参照

公開CLIの読み取りレビューを受け入れた。ヘルプのコマンド名はRustで処理されるが、未定義入力で旧JSを読む経路が残る。署名版0.2.0と0.2.1は同じ未定義オプションを渡すと終了コード1、旧TSのCLIは安全な入力エラーで終了コード2を返した。G2の機能台帳へ修正対象として記録した。[レビュー報告](./20261130T075558Z-g2-runner-public-cli-parity-slot-1-attempt-01.md)
