# G1・G2　StagingのRunner再登録とRust版の検証

担当はCoordinator。対象はStaging、中央ツール、Control Plane、Runner、Protocol。G1・G2の進捗は `partial`。

## G1　Staging

DB初期化後のStagingに検証用プロジェクト `awop-demo` を作成し、`awop-work/awop-demo` の `main` を連携した。Mac上のRust Runner 0.2.0の署名を検証し、Stagingの使い捨てコードで再登録した。Webに「接続成功」、Runnerに `connected=true` と表示された。対象リポジトリの実行許可が `completed` になり、署名済みCLIからプロジェクトのタスク一覧を取得できた。結果は0件。時間をおいて再度取得した際もサービスは稼働中で、一覧取得は成功した。実Taskの受領、実行直前のLease照会、結果返送、取消し、処理後の再接続は未検証。

試験用VMのHostは、所定のGuestと合成Worktreeを確認してから固定コマンドを受け付ける。MacにあるUTM原本はそのGuest形式と異なり、デモリポジトリの検証時点の `main` に固定コマンドはなかった。専用DBにTaskを直接作る既存の結合試験は隔離環境で使用する。[試験用VM接続](../../../05-local-runner/tickets/AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md)・[旧新Runnerの実測](20261129T034800Z-g1-runner-staging-g2-protocol.md)

VPSで稼働するRust Control Planeは `f72d5ef1`。現行のDBに対して、保管中の旧版 `c19e46df` の移行SQL全80件を照合し、すべて一致した。再登録前の排出検査は全8項目で残件0。旧新リリースの展開先はVPSに残っている。該当するActions実行で取得できる配布Artifactは両方とも0件で、配布手順に渡す検証済みのアーカイブ一式は確保できなかった。Staging上の旧版への切戻しとRust版への復帰は未実施。今回の検証では利用者指定により実S3を対象外とした。[VPSの配布記録](20261129T155647Z-staging-rust-cutover.md)

## G2　ローカル作業ツリー

中央の通常起動・DB移行・DB試験をRust側へ接続し、旧Control PlaneのPrisma準備と比較試験には専用のMakeターゲットを設けた。実DB試験は固定イメージからメモリ上にPostgreSQLを作成し、80件の移行を適用する。認証、OAuth、Runner再接続と失効、死活監視、プロジェクト削除、DB履歴を含む6スイート・9テストが成功した。終了後に既存の開発用コンテナだけが残ることを確認した。後片付けの失敗を終了コードへ反映した最終版でも9件が通過し、試験コンテナの削除を確認した。中央のローカル設定テストはRust 4件とNode.js 24件が通過した。通常セットアップと旧版向けセットアップのコマンド展開は `make -n` で確認した。依存の再インストールは未実施。

Control Planeの通常コマンドはRustを実行する。整形、Clippy、146テスト、リリースビルドが成功した。無効な起動引数とDB接続資格情報がない場合は、いずれもエラーで停止した。必須CIジョブは上流の結果を検査するようにした。YAMLからその条件を読み、シェルの判定が成功のみを通し、失敗・取消し・スキップを拒否することを確認した。開発DB向けの復旧手順も `db:migrate:dev` に訂正した。Coordinatorはこのローカル変更を受け入れた。[Control Planeの完了報告](20261129T173433Z-rust-control-plane-entrypoints-slot-2-attempt-02.md)

Rust Runnerの初回候補では、旧Nodeアプリを経由しない未署名配布物の組み立て、解析器、署名必須条件による未署名版の拒否を確認した。最終候補では `npm run build` で起動用配布物を用意し、`npm start` がそれを検証して再利用する。Coordinatorが `npm start -- --help` を2回実行し、どちらも同じ実行ファイルを更新せずに使ったことを確認した。ローカルの起動・配布コマンド変更を受け入れた。今回再登録した署名済み0.2.0と、この未署名候補は別の配布物である。[Runnerの完了報告](20261129T173245Z-rust-runner-distribution-cutover-slot-1-attempt-02.md)取消しに伴うRevert完了確認については、Rust版で新しい通知を永続化する通常経路の確認が残る。[初回の配布検証](20261129T165410Z-rust-runner-distribution-cutover-slot-1-attempt-01.md)

ProtocolではRust生成器が完成したモジュールツリーを固定ツールチェーンで整形するよう変更した。整形、Rustテスト38件（1件は通常対象外）、リリースビルド、生成器を含むTypeScript型検査、TypeScriptテスト257件が成功した。パッケージのドライランでは収録ファイル87件を確認した。再生成したRust 38ファイル・TypeScript 4ファイルはいずれも作業ツリーの生成物と一致した。

中央の `make verify` はProtocolのClippyで停止した。ライブラリが32件、テストを含むビルドが33件を報告し、うち14件は生成したenumのvariant間のサイズ差だった。一括実行で後続のControl Plane・Web・Runner検証には進んでいない。変更済みのControl PlaneとRunnerは前述の個別検証で確認した。今回のG2変更はローカルの未コミット差分で、VPSへの追加配布や新しいRunnerの署名・公証は行っていない。
