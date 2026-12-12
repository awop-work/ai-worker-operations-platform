# Rust版Runnerの実機切替とローカルControl Planeの移行

2026-11-29 UTC。Coordinatorが検証用MacのRunnerを更新し、中央リポジトリとControl Planeの開発用起動処理を変更した。[前回の切戻し記録](20261129T034800Z-g1-runner-staging-g2-protocol.md)

## Runner

前回の切戻しで稼働していた0.1.55から0.2.0へ切り替えた。配布DMGのSHA-256は `2271b85fb352f512ee8f560a99c18d4f0e613d9278edc5e5dca8439b101504d5`。macOSでアプリの署名と公証チケットを確認し、タスク・リポジトリ実行許可のない端末で正式な更新処理を実行した。

アプリとLaunchAgentの実行先がともに0.2.0となり、起動後にStagingへの接続と登録ファイルの一致を確認した。切戻し用0.1.55を保持した。

## Control Plane

`make dev` と `make dev-control-plane` はRust実行ファイルの `--local-dev` を、`make db-migrate` はRust版 `awop-db apply-dev` を使用する。開発用のDB資格情報、HMAC設定、ループバックの接続先を検証する。開発DBの既存のSQL履歴を引き継ぎ、Webは従来のNext.jsを使用する。移行期間中のローカル切戻し用に `make dev-control-plane-legacy` を残した。[起動手順](../../../../README.md)・[DB移行手順](../../../../development/setup/local-postgresql.md)

使い捨てPostgreSQLの空DBで `make db-migrate` を2回実行し、初回80件、2回目0件の適用を確認した。成功した履歴行は80件。HTTPとHTTPSの各公開Originで `make dev-control-plane` から起動し、内部のヘルスチェックはどちらも200、未認証の本人照会は401、プロジェクト一覧は403だった。Runner接続のPOST専用経路はHTTP設定で未登録、HTTPS設定で登録されていた。配布サービスの `--serve` は従来どおりHTTP設定を拒否した。

中央のローカルテストはRust 4件・既存24件、Control Planeの設定テスト2件とHTTP契約テスト3件が成功した。Rustの整形、中央ツールのClippy、両リポジトリの差分検査も通過した。試験用コンテナと一時DBは検証後に削除した。

## 既存の開発DBとStaging

ローカルの `awop_dev` には `00000000000012_awop_08_04_baseline_draft` のチェックサム不一致が1件ある。DBに保存された値は `b1679d02cbf3…`、中央・Control PlaneのGit履歴で特定できたSQLは `d5cf8e1cbd47…`。改行コードを変えても一致しなかった。配布元の80件のうち3件は履歴に行がない。排出検査では未解決の会話11件、実行中タスクと有効Leaseはともに0件だった。既存DBの書き換え・リセット・会話の取消しは行っていない。

当該SQLが扱う2テーブルについて、正規SQLを適用した参照DBと既存DBの列・制約・索引の定義を各67件照合した。既存DBでは `baseline_drafts.updated_at` の既定値が `CURRENT_TIMESTAMP` で、正規SQLには既定値がない。また、`baseline_draft_history` の索引1件の名前が異なる。差が特定できたのはこの2テーブルの範囲である。

StagingではRust Runnerの接続まで確認した。G1-Aの `awop-demo` でのタスク受領、実行直前のLease照会、結果返送、取消し、処理後の再接続は未検証。StagingのControl Planeは従来の互換版が稼働しており、G1-Bの切替とG2の旧実装撤去は未実施。[切替の受入条件](../../../../research/migrations/rust/compatibility-matrix.md)
