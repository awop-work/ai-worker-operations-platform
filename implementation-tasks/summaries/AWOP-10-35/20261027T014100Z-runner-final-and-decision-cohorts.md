# AWOP-10-35: Runner最終検証と判断重複の修正状況

Runnerの現行候補は、通常の全体実行と環境制約に対応した対象再実行を突き合わせ、Unit 1,068件成功・失敗0・任意の署名済み配布Fixture 1件skip、Integration 254件成功・失敗0・skip0を確認した。単一コマンドによる全件再実行ではない。IPC、AppKit初期設定、Guestを起動しないVM構成確認、テスト用VM境界の構成確認、未署名Keychain Bridge配布の対象再実行を区別して記録した。

未署名DMGの生成、チェックサム、配布ディレクトリと読み取り専用マウントによる内容検証が成功した。現行Repository 409記録（削除済み3ファイルを含む）、production入力358、test入力553、production出力161、test出力353を再照合した。新しい配布物のJavaScript・Native・Protocolのバイト対応も確認した。Keychain Bridgeは仕様どおり入れ子のApp Bundleへ配置される。証明書による署名、公証、実アプリのインストール、実Guest、Hosted CIは実施していない。

共通基盤に保存したRoot証跡のSHA-256は `ad3c836160803a6444e363007a13732906df77216fa8ab63020c985d48248aee`。元のWorkerのpartial Reportと失敗記録は保持している。照合用ツールでは削除を示す`MISSING`と通常ハッシュの区別、およびBridgeの配布先対応を修正した。製品コードの修正は伴わない。

Control Planeの追加修正は次の状況である。

- AWOP-09-21-C2: Task Plan生成結果の型を比較処理まで維持し、内部での別名選択・再正規化を削除。生成処理のJavaScriptは同一。既存43件と修正後53件、対象strictコンパイルが成功。最終統合DB検証は未実施。
- AWOP-07-11-C1: Cancel Reviewの5対象と不一致理由を既存の一覧で一度だけ定義。比較失敗・例外経路の重複を除去。既存12件、旧新23ケース、発行済みエラー40経路とProject不一致12経路の再throw確認が成功。対象strictコンパイルは診断0。
- AWOP-08-06-C1: Verified Impactの投影・ハッシュを既存Domainへ集約。投影失敗とハッシュ失敗の例外境界を維持。追加で判明した7つの既存テストのインポート先を、再exportを作らず直接変更する作業を実行中。
- AWOP-08-09-C0: 完了した読み取り専用調査に基づき、Map Approvalの遅延観測順を保った入力解析と判断の分離を実行中。

Webは既存の私有準備を引き継ぎ、現行Protocolを使う通常checkとブラウザFixtureの型検査・ビルドを実行する段階。ブラウザ起動は最後にCoordinatorが行う。Control Planeの統合check、必要な実DB Gate、残存する判断構造の完全な分類も未完了であり、全体完了や正式受入はまだ宣言しない。

Commit、Push、公開、Deploy、実サービスの変更は行っていない。
