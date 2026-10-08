# AWOP-03-14: マップの確認済み根拠の引継ぎと未提供理由

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-13

## 目的

変更していないRepository Mapの版を繰り上げても確認済みの根拠を失わず、AIが未解析・下書き未確定・確認済みMapの取得条件不整合を区別する。

## 対象

- 確定・承認済みの更新で作る新しいMapへのEvidence引継ぎ。既存根拠の世代・Project・Snapshot・Task／Contract境界を維持する。
- 保存済みMapの未提供理由をoptionalな型付きMetadataとして渡す。既存永続Context 3は読めるようにする。
- 同一Snapshot・Commit・Digest・世代の確認済み履歴との一致を検証できる既存コピー版だけ、失われたEvidence対応を修復する。
- Runnerの索引と指示へ理由を接続し、配布版・インストール済み版を更新する。Commit／Pushは行わない。

## 対象外

- 未確定の下書きの自動確定、自動初期解析、旧Mapを最新Mapとして提供するfallback、資源guardの緩和。

## 設計

同じProject／Repository／Generation、Map Kind、Commit、Source Digestと不変のNode／Edge Snapshotを保つ繰上げ版は、確定済み元Evidenceに遡れる根拠を新Mapへ結び付ける。承認・Integration検証済みの変更対象版はその適用根拠を新Mapへ結び付ける。未確認の事実は確認済みへ昇格させない。

Map DTOの`unavailableReason`はMap IDがnullの場合だけ指定でき、`NOT_ANALYZED`／`DRAFT_PENDING_CONFIRMATION`／`CONFIRMED_MAP_UNAVAILABLE`とする。既存Contextの省略は不明として扱う。追加Metadataだけで古いCommandをSTALEにせず、Map Version、内容、権限、Generationが変わった場合の拒否は維持する。AIは未提供の理由を説明し、確定済み履歴があるRepositoryへ一律に初期解析を求めない。

## 受け入れ条件

- [x] 別Repositoryの確定で繰上がる変更なしMapを、確認済みCURRENT Mapとして引き続き提供できる。
- [x] 承認・Integration後の変更対象版にもその適用根拠が対応する。失敗は全体rollbackする。
- [x] 未解析・未確定Draft・根拠不足を区別し、未確定Node本文をAIへ渡さない。
- [x] 新Metadataと旧Contextの互換、秘密・越境・Project／Generation／binding・古いMap拒否を維持する。
- [x] 実DBで再現・回帰・競合・rollbackを検証し、該当する既存コピー版の修復後、最新の入力でDemo Mapが提供され、macosのDraftは未確定のままとなる。
- [x] 新Runnerの署名・公証、Downloadとインストールの同時更新・設定保持・稼働を確認する。

## 子Ticket

- AWOP-03-14-D0: optionalな未提供理由のProtocol契約
- AWOP-03-14-D1: Evidence継続とServerの理由判定
- AWOP-03-14-D2: Runnerの索引・案内

## 検証

- [x] Protocol、局所型検査・Lint、実DB、Runner Subprocess、配布物、差分確認。

Protocol24件、Control Plane Unit23件・実DB93件、Runner139件、同梱本番Runtime13件成功。Demoの内容を変更せず確認済み旧版との同一性を検証して根拠対応を復元し、最新取得でDemo・next-prot提供、macosはDraft確認待ちと確認した。署名・公証済み0.1.44のDownload・インストール・Appを更新し、設定8ファイル保持と稼働・checksumを確認した。外部AIへの新規要求は未実施。Commit／Pushなし。
