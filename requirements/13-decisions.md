# 決定事項と設計開始条件

[要件定義目次](../requirements-draft.md)

## 21. 決定時期別の整理 <!-- awop-requirement-id: REQ-13-21 -->

決定が必要な事項は、決定を遅らせた場合の影響で三つに分ける。

- 実装開始前：後から変更するとData Model、Security境界、Workflowの作り直しが発生する
- 実装中：該当機能または公開作業へ着手する前に決めれば、基盤の作り直しは発生しない
- ハッカソン後：初期リリースでは安全側の代替動作を採用できる

### 21.1 実装開始前に決定する項目

| ID | 状態 | 決定項目 | 実装前に必要な理由 |
| --- | --- | --- | --- |
| A-01 | 確定（廃止／置換済み） | 旧決定で扱ったWork Area／Capabilityを廃止し、Taskの明示AssigneeとRole／Permission境界へ置換 | 技術領域の設定を持たず、Membership、Role／Permission、明示Assignee、現在の実行条件で受領を判定する |
| A-02 | 確定 | Task、Task Group、Execution、Claim、Lease、Change Reservation、Human Gate、Checkpointの区別 | 担当関係、実行枠、未統合の変更範囲、再開情報を分けて扱う |
| A-03 | 確定 | Impact Map、Code Graph、Task Impact、Map Version、Evidenceの最小構成 | 言語やFrameworkに依存しない共通形式とGeneric Analyzerを採用する |
| A-04 | 確定 | Conflict Engineの機械判定範囲、Supervisorへ渡す条件、Human Gateへ送る条件 | 要件はTask化前に質問し、技術範囲はExplore Taskで調査する。残る意味上の関係をConflict Review、仕様と優先順位の決定をHuman Gateで扱う |
| A-05 | 確定 | Private Repositoryから共有するArtifactの境界 | 構造化情報は自動送信し、Code Snippet、Diff抜粋、Log抜粋、Screenshotはユーザーが確認した場合だけ共有する。完全なDiffとRaw出力はLocal Runnerへ保持する |
| A-06 | 確定 | Remoteの基準Branchを統合状態の正とし、Control ServerがDONE条件を検査して状態を更新する | Runnerによる統合確認とServerによる状態更新の責務を確定済み |
| A-07 | 確定 | 公開ベータの実装順、週単位の工程、Release Readinessまでの完了条件 | 2026年8月20日開始、9月24日Feature Freeze、9月27日Release Readiness Gate、9月30日を主期限、10月7日を予備期限とする |
| A-08 | 確定 | 公開ベータのP0と除外範囲 | 19.2の基準機能を維持し、Demo専用構成への縮小は要件変更として扱う |
| A-09 | 確定 | Task停止、Runner切断、再開時の担当者と未統合変更の扱い | 同じRunnerがCheckpointとWorktreeを引き継ぎ、新しいExecutionとして再開する |
| A-10 | 確定 | Runner通信の再送と、再起動後の状態照合 | 操作IDで再送を識別し、Git操作はRepositoryとRemoteの実状態で完了を確認する |
| A-11 | 確定 | Project間の分離範囲 | Project参加前の招待、Browser、Runner、Queue、Artifactに同じ分離規則を適用する |
| A-12 | 確定 | Local Runnerの実行制限と信頼済みRepositoryの境界 | Project AdminのRepository登録とRunner Ownerの実行許可を分け、第三者の未知のRepositoryを初期リリース対象外とする |
| A-13 | 確定 | Cancelと恒久Runner喪失時の安全な終了 | Executionを無効化して中央側の占有を解放し、Runner再接続時にローカル処理を終了する |
| A-14 | 確定 | 検証した変更からCommit、Remote統合、Map更新、DONEまでの一致 | 未検証の差分をDONEまたはBaseline Mapへ反映しないため |
| A-15 | 確定 | Repositoryをまたぐ競合と解析範囲の扱い | 登録済みRepositoryをまたいで判定し、未登録Repositoryへの依存は判定を保留する。具体的な未確認事項がある場合だけExplore Taskを作成する |
| A-16 | 確定 | ApprovalとHuman Gateの区別 | Task作成前のContract承認とTask作成後の判断待ちを分けるため |
| A-17 | 確定 | Explore Taskの独立LifecycleとDONE条件 | 調査TaskをGit統合条件で滞留させず、Supervisorが調査結果を受理して次の処理を決定した時点で完了させる |
| A-18 | 確定 | 通信断とBackup復元をまたぐExecutionの失効と再開 | Local Runnerが失効した処理を自律停止し、CheckpointとWorktreeから新しいExecutionとして再開する。Backup復元前のSession、Credential、Command、Resultを拒否する |
| A-19 | 確定 | Cancel時に差異がある場合の二択Review | Task Assigneeが変更を残すかキャンセルするかだけを選び、Remoteの状態を確認するまでChange Reservationを維持する |
| A-20 | 確定 | Supervisorの実行場所と担当切替 | 各ユーザーのLocal RunnerにSupervisorを含め、Claim前はRequester、Claim後はTask AssigneeのRunnerで実行する。承認前のRequestを他ユーザーのRunnerへ自動転送しない |
| A-21 | 確定 | メール招待の対象IdentityとLifecycle | 未登録ユーザーもメールで招待し、GitHub OAuthと招待先メールの確認後に一回だけ参加させる。期限、取消し、再発行、発行者権限を受諾時に検査する |
| A-22 | 確定 | Control Server、AI Provider、メール配信サービス、Repository由来Commandの送信境界 | Secret検査をLocal Runner内の別枠で送信前に実行し、AI ProviderはProject AdminとRunner Ownerの両方が許可した場合だけ使う。未検査データと未許可通信を外部へ送らない |
| A-23 | 確定 | Finalizerの自動実行をOFFにした場合の完了経路 | Task AssigneeがWebから同じFinalizerを手動実行し、自動実行と同じ検証、操作ID、再送規則、Auditを適用する |
| A-24 | 確定 | Human Gateの条件付き承認を差し戻しへ統一する | 条件付き承認を設けず、必要なTaskとEvidenceを差し戻し時に指定する。対応後は同じHuman Gateを同じ承認者へ再提出する |

### 21.2 実装中に決定する項目

| ID | 決定項目 | 決定期限 |
| --- | --- | --- |
| B-01 | サービス名と実際に取得するDomain名 | 画面のBrandingと公開環境の構築前 |
| B-02 | Capabilityを設けない方針 | AWOP-13-14で廃止方針を反映済み |
| B-03 | Cancel後に再接続したRunnerで後処理に失敗した場合の再試行回数と画面文言 | 複数ユーザーでのEnd-to-End Test前 |
| B-04 | Artifactの容量上限、保持期間、削除手順、保存時暗号化の具体方式 | Artifact保存機能と本番DBの構築前 |
| B-05 | 通常Projectにおける自動Commit、自動Push、Draft PR作成の初期値 | Project設定画面の実装前 |
| B-06 | macOS Runnerの配布方法とCode Signing | 公開ベータの配布テスト前 |
| B-07 | VPS、Domain、外部バックアップ先の契約先と最新料金 | 公開環境の構築前 |
| B-08 | Heartbeat、OFFLINE判定、Lease失効、停止猶予の初期値を実測結果から見直すか | 複数ユーザーでのEnd-to-End Test前 |

#### B-02 廃止決定

B-02は、AWOP-13-14でCapabilityを設けない方針として承認済みである。User、Task、Task GroupにCapabilityまたはrequired Work Areaを保存せず、技術領域を担当候補、割当、受領条件に使わない。

TaskはProject AdminまたはMemberが明示Assigneeを設定した後に受領できる。未割当Taskは受領できず、ViewerはRequest／Taskの作成、割当、受領、実行ができない。Task Groupは枠として扱い、子TaskごとにAssigneeを設定する。

#### B-01 承認済み決定

B-01 Revision 1は、Product責任者が2026-08-30T13:07:46Zに決定し、運用担当が必須Reviewを完了した。

- Service表示名：`AWOP`
- 正式展開名：`AI Worker Operations Platform`
- CLI名：`awop`。本決定では名称だけを予約し、CLIは実装しない
- Production origin：`https://awop.app`
- URL構成：Landing、Login、認証後の画面を`https://awop.app/`の同一Origin配下のRouteで提供し、初期リリースに別Application subdomainを設けない
- 招待URL：`https://awop.app`配下
- TLSのDomain：`awop.app`
- 取得不能または取得価格が受容できない場合：代替Domainへ自動移行せず、B-01を`OPEN`へ戻して再決定する

`awop.app`の取得可否と価格は契約時にRegistrarで再確認する。
Domain調査の承認Evidenceは、2026-08-30時点でGoogle Registry RDAPの`awop.app`照会がnot foundだったことである。
B-07はRegistrar、契約先、料金、Data地域、VPS事業者、Backup先などの外部Resource条件を引き続き未承認とする。

### 21.3 ハッカソン後に決定する項目

| ID | 決定項目 | 初期リリースの代替動作 |
| --- | --- | --- |
| C-01 | Map推定の確度ごとの自動判定閾値 | 機械的に確定できない判断はSupervisorまたはHuman Gateへ送る |
| C-02 | Dashboardの進捗率 | Task状態、内部工程、完了済み工程を表示する |
| C-03 | Project AdminによるTask Assigneeの強制引き継ぎ | 自動移行せず、元のTask AssigneeとRunnerの復帰を待つ |
| C-04 | Task AssigneeがいないTaskを再ReviewするRunnerの自動選択 | Task作成元または最後にReviewしたRunnerが再接続するまでWAITINGにする |
| C-05 | GitHub CI結果の取得範囲とDashboard表示 | Commit、Push、PRとAuditだけを記録する |
| C-06 | macOS Runnerの自動Update | 新しい版を手動で再配布する |
| C-07 | Task間競合の判断権限をMemberへ委任する機能 | Project Adminが複数Taskの優先順位を判断する |
| C-08 | Project AdminによるHuman Gateの担当者変更 | 指定された承認者の対応または再エスカレーションを待つ |

## 22. レビュー後の実装前確認 <!-- awop-requirement-id: REQ-13-22 -->

A-01からA-24は確定済みとする。Data ModelとSecurity境界は、この確定事項に基づいて設計する。

21.2の項目は、該当機能へ着手する前に決定する。
