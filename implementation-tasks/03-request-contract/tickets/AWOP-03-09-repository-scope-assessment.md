# AWOP-03-09: マップに基づく対象Repositoryの最小化

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md、利用者追加指示
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R9

## 目的

Aだけで達成できる依頼にBを対象として追加しないよう、現行Mapを参照したRepositoryごとの判断を必須にし、承認前に根拠を確認できるようにする。

## 対象

Protocol、Control Plane、Runner、Webの変更。既存Group Branch coordination/initial-analysis-progress-20261006を使い、未Commit変更を保持する。

## 対象外

自動承認、実Taskの作成・再解析、ソース本文のContext送信、新しい外部AIサービス、DB列・既存Dataの削除、Commit・Push・PR。

## 受け入れ条件

- [x] 新規Context version 3に実行許可済みRepositoryの名前・現行Map・安全な構成要素を渡す。未確定Map・別Project・Generation・秘密情報・絶対Pathは渡さない。
- [x] Contractの任意repositoryAssessmentsを保存・再表示できる。新規version 3提案では全候補についてCHANGE_REQUIRED／REFERENCE_ONLY／NO_CHANGE／UNCERTAINと理由・未変更時の結果を記載する。
- [x] CHANGE_REQUIREDだけがrepositoryIdsになる。対象ごとに必要な変更Path、現行mapVersionIdとmapNodeId、未達となるacceptanceCriterionIndexesを必須とし、Scopeとの一致を検証する。UNCERTAINが残るContractを拒否する。
- [x] 結果受信時に最新Map・許可・Requestを再確認し、消失・更新・越境・根拠なし・余分な対象を保存前に拒否する。既存Context 1/2と保存済みContractの読取互換性を維持する。
- [x] Runnerは関連性だけで対象を広げず、Bを変更しない場合の達成可否を判定し、不足時は質問する。Webで対象と参照のみ・対象外の理由を承認前に確認できる。
- [x] Protocol、認証済みResult ingressの専用Test DB、Runner、Webの関連検証と統合Snapshotを確認する。意味判断の正しさ自体を構造検証の成功として扱わない。

## 実装メモ

repositoryAssessmentsはContractの任意追加とし、不変Versionのnullable JSON列へ保存する。既存行はnullを未指定として扱い、過去の内容照合値を保持する。既存Scope列の配列形式は変更しない。各EntryはrepositoryId、decision、reason、mapVersionId（nullable）、requiredChanges（path/mapNodeId/reason）、unchangedImpact、acceptanceCriterionIndexesを持つ。現行Mapの存在がない変更対象は推測せずCLARIFYINGへ戻す。Scope PathはrequiredChanges Pathと一致させる。参照したDirectoryを根拠に新規の子Pathを提案できる。構成要素の送信件数と容量は上限を持ち、切り捨てを明示する。未回答の判定は回答と同一Transactionのサーバー検証で行い、OPENという保存状態だけでは拒否しない。

子Ticket: AWOP-03-09-D0（Protocol）、D1（Control Plane）、D2（Runner）、D3（Web）。配布・インストール反映は未署名配布物の検証後に具体的な内容を提示し、Appleへの送信許可を別途確認する。Runner更新と整合するまで新規Contextを稼働中Control Planeへ反映しない。

## 実反映（2026-10-07）

利用者の許可後、0.1.41を署名・Apple公証し、公式署名検証を通過した。ローカルawop_devへ任意JSON列を追加し、通常SourceとProtocol依存80項目を照合・反映。Control Plane/Webは既存プロセスを再読み込みした。ダウンロードはHTTP200と署名済みDMGのSHA-256一致を確認。

利用者が通常手順で既存Runnerをアンインストール済みだったため、新規インストールへ切り替えた。Appは0.1.41/signed/notarized、144 Runtime moduleが受入済み候補と一致し、起動を確認した。削除された旧登録は復元していない。本人による再登録・AI CLI設定・必要なRepository連携が残る。実AIの判断精度と実画面の動作は未検証。Commit・Push・PRなし。
