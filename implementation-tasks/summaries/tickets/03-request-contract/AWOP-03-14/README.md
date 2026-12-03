# AWOP-03-14 実装・検証

別Repositoryの確定時に変更なしMapを繰り上げる処理が、確定済みEvidenceを新Mapへ結び付けていなかった。Snapshot・Project・Repository・世代・Kind・Commit・Digestを照合する共通処理を加え、確認済み根拠の系譜とTask／Contract等の所有境界を維持した。承認・Integration後の変更対象版にもその適用根拠を対応させる。コピー・根拠追加・版更新は同じtransactionでcommit／rollbackする。

未提供理由をoptional Metadataに追加し、未解析・Draft確認待ち・確認済みMapの取得条件不整合を区別する。既存Contextの省略は不明として扱い、追加Metadataだけで旧CommandをSTALEにしない。Map ID、内容、権限、世代が変わる場合の拒否は維持した。Runner索引からの再構成で理由が欠落する経路を修正し、一律の初期解析やMap本文の手動提出要求を避ける指示にした。

Protocol24件、Control Plane Unit23件・実DB93件（確定24、適用1、仕様チャット68）、Runner139件、同梱本番Runtime13件は失敗・skipなしで成功。型検査・Lint・Build／Compile・差分確認、読み取り専用の最終レビューを通過した。未確定本文の非提供、旧DTO、失効・競合・rollbackを確認した。

対象ProjectのDemo現在版3と確定済み旧版2が同じSnapshot・Commit・Digest・世代であることを検証し、17件の根拠対応を復元した。Map本文・版・Draft状態を変更せず、元Evidenceも保持した。修復後の取得でDemo（File／Directory18、Graph7）とnext-prot（51、24）が提供され、macosは本文なしのDraft確認待ちと確認した。検証用のAI要求を実Projectへ作成していない。

署名・Apple公証済み0.1.44をローカルDownload、インストール済みRuntime、/Applications Appへ反映して再起動した。設定8ファイル保持、App／Runtime／Protocolと配布物の一致・署名・稼働、HTTPS Download200とchecksum一致を確認した。未認証APIは403を返した。稼働Source21ファイルとdependency8ファイルを反映し、変更前のSource・旧App・配布情報を保持した。

外部AIによる新しい返答と実ブラウザの目視は未実施。過去の会話・Command・停止済みOperationは変更・再実行していない。Commit／Pushなし。
