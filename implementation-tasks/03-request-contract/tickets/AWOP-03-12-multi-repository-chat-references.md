# AWOP-03-12: 複数リポジトリの仕様チャット参照を修正

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/03-request-contract.md、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-09、AWOP-03-10

## 目的

対象を決める確認質問と仕様案が、複数候補のルート未確定を理由に拒否される不具合を修正する。

## Write Scope

- `src/runtime/cli-adapters/conversation-path-boundary.ts`
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `tests/unit/request-intake-conversation.test.ts`

## 受け入れ条件

- [x] Context 3の確認質問・回答・仕様案で、候補名と提供済みマップの相対参照を許可する。ファイル操作権限は増やさない。
- [x] 未提供パス、絶対パス、越境・符号化パス、秘密情報を拒否し、旧Contextの単一ルート検査を維持する。
- [x] 複数候補から変更が必要な対象だけの仕様案を返せる。対象のローカル連携許可と実行前後の失効確認を維持する。
- [x] 両Providerの実Subprocess・Installed経路で回帰と拒否条件を検証する。

## 検証

- [x] 回帰Testの修正前失敗・修正後成功、型検査、関連Test、配布物検証、差分確認。

## 配布

Runner修正版の未署名配布物を準備する。Appleへの署名・公証送信と配布・インストール更新は対象バージョンの許可後に行う。

## 結果

Group・通常Runner Source・0.1.42候補の5ファイル一致。回帰Testは修正前に失敗し、修正後に両Providerの実SubprocessとInstalled経路を通過した。関連Unit 92件、Integration 29件、Installed／Release 28件成功。失効確認追加後の関連60件も成功。型検査と差分確認成功。

今回停止した確認質問は、修正版と未署名配布物の同梱RuntimeでSchema検証成功・パス拒否なしを確認。再現にはローカル記録だけを使用し、外部AIの再実行や利用者Requestへの書込はしていない。

未署名DMGと配布物検証完了。利用者許可後にApple公証が成功し、署名・公証済み0.1.42へダウンロードとインストール済みAppを更新した。登録・AI CLI設定・bindingの8ファイルが更新前後で一致。新Runtimeプロセス起動と、配布・インストール済みRuntimeの一致を確認。HTTPSのDMGは200でchecksum一致。Control Planeの版情報を再読込した。実AIとの新しい会話・実ブラウザの目視は未実施。Commit／Pushなし。
