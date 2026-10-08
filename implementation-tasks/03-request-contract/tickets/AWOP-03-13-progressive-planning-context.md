# AWOP-03-13: 大きなマップを概要と詳細から参照する仕様チャット

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：requirements/03-request-contract.md、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-12

## 目的

固定16KBの省略と64KBの通常入力制限を除き、大きなマップをAIが必要な詳細から読めるようにする。完全snapshotで結果を検証し、不完全な情報を完全な情報として扱わない。

## Write Scope

- `common/repository-scope-assessment.ts`
- `common/index.ts`
- `tests/repository-scope-assessment.test.ts`
- `src/control-server/request/request-intake-repository-maps.ts`
- `tests/unit/request-intake-repository-maps.test.ts`
- `tests/integration/request-intake-conversation.test.ts`
- `src/control-server/persistence/request-conversation-operation-repository.ts`
- `src/runtime/cli-adapters/request-context-workspace.ts`
- `src/runtime/cli-adapters/conversation-path-boundary.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/cli-adapter-contract.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/request-intake-conversation.ts`
- `src/runtime/request-impact-analysis.ts`
- `tests/unit/request-context-workspace.test.ts`
- `tests/unit/request-intake-conversation.test.ts`
- `tests/unit/request-impact-analysis.test.ts`
- `tests/fixtures/request-intake-provider.ts`
- `tests/fixtures/request-context-reader.ts`
- `tests/fixtures/request-intake-runner-process.ts`
- `tests/fixtures/request-impact-analysis-provider.ts`
- `tests/integration/request-impact-analysis.test.ts`

## 設計

Control Planeは許可・現在世代・CURRENT/CONFIRMEDの条件を維持して全対象Mapの対応可能な安全な事実を完全snapshotにする。小さな通常件数・bytesで切り捨てず、初期解析が扱える50,000 Node／100,000 Edgeを受け取れる契約にする。資源保護の件数・全体64MiB guard超過は明示失敗とし、完全に見える部分snapshotを返さない。

Runnerは元Commandを検証・Identity・digest・replayに保持し、検査後にRunner所有private一時workspaceへ会話・Map・local追加Contextを保存する。索引とRepository別の安全な固定ファイル名を使い、AI CLIへは概要・相対参照を渡す。Node/graph/relationの詳細はJSONLで必要な行を読み取れる。CLIはread-onlyのままで、Map pathをOS Pathやsymlinkに変換しない。最終結果は元の完全Commandにbindする。Server側でRequester・Project・全候補のALLOWED bindingを検証し、local bindingはfilesystem accessと仕様案の変更対象に必要とする。安全な提供済みMap参照の質問に、未確定の対象選択や全候補のlocal root確定を要求しない。既存local bindingの実行前後の保持検査は維持する。

64KiBの通常入力guardは異常入力保護の4MiBへ変更し、完全snapshotには64MiBの資源guardを使う。AIのContextへ全文を入れる制限とは分離する。Context 1/2と通常Operationは既存経路を維持する。今回扱う実データは既存の会話・Mapで、新規MDアップロード画面や文書送信は追加しない。本文保存と索引の責務を分離し、将来の許可されたMarkdown参照を同じ方式に接続できる構成にする。

取得済みMap情報をRequesterへ提供するよう求めず、索引と必要な詳細を読んだうえで意図・優先度・許可範囲を質問する。Mapが存在しない場合の自動解析・確定は今回追加しない。

完全Mapを再照合する結果適用Transactionは既定5秒では不足するため、当該結果適用だけ30秒の上限を指定する。他のTransaction・結果予約lease・認可・世代・原子的保存を変更しない。実DBの大きなMapケースで既定5秒のP2028を再現し、修正後に同じ保存と競合・rollbackを検証する。

## 受け入れ条件

- [x] 16KB・64Node・128Edgeを超える保存済みMapを完全snapshotとして渡し、切捨てをなくす。
- [x] 64KB超のMap/会話を両AI CLI Fixtureが索引と必要詳細から読み取れる。stdinには全文・絶対Pathを含めない。
- [x] 全snapshotの秘密情報・越境Path・project/generation/consent検査、古い版拒否、replayを維持する。
- [x] 安全な一時workspaceの所有・permission・非symlink・固定ファイル名・cleanupと、成功・失敗・停止・部分作成失敗を検証する。
- [x] 資源guard超過を明示拒否し、truncatedな通常snapshotで仕様確定させない。
- [x] 未Commit差分保持、関連の実DB・API認可・Runner Subprocess・Protocol検証、配布物検証を通す。

## 検証

- [x] D0 Protocol→D1 Control Plane／D2 Runnerの受入、統合、型検査、関連Test、差分確認。
- [x] 新Runner未署名配布物を準備し、対象バージョンの利用者許可後にApple公証とローカルDownload・インストール更新を行う。

利用者の続行指示に基づき0.1.43の署名・Apple公証、ローカルDownload・インストールとAppの更新・再起動を完了した。新Runtimeの稼働、署名・配布物との一致、設定8ファイルの保持、HTTPS Download 200とchecksum一致を確認した。新Runner更新後に通常Control Plane・Protocolの修正を反映し、既存サーバーを再読込した。外部AIの新しい会話は未実施。Commit／Pushなし。

## 子Ticket

- AWOP-03-13-D0: 完全snapshot契約の資源保護
- AWOP-03-13-D1: Control Planeの全Map事実取得
- AWOP-03-13-D2: Runnerの概要・詳細workspace
