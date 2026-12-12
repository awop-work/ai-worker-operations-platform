# G1・G2 Staging Runnerの更新・切戻しと配布版の照合

2026-11-29 UTC。Coordinatorによる実機検証。G1-Aは一部確認、G1-BとG2の受入は保留。[前回の検証](20261129T030158Z-g1-g2-verification.md)・[互換行列](../../../../research/migrations/rust/compatibility-matrix.md)

## G1-A 同じMacでの更新と切戻し

| 操作 | 実測結果 |
| --- | --- |
| 旧Runner 0.1.55をStagingに登録 | 正規のセットアップ画面と署名済みアプリで登録。Staging画面に「接続成功」と表示された。ダウンロードリンクはログイン済みのブラウザでもHTTP 404だったため、Stagingの配布メタデータとSHA-256が一致した保管済みDMGを使用した。 |
| Rust版0.2.0へ更新 | 署名済みアプリの更新処理でPAUSED起動。開始後はサービスが稼働し、Stagingに接続した。Runner IDと登録ファイルは更新前と一致した。 |
| 旧版0.1.55へ切戻し | 実行対象が0.1.55に戻り、LaunchAgentが稼働し、接続状態がtrueになった。Runner ID、登録ファイル、LaunchAgent設定が更新前と一致した。 |

両DMGのSHA-256は、0.1.55が `d185c5c821a334037c99103cabcc7fcd1a968b35eb1e4d56c407f8589931f4cb`、0.2.0が `2271b85fb352f512ee8f560a99c18d4f0e613d9278edc5e5dca8439b101504d5`。旧版のアプリ署名・公証チケットを検証し、候補と署名チーム・アプリ識別子が一致した。端末には更新前から操作JournalとTask Checkpointがなく、履歴のある端末での読み戻しは今回の測定に含まれない。

検証対象は `awop-work/awop-demo` の `main`（`504a694`）。Stagingに表示されたタスクは0件で、登録した端末とリポジトリの実行許可は未設定。試験用の25秒待機スクリプトをローカルの隔離コピーに用意し、正常終了と途中停止を確認した。Stagingでの受領、実行直前のLease照会、結果の返送・再送、取消し、処理後の再接続は未検証。

通常のタスク作成画面はAIとの仕様決定から始まる。一方、配布版Runnerの試験経路は、専用ゲストと固定コマンドを要求する。この端末の既定の場所に実行可能な形式の試験ゲストはなく、Stagingの通常操作でこのコマンドを投入する経路も確認できなかった。既存のC6結合試験は専用DBにProjectやTaskを直接作るため、共有Stagingでの実行には使用しなかった。[Runnerの試験条件](../../../05-local-runner/tickets/AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md)・[Staging側のタスク生成](https://github.com/awop-work/awop-control-plane/blob/c19e46df24b8c4e3fd3fe1fe3c016cc68a52ed99/src/control-server/workflow/task-workflow-production-continuation.ts#L126)

## G2 実際の配布版との比較

- 0.1.55のRunner本体のJavaScript 154ファイルすべてが、ソース `7ca261c` をTypeScript 6.0.3でビルドした結果とバイト単位で一致した。`e5335b7` も同一のソースツリーを持つため、配布時のコミットは一意に特定できない。0.2.0の配布物にはRust実行ファイルとTypeScript解析器用のNodeが含まれ、旧版のサービスの起動ファイルはなかった。
- 0.1.55に同梱されたProtocol（`4d3c33f`）に共通の35ケースを適用した。既存比較器の期待値とそのまま一致したのは14件。11件は旧版の関数名、10件は戻り値または例外の表現が異なった。旧版の公開関数を使って戻り値・エラーコード・対象フィールドを照合し直すと31件が一致し、残る4件も拒否理由とメッセージが一致した。4件の例外名は旧版が `OperationValidationError`、期待値が `Error`。入力と期待値は全ケースで元のfixtureを使った。
- Rust候補が固定するProtocol（`529b060`）をソースから展開し、依存を固定してオフラインで `established_shared_fixtures` を実行した。同じ35ケースがすべて成功した。この結果が確認するのは共通検証関数の挙動までで、通信やタスク実行の受入はG1に残る。[共通fixtureとRustテスト](https://github.com/awop-work/awop-protocol/blob/529b0604741e1a0a2aecc2216fad9d601eb772d6/crates/awop-protocol/tests/conformance.rs#L48)

G1-BのStaging Control Plane切替とG2の旧実装撤去は未実施。実S3からの復元は利用者指定により今回の検証対象外。
